# S.I.G.E — Pacote V 2.99.26 (upload GitHub)

Suba estes arquivos mantendo os caminhos. Pacote CUMULATIVO (inclui tudo ate a 2.99.25).

NOVIDADE DESTA VERSAO (trava ao preencher / ao trocar de aba - maquina fraca):
- O dashboard pesado (20-30 graficos + inventario) rodava a CADA save, filtro e clique de aba,
  mesmo com a aba do Dashboard escondida. Na maquina fraca travava a cada acao ("Pagina sem
  resposta" varias vezes; clique abrindo subaba errada pela lentidao).
- Agora o dashboard so e reconstruido quando a aba dele esta VISIVEL. Ao abrir a aba Dashboard
  ela re-renderiza sozinha com os dados atuais (nada fica desatualizado).

Operacional: fechar o compartilhamento de tela do Teams enquanto usa o sistema ajuda (consome CPU).
Depois do deploy: RECARGA FORCADA (Ctrl+Shift+R).

Versao: indicadores 2.99.26 · sw sige-v241.
