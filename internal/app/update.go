package app

import (
	"context"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"time"

	"open-music/internal/update"
)

// UpdateStatus é a versão em uso comparada com a última publicada.
type UpdateStatus struct {
	Current    string `json:"current"`
	Latest     string `json:"latest"`
	Available  bool   `json:"available"`
	CanInstall bool   `json:"canInstall"` // o .exe solto só recebe o link
	Page       string `json:"page"`
}

// CheckUpdate consulta a última release.
func (a *App) CheckUpdate() (UpdateStatus, error) {
	ctx, cancel := context.WithTimeout(a.ctx, 15*time.Second)
	defer cancel()
	rel, err := update.Latest(ctx)
	if err != nil {
		return UpdateStatus{Current: a.Version}, err
	}
	return UpdateStatus{
		Current:    a.Version,
		Latest:     rel.Version,
		Available:  update.Newer(rel.Version, a.Version),
		CanInstall: installed(),
		Page:       rel.Page,
	}, nil
}

// InstallUpdate baixa o instalador, dispara em modo silencioso e sai; ele reabre o app.
func (a *App) InstallUpdate() error {
	if !installed() {
		return errors.New("esta cópia não foi instalada: baixe a versão nova na página da release")
	}
	if a.busy() {
		return errors.New("espere a importação ou a cópia terminar")
	}
	ctx, cancel := context.WithTimeout(a.ctx, 10*time.Minute)
	defer cancel()
	rel, err := update.Latest(ctx)
	if err != nil {
		return err
	}
	if !update.Newer(rel.Version, a.Version) {
		return errors.New("o app já está atualizado")
	}
	setup, err := update.Download(ctx, rel)
	if err != nil {
		return err
	}
	// uma importação pode ter começado durante o download
	if a.busy() {
		os.Remove(setup)
		return errors.New("espere a importação ou a cópia terminar")
	}
	if err := exec.Command(setup, "/S").Start(); err != nil {
		return err
	}
	a.Quit()
	return nil
}

func (a *App) busy() bool {
	a.importMu.Lock()
	importing := a.cancelImport != nil
	a.importMu.Unlock()
	a.statusMu.Lock()
	defer a.statusMu.Unlock()
	return importing || a.cancelExport != nil
}

// installed diz se o app roda da pasta do instalador, que deixa o desinstalador ao lado.
func installed() bool {
	exe, err := os.Executable()
	if err != nil {
		return false
	}
	_, err = os.Stat(filepath.Join(filepath.Dir(exe), "uninstall.exe"))
	return err == nil
}
