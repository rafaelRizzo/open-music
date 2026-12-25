# 0011: Fechar para a bandeja

**Status:** aceito. Muda a ressalva sobre tray do ADR 0001.

## Contexto
Pedido: fechar a janela sem parar a música, com o botão direito no ícone para sair de fato. O Wails v2 não tem bandeja.

## Decisão
- `energye/systray` em `internal/tray`, numa thread própria.
- Opção em Configurações, desligada por padrão (`close-to-tray` no `prefs.json`).
- O ícone nasce no primeiro fechamento e fica até o app sair.
- Escondida ou minimizada, a tela recebe `data-tray` ou `data-minimised` no `<html>` e para de desenhar e animar (`lib/idle.ts`). O áudio segue.
- Uma instância só: abrir o atalho de novo mostra a janela. A janela escondida dos testes fica fora da trava.

## Consequências
Para rodar o instalador à mão é preciso sair pela bandeja (o botão de atualizar do ADR 0012 sai sozinho): o instalador não sobrescreve o `.exe` em uso. `wails dev` não abre junto com o app instalado.
