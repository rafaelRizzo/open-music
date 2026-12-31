// open-music: player desktop com biblioteca no S3 (Alarik).
package main

import (
	"context"
	"embed"
	"log"
	"os"
	goruntime "runtime"
	"sync/atomic"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/menu"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/mac"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
	"github.com/wailsapp/wails/v2/pkg/runtime"

	"open-music/internal/app"
	"open-music/internal/cache"
	"open-music/internal/tray"
)

//go:embed all:frontend/dist
var assets embed.FS

//go:embed build/windows/icon.ico
var icon []byte

// preenchida no build da release com -ldflags
var version = "dev"

func main() {
	local, err := cache.New()
	if err != nil {
		log.Fatal(err)
	}
	if err := local.Serve(); err != nil {
		log.Fatal(err)
	}
	api := app.New(local)
	window := local.Window()
	// usado pelos testes automatizados, para não abrir janela na tela do usuário
	hidden := os.Getenv("OPEN_MUSIC_HIDDEN") == "1"
	state := options.Normal
	if window.Maximised && !hidden { // maximizar mostraria a janela
		state = options.Maximised
	}
	var ui context.Context // da janela; só existe depois do OnStartup
	var quitting atomic.Bool
	open := func() {
		if runtime.WindowIsMinimised(ui) {
			runtime.WindowUnminimise(ui)
		}
		runtime.WindowShow(ui)
		runtime.EventsEmit(ui, "window:tray", false)
	}
	quit := func() {
		quitting.Store(true)
		runtime.Quit(ui)
	}
	api.Version, api.Quit = version, quit
	// com o app na bandeja, abrir o atalho de novo só mostra a janela: duas cópias
	// gravariam na mesma biblioteca. Os testes escondidos rodam ao lado do app do usuário.
	var lock *options.SingleInstanceLock
	if !hidden {
		lock = &options.SingleInstanceLock{
			UniqueId:               "open-music",
			OnSecondInstanceLaunch: func(options.SecondInstanceData) { open() },
		}
	}
	isMac := goruntime.GOOS == "darwin"
	var appMenu *menu.Menu // no Windows um menu viraria barra na janela
	if isMac {
		// sem o menu de edição o macOS não entrega Cmd+C, Cmd+V nem Cmd+Q
		appMenu = menu.NewMenuFromItems(menu.AppMenu(), menu.EditMenu(), menu.WindowMenu())
	}
	err = wails.Run(&options.App{
		SingleInstanceLock: lock,
		Title:              "open-music",
		Width:              window.Width,
		Height:             window.Height,
		WindowStartState:   state,
		MinWidth:           900,
		MinHeight:          560,
		// no Windows a barra de título é desenhada pelo frontend; no macOS ficam os botões nativos
		Frameless: !isMac,
		Mac:       &mac.Options{TitleBar: mac.TitleBarHidden()},
		Menu:      appMenu,
		// no macOS o botão vermelho só esconde o app (o Dock reabre) e o Cmd+Q sai
		HideWindowOnClose: isMac,
		StartHidden:       hidden,
		// o frontend decide quando mostrar (Configurações); desligado aqui o ajuste não teria efeito
		EnableDefaultContextMenu: true,
		// abre sempre em 100%; a faixa do zoom é limitada no frontend (lib/zoom.ts)
		Windows:          &windows.Options{ZoomFactor: 1, IsZoomControlEnabled: true, DisablePinchZoom: true},
		AssetServer:      &assetserver.Options{Assets: assets},
		BackgroundColour: &options.RGBA{R: 10, G: 10, B: 10, A: 1},
		OnStartup: func(ctx context.Context) {
			ui = ctx
			api.Startup(ctx)
		},
		OnShutdown: func(context.Context) { tray.Remove() },
		OnBeforeClose: func(ctx context.Context) bool {
			if !runtime.WindowIsMinimised(ctx) {
				// maximizada, o tamanho atual é o da tela: mantém o último tamanho solto
				if window.Maximised = runtime.WindowIsMaximised(ctx); !window.Maximised {
					window.Width, window.Height = runtime.WindowGetSize(ctx)
				}
				if err := local.SaveWindow(window); err != nil {
					log.Print(err)
				}
			}
			if isMac || quitting.Load() || local.Prefs()["close-to-tray"] == "false" {
				if !app.Busy(api) {
					return false // não impede o fechamento
				}
				no := "No" // o Windows usa os botões dele e responde Yes ou No
				if isMac {
					no = "Continuar"
				}
				answer, err := runtime.MessageDialog(ctx, runtime.MessageDialogOptions{
					Type:          runtime.QuestionDialog,
					Title:         "Sair agora?",
					Message:       "Há uma importação ou exportação em andamento.\nSair cancela o que falta.",
					Buttons:       []string{"Sair", "Continuar"},
					DefaultButton: no,
				})
				if err != nil || answer == "Yes" || answer == "Sair" {
					return false
				}
				quitting.Store(false)
				return true
			}
			tray.Show(icon, open, quit)
			runtime.WindowHide(ctx)
			// o webview continua "visível" escondido: o frontend precisa parar de desenhar
			runtime.EventsEmit(ctx, "window:tray", true)
			return true
		},
		Bind: []any{api},
	})
	if err != nil {
		log.Fatal(err)
	}
}
