# 0004: yt-dlp gerando m4a e letras da LRCLIB

**Status:** aceito. Formato, cliente e instalação do yt-dlp mudaram no ADR 0007.

## Decisão
- Motor de download: yt-dlp, a mesma abordagem do yoinks-web, portada para Go. Usa o do PATH ou baixa em `~/.yoinks/bin` (compartilhado com o yoinks).
- Formato m4a (AAC): o YouTube já entrega AAC, então é só remux, sem perda e mais rápido que converter para mp3.
- Capa: thumbnail do vídeo convertida para jpg.
- Letras: LRCLIB (grátis, sem chave), código reaproveitado do dynamic-lite.

## Consequências
Título, artista e álbum vêm do yt-dlp. Vídeos comuns do YouTube não têm álbum, então a tela permite editar.
