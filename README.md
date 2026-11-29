# among-us-lan

Jogo 2D estilo **Among Us** para navegador, com lobby, tarefas e votação.

## Como jogar

1. Abra o site no GitHub Pages.
2. Digite seu nome e clique em **Criar sala**.
3. Compartilhe o código da sala.
4. Outros jogadores entram com o mesmo código.

> Esta versão publica usa `BroadcastChannel` para sincronizar abas/janelas abertas na mesma origem e no mesmo navegador/dispositivo. Para partidas entre computadores diferentes em uma LAN real, é necessário adicionar um servidor WebSocket. GitHub Pages é estático e não hospeda esse servidor.

## Controles

- **WASD** ou setas: mover
- **USAR**: interagir com tarefas próximas
- **REPORTAR**: abrir votação
