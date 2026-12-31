// Importação: baixa com o yt-dlp, sobe ao S3 e registra na biblioteca.
package app

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/url"
	"os"
	"slices"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/wailsapp/wails/v2/pkg/runtime"

	"open-music/internal/library"
	"open-music/internal/storage"
	"open-music/internal/ytdlp"
)

type ImportResult struct {
	Library library.Library `json:"library"`
	Added   int             `json:"added"`
	Warning string          `json:"warning"`
}

// a tela reconhece o começo da frase para parar a fila inteira (use-import.ts)
var errBlocked = errors.New("O YouTube bloqueou por um tempo.\nTente de novo em algumas horas.")

// Import aceita link de vídeo ou de playlist. wholeList vale para vídeo aberto dentro de uma lista.
func (a *App) Import(link string, wholeList bool, format, quality string) (ImportResult, error) {
	var res ImportResult
	link = strings.TrimSpace(link)
	if u, err := url.Parse(link); err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
		return res, errors.New("cole um link http(s) válido")
	}

	a.importMu.Lock()
	if a.cancelImport != nil {
		a.importMu.Unlock()
		return res, errors.New("já há uma importação em andamento")
	}
	ctx, cancel := context.WithCancel(a.ctx)
	a.cancelImport = cancel
	a.importMu.Unlock()
	defer func() {
		cancel()
		a.importMu.Lock()
		a.cancelImport = nil
		a.importMu.Unlock()
	}()

	// falha cedo se o S3 estiver fora, antes de baixar
	if _, err := a.Library(); err != nil {
		return res, err
	}
	dir, err := os.MkdirTemp("", "open-music-*")
	if err != nil {
		return res, err
	}
	defer os.RemoveAll(dir)

	progress := func(p ytdlp.Progress) { runtime.EventsEmit(a.ctx, "import:progress", p) }
	progress(ytdlp.Progress{Stage: "prepare"})
	bin, err := ytdlp.Ensure(ctx)
	if err != nil {
		return res, err
	}
	// um vídeo só não precisa de listagem: o endereço já diz qual é
	var urls []ytdlp.Entry
	var listErr error
	if video, ok := ytdlp.VideoURL(link); ok && !wholeList {
		urls = []ytdlp.Entry{{URL: video}}
	} else {
		urls, listErr = ytdlp.List(ctx, bin, link, wholeList)
	}
	if ctx.Err() != nil {
		return res, errors.New("importação cancelada")
	}
	if len(urls) == 0 {
		if ytdlp.Blocked(listErr) {
			return res, errBlocked
		}
		if listErr != nil {
			return res, listErr
		}
		return res, errors.New("nada foi baixado desse link")
	}
	lib, err := a.Library()
	if err != nil {
		return res, err
	}
	// o que já está na biblioteca nem é baixado
	added, failed, firstErr := a.importAll(ctx, bin, dir, ytdlp.Audio{Format: format, Quality: quality}, slices.DeleteFunc(urls, func(e ytdlp.Entry) bool { return lib.HasSource(e.URL) }), progress)
	res.Added = added
	if added > 0 {
		go a.syncOffline()
	}
	if ctx.Err() != nil {
		return res, errors.New("importação cancelada")
	}
	if errors.Is(firstErr, errBlocked) {
		if added == 0 {
			return res, errBlocked
		}
		res.Warning = errBlocked.Error()
	} else if failed > 0 {
		if added == 0 {
			return res, firstErr
		}
		res.Warning = fmt.Sprintf("Não baixaram: %d. Primeiro erro: %v", failed, firstErr)
	}
	res.Library, err = a.Library()
	return res, err
}

func (a *App) addTrack(ctx context.Context, infoPath, base, ext string, sent func(int)) (added bool, err error) {
	raw, err := os.ReadFile(infoPath)
	if err != nil {
		return false, err
	}
	var v ytdlp.Info
	if err := json.Unmarshal(raw, &v); err != nil {
		return false, err
	}
	// sem montar a biblioteca da tela: roda uma vez por faixa
	a.mu.Lock()
	err = a.load()
	known := err == nil && a.lib.HasSource(v.WebpageURL)
	store := a.store
	a.mu.Unlock()
	// já importada: mantém as edições do usuário
	if err != nil || known {
		return false, err
	}
	id := uuid.NewString()

	if err := store.Upload(ctx, storage.AudioKey(id, ext), base+"."+ext, library.AudioTypes[ext], sent); err != nil {
		return false, fmt.Errorf("upload: %w", err)
	}
	hasCover := false
	if _, err := os.Stat(base + ".jpg"); err == nil {
		if err := ytdlp.ShrinkCover(ctx, base+".jpg"); err != nil {
			log.Printf("capa mantida no tamanho original: %v", err)
		}
		if err := store.Upload(ctx, storage.CoverKey(id), base+".jpg", "image/jpeg", sent); err != nil {
			return false, fmt.Errorf("upload da capa: %w", err)
		}
		hasCover = true
	}
	title, artist, album := v.Meta()
	format := ext
	if format == "m4a" {
		format = ""
	}
	err = a.commit(func(l *library.Library) error {
		l.Tracks = append(l.Tracks, library.Track{
			ID: id, Title: title, Artist: artist, Album: album, Duration: v.Duration,
			Format: format, HasCover: hasCover, SourceURL: v.WebpageURL, AddedAt: time.Now().Unix(),
		})
		return nil
	})
	if err != nil {
		// com id novo a cada tentativa, o que subiu ficaria órfão
		if delErr := store.Delete(ctx, storage.AudioKey(id, ext), storage.CoverKey(id)); delErr != nil {
			log.Printf("sobra no bucket: %v", delErr)
		}
		return false, err
	}
	return true, nil
}
