# S.I.G.E — Pacote V 2.99.15 (upload GitHub)

Suba estes 19 arquivos mantendo os caminhos (js/, api/..., docs/, staticwebapp.config.json na raiz).

NOVIDADE v2.99.15 — CRÍTICA (perda de dados):
- js/agenda-ergo.js — a agenda diária parava de 'apagar sozinha' depois de salvar (removido o recarregar stale pós-save).
- js/db.js — agendaErgo/agendaConfig voltaram ao boot (fora da 2ª onda), p/ não haver corrida com salvamento.

Também inclui: CSP/fontes + Service Worker (v2.99.14), boot em 2 ondas + timeout benchmark (v2.99.13), tempo ativo×ocioso (v2.99.12), e o restante da sessão (Gerdau, dashboard, erro ao subir documento — requer deploy das Azure Functions em api/).

Versão: indicadores 2.99.15 · sw sige-v230.
