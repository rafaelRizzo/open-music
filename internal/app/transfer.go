// Importação em paralelo: o que cada faixa está fazendo e o quanto trafega.
package app

import (
	"context"
	"errors"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"github.com/wailsapp/wails/v2/pkg/runtime"

	"open-music/internal/ytdlp"
)

const (
	// com mais downloads juntos o YouTube passa a limitar
	maxDownloads = 4
	// quem já baixou e ainda converte ou sobe não segura a vaga de download
	maxInFlight = 8
)

// transfer conta os bytes que entram do YouTube e saem para o S3.
type transfer struct{ down, sent atomic.Int64 }

func (t *transfer) upload(n int) { t.sent.Add(int64(n)) }

// trackStatus é a linha de uma faixa na tela.
type trackStatus struct {
	ID      int     `json:"id"`
	Title   string  `json:"title"`
	Stage   string  `json:"stage"` // fetch | download | convert | upload | done
	Percent float64 `json:"percent"`
}

// watch envia as velocidades a cada segundo até a importação acabar.
func (t *transfer) watch(ctx, app context.Context) {
	tick := time.NewTicker(time.Second)
	defer tick.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-tick.C:
		}
		runtime.EventsEmit(app, "import:speed", map[string]int64{"down": t.down.Swap(0), "up": t.sent.Swap(0)})
	}
}

// importAll baixa, converte e envia cada faixa por conta própria: ela aparece na biblioteca assim que fica pronta.
func (a *App) importAll(ctx context.Context, bin, dir string, audio ytdlp.Audio, urls []ytdlp.Entry, progress func(ytdlp.Progress)) (added, failed int, first error) {
	meter := &transfer{}
	watching, stop := context.WithCancel(ctx)
	defer stop()
	go meter.watch(watching, a.ctx)

	// uma faixa só mostra etapa e porcentagem; várias mostram quantas terminaram
	single := len(urls) == 1
	downloads := make(chan struct{}, maxDownloads)
	inFlight := make(chan struct{}, maxInFlight)
	var wg sync.WaitGroup
	var blocked atomic.Bool // o YouTube recusou: não começa mais nenhuma; as em andamento terminam
	var mu sync.Mutex
	finished := 0
	if !single {
		progress(ytdlp.Progress{Stage: "batch", Total: len(urls)})
	}
	for i, entry := range urls {
		if !acquire(ctx, inFlight) || !acquire(ctx, downloads) || blocked.Load() {
			break
		}
		release := sync.OnceFunc(func() { <-downloads })
		wg.Go(func() {
			defer func() { <-inFlight }()
			defer release()
			title := entry.Title // vazio quando não houve listagem: chega com o download
			status := func(stage string, percent float64) {
				runtime.EventsEmit(a.ctx, "import:track", trackStatus{i, title, stage, percent})
			}
			status("fetch", 0)
			last := 0.0
			ok, err := a.importOne(ctx, bin, entry.URL, filepath.Join(dir, strconv.Itoa(i)), audio, meter, func(p ytdlp.Progress) {
				// bytes somados dão a média do último segundo, mesmo em download que dura menos que isso
				if p.Stage == "download" && p.Bytes > last {
					meter.down.Add(int64(p.Bytes - last))
					last = p.Bytes
				}
				if p.Stage == "convert" {
					release()
				}
				if p.Title != "" {
					title = p.Title
				}
				status(p.Stage, p.Percent)
				if single {
					progress(p)
				}
			})
			if ytdlp.Blocked(err) {
				blocked.Store(true)
			}
			end := "done"
			if err != nil {
				end = "failed"
			}
			status(end, 100)
			if err != nil && ctx.Err() == nil {
				log.Printf("importação: %q (%s): %v", title, entry.URL, err)
				if title != "" {
					err = fmt.Errorf("%s: %w", title, err)
				}
			}
			mu.Lock()
			defer mu.Unlock()
			finished++
			if ok {
				added++
			}
			if err != nil {
				failed++
				if first == nil {
					first = err
				}
			}
			if !single {
				progress(ytdlp.Progress{Stage: "batch", Item: finished, Total: len(urls)})
			}
		})
	}
	wg.Wait()
	if blocked.Load() {
		first = errBlocked
	}
	return added, failed, first
}

// acquire espera uma vaga; false se a importação foi cancelada.
func acquire(ctx context.Context, slots chan struct{}) bool {
	select {
	case slots <- struct{}{}:
		return ctx.Err() == nil
	case <-ctx.Done():
		return false
	}
}

func (a *App) importOne(ctx context.Context, bin, url, dir string, audio ytdlp.Audio, meter *transfer, report func(ytdlp.Progress)) (bool, error) {
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return false, err
	}
	defer os.RemoveAll(dir)
	dlErr := ytdlp.Download(ctx, bin, url, dir, false, audio, report)
	infos, err := filepath.Glob(filepath.Join(dir, "*.info.json"))
	if err != nil {
		return false, err
	}
	for _, path := range infos {
		base := strings.TrimSuffix(path, ".info.json")
		if _, err := os.Stat(base + "." + audio.Ext()); err != nil {
			continue
		}
		report(ytdlp.Progress{Stage: "upload", Percent: 100, Item: 1, Total: 1})
		return a.addTrack(ctx, path, base, audio.Ext(), meter.upload)
	}
	if dlErr == nil {
		dlErr = errors.New("nada foi baixado desse link")
	}
	return false, dlErr
}
