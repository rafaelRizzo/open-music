// Salvar em pasta: cópias com nome legível, uma subpasta por playlist, para pendrive e som de carro.
package app

import (
	"context"
	"errors"
	"fmt"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	goruntime "runtime"
	"sync"

	"github.com/wailsapp/wails/v2/pkg/runtime"

	"open-music/internal/library"
	"open-music/internal/storage"
	"open-music/internal/ytdlp"
)

const looseFolder = "Sem playlist"

type ExportResult struct {
	Dir     string `json:"dir"`
	Saved   int    `json:"saved"`
	Kept    int    `json:"kept"` // já estavam na pasta
	Warning string `json:"warning"`
}

type exportJob struct {
	track  library.Track
	folder string
}

// ChooseFolder devolve vazio quando o usuário desiste.
func (a *App) ChooseFolder(current string) (string, error) {
	if info, err := os.Stat(current); err != nil || !info.IsDir() {
		current = "" // pendrive removido: o diálogo falha com pasta que não existe
	}
	return runtime.OpenDirectoryDialog(a.ctx, runtime.OpenDialogOptions{
		Title:            "Onde salvar as músicas",
		DefaultDirectory: current,
	})
}

// DefaultFolder é o destino enquanto o usuário não escolhe outro.
func (a *App) DefaultFolder() (string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, "Music", "open-music"), nil
}

// ensureDefault cria a pasta padrão; outra que suma (pendrive) não é recriada.
func (a *App) ensureDefault(dir string) {
	if def, err := a.DefaultFolder(); err == nil && dir == def {
		_ = os.MkdirAll(def, 0o755) // falha aparece no Stat de quem chamou
	}
}

func (a *App) OpenFolder(dir string) error {
	a.ensureDefault(dir)
	// só pasta: explorer e open com um arquivo o executariam
	if info, err := os.Stat(dir); err != nil || !info.IsDir() {
		return errors.New("a pasta não foi encontrada")
	}
	dir = filepath.Clean(dir)
	if goruntime.GOOS == "darwin" {
		// "-a Finder": um .app é pasta, e o open puro o executaria
		return exec.Command("open", "-a", "Finder", dir).Start()
	}
	return exec.Command("explorer", dir).Start()
}

// exportJobs: playlistID vazio leva todas as playlists e o que sobrar.
func (a *App) exportJobs(playlistID string) ([]exportJob, storage.Store, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if err := a.ensure(); err != nil {
		return nil, nil, err
	}
	jobs, listed, byID := []exportJob{}, map[string]bool{}, a.lib.Index()
	for _, p := range a.lib.Playlists {
		if playlistID != "" && p.ID != playlistID {
			continue
		}
		for _, id := range p.TrackIDs {
			if t := byID[id]; t != nil {
				jobs, listed[id] = append(jobs, exportJob{*t, library.FileName(p.Name)}), true
			}
		}
	}
	if playlistID == "" {
		for _, t := range a.lib.Tracks {
			if !listed[t.ID] {
				jobs = append(jobs, exportJob{t, looseFolder})
			}
		}
	}
	return jobs, a.store, nil
}

func (a *App) Export(dir, playlistID string, mp3 bool) (ExportResult, error) {
	res := ExportResult{Dir: dir}
	a.ensureDefault(dir)
	if info, err := os.Stat(dir); err != nil || !info.IsDir() {
		return res, errors.New("a pasta não foi encontrada.\nEscolha outra em Trocar.")
	}
	if !a.exportMu.TryLock() {
		return res, errors.New("já existe uma exportação em andamento")
	}
	defer a.exportMu.Unlock()

	jobs, store, err := a.exportJobs(playlistID)
	if err != nil {
		return res, err
	}
	if playlistID != "" && len(jobs) > 0 {
		res.Dir = filepath.Join(dir, jobs[0].folder)
	}
	ctx, cancel := context.WithCancel(a.ctx)
	defer cancel()
	a.statusMu.Lock()
	a.cancelExport = cancel
	a.statusMu.Unlock()
	// sem isto o app se acharia ocupado para sempre depois da primeira cópia
	defer func() {
		a.statusMu.Lock()
		a.cancelExport = nil
		a.statusMu.Unlock()
	}()

	// converter pesa na CPU e vale em paralelo; só copiar não, e em série mantém a ordem no pendrive
	workers := 1
	if mp3 {
		workers = min(4, goruntime.NumCPU())
	}
	slots := make(chan struct{}, workers)
	var wg sync.WaitGroup
	var mu sync.Mutex
	used, failed := map[string]bool{}, 0
	var first error
	for i, job := range jobs {
		if !acquire(ctx, slots) {
			break
		}
		runtime.EventsEmit(a.ctx, "export:progress", i+1, len(jobs))
		t := job.track
		ext := t.Ext()
		if mp3 {
			ext = "mp3"
		}
		name := t.Title
		if t.Artist != "" {
			name = t.Artist + " - " + t.Title
		}
		path := filepath.Join(dir, job.folder, library.FileName(name)+"."+ext)
		// duas músicas com o mesmo nome na mesma pasta
		if used[path] {
			path = filepath.Join(dir, job.folder, library.FileName(name)+" ("+t.ID[:min(4, len(t.ID))]+")."+ext)
		}
		used[path] = true
		if _, err := os.Stat(path); err == nil {
			res.Kept++
			<-slots
			continue
		}
		wg.Go(func() {
			defer func() { <-slots }()
			err := a.exportOne(ctx, store, t, path)
			mu.Lock()
			defer mu.Unlock()
			switch {
			case ctx.Err() != nil:
			case err != nil:
				log.Printf("exportação: %q: %v", t.Title, err)
				failed++
				if first == nil {
					first = fmt.Errorf("%s: %w", t.Title, err)
				}
			default:
				res.Saved++
			}
		})
	}
	wg.Wait()
	if ctx.Err() != nil {
		return res, errors.New("exportação cancelada")
	}
	if failed > 0 {
		res.Warning = fmt.Sprintf("Não foram salvas: %d. Primeiro erro: %v", failed, first)
	}
	return res, nil
}

// exportOne grava num arquivo temporário: pendrive arrancado no meio não deixa música pela metade.
func (a *App) exportOne(ctx context.Context, store storage.Store, t library.Track, path string) error {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	src, ok := a.cache.Local(t.ID + "." + t.Ext())
	if !ok {
		tmp, err := os.MkdirTemp("", "open-music-export-*")
		if err != nil {
			return err
		}
		defer os.RemoveAll(tmp)
		src = filepath.Join(tmp, t.ID+"."+t.Ext())
		if err := store.Download(ctx, storage.AudioKey(t.ID, t.Ext()), src); err != nil {
			return err
		}
	}
	part := path[:len(path)-len(filepath.Ext(path))] + ".parcial" + filepath.Ext(path)
	defer os.Remove(part) // depois do rename não há o que apagar
	if err := ytdlp.Convert(ctx, src, part, t.Title, t.Artist, t.Album); err != nil {
		return err
	}
	return os.Rename(part, path)
}

func (a *App) CancelExport() {
	a.statusMu.Lock()
	defer a.statusMu.Unlock()
	if a.cancelExport != nil {
		a.cancelExport()
	}
}
