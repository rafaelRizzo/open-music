# 0003: Metadados em `library.json` no próprio bucket

**Status:** aceito. Sem S3, o mesmo arquivo fica numa pasta (ADR 0010).

## Decisão
Sem banco. Um JSON no bucket guarda faixas e playlists. O bucket é a única fonte de verdade: copiar o bucket leva tudo.

## Regras
- Se a leitura falhar por qualquer motivo que não seja "não existe", o app não grava (não sobrescreve a biblioteca com vazio).
- Mutação é aplicada numa cópia e só vale depois do PUT dar certo.

## Limites
Um cliente por vez (a última escrita vence) e o arquivo inteiro é regravado a cada mudança. Bom até alguns milhares de faixas. Passando disso, trocar por SQLite.
