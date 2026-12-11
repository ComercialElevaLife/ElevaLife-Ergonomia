# S.I.G.E — Pacote V 2.99.19 (upload GitHub)

Suba estes 21 arquivos mantendo os caminhos (js/, css/, api/..., docs/, staticwebapp.config.json na raiz).

NOVIDADE v2.99.19 — desempenho:
- js/db.js — processa as respostas grandes da API sem criar um objeto novo por registro (marca _id no proprio doc). Corta ~600ms por carga em contas grandes.

IMPORTANTE p/ a maquina lenta: depois do deploy, peca uma RECARGA FORCADA (Ctrl+Shift+R) ou limpar dados do site, para pegar a versao nova limpa (o service worker antigo pode estar servindo arquivos velhos).

Inclui tudo da sessao. Versao: indicadores 2.99.19 · sw sige-v234.
