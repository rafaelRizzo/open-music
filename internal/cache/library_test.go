package cache

import (
	"io"
	"net/http"
	"os"
	"path/filepath"
	"testing"
)

func TestServeLibrary(t *testing.T) {
	c := &Cache{dir: t.TempDir()}
	if err := c.Serve(); err != nil {
		t.Fatal(err)
	}
	dir := t.TempDir()
	os.MkdirAll(filepath.Join(dir, "audio"), 0o700)
	os.WriteFile(filepath.Join(dir, "audio", "a.m4a"), []byte("som"), 0o600)
	os.WriteFile(filepath.Join(dir, "library.json"), []byte("{}"), 0o600)
	get := func(key string) (int, string) {
		res, err := http.Get(c.LibraryURL(key))
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		body, _ := io.ReadAll(res.Body)
		return res.StatusCode, string(body)
	}
	if code, _ := get("audio/a.m4a"); code != 404 {
		t.Fatalf("sem pasta montada: %d", code)
	}
	c.Mount(dir)
	if code, body := get("audio/a.m4a"); code != 200 || body != "som" {
		t.Fatalf("%d %q", code, body)
	}
	for _, key := range []string{"library.json", "audio/%2e%2e%2flibrary.json"} {
		if code, _ := get(key); code != 404 {
			t.Fatalf("%s: %d", key, code)
		}
	}
}
