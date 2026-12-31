# Backlog: tocar no Amazon Echo

**Status:** resolvido por Bluetooth (2026-12-31): parear o Echo como caixa de som.
Sem API da Alexa, sem skill e sem LAN. O texto abaixo fica só como registro.

## Objetivo
Transmitir o áudio por Wi-Fi/LAN, com experiência parecida com o Spotify Connect.

```
┌──────────────────────────┐
│       Go + Wails         │
│  Player / Audio Engine   │
│  Device Discovery        │
│  Playback Controller     │
└────────────┬─────────────┘
             │ Wi-Fi / LAN
             ▼
       ┌─────────────┐
       │ Amazon Echo │
       └─────────────┘
```

## Restrição conhecida (confirmar na documentação da Amazon antes de desenhar)
O Echo não oferece protocolo aberto na LAN para um app de terceiros descobrir o aparelho e empurrar áudio. Ele também não é receptor de Chromecast, AirPlay ou DLNA. O "Device Discovery" do diagrama não tem, até onde se sabe, como ser feito direto.

## Caminhos a avaliar

| Caminho | Como funciona | Custo | Limite |
|---|---|---|---|
| A. Bluetooth | Pareia o PC com o Echo como caixa de som | Zero código. Dá para testar hoje | Alcance de Bluetooth, áudio sai do PC |
| B. Alexa Skill com `AudioPlayer` | "Alexa, pede ao open-music para tocar X". O Echo busca o áudio numa URL | Skill, backend e exposição do S3 | Exige HTTPS público com certificado válido: não é só LAN |
| C. APIs não oficiais da Alexa | Controle pela conta Amazon | Frágil | Pode quebrar ou violar os termos. Não recomendado |

## Próximos passos
- [ ] Testar A e ver se já resolve
- [ ] Se não: ler a documentação do `AudioPlayer` e do "Alexa Connect Kit / Cast to Alexa" e registrar um ADR
- [ ] Se for B: túnel HTTPS (`kiri share` é candidato), autenticação e URLs pré-assinadas de vida curta

## Pesquisa (2026-12-25)

Requisito do usuário: via LAN/rede. Bluetooth está descartado.

- Echo não tem receptor DLNA, AirPlay nem Cast para áudio. O controle sempre passa pela nuvem da Amazon (Skill).
- A [documentação do AudioPlayer](https://developer.amazon.com/en-US/docs/alexa/custom-skills/use-long-form-audio.html) exige HTTPS na porta 443, acessível pela internet, com certificado confiável.
- Não confirmado: nome de domínio apontando para IP da LAN, com certificado válido, manteria o áudio na rede. Testar antes de construir qualquer coisa.
- Echo com tela: há uma [proposta não testada](https://github.com/alams154/music-assistant-alexa-skill-prototype/issues/88) de manter o áudio na LAN.

Decisão (2026-12-25): o usuário vai tentar por Bluetooth (Echo Dot), sem código. O caminho por LAN fica em espera.
