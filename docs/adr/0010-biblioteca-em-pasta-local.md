# 0010: Biblioteca em pasta local, S3 opcional

**Status:** aceito. Muda o padrão definido nos ADRs 0002 e 0003.

## Contexto
Para rodar o app era preciso motor de containers, Alarik e um script de config. O uso real é um aparelho só, com o servidor preso em `127.0.0.1`: o S3 só pesava na instalação.

## Decisão
- Sem `%APPDATA%\\open-music\\config.json`, a biblioteca é a pasta `~/Music/open-music/.biblioteca`, com as mesmas chaves do bucket (`library.json`, `audio/`, `cover/`, `playlist/`).
- Com o arquivo, é o S3, como antes. Config que existe mas não abre é erro, nunca cai na pasta.
- `storage.Store` é a interface das duas. O webview lê a pasta pelo servidor local, que só aceita essas chaves.
- Em pasta não há cache do começo nem download offline: a tela esconde os dois.
- ffmpeg que faltar é baixado (gyan.dev) para `~/.yoinks/bin/ffmpeg`. Node continua requisito.
- Tag `v*` publica o `.exe` pelo GitHub Actions.

## Consequências
Trocar de pasta para S3, ou o contrário, não migra as músicas. O download do ffmpeg depende do HTTPS do gyan.dev, sem conferência de hash. O `.exe` não é assinado.
