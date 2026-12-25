package ytdlp

import (
	"archive/zip"
	"context"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
)

const releases = "https://github.com/yt-dlp/yt-dlp/releases/latest/download/"

// Ensure usa o yt-dlp do PATH ou o de ~/.yoinks/bin, baixando se faltar.
// No Windows prefere a versão em pasta: o .exe único se descompacta a cada chamada (1,4 s a mais).
func Ensure(ctx context.Context) (string, error) {
	if err := ensureFFmpeg(ctx); err != nil {
		return "", err
	}
	if p, err := exec.LookPath("yt-dlp"); err == nil {
		return p, nil
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	bin := filepath.Join(home, ".yoinks", "bin")
	single := filepath.Join(bin, ytDlpAsset) // compartilhado com o yoinks
	shared, sharedErr := os.Stat(single)
	if ytDlpZip != "" {
		dir := filepath.Join(bin, "yt-dlp-win")
		exe := filepath.Join(dir, ytDlpAsset)
		info, err := os.Stat(exe)
		// o yoinks atualizou o dele: a pasta ficou velha
		if err == nil && (sharedErr != nil || !shared.ModTime().After(info.ModTime())) {
			return exe, nil
		}
		if err = installDir(ctx, dir); err == nil {
			return exe, nil
		}
		log.Printf("yt-dlp em pasta: %v", err) // segue com o .exe único
	}
	if sharedErr == nil {
		return single, nil
	}
	if err := os.MkdirAll(bin, 0o755); err != nil {
		return "", err
	}
	tmp := single + ".download"
	if err := fetch(ctx, releases+ytDlpAsset, tmp); err != nil {
		return "", err
	}
	return single, os.Rename(tmp, single)
}

// installDir monta a pasta ao lado e só então troca: instalação pela metade não é usada.
func installDir(ctx context.Context, dir string) error {
	if err := os.MkdirAll(filepath.Dir(dir), 0o755); err != nil {
		return err
	}
	archive, fresh := dir+".zip", dir+".new"
	defer os.Remove(archive)
	defer os.RemoveAll(fresh)
	if err := fetch(ctx, releases+ytDlpZip, archive); err != nil {
		return err
	}
	if err := unzip(archive, fresh); err != nil {
		return err
	}
	if _, err := os.Stat(filepath.Join(fresh, ytDlpAsset)); err != nil {
		return err
	}
	if err := os.RemoveAll(dir); err != nil {
		return err
	}
	return os.Rename(fresh, dir)
}

func fetch(ctx context.Context, url, path string) error {
	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return err
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		return fmt.Errorf("download: %w", err)
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return fmt.Errorf("download: %s", res.Status)
	}
	f, err := os.OpenFile(path, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o755)
	if err != nil {
		return err
	}
	_, err = io.Copy(f, res.Body)
	return errors.Join(err, f.Close())
}

func unzip(archive, dir string) error {
	r, err := zip.OpenReader(archive)
	if err != nil {
		return err
	}
	defer r.Close()
	for _, entry := range r.File {
		// nome do zip não pode escapar da pasta
		if !filepath.IsLocal(entry.Name) {
			return fmt.Errorf("caminho inválido no zip: %q", entry.Name)
		}
		path := filepath.Join(dir, entry.Name)
		if entry.FileInfo().IsDir() {
			if err := os.MkdirAll(path, 0o755); err != nil {
				return err
			}
			continue
		}
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			return err
		}
		if err := extract(entry, path); err != nil {
			return err
		}
	}
	return nil
}

func extract(entry *zip.File, path string) error {
	in, err := entry.Open()
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.OpenFile(path, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, fs.FileMode(0o755))
	if err != nil {
		return err
	}
	_, err = io.Copy(out, in)
	return errors.Join(err, out.Close())
}
