# 0006: Raiz mínima e pacotes em `internal/`

**Status:** aceito

## Decisão
Na raiz fica só o que o Wails e o Go exigem (`main.go`, `go.mod`, `wails.json`) mais os documentos. O Go se divide em `internal/{app,library,storage,cache,ytdlp,lyrics}` e a infra vai para `deploy/`.

## Consequências
Os bindings ficam em `wailsjs/go/app/App`. `library` não importa ninguém do projeto, o que evita ciclo.
