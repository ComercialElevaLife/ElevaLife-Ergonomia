# S.I.G.E — Pacote V 2.99.11 (upload GitHub)

Suba estes 14 arquivos no repositório, **mantendo os mesmos caminhos** (as subpastas `js/`, `api/...`, `docs/`).

## O que este pacote contém (tudo o que foi pedido nesta sessão)

### 1. Modelo de risco Gerdau (AET + AEP) — só no modelo Gerdau
- `js/calc.js`, `js/laudo-aet.js`, `js/laudo.js`, `js/laudo-padrao.js`, `js/laudo-docx.js`, `js/laudo-textos.js`
- Nova tabela de probabilidade/severidade, nova matriz de risco, tabela do item 6.1 da AET, remoção da pontuação "(n)" ao lado dos nomes, cruzamentos ajustados à matriz nova, cores por matriz na tela.
- **Severidade das AEP Gerdau −1: já aplicado direto em produção** (migração de dados, não depende deste upload).

### 2. Dashboard
- `index.html` — reordenação dos gráficos (por fator ao lado do por avaliação; "Risco por Setor" em linha cheia).
- `js/app.js`, `js/calc.js` — escala/cores por matriz, lógica AEP/AET no dashboard.

### 3. Erro ao subir documento (aba Documentos)
- `api/src/functions/entidades.js` e `api/src/shared/blob.js`
- **Requer o deploy das Azure Functions** (pasta `api/`). Se o push já dispara o deploy das Functions, nada a mais a fazer.

### 4. Travamento no Google Chrome ("Página sem resposta") — correção definitiva
- `js/db.js`, `js/app.js`
- O boot fazia 4-5 renders completos da tela (~1,2s cada), conforme as requisições da API chegavam em ondas. Agora faz **um render único no fim** da carga — no máximo 2 no boot (cópia local + API), sem importar quantas ondas a internet de campo entregue.

### Versão / cache
- `js/indicadores.js` → `BI.VERSAO = "2.99.11"`
- `sw.js` → `sige-v226` (força a atualização automática no navegador dos ergonomistas)
- `docs/CHANGELOG.md` → histórico atualizado.
