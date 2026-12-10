# S.I.G.E — Pacote V 2.99.14 (upload GitHub)

Suba estes 18 arquivos mantendo os caminhos (js/, api/..., docs/, e staticwebapp.config.json na raiz).

NOVIDADES v2.99.14 (achado no Console das ergo):
- staticwebapp.config.json — CSP agora libera fonts.googleapis.com/gstatic no connect-src (as fontes Montserrat voltam a carregar).
- sw.js — Service Worker nunca mais devolve undefined (fim do erro 'Failed to convert value to Response').

v2.99.13 (lentidão ao entrar):
- js/benchmark.js — timeout de 45s no benchmark.
- js/db.js — boot em 2 ondas (de ~37 p/ ~17 requisições).

Inclui tudo da sessão: modelo Gerdau, dashboard, erro ao subir documento (requer deploy das Azure Functions em api/), travamento no Chrome, tempo ativo×ocioso.

Versão: indicadores 2.99.14 · sw sige-v229. Os 403 de contratoCoord/budgetMensal no Console são esperados p/ ergo (coleção de admin).
