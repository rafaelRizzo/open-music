# open-music

[![Release](https://img.shields.io/github/v/release/rafaelRizzo/open-music)](https://github.com/rafaelRizzo/open-music/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/rafaelRizzo/open-music/total)](https://github.com/rafaelRizzo/open-music/releases)
[![Build](https://github.com/rafaelRizzo/open-music/actions/workflows/release.yml/badge.svg)](https://github.com/rafaelRizzo/open-music/actions/workflows/release.yml)
![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4)
![macOS](https://img.shields.io/badge/macOS-12%2B-000000?logo=apple)
![Go](https://img.shields.io/github/go-mod/go-version/rafaelRizzo/open-music)
![Wails](https://img.shields.io/badge/Wails-v2-DF0000)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)

Player desktop com a sua própria biblioteca: importa do YouTube com yt-dlp, guarda numa pasta do seu PC (ou num S3) e toca num app Go + Wails.

![Biblioteca](docs/screenshots/home.png)

| Playlist | Tela da música | Temas |
|---|---|---|
| ![Playlist](docs/screenshots/playlist.png) | ![Tela da música](docs/screenshots/now-playing.png) | ![Temas](docs/screenshots/themes.png) |

As telas usam uma biblioteca de demonstração, com nomes e capas inventados.

## Usar

### Windows

1. Instale o [Node](https://nodejs.org) (o yt-dlp usa para o YouTube).
2. Na aba Releases, baixe o `open-music-amd64-installer.exe`, que instala só para o seu usuário e cria os atalhos. Sem instalar, baixe o `open-music.exe` e abra. Instalado, o app avisa quando há versão nova e atualiza pelo botão.

Não precisa de servidor nem de container. Na primeira importação o app baixa o yt-dlp e, se não houver, o ffmpeg (cerca de 150 MB).
O `.exe` não é assinado: o Windows pode avisar na primeira vez ("Mais informações", depois "Executar assim mesmo").

### macOS

1. Instale o Node e o ffmpeg com o [Homebrew](https://brew.sh): `brew install node ffmpeg`.
2. Na aba Releases, baixe o `open-music-macos.dmg`, abra e arraste o `open-music.app` para Aplicativos.
3. O app não é assinado pela Apple. Antes de abrir pela primeira vez, rode no Terminal:

   ```sh
   xattr -dr com.apple.quarantine /Applications/open-music.app
   ```

   Sem Terminal: tente abrir e depois libere em Ajustes do Sistema, Privacidade e Segurança, "Abrir Mesmo Assim".

Fechar a janela deixa a música tocando, e o ícone no Dock a traz de volta. Para sair, Cmd+Q.
Os dados ficam em `~/Music/open-music`, `~/Library/Application Support/open-music` (config do S3), `~/Library/Caches/open-music` e `~/.yoinks/bin`.
Para atualizar, baixe o dmg novo e rode o comando de novo.

## Gerar a build

Precisa de Go 1.26+, Bun e [Wails v2](https://wails.io).

```powershell
go install github.com/wailsapp/wails/v2/cmd/wails@v2.17.3
wails build             # gera build/bin/open-music.exe (no macOS, open-music.app)
```

Uma tag `v*` enviada ao GitHub gera e publica o `.exe` e o `.app` sozinha (`.github/workflows/release.yml`).
Ao aceitar uma PR na `main`, `.github/workflows/tag.yml` cria a tag pelos commits (`feat` sobe o minor, `fix`, `perf` e `refactor` o patch, `!` ou `BREAKING CHANGE` o major) e dispara a release. Só `docs`, `chore` e `ci` não publicam.

### Opcional: biblioteca num S3

Para guardar num [Alarik](https://github.com/achtungsoftware/alarik) em vez da pasta, com Kiri (ou Docker, trocando `kiri` no script):

```powershell
./scripts/setup.ps1     # gera segredos, grava o config e sobe o Alarik
```

Console: http://localhost:3090 (usuário `admin`, senha em `deploy/.env`).
O config passa a valer no lugar da pasta. As músicas que já estavam na pasta não são copiadas.

## Recursos
- **Importar:** vídeo, playlist ou mix (até 50), vários links em fila, downloads em paralelo, em m4a ou mp3.
- **Biblioteca:** favoritas, álbuns, playlists (criar, renomear, reordenar, foto própria), seleção múltipla, edição de dados e capa, tabela ou grade.
- **Player:** fila, recentes, aleatório, repetir, velocidade de 1x a 2x, teclas de mídia, tela da música com vinil e letra sincronizada.
- **Fora do app:** playlist disponível offline e salvar em pasta ou pendrive.
- **Aparência:** 30 temas, barra lateral redimensionável, menus de botão direito, fechar para a bandeja.

## Onde ficam os dados

| O quê | Onde |
|---|---|
| Músicas, capas, biblioteca | `Músicas\open-music\.biblioteca` (com S3: volume `open-music_alarik-storage`) |
| Config do S3 (só se usar) | `%APPDATA%\open-music\config.json` |
| Preferências, cache e offline | `%LOCALAPPDATA%\open-music` |
| yt-dlp e ffmpeg baixados | `%USERPROFILE%\.yoinks\bin` |

Apagar a pasta da biblioteca apaga todas as músicas. Com S3, `kiri compose down -v` faz o mesmo.

## Documentação
[AGENTS.md](AGENTS.md) · [CONTEXT.md](CONTEXT.md) · [ADRs](docs/adr) · [Progresso](docs/PROGRESS.md) · [Backlog Alexa](docs/backlog-alexa.md)

## Aviso
Baixe apenas o que você tem direito de baixar. O Alarik escuta só em `127.0.0.1`: não exponha sem TLS e autenticação.
