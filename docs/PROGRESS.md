# Progresso

Atualizar a cada etapa. É o ponto de retomada.

## Feito
- [x] Alarik no Kiri, `scripts/setup.ps1`
- [x] Backend: importar (vídeo e playlist), biblioteca, favoritas, playlists, letra
- [x] Player: pausar, anterior, próxima, aleatório, 1x a 2x, seek, volume, teclas de mídia, tocar a seguir
- [x] UI: barra de título própria, bento, ícone, toast, menus de três pontos e botão direito
- [x] Cache do começo, offline por playlist, modo sem conexão
- [x] Tela de configurações (limite e limpeza do cache, downloads)
- [x] Animação de abertura
- [x] Abre maximizado e lembra o tamanho da janela
- [x] Tema claro e escuro, painel de letra novo
- [x] Título central com a faixa atual; arrastar a janela maximizada (conferir à mão)
- [x] Ajuste de sincronia da letra por faixa
- [x] Diálogos com descrição, layout até 900x560, duplo clique na faixa e clique na capa
- [x] Fila de importação (vários links); letra fecha ao pausar
- [x] Pacotes em `internal/`, ADRs, AGENTS.md
- [x] Testado em navegador (Edge), janela escondida e dados isolados: importar, tocar, velocidade, playlists, favoritar, renomear, offline, sem conexão, editar, letra, álbum, apagar

- [x] Letra: acentos e títulos com enfeite; capas em 512 px; vinil contínuo; lista de temas

- [x] Tooltips, lista de 100 em 100, foto de playlist

- [x] Barra lateral redimensionável

- [x] Cabeçalho das colunas; capas sem faixas pretas (originais em Documents)

- [x] Data de adição e ordenação por coluna

- [x] Barra de progresso sem bolinha, com área de arrasto maior

- [x] Volume, velocidade, aleatório, fila, faixa e posição salvos entre aberturas

- [x] Progresso suave; volume em balão

- [x] 30 temas (com OLED, preto puro) em 3 grupos, com miniatura; alguns mudam a forma

- [x] ScrollArea em toda área que rola; temas em 2+ colunas

- [x] Barra lateral recolhe para só ícones ao arrastar até o fim

- [x] Faixas em tabela ou lado a lado

- [x] Letra acompanha a linha atual; tela de erro própria

- [x] Menu do navegador removido (só campos de texto); inspetor no .exe exige `wails build -devtools`
- [x] Áudio baixa em ritmo (2 MB e depois 64 KB/s); ids UUID nas faixas novas

- [x] Seleção múltipla (Ctrl/Shift+clique, Ctrl+A, Esc, Delete), atalhos no hover, animação na troca tabela/grade

- [x] Link de mix ou playlist pergunta: só a música ou a lista (mix limitado a 50)

- [x] Importação em paralelo (4 downloads), faixa aparece ao terminar, velocidade na tela; cancelar mata os processos filhos; cada faixa em andamento aparece com sua etapa

- [x] Trocar a capa de uma faixa; letra fecha sem animação (encolher o painel deixava resto na tela em janela estreita)

- [x] Formato de download em Configurações; falha de importação fica na tela com Tentar de novo; textos revisados ("música" na interface)

- [x] Escolhas gravadas em `prefs.json` (visão, ordem, volume, velocidade, fila, tema, tela aberta, letra aberta)
- [x] Repetir lista ou música; velocidade foi para a direita do player

- [x] Salvar em pasta/pendrive: subpasta por playlist, nomes legíveis, tags, MP3 opcional (`internal/app/export.go`)

- [x] Fila: painel à direita (tocando agora e a seguir, pular e tirar)

- [x] Tela da música (clicar no vinil): sem a barra do player; anel do progresso clicável e arrastável, controles sobre o disco no mouse, vinil com sombra e reflexo
- [x] Tela da música sem letra: vinil e título no centro
- [x] Menu da música: "Adicionar à fila" (entra depois das que já foram postas), além de "Tocar a seguir"
- [x] Zoom (Ctrl + rolagem) limitado entre 80% e 125%; abre sempre em 100%
- [x] yt-dlp em pasta no Windows (`~/.yoinks/bin/yt-dlp-win`): abrir caiu de 1,75 s para 0,36 s por música
- [x] Importação mais rápida: link de um vídeo não é listado antes; cliente `visionos` do YouTube (sem a espera de 5 s), com volta ao padrão se falhar
- [x] Letra: busca livre quando o "artista" do vídeo é o anime ou álbum; escolhe a versão de duração mais próxima
- [x] Letra sincronizada no instante certo (timer + 0,2 s de antecipação, como no dynamic-lite); letra sem tempo ganha tempo estimado
- [x] Bloqueio do YouTube: para a fila, sem repetir, com aviso no cartão
- [x] Fila em sheet lateral, com aba "Recentes" (últimas 50 ouvidas)
- [x] Configurações: nome das músicas como veio, MAIÚSCULAS ou minúsculas (só na tela)
- [x] Efeitos na importação: música pronta mostra o visto e sai para o lado, a próxima entra, contador sobe, cartão fecha com "Pronta"
- [x] Importação em cartões: capa e nome do vídeo, etapas em barra, velocidade, lista das faixas em andamento

- [x] Sem container: biblioteca em pasta por padrão, S3 opcional, ffmpeg baixado sozinho, release por tag (ADR 0010)

- [x] Título longo desliza na tela da música; opção de fechar para a bandeja (ADR 0011)
- [x] Atualizar pelo app, com botão em Configurações (ADR 0012)
- [x] Menos consumo na bandeja e minimizado
- [x] Repositório publicado; release por tag conferida (até `v0.1.6`)
- [x] README com badges e telas (`docs/screenshots`)
- [x] Código e release preparados para macOS (ADR 0013)
- [x] Usabilidade: cancelar offline na hora, aviso ao sair durante importação ou exportação, erro de reprodução visível, desfazer remoção da playlist, atalhos de teclado revisados, busca sem acento, reordenar arrastando (playlist e fila), tela do artista
- [x] Desempenho: linhas memorizadas, cache de URL assinada, importação e eventos mais leves (letra não fecha mais ao pausar)
- [x] Gravar a biblioteca não trava tocar nem listar; exportação em MP3 em paralelo; apagar no S3 em segundo plano; splash mais curto (0,5 s)
- [x] Arrastar faixas para uma playlist da barra e reordenar (dnd-kit); testado no navegador com dados isolados
- [x] Cancelar o download offline conferido contra S3 descartável (para em menos de 0,1 s, sem resto)

## Pendente
- [ ] Conferir à mão no `.exe`: fechar durante importação
- [ ] Rodar o workflow no `macos-latest` e testar o `.app` num Mac: abrir, importar, tocar, fechar e reabrir pelo Dock, Cmd+C/V/Q, botões da janela sobre a barra
- [ ] Conferir à mão o ícone e o menu da bandeja
- [ ] Conferir à mão a tela sem S3 (sem botão de baixar e sem cache em Configurações)
- [ ] Conferir à mão no `.exe`: arrastar, minimizar, maximizar e fechar pela barra própria; teclas de mídia do teclado
- [ ] Trazer o roteiro de teste ponta a ponta para o repositório (hoje é descartável)
- [ ] Alexa: ver `backlog-alexa.md`

## Limites conhecidos
- Um aparelho por vez escrevendo na biblioteca (a última escrita vence).
- Importação cancelada pode deixar um `ffmpeg` terminando em segundo plano.
- Atualizar o yt-dlp baixado: apagar `~/.yoinks/bin/yt-dlp.exe`.
