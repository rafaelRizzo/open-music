# 0008: Preferências em `prefs.json`

**Status:** aceito

## Contexto
O `localStorage` do webview demora a ir para o disco e se perde quando o app é encerrado à força.

## Decisão
O `localStorage` serve à leitura e `%LOCALAPPDATA%\open-music\prefs.json` guarda. A tela grava só com `savePref` (`lib/prefs.ts`). Ao abrir, o que está no disco vale mais.

## Consequências
Preferências são por aparelho e não vão para o S3. Gravar direto no `localStorage` perde a escolha.
