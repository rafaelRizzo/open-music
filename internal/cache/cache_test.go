package cache

import (
	"bytes"
	"context"
	"io"
	"net/http"
	"os"
	"testing"
	"time"
)

type nopCloser struct{ io.ReadSeeker }

func (nopCloser) Close() error { return nil }

func TestCache(t *testing.T) {
	c := &Cache{dir: t.TempDir()}
	for _, area := range []string{Auto, Offline} {
		if err := os.Mkdir(c.path(area, ""), 0o700); err != nil {
			t.Fatal(err)
		}
	}
	now := time.Now()
	put := func(area, name string, age time.Duration) {
		if err := os.WriteFile(c.path(area, name), make([]byte, 10), 0o600); err != nil {
			t.Fatal(err)
		}
		if err := os.Chtimes(c.path(area, name), now.Add(-age), now.Add(-age)); err != nil {
			t.Fatal(err)
		}
	}
	put(Auto, "novo.m4a", time.Minute)
	put(Auto, "medio.m4a", time.Hour)
	put(Auto, "velho.m4a", 48*time.Hour)
	put(Offline, "fixo.m4a", 999*time.Hour)

	c.Evict(15, 24*time.Hour, now)
	for name, want := range map[string]bool{"novo.m4a": true, "medio.m4a": false, "velho.m4a": false, "fixo.m4a": true} {
		if _, ok := c.find(name); ok != want {
			t.Errorf("%s: existe=%v", name, ok)
		}
	}
	// mover para offline não baixa de novo
	never := func(context.Context, string) error { t.Fatal("não deveria baixar"); return nil }
	if err := c.Fetch(context.Background(), Offline, "novo.m4a", never); err != nil || !exists(c.path(Offline, "novo.m4a")) {
		t.Fatal(err)
	}

	if err := c.Serve(); err != nil {
		t.Fatal(err)
	}
	get := func(url string) int {
		res, err := http.Get(url)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		return res.StatusCode
	}
	// faixa fora do offline: começo do disco, resto do remoto, com Range atravessando a emenda
	whole := []byte("0123456789abcdefghij")
	c.remote = func(context.Context, string) (io.ReadSeekCloser, error) {
		return nopCloser{bytes.NewReader(whole)}, nil
	}
	put(Auto, "parcial.head", 0)
	if err := os.WriteFile(c.path(Auto, "parcial.head"), whole[:8], 0o600); err != nil {
		t.Fatal(err)
	}
	for rng, want := range map[string]string{"": string(whole), "bytes=5-11": "56789ab", "bytes=15-": "fghij"} {
		req, _ := http.NewRequest("GET", c.base+"parcial.m4a", nil)
		if rng != "" {
			req.Header.Set("Range", rng)
		}
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		body, _ := io.ReadAll(res.Body)
		res.Body.Close()
		if string(body) != want {
			t.Errorf("range %q: %q", rng, body)
		}
	}
	if url, ok := c.URL("fixo.m4a"); !ok || get(url) != 200 || get(c.base+"..%2Foffline.json") != 404 {
		t.Fatal("servidor local")
	}
}
