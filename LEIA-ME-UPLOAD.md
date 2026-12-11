# S.I.G.E — Pacote V 2.99.20 (upload GitHub)

Suba estes 21 arquivos mantendo os caminhos. ESTA e a correcao de verdade do travamento.

CAUSA: funcoes 'por setor' (grafico Risco por Setor, Status por Setor, etc.) eram O(setores × acoes).
Com ~733 setores × 11.511 acoes = milhoes de operacoes por render. Incluir as canceladas piorou.
CORRECAO: reescritas para uma passada so (js/calc.js), + resumo do Plano (js/app.js) e db.js (2.99.19).

Depois do deploy, peca RECARGA FORCADA (Ctrl+Shift+R) na maquina da ergonomista.

Versao: indicadores 2.99.20 · sw sige-v235.
