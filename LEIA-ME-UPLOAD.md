# S.I.G.E — Pacote V 2.99.21 (upload GitHub)

Suba estes 21 arquivos mantendo os caminhos. Pacote CUMULATIVO (inclui tudo ate a 2.99.20).

NOVIDADE DESTA VERSAO (boot mais leve em maquina fraca):
Pelo video da tela da ergonomista, a v2.99.20 ja deixou as INTERACOES rapidas (INP 468ms -> 33ms).
O que ainda travava era o BOOT (carregamento inicial, ~40s): ele fazia 3 renders completos do
dashboard em sequencia. O 3o render (apos carregar as colecoes ADIAVEIS: documentos, KPI, cronograma,
cases, contratos) era desperdicio - essas colecoes nem aparecem no dashboard.
CORRECAO: a onda das adiaveis agora so re-renderiza as ABAS ABERTAS que usam esses dados, pulando o
render pesado do dashboard. NAO mexe em gravacao nem leitura de dados - so em qual parte da tela e
redesenhada. Arquivos: js/db.js, js/app.js.

Depois do deploy, peca RECARGA FORCADA (Ctrl+Shift+R) na maquina da ergonomista.
Dica: pausar o Lenovo Vantage (ou updates em 2o plano) enquanto usa o sistema - ele consome CPU.

Versao: indicadores 2.99.21 · sw sige-v236.
