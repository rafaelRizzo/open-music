package ytdlp

import (
	"archive/zip"
	"os"
	"path/filepath"
	"testing"
)

func TestUnzip(t *testing.T) {
	for name, wantErr := range map[string]bool{"_internal/a.dll": false, "../fora.exe": true} {
		dir := t.TempDir()
		archive := filepath.Join(dir, "a.zip")
		f, err := os.Create(archive)
		if err != nil {
			t.Fatal(err)
		}
		w := zip.NewWriter(f)
		entry, err := w.Create(name)
		if err != nil {
			t.Fatal(err)
		}
		entry.Write([]byte("x"))
		if err := w.Close(); err != nil {
			t.Fatal(err)
		}
		f.Close()
		err = unzip(archive, filepath.Join(dir, "out"))
		if (err != nil) != wantErr {
			t.Fatalf("%s: %v", name, err)
		}
		if _, err := os.Stat(filepath.Join(dir, "fora.exe")); err == nil {
			t.Fatal("saiu da pasta")
		}
	}
}
