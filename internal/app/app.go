// Package app tem os métodos expostos ao frontend.
package app

import (
	"context"
	"errors"
	"fmt"
	"io"
	"log"
	"strings"
	"sync"
	"time"

	"open-music/internal/cache"
	"open-music/internal/library"
	"open-music/internal/lyrics"
	"open-music/internal/storage"
	"open-music/internal/ytdlp"
)

// New cria o app sobre o cache local já no ar.
func New(c *cache.Cache) *App { return &App{cache: c} }

// App é o que o frontend enxerga.
type App struct {
	Version string // tag da release; "dev" fora dela
	Quit    func() // sai de verdade, mesmo com "fechar para a bandeja"

	ctx   context.Context
	cache *cache.Cache

	writeMu sync.Mutex // uma gravação por vez, sem travar quem só lê

	mu    sync.Mutex // guarda store, lib e stale
	store storage.Store
	lib   *library.Library
	stale bool // lib veio da cópia local: o S3 está fora

	importMu     sync.Mutex
	cancelImport context.CancelFunc

	syncMu     sync.Mutex         // um sync offline por vez
	pinsMu     sync.Mutex         // guarda offline.json, sem esperar o download
	syncCancel context.CancelFunc // protegido por statusMu
	statusMu   sync.Mutex
	syncDone   int
	syncTotal  int
	syncError  string

	exportMu     sync.Mutex
	cancelExport context.CancelFunc // protegido por statusMu
}

// Startup é chamado pelo Wails com o contexto da janela.
func (a *App) Startup(ctx context.Context) {
	a.ctx = ctx
	ytdlp.UseFFmpeg()
	a.cache.SetRemote(func(ctx context.Context, id string) (io.ReadSeekCloser, error) {
		a.mu.Lock()
		store, stale := a.store, a.stale
		a.mu.Unlock()
		if store == nil || stale {
			return nil, errors.New("sem conexão")
		}
		t, _, err := a.track(id)
		if err != nil {
			return nil, err
		}
		return store.Open(ctx, storage.AudioKey(id, t.Ext()))
	})
	go func() {
		a.cache.Evict(a.cache.Limit(), cache.MaxAge, time.Now())
		a.syncOffline()
	}()
}

// load lê a biblioteca do S3 (de novo, se estava na cópia local).
// Sem S3 usa a cópia local, só para leitura. Chamar com a.mu travado.
func (a *App) load() error {
	if a.lib != nil && !a.stale {
		return nil
	}
	if a.store == nil {
		store, err := storage.New()
		if err != nil {
			return err
		}
		if local, ok := store.(*storage.Local); ok {
			a.cache.Mount(local.Dir)
			local.Link = a.cache.LibraryURL
		}
		a.store = store
	}
	lib, err := a.store.LoadLibrary(a.ctx)
	switch {
	case err == nil:
		a.lib, a.stale = lib, false
		a.backup(lib)
	case errors.Is(err, storage.ErrCorrupt):
		return err
	case a.lib == nil:
		local, localErr := a.cache.LoadLibrary()
		if localErr != nil {
			return err
		}
		a.lib, a.stale = local, true
	}
	return nil
}

// ensure só carrega se ainda não há nada: não insiste no S3 a cada leitura.
func (a *App) ensure() error {
	if a.lib != nil {
		return nil
	}
	return a.load()
}

func (a *App) backup(lib *library.Library) {
	if err := a.cache.SaveLibrary(lib); err != nil {
		log.Println("cópia local da biblioteca:", err)
	}
}

// mutate aplica fn e devolve a biblioteca como a tela a vê.
func (a *App) mutate(fn func(*library.Library) error) (library.Library, error) {
	if err := a.commit(fn); err != nil {
		return library.Library{}, err
	}
	a.mu.Lock()
	defer a.mu.Unlock()
	return a.view(), nil
}

// commit aplica fn numa cópia e só a adota depois que o S3 confirmar.
// a.mu fica livre durante a gravação: tocar e listar não esperam a rede. Chamar sem ele.
func (a *App) commit(fn func(*library.Library) error) error {
	a.writeMu.Lock()
	defer a.writeMu.Unlock()
	a.mu.Lock()
	err := a.load()
	lib, store, stale := a.lib, a.store, a.stale
	a.mu.Unlock()
	if err != nil {
		return err
	}
	if stale {
		return errors.New("sem conexão com o servidor. Não dá para salvar agora")
	}
	// carregada e com conexão, a.lib só é trocada aqui: ler sem a.mu é seguro
	next := lib.Clone()
	if err := fn(next); err != nil {
		return err
	}
	if err := store.SaveLibrary(a.ctx, next); err != nil {
		return err
	}
	a.mu.Lock()
	a.lib = next
	a.mu.Unlock()
	a.backup(next)
	return nil
}

// view é a biblioteca com as URLs de capa (cache local ou assinada). Chamar com a.mu travado.
func (a *App) view() library.Library {
	out := *a.lib.Clone()
	out.Offline = a.stale
	// na pasta não há cache de capa: perguntar a ele custaria dois stats por faixa
	_, local := a.store.(*storage.Local)
	for i := range out.Tracks {
		t := &out.Tracks[i]
		if !t.HasCover {
			continue
		}
		if !local {
			if url, ok := a.cache.URL(t.ID + ".jpg"); ok {
				t.CoverURL = url
				if t.Cover != 0 {
					t.CoverURL = fmt.Sprintf("%s?v=%d", url, t.Cover)
				}
				continue
			}
		}
		if !a.stale {
			t.CoverURL, _ = a.store.URL(a.ctx, storage.CoverKey(t.ID))
		}
	}
	for i := range out.Playlists {
		if p := &out.Playlists[i]; p.Cover != 0 && !a.stale {
			p.CoverURL, _ = a.store.URL(a.ctx, storage.PlaylistCoverKey(p.ID))
		}
	}
	return out
}

func (a *App) track(id string) (library.Track, storage.Store, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if err := a.ensure(); err != nil {
		return library.Track{}, nil, err
	}
	if t := a.lib.Find(id); t != nil {
		return *t, a.store, nil
	}
	return library.Track{}, nil, library.ErrNoTrack
}

func (a *App) Library() (library.Library, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if err := a.load(); err != nil {
		return library.Library{}, err
	}
	return a.view(), nil
}

func (a *App) ToggleFavorite(id string) (library.Library, error) {
	return a.mutate(func(l *library.Library) error { return l.ToggleFavorite(id) })
}

func (a *App) UpdateTrack(id, title, artist, album string) (library.Library, error) {
	return a.mutate(func(l *library.Library) error { return l.UpdateTrack(id, title, artist, album) })
}

func (a *App) SetFavorite(ids []string, on bool) (library.Library, error) {
	return a.mutate(func(l *library.Library) error { return l.SetFavorite(ids, on) })
}

// DeleteTracks apaga em lote, com uma só gravação da biblioteca.
func (a *App) DeleteTracks(ids []string) (library.Library, error) {
	// o nome do objeto depende do formato, que some junto com a faixa
	exts := map[string]string{}
	lib, err := a.mutate(func(l *library.Library) error {
		byID := l.Index()
		for _, id := range ids {
			if t := byID[id]; t != nil {
				exts[id] = t.Ext()
			}
		}
		return l.DeleteTrack(ids...)
	})
	if err != nil {
		return lib, err
	}
	a.mu.Lock()
	store := a.store
	a.mu.Unlock()
	// biblioteca primeiro: objeto órfão é inofensivo, referência quebrada não
	for _, id := range ids {
		a.cache.Remove(id)
	}
	// a tela não espera a rede; fechar o app no meio só deixa órfãos
	go func() {
		for _, id := range ids {
			if err := store.Delete(a.ctx, storage.AudioKey(id, exts[id]), storage.CoverKey(id)); err != nil {
				log.Printf("sobra no bucket: %v", err)
			}
		}
	}()
	a.cacheChanged()
	return lib, nil
}

func (a *App) CreatePlaylist(name string) (library.Library, error) {
	return a.mutate(func(l *library.Library) error { return l.CreatePlaylist(name) })
}

func (a *App) RenamePlaylist(id, name string) (library.Library, error) {
	return a.mutate(func(l *library.Library) error { return l.RenamePlaylist(id, name) })
}

func (a *App) DeletePlaylist(id string) (library.Library, error) {
	lib, err := a.mutate(func(l *library.Library) error { return l.DeletePlaylist(id) })
	if err == nil {
		a.deleteCoverObject(id)
		go a.syncOffline()
	}
	return lib, err
}

// SetPlaylistTracks cobre adicionar, remover e reordenar.
func (a *App) SetPlaylistTracks(id string, trackIDs []string) (library.Library, error) {
	lib, err := a.mutate(func(l *library.Library) error { return l.SetPlaylistTracks(id, trackIDs) })
	if err == nil {
		go a.syncOffline()
	}
	return lib, err
}

func (a *App) Lyrics(id string) (*lyrics.Lyrics, error) {
	t, _, err := a.track(id)
	if err != nil {
		return nil, err
	}
	return lyrics.For(strings.TrimSpace(t.Title), t.Artist, t.Album, t.Duration)
}

// Busy diz se há importação ou exportação em andamento. Função, e não método, para não ir ao frontend.
func Busy(a *App) bool { return a.busy() }

func (a *App) CancelImport() {
	a.importMu.Lock()
	defer a.importMu.Unlock()
	if a.cancelImport != nil {
		a.cancelImport()
	}
}
