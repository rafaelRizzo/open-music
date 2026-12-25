# open-music

Spotify local: baixa áudio com yt-dlp, guarda numa pasta do PC (ou num S3) e toca num app desktop.

## Glossário

| Termo | Significado |
|---|---|
| Faixa (Track) | Um áudio guardado (m4a, opus ou mp3) mais seus metadados. Na interface aparece como "música" |
| Biblioteca (Library) | Todas as faixas e playlists, salvas em `library.json` na pasta da biblioteca ou no bucket |
| Álbum | Agrupamento de faixas pelo campo álbum (não é entidade própria) |
| Playlist | Lista ordenada de ids de faixa, criada pelo usuário |
| Favorita | Faixa marcada com coração |
| Fila | Ordem de reprodução atual, montada a partir da lista em que se deu play |
| Tocar a seguir | Coloca a faixa logo depois da atual |
| Adicionar à fila | Coloca a faixa depois das que já foram postas na fila à mão |
| Recentes | Últimas 50 faixas ouvidas |
| Tela da música | Vinil e letra em tela cheia, sem a barra do player |
| Importar | Baixar de um link e guardar na biblioteca |
| Mix | Lista sem fim do YouTube. A importação para em 50 faixas |
| Bloqueio | YouTube recusando pedidos por excesso. A importação para sem repetir |
| Bandeja | Com "fechar para a bandeja" ligado, o X só esconde a janela. "Sair" no ícone encerra |
| Atualização | Release mais nova no GitHub. O app instalado baixa e instala; o `.exe` solto só abre a página |
| Exportar | "Salvar em pasta": cópias com nome legível e tags, fora do app |
| Preferências | Escolhas da tela (tema, volume, fila, visão), em `prefs.json` neste PC |
| Começo (head) | Primeiro 1 MB de uma faixa tocada, guardado para começar na hora |
| Cache automático | Começos e capas. Apagado sozinho |
| Offline | Faixas inteiras de playlists que o usuário mandou baixar. Só saem se ele tirar |
| Cópia local | `library.json` guardado no PC, usado só para leitura quando o S3 está fora |
