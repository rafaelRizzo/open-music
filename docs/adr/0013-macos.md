# 0013: Suporte ao macOS

**Status:** aceito. Muda o ADR 0011 (bandeja) no macOS.

## Contexto
Pedido: o app rodar também no macOS. Quase todo o Go já era portável.

## Decisão
- Janela com os botões nativos (`TitleBarHidden`); a barra própria de botões é só do Windows.
- Sem bandeja no macOS: `energye/systray` troca o delegate do Wails e roda fora da thread principal. O botão vermelho esconde o app (`HideWindowOnClose`), o Dock reabre e o Cmd+Q sai.
- Menu de aplicativo, edição e janela: sem ele não há Cmd+C, Cmd+V nem Cmd+Q.
- ffmpeg e Node vêm do Homebrew; o app acrescenta as pastas dele ao PATH, que o Finder não passa.
- Release com `.app` universal em zip, assinatura ad-hoc (sem conta Apple).

## Consequências
- O Gatekeeper bloqueia na primeira abertura.
- Sem atualização pelo botão: o app só abre a página da versão.
- Instalar o ffmpeg sozinho ficou de fora: o pacote do yt-dlp só tem Windows e Linux.
