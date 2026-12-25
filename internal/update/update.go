// Package update acha a release mais nova no GitHub e baixa o instalador.
package update

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
)

const (
	latest = "https://api.github.com/repos/rafaelRizzo/open-music/releases/latest"
	asset  = "open-music-amd64-installer.exe"
)

// Release é a última versão publicada.
type Release struct {
	Version string
	Page    string
	url     string
	sha256  string
}

// Latest consulta a última release.
func Latest(ctx context.Context) (Release, error) {
	res, err := get(ctx, latest)
	if err != nil {
		return Release{}, err
	}
	defer res.Body.Close()
	return parse(res.Body)
}

func parse(r io.Reader) (Release, error) {
	var body struct {
		Tag    string `json:"tag_name"`
		Page   string `json:"html_url"`
		Assets []struct {
			Name   string `json:"name"`
			URL    string `json:"browser_download_url"`
			Digest string `json:"digest"`
		} `json:"assets"`
	}
	if err := json.NewDecoder(r).Decode(&body); err != nil {
		return Release{}, fmt.Errorf("atualização: %w", err)
	}
	rel := Release{Version: body.Tag, Page: body.Page}
	for _, a := range body.Assets {
		if a.Name == asset {
			rel.url = a.URL
			rel.sha256, _ = strings.CutPrefix(a.Digest, "sha256:")
		}
	}
	return rel, nil
}

// Newer diz se latest é uma versão acima de current; build sem tag ("dev") nunca atualiza.
func Newer(latest, current string) bool {
	l, okL := version(latest)
	c, okC := version(current)
	for i := 0; okL && okC && i < len(l); i++ {
		if l[i] != c[i] {
			return l[i] > c[i]
		}
	}
	return false
}

func version(s string) (v [3]int, ok bool) {
	_, err := fmt.Sscanf(s, "v%d.%d.%d", &v[0], &v[1], &v[2])
	return v, err == nil
}

// Download baixa o instalador para um temporário e só o devolve se o SHA-256 bater.
func Download(ctx context.Context, rel Release) (string, error) {
	if rel.url == "" || rel.sha256 == "" {
		return "", errors.New("a release não tem instalador verificável")
	}
	res, err := get(ctx, rel.url)
	if err != nil {
		return "", err
	}
	defer res.Body.Close()
	f, err := os.CreateTemp("", "open-music-setup-*.exe")
	if err != nil {
		return "", err
	}
	hash := sha256.New()
	_, err = io.Copy(io.MultiWriter(f, hash), res.Body)
	err = errors.Join(err, f.Close())
	if err == nil && !strings.EqualFold(hex.EncodeToString(hash.Sum(nil)), rel.sha256) {
		err = errors.New("o instalador baixado veio corrompido")
	}
	if err != nil {
		os.Remove(f.Name())
		return "", err
	}
	return f.Name(), nil
}

func get(ctx context.Context, url string) (*http.Response, error) {
	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return nil, err
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("atualização: %w", err)
	}
	if res.StatusCode != http.StatusOK {
		res.Body.Close()
		return nil, fmt.Errorf("atualização: %s", res.Status)
	}
	return res, nil
}
