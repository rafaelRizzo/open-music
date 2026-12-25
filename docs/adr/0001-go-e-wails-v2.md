# 0001: Go + Wails v2 com React

**Status:** aceito

## Contexto
Pedido: interface desktop com Go + Wails. A CLI instalada é a v2.17. O dynamic-lite usa v3.

## Decisão
- Wails v2, sem instalar nada novo. Janela sem moldura, com barra de título própria.
- Frontend no padrão pessoal: React 19, Vite, TanStack Router e Query, shadcn `base-mira` neutral, Motion, Tailwind v4, Biome.
- Router em hash: o webview não tem servidor para resolver rotas. Sem axios: a comunicação é por bindings.

## Consequências
Recursos da v3 (várias janelas, tray) ficam de fora. A bandeja veio depois, por biblioteca (ADR 0011).
