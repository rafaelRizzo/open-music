// Package storage guarda a biblioteca: numa pasta deste PC ou, com %APPDATA%/open-music/config.json, num S3.
package storage

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"sync"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"

	"open-music/internal/library"
)

var ErrCorrupt = errors.New("library.json corrompido")

const (
	libraryKey = "library.json"
	urlTTL     = 24 * time.Hour
)

// AudioKey e CoverKey são os nomes dos objetos no bucket.
func AudioKey(id, ext string) string { return "audio/" + id + "." + ext }
func CoverKey(id string) string      { return "cover/" + id + ".jpg" }

type Config struct {
	Endpoint  string `json:"endpoint"`
	AccessKey string `json:"accessKey"`
	SecretKey string `json:"secretKey"`
	Bucket    string `json:"bucket"`
	UseSSL    bool   `json:"useSSL"`
}

// Store é onde ficam a biblioteca, os áudios e as capas.
type Store interface {
	LoadLibrary(ctx context.Context) (*library.Library, error)
	SaveLibrary(ctx context.Context, lib *library.Library) error
	Upload(ctx context.Context, key, path, contentType string, sent func(int)) error
	Download(ctx context.Context, key, path string) error
	DownloadHead(ctx context.Context, key, path string, n int64) error
	Open(ctx context.Context, key string) (io.ReadSeekCloser, error)
	URL(ctx context.Context, key string) (string, error)
	Delete(ctx context.Context, keys ...string) error
}

type s3Store struct {
	client *minio.Client
	bucket string
	signed sync.Map // chave -> signedURL
}

// assinar de novo muda o endereço, e a tela baixaria todas as capas a cada mudança
type signedURL struct {
	url string
	at  time.Time
}

func configPath() (string, error) {
	dir, err := os.UserConfigDir()
	return filepath.Join(dir, "open-music", "config.json"), err
}

// IsLocal diz se a biblioteca é a pasta deste PC (não há config de S3).
func IsLocal() bool {
	path, err := configPath()
	if err != nil {
		return false
	}
	_, err = os.Stat(path)
	return errors.Is(err, fs.ErrNotExist)
}

// New abre o S3 do config.json; sem o arquivo, a pasta em ~/Music.
// Config que existe mas não abre é erro: cair na pasta mostraria uma biblioteca vazia.
func New() (Store, error) {
	path, err := configPath()
	if err != nil {
		return nil, err
	}
	raw, err := os.ReadFile(path)
	if errors.Is(err, fs.ErrNotExist) {
		return newLocal()
	}
	if err != nil {
		return nil, fmt.Errorf("lendo o config: %w", err)
	}
	var cfg Config
	if err := json.Unmarshal(raw, &cfg); err != nil {
		return nil, fmt.Errorf("config inválido: %w", err)
	}
	client, err := minio.New(cfg.Endpoint, &minio.Options{
		Creds:        credentials.NewStaticV4(cfg.AccessKey, cfg.SecretKey, ""),
		Secure:       cfg.UseSSL,
		Region:       "us-east-1",
		BucketLookup: minio.BucketLookupPath,
		MaxRetries:   2, // sem S3, cair logo para a cópia local
	})
	if err != nil {
		return nil, err
	}
	return &s3Store{client: client, bucket: cfg.Bucket}, nil
}

// LoadLibrary devolve vazia só quando o objeto não existe; qualquer outra falha é erro,
// para nunca sobrescrever a biblioteca com nada.
func (s *s3Store) LoadLibrary(ctx context.Context) (*library.Library, error) {
	ctx, cancel := context.WithTimeout(ctx, 15*time.Second)
	defer cancel()
	obj, err := s.client.GetObject(ctx, s.bucket, libraryKey, minio.GetObjectOptions{})
	if err != nil {
		return nil, fmt.Errorf("Alarik fora do ar? %w", err)
	}
	defer obj.Close()
	raw, err := io.ReadAll(obj)
	if minio.ToErrorResponse(err).Code == minio.NoSuchKey {
		return (&library.Library{}).Clone(), nil
	}
	if err != nil {
		return nil, fmt.Errorf("Alarik fora do ar? %w", err)
	}
	return decode(raw)
}

func decode(raw []byte) (*library.Library, error) {
	lib := &library.Library{}
	if err := json.Unmarshal(raw, lib); err != nil {
		return nil, fmt.Errorf("%w: %v", ErrCorrupt, err)
	}
	return lib.Clone(), nil
}

func (s *s3Store) SaveLibrary(ctx context.Context, lib *library.Library) error {
	raw, err := json.Marshal(lib)
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(ctx, 15*time.Second)
	defer cancel()
	_, err = s.client.PutObject(ctx, s.bucket, libraryKey, bytes.NewReader(raw), int64(len(raw)),
		minio.PutObjectOptions{ContentType: "application/json"})
	return err
}

func PlaylistCoverKey(id string) string { return "playlist/" + id + ".jpg" }

// Upload avisa em sent quantos bytes já saíram; nil quando ninguém acompanha.
func (s *s3Store) Upload(ctx context.Context, key, path, contentType string, sent func(int)) error {
	opts := minio.PutObjectOptions{ContentType: contentType}
	if sent != nil {
		opts.Progress = counter(sent)
	}
	_, err := s.client.FPutObject(ctx, s.bucket, key, path, opts)
	s.signed.Delete(key)
	return err
}

// counter soma os bytes enviados: o minio usa o Read, a pasta usa o Write.
type counter func(int)

func (c counter) Write(p []byte) (int, error) { return c.Read(p) }

func (c counter) Read(p []byte) (int, error) {
	c(len(p))
	return len(p), nil
}

// Download grava por arquivo temporário: interrompido não deixa resto no destino.
func (s *s3Store) Download(ctx context.Context, key, path string) error {
	return s.client.FGetObject(ctx, s.bucket, key, path, minio.GetObjectOptions{})
}

// DownloadHead grava só os primeiros n bytes.
func (s *s3Store) DownloadHead(ctx context.Context, key, path string, n int64) error {
	opts := minio.GetObjectOptions{}
	if err := opts.SetRange(0, n-1); err != nil {
		return err
	}
	obj, err := s.client.GetObject(ctx, s.bucket, key, opts)
	if err != nil {
		return err
	}
	defer obj.Close()
	raw, err := io.ReadAll(obj)
	if err != nil {
		return err
	}
	if err := os.WriteFile(path+".part", raw, 0o600); err != nil {
		return err
	}
	return os.Rename(path+".part", path)
}

// Open lê o objeto sob demanda, com Seek.
func (s *s3Store) Open(ctx context.Context, key string) (io.ReadSeekCloser, error) {
	return s.client.GetObject(ctx, s.bucket, key, minio.GetObjectOptions{})
}

// URL pré-assinada: o player lê direto do S3, com Range.
func (s *s3Store) URL(ctx context.Context, key string) (string, error) {
	if v, ok := s.signed.Load(key); ok && time.Since(v.(signedURL).at) < urlTTL/2 {
		return v.(signedURL).url, nil
	}
	u, err := s.client.PresignedGetObject(ctx, s.bucket, key, urlTTL, nil)
	if err != nil {
		return "", err
	}
	s.signed.Store(key, signedURL{u.String(), time.Now()})
	return u.String(), nil
}

func (s *s3Store) Delete(ctx context.Context, keys ...string) error {
	var errs []error
	for _, k := range keys {
		s.signed.Delete(k)
		errs = append(errs, s.client.RemoveObject(ctx, s.bucket, k, minio.RemoveObjectOptions{}))
	}
	return errors.Join(errs...)
}
