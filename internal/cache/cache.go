// Package cache: "auto" guarda só o começo das faixas tocadas e as capas (limpo por LRU e idade),
// "offline" tem as faixas inteiras que o usuário baixou. Um servidor em 127.0.0.1 entrega ao player.
package cache

import (
	"cmp"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"open-music/internal/library"
)

const (
	Auto    = "auto"
	Offline = "offline"

	defaultLimit = 200 << 20           // 200 MB, ~200 começos de faixa
	MaxAge       = 30 * 24 * time.Hour // sem tocar há mais que isso, sai
)

var fileRe = regexp.MustCompile(`^[A-Za-z0-9_-]+\.(m4a|mp3|opus|jpg|head)$`)

// chaves da biblioteca local: só elas, nunca outro caminho do disco
var keyRe = regexp.MustCompile(`^(audio|cover|playlist)/[A-Za-z0-9_-]+\.(m4a|mp3|opus|jpg)$`)

type Cache struct {
	libDir atomic.Pointer[string] // biblioteca local servida em lib/; nil com S3
	dir    string
	base   string     // URL do servidor local, com token
	remote RemoteFunc // abre a faixa no S3
	mu     sync.Mutex // um download ou movimento por vez
}

func New() (*Cache, error) {
	root, err := os.UserCacheDir()
	if err != nil {
		return nil, err
	}
	c := &Cache{dir: filepath.Join(root, "open-music")}
	for _, area := range []string{Auto, Offline} {
		if err := os.MkdirAll(filepath.Join(c.dir, area), 0o700); err != nil {
			return nil, err
		}
	}
	return c, nil
}

// serve abre o servidor local; o token impede outras páginas do PC de lerem os arquivos.
func (c *Cache) Serve() error {
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return err
	}
	raw := make([]byte, 16)
	if _, err := rand.Read(raw); err != nil {
		return err
	}
	prefix := "/" + hex.EncodeToString(raw) + "/"
	c.base = "http://" + l.Addr().String() + prefix
	srv := &http.Server{ReadHeaderTimeout: 5 * time.Second, Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		name, ok := strings.CutPrefix(r.URL.Path, prefix)
		if key, isLib := strings.CutPrefix(name, "lib/"); ok && isLib {
			c.serveLibrary(w, r, key)
			return
		}
		if !ok || !fileRe.MatchString(name) || strings.HasSuffix(name, ".head") {
			http.NotFound(w, r)
			return
		}
		path, found := c.find(name)
		id, ext, _ := strings.Cut(name, ".")
		contentType, audio := library.AudioTypes[ext]
		if !found && audio {
			c.stream(w, r, id, contentType)
			return
		}
		if !found {
			http.NotFound(w, r)
			return
		}
		if audio {
			w.Header().Set("Content-Type", contentType)
		}
		http.ServeFile(w, r, path)
	})}
	go srv.Serve(l)
	return nil
}

// Mount passa a servir a pasta da biblioteca local.
func (c *Cache) Mount(dir string) { c.libDir.Store(&dir) }

// LibraryURL é o endereço de uma chave da biblioteca local.
func (c *Cache) LibraryURL(key string) string { return c.base + "lib/" + key }

func (c *Cache) serveLibrary(w http.ResponseWriter, r *http.Request, key string) {
	dir := c.libDir.Load()
	if dir == nil || !keyRe.MatchString(key) {
		http.NotFound(w, r)
		return
	}
	if contentType, ok := library.AudioTypes[strings.TrimPrefix(filepath.Ext(key), ".")]; ok {
		w.Header().Set("Content-Type", contentType)
	}
	http.ServeFile(w, r, filepath.Join(*dir, filepath.FromSlash(key)))
}

func (c *Cache) path(area, name string) string { return filepath.Join(c.dir, area, name) }

// SetRemote diz como abrir no S3 uma faixa que não está inteira no disco.
func (c *Cache) SetRemote(open RemoteFunc) { c.remote = open }

// StreamURL toca "<id>.<ext>" pelo servidor local: disco quando houver, S3 para o resto.
func (c *Cache) StreamURL(name string) string { return c.base + name }

// find só aceita nomes simples: nada de caminho vindo de fora.
func (c *Cache) find(name string) (string, bool) {
	if !fileRe.MatchString(name) {
		return "", false
	}
	for _, area := range []string{Offline, Auto} {
		if p := c.path(area, name); exists(p) {
			return p, true
		}
	}
	return "", false
}

// Local é o caminho de um arquivo que já está no disco.
func (c *Cache) Local(name string) (string, bool) { return c.find(name) }

func (c *Cache) URL(name string) (string, bool) {
	if _, ok := c.find(name); !ok || c.base == "" {
		return "", false
	}
	return c.base + name, true
}

// fetch garante o arquivo na área pedida, movendo da outra ou baixando.
// "auto" não rebaixa o que já está offline.
func (c *Cache) Fetch(ctx context.Context, area, name string, get func(context.Context, string) error) error {
	c.mu.Lock()
	defer c.mu.Unlock()
	if current, ok := c.find(name); ok {
		if area == Auto || current == c.path(area, name) {
			return nil
		}
		return os.Rename(current, c.path(area, name))
	}
	return get(ctx, c.path(area, name))
}

// release tira do offline: capa volta para o automático, faixa inteira é apagada.
func (c *Cache) Release(name string) error {
	c.mu.Lock()
	defer c.mu.Unlock()
	if strings.HasSuffix(name, ".jpg") {
		return os.Rename(c.path(Offline, name), c.path(Auto, name))
	}
	return os.Remove(c.path(Offline, name))
}

// touch marca como usado agora, para o LRU.
func (c *Cache) Touch(id string) {
	now := time.Now()
	for _, name := range []string{id + ".head", id + ".jpg"} {
		if p, ok := c.find(name); ok {
			_ = os.Chtimes(p, now, now)
		}
	}
}

// RemoveCover descarta a capa antiga; a nova vem do S3.
func (c *Cache) RemoveCover(id string) {
	for _, area := range []string{Auto, Offline} {
		_ = os.Remove(c.path(area, id+".jpg"))
	}
}

func (c *Cache) Remove(id string) {
	for _, area := range []string{Auto, Offline} {
		for ext := range library.AudioTypes {
			_ = os.Remove(c.path(area, id+"."+ext))
		}
		_ = os.Remove(c.path(area, id+".jpg"))
		_ = os.Remove(c.path(area, id+".head"))
	}
}

// File é um item de uma área do cache.
type File struct {
	Name string
	Size int64
	Used time.Time
}

func (c *Cache) List(area string) []File {
	entries, _ := os.ReadDir(filepath.Join(c.dir, area))
	out := []File{}
	for _, e := range entries {
		if info, err := e.Info(); err == nil && fileRe.MatchString(e.Name()) {
			out = append(out, File{e.Name(), info.Size(), info.ModTime()})
		}
	}
	return out
}

// evict apaga o que venceu e, passando do limite, os usados há mais tempo.
// Arquivo aberto pelo player falha ao apagar no Windows e sai na próxima.
func (c *Cache) Evict(limit int64, maxAge time.Duration, now time.Time) {
	files := c.List(Auto)
	slices.SortFunc(files, func(a, b File) int { return cmp.Compare(b.Used.UnixNano(), a.Used.UnixNano()) })
	var total int64
	for _, f := range files {
		total += f.Size
		if total > limit || now.Sub(f.Used) > maxAge {
			_ = os.Remove(c.path(Auto, f.Name))
		}
	}
}

// Limit é o teto do cache automático, escolhido pelo usuário.
func (c *Cache) Limit() int64 {
	limit := int64(defaultLimit)
	_ = c.readJSON("limit.json", &limit) // ausente = padrão
	return limit
}

func (c *Cache) SetLimit(bytes int64) error {
	if bytes <= 0 {
		return errors.New("limite inválido")
	}
	return c.writeJSON("limit.json", bytes)
}

// Window é como a janela estava ao fechar.
type Window struct {
	Width     int  `json:"width"`
	Height    int  `json:"height"`
	Maximised bool `json:"maximised"`
}

// Window devolve maximizada quando ainda não há nada salvo.
func (c *Cache) Window() Window {
	w := Window{Width: 1180, Height: 760, Maximised: true}
	_ = c.readJSON("window.json", &w) // ausente = padrão
	return w
}

func (c *Cache) SaveWindow(w Window) error { return c.writeJSON("window.json", w) }

// Prefs são as escolhas da tela. Em arquivo porque o localStorage do webview demora a ir
// para o disco e se perde quando o app é encerrado à força.
func (c *Cache) Prefs() map[string]string {
	prefs := map[string]string{}
	_ = c.readJSON("prefs.json", &prefs) // ausente = nada escolhido ainda
	return prefs
}

func (c *Cache) SavePrefs(prefs map[string]string) error { return c.writeJSON("prefs.json", prefs) }

// Cópia local da biblioteca, para abrir sem o S3.
func (c *Cache) SaveLibrary(lib *library.Library) error { return c.writeJSON("library.json", lib) }

func (c *Cache) LoadLibrary() (*library.Library, error) {
	lib := &library.Library{}
	if err := c.readJSON("library.json", lib); err != nil {
		return nil, err
	}
	return lib.Clone(), nil
}

func (c *Cache) Pins() []string {
	ids := []string{}
	_ = c.readJSON("offline.json", &ids) // ausente = nada baixado
	return ids
}

func (c *Cache) SavePins(ids []string) error { return c.writeJSON("offline.json", ids) }

func (c *Cache) readJSON(name string, out any) error {
	raw, err := os.ReadFile(filepath.Join(c.dir, name))
	if err != nil {
		return err
	}
	return json.Unmarshal(raw, out)
}

// writeJSON grava por arquivo temporário: queda no meio não corrompe.
func (c *Cache) writeJSON(name string, value any) error {
	raw, err := json.Marshal(value)
	if err != nil {
		return err
	}
	f, err := os.CreateTemp(c.dir, name+".*")
	if err != nil {
		return err
	}
	_, err = f.Write(raw)
	if err := errors.Join(err, f.Close()); err != nil {
		return err
	}
	return os.Rename(f.Name(), filepath.Join(c.dir, name))
}

func exists(path string) bool {
	_, err := os.Stat(path)
	return err == nil
}
