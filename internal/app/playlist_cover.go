// Imagens escolhidas pelo usuário: capa de faixa e foto de playlist.
package app

import (
	"errors"
	"os"
	"path/filepath"
	"time"

	"github.com/wailsapp/wails/v2/pkg/runtime"

	"open-music/internal/library"
	"open-music/internal/storage"
	"open-music/internal/ytdlp"
)

// pickImage abre o seletor de arquivos; "" = o usuário desistiu.
func (a *App) pickImage(title string) (string, error) {
	return runtime.OpenFileDialog(a.ctx, runtime.OpenDialogOptions{
		Title:   title,
		Filters: []runtime.FileFilter{{DisplayName: "Imagens", Pattern: "*.jpg;*.jpeg;*.png;*.webp"}},
	})
}

// ChooseTrackCover troca a capa de uma faixa; cancelar devolve a biblioteca como está.
func (a *App) ChooseTrackCover(id string) (library.Library, error) {
	path, err := a.pickImage("Escolher capa da música")
	if err != nil {
		return library.Library{}, err
	}
	if path == "" {
		return a.Library()
	}
	if err := a.uploadImage(storage.CoverKey(id), path); err != nil {
		return library.Library{}, err
	}
	a.cache.RemoveCover(id)
	lib, err := a.mutate(func(l *library.Library) error { return l.SetTrackCover(id, time.Now().Unix()) })
	if err == nil {
		go a.syncOffline()
	}
	return lib, err
}

// ChoosePlaylistCover abre o seletor de arquivos; cancelar devolve a biblioteca como está.
func (a *App) ChoosePlaylistCover(id string) (library.Library, error) {
	path, err := a.pickImage("Escolher foto da playlist")
	if err != nil {
		return library.Library{}, err
	}
	if path == "" {
		return a.Library()
	}
	return a.setPlaylistCover(id, path)
}

func (a *App) setPlaylistCover(id, path string) (library.Library, error) {
	if err := a.uploadImage(storage.PlaylistCoverKey(id), path); err != nil {
		return library.Library{}, err
	}
	return a.mutate(func(l *library.Library) error { return l.SetPlaylistCover(id, time.Now().Unix()) })
}

// uploadImage reduz a imagem numa cópia (o arquivo do usuário não é tocado) e envia.
func (a *App) uploadImage(key, path string) error {
	dir, err := os.MkdirTemp("", "open-music-*")
	if err != nil {
		return err
	}
	defer os.RemoveAll(dir)
	raw, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	small := filepath.Join(dir, "cover.jpg")
	if err := os.WriteFile(small, raw, 0o600); err != nil {
		return err
	}
	if err := ytdlp.ShrinkCover(a.ctx, small); err != nil {
		return errors.New("não foi possível ler essa imagem")
	}
	if _, err := a.Library(); err != nil {
		return err
	}
	a.mu.Lock()
	store := a.store
	a.mu.Unlock()
	return store.Upload(a.ctx, key, small, "image/jpeg", nil)
}

// RemovePlaylistCover volta para a capa da primeira faixa.
func (a *App) RemovePlaylistCover(id string) (library.Library, error) {
	lib, err := a.mutate(func(l *library.Library) error { return l.SetPlaylistCover(id, 0) })
	if err == nil {
		a.deleteCoverObject(id)
	}
	return lib, err
}

// sobra no bucket não quebra nada: só registra
func (a *App) deleteCoverObject(id string) {
	a.mu.Lock()
	store := a.store
	a.mu.Unlock()
	if err := store.Delete(a.ctx, storage.PlaylistCoverKey(id)); err != nil {
		runtime.LogWarning(a.ctx, err.Error())
	}
}
