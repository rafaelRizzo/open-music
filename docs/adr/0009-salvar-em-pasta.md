# 0009: Salvar em pasta ou pendrive

**Status:** aceito

## Contexto
Ouvir fora do app, por exemplo no som do carro. O offline (ADR 0005) usa nomes por id e só o app entende.

## Decisão
- Uma subpasta por playlist. Faixa sem playlist vai para "Sem playlist".
- Nome "Artista - Título", seguro para Windows e FAT32, com tags gravadas pelo ffmpeg.
- MP3 (192 kbps) opcional. Sem ele, o áudio é só copiado.
- Arquivo que já existe é mantido. A gravação passa por um `.parcial` e só então é renomeada.
- Pasta padrão `~/Music/open-music`. Outra que suma não é recriada.

## Consequências
Exportar não sincroniza: o que saiu da playlist continua na pasta.
