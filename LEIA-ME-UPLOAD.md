# S.I.G.E — Pacote V 2.99.22 (upload GitHub)

Suba estes 22 arquivos mantendo os caminhos. Pacote CUMULATIVO (inclui tudo ate a 2.99.21).

NOVIDADE DESTA VERSAO:
- %Fat da Analise mensal (Contratos & Budget) agora mostra 1 casa decimal (ex.: 99,8%).
  Antes arredondava pra inteiro e 99,8% virava "100%". Mudanca so de exibicao dessa coluna.

Lembrete (nao e bug): as colunas "disponivel" (Budget/MO/Beneficio) derivam do Total FATURADO
(x0,35 / x0,30 / x0,05). Se um mes vier ~1000x menor, e porque o Total previsto/faturado daquele
mes foi gravado com escala errada (ex.: 177,17 em vez de 177.171,20). Corrigir os dois valores do
mes ajusta as colunas derivadas sozinho.

Depois do deploy: RECARGA FORCADA (Ctrl+Shift+R).

Versao: indicadores 2.99.22 · sw sige-v237.
