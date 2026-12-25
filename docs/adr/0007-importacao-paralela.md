# 0007: Importação paralela, cliente rápido e yt-dlp em pasta

**Status:** aceito. Complementa o ADR 0004.

## Contexto
Importar uma faixa por vez era lento. Cada chamada do `yt-dlp.exe` único se descompacta (1,4 s a mais) e os clientes padrão do YouTube esperam 5 s.

## Decisão
- Até 4 downloads juntos e 8 faixas em andamento. Quem já converte ou sobe libera a vaga de download. Cada faixa entra na biblioteca assim que fica pronta.
- Link de um vídeo não é listado antes de baixar.
- Cliente `visionos` primeiro. Se falhar, repete com o padrão do yt-dlp.
- No Windows, versão em pasta do yt-dlp (`~/.yoinks/bin/yt-dlp-win`), a não ser que haja um no PATH.
- YouTube bloqueando (429, "not a bot"): não começa mais nenhuma e não repete.
- m4a continua o padrão. mp3 (320, 192 ou 128) é opção nas Configurações e reconverte.
- Faixas novas com id UUID.

## Consequências
Mais de 4 downloads juntos faz o YouTube limitar, por isso o teto é fixo. O cliente `visionos` depende do YouTube e pode deixar de servir: o retorno ao padrão cobre.
