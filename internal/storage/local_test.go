package storage

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"testing"

	"open-music/internal/library"
)

func TestLocal(t *testing.T) {
	ctx := context.Background()
	l := &Local{Dir: t.TempDir(), Link: func(k string) string { return "http://x/" + k }}

	lib, err := l.LoadLibrary(ctx)
	if err != nil || len(lib.Tracks) != 0 {
		t.Fatalf("pasta nova: %v %v", lib, err)
	}
	lib.Tracks = append(lib.Tracks, library.Track{ID: "a"})
	if err := l.SaveLibrary(ctx, lib); err != nil {
		t.Fatal(err)
	}
	if got, err := l.LoadLibrary(ctx); err != nil || got.Find("a") == nil {
		t.Fatalf("releitura: %v %v", got, err)
	}

	src := filepath.Join(t.TempDir(), "s")
	if err := os.WriteFile(src, []byte("audio"), 0o600); err != nil {
		t.Fatal(err)
	}
	sent := 0
	if err := l.Upload(ctx, AudioKey("a", "m4a"), src, "", func(n int) { sent += n }); err != nil || sent != 5 {
		t.Fatalf("upload: %d %v", sent, err)
	}
	if _, err := l.URL(ctx, AudioKey("a", "m4a")); err != nil {
		t.Fatal(err)
	}
	if err := l.Delete(ctx, AudioKey("a", "m4a"), CoverKey("a")); err != nil {
		t.Fatal(err)
	}
	if _, err := l.URL(ctx, AudioKey("a", "m4a")); err == nil {
		t.Fatal("não apagou")
	}

	if err := os.WriteFile(l.path(libraryKey), []byte("{"), 0o600); err != nil {
		t.Fatal(err)
	}
	if _, err := l.LoadLibrary(ctx); !errors.Is(err, ErrCorrupt) {
		t.Fatalf("corrompida: %v", err)
	}
}
