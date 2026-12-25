# 0012: Atualizar pelo app

**Status:** aceito.

## Contexto
Pedido: saber que há versão nova e atualizar com um botão.

## Decisão
- A tag entra no executável no build da release (`-X main.version`).
- O app consulta `releases/latest` do GitHub ao abrir e pelo botão em Configurações.
- No clique: baixa o instalador, confere o SHA-256 da release, roda com `/S` e sai. O instalador espera o `.exe` soltar e reabre o app.
- O `.exe` solto (sem `uninstall.exe` ao lado) só abre a página da release.

## Consequências
Versões até `v0.1.4` não têm o botão: a primeira atualização é manual.
O SHA-256 vem do mesmo GitHub: protege contra download corrompido, não contra a conta invadida. Sem assinatura de código.
