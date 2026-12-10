# S.I.G.E — Pacote V 2.99.12 (upload GitHub)

Suba estes 16 arquivos no repositório, **mantendo os mesmos caminhos** (`js/`, `api/...`, `docs/`).

## Conteúdo (tudo desta sessão)

### 1. Modelo de risco Gerdau (AET + AEP) — só Gerdau
`js/calc.js`, `js/laudo-aet.js`, `js/laudo.js`, `js/laudo-padrao.js`, `js/laudo-docx.js`, `js/laudo-textos.js` — nova probabilidade/severidade/matriz, item 6.1, remoção da pontuação "(n)", cruzamentos e cores por matriz.
(Severidade −1 das AEP Gerdau já está em produção — não depende deste upload.)

### 2. Dashboard
`index.html` (reordenação dos gráficos), `js/app.js`, `js/calc.js` (escala/cores por matriz, lógica AEP/AET).

### 3. Erro ao subir documento
`api/src/functions/entidades.js`, `api/src/shared/blob.js` — **requer deploy das Azure Functions** (pasta `api/`).

### 4. Travamento no Chrome ("Página sem resposta")
`js/db.js`, `js/app.js` — carga em lote sem re-render por coleção (de 4-5 renders para no máx. 2 no boot).

### 5. Contabilidade de tempo: ativo × ocioso (Coordenação) — NOVO
`js/tempo.js`, `js/coordenacao.js`, `js/app.js` — mede **ativo** (tela em uso) e **ocioso** (logado sem interagir: 2º plano/parado), por AEP, por AET e **geral no sistema**. Novas colunas: Ocioso AEP, Ocioso AET, Ocioso sistema, e Tempo ocioso no ciclo de vida. Sem mudança de API.

### Versão / cache
`js/indicadores.js` → `2.99.12` · `sw.js` → `sige-v227` · `docs/CHANGELOG.md` atualizado.
