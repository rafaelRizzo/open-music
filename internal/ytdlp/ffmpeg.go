package ytdlp

import (
	"archive/zip"
	"context"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"strings"
)

func ffmpegDir() (string, error) {
	home, err := os.UserHomeDir()
	return filepath.Join(home, ".yoinks", "bin", "ffmpeg"), err
}

// UseFFmpeg põe no PATH o ffmpeg que o app baixou, se o sistema não tiver um.
// Assim o yt-dlp e as chamadas por nome o encontram.
func UseFFmpeg() {
	if _, err := exec.LookPath("ffmpeg"); err == nil {
		return
	}
	if dir, err := ffmpegDir(); err == nil {
		_ = os.Setenv("PATH", dir+string(os.PathListSeparator)+os.Getenv("PATH")) // só falha com nome inválido
	}
}

// ensureFFmpeg baixa o ffmpeg quando não há nenhum.
func ensureFFmpeg(ctx context.Context) error {
	UseFFmpeg()
	if _, err := exec.LookPath("ffmpeg"); err == nil {
		return nil
	}
	if ffmpegZip == "" {
		return errors.New("o ffmpeg não foi encontrado neste computador.\nNo macOS, instale com: brew install ffmpeg")
	}
	dir, err := ffmpegDir()
	if err != nil {
		return err
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	archive := dir + ".zip"
	defer os.Remove(archive)
	if err := fetch(ctx, ffmpegZip, archive); err != nil {
		return fmt.Errorf("baixando o ffmpeg: %w", err)
	}
	return unpackFFmpeg(archive, dir)
}

// unpackFFmpeg tira só os dois programas usados; o ffmpeg por último marca a instalação completa.
func unpackFFmpeg(archive, dir string) error {
	r, err := zip.OpenReader(archive)
	if err != nil {
		return err
	}
	defer r.Close()
	for _, name := range []string{"ffprobe.exe", "ffmpeg.exe"} {
		found := false
		for _, entry := range r.File {
			if path.Base(entry.Name) != name {
				continue
			}
			tmp := filepath.Join(dir, name+".new")
			if err := extract(entry, tmp); err != nil {
				return err
			}
			if err := os.Rename(tmp, filepath.Join(dir, name)); err != nil {
				return err
			}
			found = true
			break
		}
		if !found {
			return fmt.Errorf("%s não veio no pacote do ffmpeg", name)
		}
	}
	return nil
}

// Convert copia o áudio para dst gravando as tags; se a extensão mudar para mp3, reconverte.
func Convert(ctx context.Context, src, dst, title, artist, album string) error {
	codec := []string{"-c:a", "copy"}
	if filepath.Ext(dst) == ".mp3" && filepath.Ext(src) != ".mp3" {
		codec = []string{"-c:a", "libmp3lame", "-b:a", "192k"}
	}
	args := append([]string{"-nostdin", "-loglevel", "error", "-y", "-i", src, "-vn"}, codec...)
	args = append(args, "-metadata", "title="+title, "-metadata", "artist="+artist, "-metadata", "album="+album, dst)
	cmd := exec.CommandContext(ctx, "ffmpeg", args...)
	hideWindow(cmd)
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("ffmpeg: %w: %s", err, strings.TrimSpace(string(out)))
	}
	return nil
}
