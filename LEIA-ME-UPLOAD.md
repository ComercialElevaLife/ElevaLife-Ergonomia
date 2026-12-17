# S.I.G.E — Pacote V 2.99.32 (upload GitHub)

Suba estes arquivos mantendo os caminhos. Pacote CUMULATIVO (inclui tudo ate a 2.99.31).

NOVIDADE DESTA VERSAO:
- Modo apresentacao: "Acoes ElevaLife" aparecia como "Acoes Cliente 02". Havia um cliente
  "ElevaLife" no cadastro que o anonimizador trocava por "Cliente 02", e como a troca e por
  substring, o rotulo "Acoes ElevaLife" era afetado. Agora o nome do proprio provedor (ElevaLife)
  nunca e anonimizado. Fora do modo apresentacao ja vinha certo; os dados sempre bateram.

Obs.: a 2.99.31 (incluida aqui) tem a correcao de BACKEND do upload de documento
(api/src/functions/arquivos.js) - aquela so vale depois do deploy da API terminar.

Depois do deploy: RECARGA FORCADA (Ctrl+Shift+R).

Versao: indicadores 2.99.32 · sw sige-v247.
