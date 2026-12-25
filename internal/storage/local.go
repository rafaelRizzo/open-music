// Biblioteca numa pasta deste PC, com as mesmas chaves do bucket.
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

	"open-music/internal/library"
)

// Local é a pasta da biblioteca. Link dá o endereço http de uma chave (o webview não lê arquivos).
type Local struct {
	Dir  string
	Link func(key string) string
}

func newLocal() (*Local, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return nil, err
	}
	// o ponto impede choque com pasta de playlist exportada para ~/Music/open-music
	dir := filepath.Join(home, "Music", "open-music", ".biblioteca")
	return &Local{Dir: dir}, os.MkdirAll(dir, 0o755)
}

func (l *Local) path(key string) string { return filepath.Join(l.Dir, filepath.FromSlash(key)) }

func (l *Local) LoadLibrary(context.Context) (*library.Library, error) {
	raw, err := os.ReadFile(l.path(libraryKey))
	if errors.Is(err, fs.ErrNotExist) {
		return (&library.Library{}).Clone(), nil
	}
	if err != nil {
		return nil, fmt.Errorf("lendo a biblioteca: %w", err)
	}
	return decode(raw)
}

func (l *Local) SaveLibrary(_ context.Context, lib *library.Library) error {
	raw, err := json.Marshal(lib)
	if err != nil {
		return err
	}
	return writeFile(l.path(libraryKey), bytes.NewReader(raw))
}

func (l *Local) Upload(_ context.Context, key, path, _ string, sent func(int)) error {
	f, err := os.Open(path)
	if err != nil {
		return err
	}
	defer f.Close()
	var r io.Reader = f
	if sent != nil {
		r = io.TeeReader(f, counter(sent))
	}
	return writeFile(l.path(key), r)
}

func (l *Local) Download(_ context.Context, key, path string) error {
	f, err := os.Open(l.path(key))
	if err != nil {
		return err
	}
	defer f.Close()
	return writeFile(path, f)
}

func (l *Local) DownloadHead(_ context.Context, key, path string, n int64) error {
	f, err := os.Open(l.path(key))
	if err != nil {
		return err
	}
	defer f.Close()
	return writeFile(path, io.LimitReader(f, n))
}

func (l *Local) Open(_ context.Context, key string) (io.ReadSeekCloser, error) {
	return os.Open(l.path(key))
}

func (l *Local) URL(_ context.Context, key string) (string, error) {
	info, err := os.Stat(l.path(key))
	if err != nil {
		return "", err
	}
	// capa trocada mantém o nome: a data fura o cache da tela
	return fmt.Sprintf("%s?v=%d", l.Link(key), info.ModTime().UnixNano()), nil
}

func (l *Local) Delete(_ context.Context, keys ...string) error {
	var errs []error
	for _, k := range keys {
		if err := os.Remove(l.path(k)); !errors.Is(err, fs.ErrNotExist) {
			errs = append(errs, err)
		}
	}
	return errors.Join(errs...)
}

// writeFile grava por arquivo temporário: queda no meio não corrompe.
func writeFile(path string, r io.Reader) error {
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	f, err := os.CreateTemp(dir, "*.parcial")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name()) // depois do rename não há o que apagar
	_, err = io.Copy(f, r)
	if err := errors.Join(err, f.Close()); err != nil {
		return err
	}
	return os.Rename(f.Name(), path)
}
