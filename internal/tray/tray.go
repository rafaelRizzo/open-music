//go:build !darwin

// Package tray é o ícone na bandeja do Windows.
package tray

import (
	"runtime"
	"sync"
	"sync/atomic"

	"github.com/energye/systray"
)

var (
	once  sync.Once
	shown atomic.Bool
)

// Show cria o ícone na primeira vez; depois ele fica até o app sair.
func Show(icon []byte, open, quit func()) {
	once.Do(func() {
		shown.Store(true)
		go func() {
			runtime.LockOSThread() // as mensagens do ícone chegam na thread que o criou
			systray.Run(func() {
				systray.SetIcon(icon)
				systray.SetTooltip("open-music")
				// fora da thread do ícone: fechar a partir dela travaria as duas
				systray.SetOnClick(func(systray.IMenu) { go open() })
				systray.SetOnRClick(func(menu systray.IMenu) { _ = menu.ShowMenu() })
				systray.AddMenuItem("Abrir", "").Click(func() { go open() })
				systray.AddMenuItem("Sair", "").Click(func() { go quit() })
			}, nil)
		}()
	})
}

// Remove tira o ícone, que senão sobra na bandeja até o mouse passar por cima.
func Remove() {
	if shown.Load() {
		systray.Quit()
	}
}
