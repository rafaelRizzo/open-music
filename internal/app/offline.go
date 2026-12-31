// Cache automático ao tocar e playlists disponíveis offline.
package app

import (
	"context"
	"errors"
	"slices"
	"strings"
	"time"

	"github.com/wailsapp/wails/v2/pkg/runtime"

	"open-music/internal/cache"
	"open-music/internal/library"
	"open-music/internal/storage"
)

type CacheStatus struct {
	Local            bool     `json:"local"` // biblioteca em pasta: não há o que baixar
	OfflinePlaylists []string `json:"offlinePlaylists"`
	Cached           []string `json:"cached"` // faixas inteiras: tocam sem o S3
	AutoBytes        int64    `json:"autoBytes"`
	OfflineBytes     int64    `json:"offlineBytes"`
	LimitBytes       int64    `json:"limitBytes"`
	Done             int      `json:"done"` // progresso do download offline
	Total            int      `json:"total"`
	Error            string   `json:"error"`
}

func (a *App) cacheChanged() { runtime.EventsEmit(a.ctx, "cache:changed") }

func (a *App) cacheCover(ctx context.Context, store storage.Store, t library.Track, area string) error {
	if !t.HasCover {
		return nil
	}
	return a.cache.Fetch(ctx, area, t.ID+".jpg", func(ctx context.Context, dst string) error {
		return store.Download(ctx, storage.CoverKey(t.ID), dst)
	})
}

// cacheHead guarda capa e começo de uma faixa tocada.
func (a *App) cacheHead(ctx context.Context, store storage.Store, t library.Track) error {
	err := a.cache.Fetch(ctx, cache.Auto, t.ID+".head", func(ctx context.Context, dst string) error {
		return store.DownloadHead(ctx, storage.AudioKey(t.ID, t.Ext()), dst, cache.HeadBytes)
	})
	return errors.Join(err, a.cacheCover(ctx, store, t, cache.Auto))
}

// cacheFull baixa a faixa inteira para ouvir offline.
func (a *App) cacheFull(ctx context.Context, store storage.Store, t library.Track) error {
	err := a.cache.Fetch(ctx, cache.Offline, t.ID+"."+t.Ext(), func(ctx context.Context, dst string) error {
		return store.Download(ctx, storage.AudioKey(t.ID, t.Ext()), dst)
	})
	return errors.Join(err, a.cacheCover(ctx, store, t, cache.Offline))
}

// AudioURL aponta para o servidor local: arquivo offline, ou começo em disco + resto do S3.
func (a *App) AudioURL(id string) (string, error) {
	t, store, err := a.track(id)
	if err != nil {
		return "", err
	}
	name := t.ID + "." + t.Ext()
	if url, ok := a.cache.URL(name); ok {
		return url, nil
	}
	a.mu.Lock()
	err = a.load() // se estava sem conexão, tenta de novo
	stale := a.stale
	a.mu.Unlock()
	if err != nil {
		return "", err
	}
	if stale {
		return "", errors.New("sem conexão: essa música não está baixada")
	}
	if local, ok := store.(*storage.Local); ok {
		return local.URL(a.ctx, storage.AudioKey(t.ID, t.Ext()))
	}
	a.cache.Touch(t.ID)
	_, had := a.cache.Local(t.ID + ".head")
	go func() {
		// falha aqui não atrapalha: a faixa toca do S3
		if a.cacheHead(a.ctx, store, t) == nil {
			a.cache.Evict(a.cache.Limit(), cache.MaxAge, time.Now())
			if !had {
				a.cacheChanged()
			}
		}
	}()
	return a.cache.StreamURL(name), nil
}

// wanted são as faixas das playlists marcadas; também esquece playlists apagadas.
func (a *App) wanted() ([]library.Track, storage.Store, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if err := a.ensure(); err != nil {
		return nil, nil, err
	}
	a.pinsMu.Lock()
	defer a.pinsMu.Unlock()
	pins := a.cache.Pins()
	kept, seen, tracks := []string{}, map[string]bool{}, []library.Track{}
	byID := a.lib.Index()
	for _, p := range a.lib.Playlists {
		if !slices.Contains(pins, p.ID) {
			continue
		}
		kept = append(kept, p.ID)
		for _, id := range p.TrackIDs {
			if t := byID[id]; t != nil && !seen[id] {
				seen[id] = true
				tracks = append(tracks, *t)
			}
		}
	}
	return tracks, a.store, a.cache.SavePins(kept)
}

func (a *App) setSync(done, total int, message string) {
	a.statusMu.Lock()
	a.syncDone, a.syncTotal, a.syncError = done, total, message
	a.statusMu.Unlock()
	a.cacheChanged()
}

// syncOffline deixa a área offline igual ao que as playlists marcadas pedem.
func (a *App) syncOffline() {
	if storage.IsLocal() {
		return
	}
	a.syncMu.Lock()
	defer a.syncMu.Unlock()
	ctx, cancel := context.WithCancel(a.ctx)
	defer cancel()
	a.statusMu.Lock()
	a.syncCancel = cancel
	a.statusMu.Unlock()
	tracks, store, err := a.wanted()
	if err != nil {
		a.setSync(0, 0, err.Error())
		return
	}
	want := map[string]bool{}
	for _, t := range tracks {
		want[t.ID] = true
	}
	for _, f := range a.cache.List(cache.Offline) {
		id, _, _ := strings.Cut(f.Name, ".")
		if !want[id] {
			_ = a.cache.Release(f.Name)
		}
	}
	var failed error
	var shown time.Time
	for i, t := range tracks {
		// o que já está no disco passa depressa: sem isto seria um evento por faixa
		if time.Since(shown) > 500*time.Millisecond {
			a.setSync(i, len(tracks), "")
			shown = time.Now()
		}
		err := a.cacheFull(ctx, store, t)
		if ctx.Err() != nil {
			return // os pins mudaram: o próximo sync refaz
		}
		if err != nil {
			failed = err
		}
	}
	message := ""
	if failed != nil {
		message = "não deu para baixar tudo: " + failed.Error()
	}
	a.cache.Evict(a.cache.Limit(), cache.MaxAge, time.Now())
	a.setSync(len(tracks), len(tracks), message)
}

func (a *App) SetOffline(playlistID string, on bool) error {
	a.pinsMu.Lock()
	pins := slices.DeleteFunc(a.cache.Pins(), func(id string) bool { return id == playlistID })
	if on {
		pins = append(pins, playlistID)
	}
	err := a.cache.SavePins(pins)
	a.pinsMu.Unlock()
	if err != nil {
		return err
	}
	// interrompe o download em andamento, que pode ser o que o usuário está removendo
	a.statusMu.Lock()
	if a.syncCancel != nil {
		a.syncCancel()
	}
	a.statusMu.Unlock()
	go a.syncOffline()
	return nil
}

func (a *App) CacheStatus() CacheStatus {
	s := CacheStatus{Local: storage.IsLocal(), OfflinePlaylists: a.cache.Pins(), Cached: []string{}, LimitBytes: a.cache.Limit()}
	for _, area := range []string{cache.Auto, cache.Offline} {
		for _, f := range a.cache.List(area) {
			if area == cache.Auto {
				s.AutoBytes += f.Size
			} else {
				s.OfflineBytes += f.Size
			}
			id, ext, _ := strings.Cut(f.Name, ".")
			if _, ok := library.AudioTypes[ext]; ok {
				s.Cached = append(s.Cached, id)
			}
		}
	}
	a.statusMu.Lock()
	defer a.statusMu.Unlock()
	s.Done, s.Total, s.Error = a.syncDone, a.syncTotal, a.syncError
	return s
}

// SetCacheLimit já aplica o novo teto.
func (a *App) SetCacheLimit(bytes int64) error {
	if err := a.cache.SetLimit(bytes); err != nil {
		return err
	}
	a.cache.Evict(bytes, cache.MaxAge, time.Now())
	a.cacheChanged()
	return nil
}

// ClearCache apaga só o automático; o que foi baixado para offline fica.
func (a *App) ClearCache() {
	a.cache.Evict(0, 0, time.Now())
	a.cacheChanged()
}
