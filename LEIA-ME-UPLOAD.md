# S.I.G.E — Pacote V 2.99.16 (upload GitHub)

Suba estes 20 arquivos mantendo os caminhos (js/, api/..., docs/, staticwebapp.config.json na raiz).

NOVIDADES v2.99.16:
- js/agenda-ergo.js — agenda do dia grava via upsert (POST), fim do 'salva e dá erro' (PUT 404). Com a 2.99.15 (fim do 'apaga'), resolve a agenda.
- js/kpi-operacional.js — Ações Cliente ganham 2 colunas manuais (Impactam / Não impactam no risco), a partir de jan/2027, com validação de bater com Realizadas + gráfico novo no dashboard dos KPIs.

Inclui tudo da sessão (Gerdau, dashboard, upload de documento [requer deploy das Azure Functions em api/], travamento no Chrome, tempo ativo×ocioso, CSP/fontes+SW, boot em 2 ondas).

Versão: indicadores 2.99.16 · sw sige-v231.
