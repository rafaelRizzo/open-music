package ytdlp

import (
	"archive/zip"
	"os"
	"path/filepath"
	"testing"
)

func TestUnpackFFmpeg(t *testing.T) {
	dir := t.TempDir()
	archive := filepath.Join(dir, "a.zip")
	f, err := os.Create(archive)
	if err != nil {
		t.Fatal(err)
	}
	w := zip.NewWriter(f)
	for _, name := range []string{"v/bin/ffmpeg.exe", "v/bin/ffprobe.exe", "v/bin/ffplay.exe"} {
		if _, err := w.Create(name); err != nil {
			t.Fatal(err)
		}
	}
	if err := w.Close(); err != nil {
		t.Fatal(err)
	}
	f.Close()
	out := t.TempDir()
	if err := unpackFFmpeg(archive, out); err != nil {
		t.Fatal(err)
	}
	got, _ := os.ReadDir(out)
	if len(got) != 2 {
		t.Fatalf("%v", got)
	}
}
