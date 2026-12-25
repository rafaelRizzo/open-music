// open-music: player desktop com biblioteca no S3 (Alarik).
package main

import (
	"context"
	"embed"
	"log"
	"os"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
	"github.com/wailsapp/wails/v2/pkg/runtime"

	"open-music/internal/app"
	"open-music/internal/cache"
)

//go:embed all:frontend/dist
var assets embed.FS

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
	err = wails.Run(&options.App{
		Title:            "open-music",
		Width:            window.Width,
		Height:           window.Height,
		WindowStartState: state,
		MinWidth:         900,
		MinHeight:        560,
		Frameless:        true, // a barra de título é desenhada pelo frontend
		StartHidden:      hidden,
		// o frontend decide quando mostrar (Configurações); desligado aqui o ajuste não teria efeito
		EnableDefaultContextMenu: true,
		// abre sempre em 100%; a faixa do zoom é limitada no frontend (lib/zoom.ts)
		Windows:          &windows.Options{ZoomFactor: 1, IsZoomControlEnabled: true, DisablePinchZoom: true},
		AssetServer:      &assetserver.Options{Assets: assets},
		BackgroundColour: &options.RGBA{R: 10, G: 10, B: 10, A: 1},
		OnStartup:        api.Startup,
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
			return false // não impede o fechamento
		},
		Bind: []any{api},
	})
	if err != nil {
		log.Fatal(err)
	}
}
