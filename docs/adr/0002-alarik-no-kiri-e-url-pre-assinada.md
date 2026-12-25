# 0002: Alarik no Kiri

**Status:** aceito. S3 virou opcional no ADR 0010. A parte "áudio por URL pré-assinada" foi substituída pelo ADR 0005.

## Contexto
As músicas devem ser distribuídas por S3. O usuário pediu Alarik e Kiri (motor de containers já instalado).

## Decisão
- `deploy/docker-compose.yml` com Alarik e console. Portas 8090 (API) e 3090 (console), presas em `127.0.0.1`.
- Cliente S3: `minio-go`, funciona com qualquer S3.
- Capas fora do cache usam URL pré-assinada.

## Consequências
Para ouvir em outro aparelho é preciso expor o Alarik na rede e trocar o `endpoint` do config. Não fazer isso sem TLS e senhas fortes.
