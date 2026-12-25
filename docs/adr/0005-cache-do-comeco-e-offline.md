# 0005: Cache só do começo, offline por playlist

**Status:** aceito

## Contexto
Pedido: cache automático que se limpa sozinho, sem ocupar muito disco, e download de playlist para ouvir sem rede. O usuário esclareceu que o cache não precisa da música inteira.

## Decisão
- Um servidor HTTP em `127.0.0.1` (porta aleatória, token no caminho) entrega o áudio. Faixa offline sai do arquivo. As outras saem com o começo do disco e o resto do S3, com `Range`. Para não puxar a faixa toda de uma vez, o que vem do S3 passa em ritmo: 2 MB de rajada e depois 64 KB/s (4x o tempo real, folga para 2x).
- **auto:** primeiro 1 MB de cada faixa tocada e a capa. Limite de 200 MB, sai o que não toca há 30 dias ou o mais antigo.
- **offline:** faixas inteiras das playlists marcadas, sincronizadas quando a playlist muda. Sem limite.
- Cópia local do `library.json`: sem S3 o app abre só para leitura.
- A lista de playlists offline é por aparelho, não vai para o S3.

## Consequências
- Sem rede só toca o que foi baixado. O começo em cache não basta.
- Depende de o m4a ter o índice (`moov`) no início, o que o yt-dlp com ffmpeg já gera.
