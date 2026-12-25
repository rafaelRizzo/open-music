# 0011: Fechar para a bandeja

**Status:** aceito. Muda a ressalva sobre tray do ADR 0001.

## Contexto
Pedido: fechar a janela sem parar a música, com o botão direito no ícone para sair de fato. O Wails v2 não tem bandeja.

## Decisão
- `energye/systray` em `internal/tray`, numa thread própria.
- Opção em Configurações, desligada por padrão (`close-to-tray` no `prefs.json`).
- O ícone nasce no primeiro fechamento e fica até o app sair.
- Uma instância só: abrir o atalho de novo mostra a janela. A janela escondida dos testes fica fora da trava.

## Consequências
Para instalar uma versão nova é preciso sair pela bandeja: o instalador não sobrescreve o `.exe` em uso. `wails dev` não abre junto com o app instalado.
