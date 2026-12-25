# open-music: guia para agentes

Spotify local: yt-dlp baixa, uma pasta do PC (ou um S3, ADR 0010) guarda, app Go + Wails v2 toca. Termos em `CONTEXT.md`, decisões em `docs/adr/`, estado em `docs/PROGRESS.md`.

## Mapa

| Caminho | O que é |
|---|---|
| `main.go` | janela Wails e montagem |
| `internal/app` | métodos expostos ao frontend (bindings), importação, offline |
| `internal/library` | modelo e regras, sem I/O |
| `internal/storage` | biblioteca em pasta ou S3, e config |
| `internal/cache` | cache local e servidor de áudio em 127.0.0.1 |
| `internal/ytdlp` | instalar e rodar o yt-dlp |
| `internal/lyrics` | LRCLIB |
| `internal/tray` | ícone na bandeja (só Windows; no macOS ver ADR 0013) |
| `internal/update` | release nova no GitHub e download do instalador |
| `frontend/src/{routes,components,hooks,lib}` | React |
| `deploy/` | compose do Alarik e `.env` (fora do git) |

## Comandos

```sh
go vet ./... && go test ./...
OPEN_MUSIC_E2E=1 go test ./internal/app -v   # máquina limpa, isolado, baixa ~150 MB
cd frontend && bun run check && bun run typecheck && bun run test
wails generate module   # depois de mudar método ou tipo exposto
wails build -devtools   # build/bin/open-music.exe com inspetor (feche o app antes)
kiri compose -f deploy/docker-compose.yml up -d
```

Containers só com Kiri (`kiri`), não Docker Desktop.

## Regras

**Dados do usuário**
- Nunca testar contra o bucket `music` nem contra o `%APPDATA%`/`%LOCALAPPDATA%`/`%USERPROFILE%` reais (a biblioteca em pasta fica no perfil). Use outro bucket (`music-e2e`), defina `APPDATA`, `LOCALAPPDATA` e `USERPROFILE` para pastas temporárias e `OPEN_MUSIC_HIDDEN=1` (janela escondida). Uma janela de teste visível já fez o usuário perder uma importação.
- Falha ao ler a biblioteca nunca vira biblioteca vazia gravada no S3.

**Backend**
- Mutação passa por `App.mutate` (cópia, grava, adota).
- `internal/library` não faz I/O.

**Frontend** (padrão pessoal `frontend-standards`)
- Escolha do usuário que deve sobreviver ao app se grava com `savePref` (`lib/prefs.ts`), nunca direto no `localStorage`.
- TanStack Router e Query, um hook por assunto, shadcn `base-mira` neutral sobre Base UI, Motion, Biome, Bun.
- `components/ui` é do CLI do shadcn: não editar.
- Todo diálogo tem título e descrição.
- Área que rola usa o `ScrollArea` do shadcn (a letra é a exceção: rola sem barra). A barra só aparece com o mouse na área ou rolando (`index.css`).
- Botão só com ícone tem tooltip (`components/shared/tip`), com atraso de 100 ms.
- A janela vai até 900x560: conferir nesse tamanho, com a letra aberta e fechada.
- Campo de texto é sempre `components/shared/form/text-input` (sem autofill nem sugestões do Edge).
- Texto e imagens não são selecionáveis (app desktop).
- Ação sobre faixa ou playlist fica em `components/Menus`, usada pelo menu de três pontos e pelo botão direito. Não duplicar.
- Visual: minimalista, painéis em bento (`panel`), raio do tema (`--radius: 0.625rem`), ícones e loadings em SVG animado, respeitando `prefers-reduced-motion`.
- Texto de interface com mais de uma frase quebra a cada frase (`\n`; o `index.css` aplica `pre-line`). Nunca parágrafo corrido.
- Texto da interface em pt-BR, código em inglês, comentário em pt-BR só para o porquê.
- Sem travessão em texto ou código.
