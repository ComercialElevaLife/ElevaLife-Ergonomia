# Histórico de versões — S.I.G.E

A partir de 04/10/2026 o S.I.G.E é versionado. A versão atual aparece no rodapé do sistema e em Ajuda › Versão (constante `BI.VERSAO` em `js/indicadores.js`).

## V 2.99.33 — 17/12/2026

**Conclusão genérica da AET + Editor de texto só para Administrador.**
- **Conclusão da AET** (`AET Conclusao`): o texto padrão passou a ser uma conclusão **genérica do documento como um todo** (a análise individual de cada atividade segue no corpo do laudo). Sai na seção "Conclusão" do laudo e aparece como texto oficial no Editor de texto. Arquivo: `js/laudo-aet.js`.
- **Sub-aba "Editor de texto" da AET**: agora **só aparece para o Administrador do SIGE** (antes era toda a equipe). Ocultada no menu para os demais e bloqueada também no acesso direto. Arquivos: `js/app.js`, `js/laudo-aet.js`.

## V 2.99.32 — 17/12/2026

**Modo apresentação: "Ações ElevaLife" aparecia como "Ações Cliente 02".** No cadastro havia um cliente chamado "ElevaLife", que o anonimizador da apresentação mapeava para "Cliente 02". Como a troca de nomes é por substring, o rótulo do indicador "Ações **ElevaLife**" virava "Ações **Cliente 02**" no modo apresentação (fora dele já vinha certo; os dados sempre bateram). Correção: o nome do próprio provedor (**ElevaLife**) nunca é anonimizado — fica de fora do mapa de apelidos, em qualquer texto/gráfico. Arquivo: `js/apresenta.js`.

## V 2.99.31 — 15/12/2026

**CORREÇÃO DE BACKEND: upload de documento dava "Erro interno" (500).** A causa real do problema na aba Documentos: o container de blob `documentos-arquivos` é "criado sob demanda", mas o `createIfNotExists()` só era chamado para `planoAcao`, `ergonomista` e `caseErgo` — **faltava `documento`**. Como o container nunca era criado, o upload falhava com 500 "Erro interno". Adicionado `documento` ao `createIfNotExists` nos dois caminhos (arquivo pequeno e em pedaços). Arquivo: `api/src/functions/arquivos.js`. **Obs.: por ser backend (Azure Functions), o efeito só vale após o deploy da API.**

**Gráfico "% Faturamento e % saldo": removida a linha de Meta 100%** (a pedido) — fica só o ajuste de cor (barra acima de 100% em vermelho, até 100% em verde). Arquivo: `js/contratos.js`.

## V 2.99.30 — 15/12/2026

**Documento "fica carregando" ao salvar (aba Documentos).** É o mesmo problema do "salva e some": na versão antiga, logo após `salvar` vinha um `recarregar(["documento"])` que relê a coleção inteira — se essa releitura demora/pendura, o `await` prende e o botão nunca sai de "Enviando…" (o doc até gravou, mas a tela não confirma). O `recarregar` já foi removido na 2.99.23. Agora, como reforço, o upload do arquivo e a gravação têm **timeout** (150s / 45s): se estourar, mostra erro claro e libera o botão — **nunca** gira "Enviando…" pra sempre. Ao salvar com sucesso o documento aparece na hora na lista. Visibilidade por login inalterada (admin vê todos; ergonomista vê os dos seus clientes/unidades). Arquivo: `js/documentos.js`.

## V 2.99.29 — 15/12/2026

**Ajustes nos gráficos do painel Contratos & Budget.**

- **Faturado × previsto por mês (%)**: o % faturado agora aparece com **1 casa decimal** (ex.: 99,9%) nos rótulos e no hover — antes arredondava e 99,9% virava "100%".
- **% Faturamento e % saldo do budget por mês**: as barras de **% Saldo budget acima de 100%** (gasto passou do disponível) ficam **vermelhas** (indicador ruim); até 100% ficam **verdes** (ok). Adicionada linha tracejada de **Meta 100%** e o hover diz "dentro/acima da meta".
- **Soma de contratos por cliente** e **Top unidades por valor de contrato**: no **modo apresentação** os nomes de cliente/unidade viram rótulos genéricos ("Cliente 1…", "Unidade 1…") — antes alguns nomes reais ainda apareciam.
- **Por ergonomista — MO e BEN**: legenda explicativa sob o título dizendo o que são as 4 colunas e o que é o "% disponível vs ElevaLife" (útil no modo apresentação, onde os R$ ficam ocultos).

Arquivo: `js/contratos.js`.

## V 2.99.28 — 15/12/2026

**Ajuste: Custos entram a partir de NOVEMBRO/2026** (era dezembro na 2.99.27 — correção do mês). `js/contratos.js`.

## V 2.99.27 — 15/12/2026

**Coluna "Custos" na Análise mensal do budget (Contratos & Budget).** Nova coluna de **Custos** (input manual, R$) que soma no **Total gasto (F) = MO utilizada + Benef. utilizado + Custos** e, por consequência, recalcula o **% saldo (G = F/E)**. O gráfico do painel "% Faturamento e % saldo do budget por mês" acompanha automaticamente (usa F e G), e o hover passa a mostrar "Gasto (MO+BEN+Custos)". A coluna segue o **modo apresentação** (classe `ap-dinheiro`, valor coberto). O custo só entra **a partir de dezembro/2026**; nos meses anteriores a célula mostra "—". Arquivo: `js/contratos.js`.

## V 2.99.26 — 15/12/2026

**Travamento repetido ao preencher e ao trocar de aba (máquina fraca — Adriana).** Raiz única dos três sintomas relatados (trava ao preencher, "Página sem resposta" várias vezes, clique abrindo a subaba errada): o render pesado do dashboard (`renderizarTudoInterno` — ~20-30 gráficos + inventário + Calc sobre milhares de fatores/ações) rodava a **cada save, filtro e clique de aba**, mesmo com a **aba do Dashboard escondida** (ergonomista num formulário/outra aba). Na máquina fraca isso bloqueava a thread por segundos a cada ação. Agora o dashboard só é reconstruído quando a **aba dele está visível**; ao abri-la, ela re-renderiza sozinha com os dados atuais (nada fica desatualizado). Remove o render pesado de todos os fluxos de digitação e navegação fora do dashboard. Arquivo: `js/app.js`.

> Nota: o travamento no **boot/atualização** é outro caminho (o reload recarrega tudo) e já foi aliviado na 2.99.21. Operacional: fechar o compartilhamento de tela do Teams enquanto usa o sistema (consome CPU) ajuda bastante na máquina fraca.

## V 2.99.25 — 15/12/2026

**Filtro por mês na aba de reporte de Cases.** Ao lado do filtro de Status, agora há um filtro **"Mês"** que lista os meses em que há cases lançados (do mais recente ao mais antigo, rótulo "Mês Ano", ex.: Dezembro 2026) e filtra a tabela pelo mês do case (data do case). "Todos" mostra tudo; os dois filtros (Status + Mês) se combinam. Arquivo: `js/cases.js`.

## V 2.99.24 — 14/12/2026

**Risco manual sem como informar o Segmento Corporal (Inventário de Riscos).** Ao editar/criar um risco lançado à mão ("+ Novo risco (manual)"), a notificação "Fatores sem segmento corporal — revisar" cobrava o preenchimento, mas o formulário manual **não tinha** o campo de segmento — a ergonomista era cobrada por algo impossível de atender. Adicionado o campo **"Segmento Corporal Acometido"** (select com a lista de segmentos: regiões do corpo + Membros Superiores/Inferiores + Corpo Todo) na seção "Descrição do Risco". Opcional (risco manual Psicossocial não tem segmento, e a notificação já ignora psicossocial); ao preencher nos riscos AEP/AET, a notificação some. Arquivo: `js/app.js`.

## V 2.99.23 — 14/12/2026

**Documento "salvava e sumia" / não aparecia na lista sem atualizar a página (aba Documentos).** Mesmo bug/solução da agenda: depois de `salvar("documento")` — que já insere o doc recém-criado no cache local com o id retornado pelo servidor — vinha um `recarregar(["documento"])` que relia a coleção inteira do Cosmos. Por consistência de sessão entre instâncias da Function, essa releitura podia cair numa réplica **sem** o doc recém-gravado e **sobrescrever** o cache bom — o documento salvava mas sumia da tela. Removido o `recarregar` no salvar e no excluir (o `salvar`/`excluir` já mantêm o cache local via `atualizarRegistroLocal`/`removerRegistroLocal`). Agora, ao enviar, o documento **aparece na hora na lista** (no topo, ordenado por data de envio), sem refresh. Arquivo: `js/documentos.js`.

## V 2.99.22 — 14/12/2026

**%Fat da Análise mensal (Contratos & Budget) com 1 casa decimal.** A coluna "% Fat. (D)" arredondava para inteiro (`Math.round`), então um mês com 99,8% de faturamento aparecia como "100%" — sem distinguir do que de fato bateu 100%. Agora mostra 1 casa decimal no padrão BR (ex.: **99,8%**). Mudança só de exibição dessa coluna (novo `pctTxt1`); as demais colunas de % seguem como estavam. Arquivo: `js/contratos.js`.

> Observação (não é bug de código): as colunas "disponível" (Budget/MO/Benefício) derivam do **Total faturado** (E=×0,35, H=×0,30, K=×0,05), iguais para todos os meses. Se um mês vier ~1000× menor, é porque o **Total previsto/faturado** daquele mês foi gravado com escala errada (ex.: 177,17 em vez de 177.171,20 — digitação com separador de milhar no campo numérico). Corrigir os dois valores do mês ajusta as colunas derivadas automaticamente.

## V 2.99.21 — 11/12/2026

**Boot mais leve em máquina fraca (menos um render pesado no carregamento).** Diagnóstico pelo vídeo da tela da ergonomista (Lenovo fraco): na v2.99.20 as *interações* já ficaram rápidas (INP 468ms → 33ms), mas o **boot** ainda levava ~40s e disparava "Página sem resposta" — o Performance mostrava ~36s de Scripting só no carregamento. O boot fazia **3 renders completos do dashboard** em sequência (cópia local → API essencial → API adiáveis). O 3º render (após carregar as coleções ADIÁVEIS: documentos, KPI, cronograma, cases, contratos, etc.) era **desperdício**: essas coleções não aparecem no dashboard, só nas abas específicas delas.

Agora a onda das adiáveis dispara um sinal **"leve"** (`__lote_fim_leve__`) que re-renderiza **apenas as abas abertas que usam esses dados** (Coordenação/KPI, Contratos, Documentos, Cases), pulando o render pesado do dashboard. Os dados continuam carregando e sendo guardados em memória exatamente igual — muda só *qual parte da tela* é redesenhada. Quando a ergonomista abre uma dessas abas, ela desenha normalmente com os dados já carregados. **Não mexe em gravação nem leitura de dados.** Arquivos: `js/db.js`, `js/app.js`.

> Nota de operação: na máquina da Thaiza o **Lenovo Vantage** estava instalando em segundo plano durante o teste, consumindo CPU e piorando o boot. Recomenda-se pausar atualizações em segundo plano ao usar o sistema, e dar um **Ctrl+Shift+R** uma vez para garantir o cache limpo da versão nova.

## V 2.99.20 — 11/12/2026

**Correção DEFINITIVA do travamento (as funções "por setor" eram O(setores × ações)).** Pista do Alexandre: o travão começou "depois da melhoria de incluir as ações canceladas". Investigando o código: várias agregações percorriam, **para CADA setor, TODAS as linhas da coleção** — ou seja, O(setores × N). Com os dados reais (≈733 setores × 11.511 ações), isso dava **milhões de operações a cada render**, e incluir as canceladas (mais ações + o status "Cancelada") piorou ainda mais. Reescritas para **uma passada só** (O(N)):

- `mapaRiscoPorSetor` — gráfico "Risco dos Postos por Setor" (roda em TODO render do dashboard). Era o pior.
- `statusPlanoAcaoPorSetor` — gráfico "Status por Setor" do Plano.
- `statusRestricaoPorSetor`, `compativelPorSetor`, `taxaFrequenciaPorSetor` — Restritos/Absenteísmo.
- `planoAcaoPorResponsavel` — zera os status só ao criar o responsável.
- Resumo por status do **Plano de Ação** (`js/app.js`): era `filter` por status (7×N chamadas de `statusDaLinhaAcao`); agora conta em uma passada.

Arquivos: `js/calc.js`, `js/app.js`. Mantém as ações canceladas (a melhoria pedida), mas sem o custo quadrático.

## V 2.99.19 — 11/12/2026

**Desempenho ao carregar/atualizar (máquina mais fraca).** Investigação AO VIVO no sistema real (admin, 13 clientes, 7.820 fatores, 11.511 ações) com Long Animation Frames: o `db.js` gastava **~600ms num único frame** só criando um objeto novo por registro (`.map((doc) => Object.assign({_id:doc.id}, doc))`) ao processar as respostas grandes da API. Com milhares de docs, essa alocação travava a máquina mais fraca a cada carga/atualização. Trocado por **marcação de `_id` no próprio objeto** (sem alocar cópia), nos caminhos de API e de cópia local. Arquivo: `js/db.js`.

Notas da mesma investigação (não são bugs do código publicado):
- **Filtro de Unidade:** testado no sistema real — as unidades **aparecem normalmente depois de selecionar um Cliente** (cascata, comportamento de sempre). Sem Cliente selecionado, a lista fica vazia de propósito.
- **Agenda do ergonomista:** renderiza normal na versão publicada.
- As regressões relatadas numa máquina (filtro sumindo, agenda, "mais travado") são compatíveis com **cache antigo/misturado do navegador** (service worker não atualizado): a versão publicada está consistente (2.99.18 / `sige-v233`). Solução na máquina: recarga forçada (Ctrl+Shift+R) ou limpar dados do site.

## V 2.99.18 — 11/12/2026

**1. Texto cortado na tabela do Plano de Ação (Chrome).** A coluna "Ação" não tinha largura definida; com `table-layout: fixed`, ela ficava só com a sobra e, em janela mais estreita (o Chrome da ergonomista), colapsava para ~100px, quebrando o texto quase letra por letra (no Edge, com janela mais larga, não aparecia). Agora a coluna "Ação" tem a maior largura (25%) e a tabela tem folga (rola na horizontal se faltar espaço). Arquivo: `css/style.css`.

**2. Desempenho — redução de DOM (máquina mais fraca).** O Performance do Chrome apontou "Optimize DOM size": muitas tabelas grandes desenhadas de uma vez deixam cada interação lenta (recálculo de estilo + layout + pintura). Reduzido o DOM inicial das duas tabelas mais pesadas:
- **Plano de Ação:** lote inicial de 150 → **60** linhas (cada linha tem vários campos de input; já havia "Mostrar mais (+60)" e "Mostrar todas"). Arquivo: `js/app.js`.
- **Inventário de Riscos:** corte de 500 → **250** linhas, agora com aviso visível ("Mostrando 250 de N — use a busca e os filtros") em vez de cortar silenciosamente. Arquivo: `js/app.js`.

Observação: no Performance enviado, o INP foi ~468ms (interações de ~meio segundo) e o DOM grande — estas reduções atacam isso. Se ainda houver um congelamento de vários segundos numa ação específica, é preciso um Performance que capture AQUELA ação (aba Call tree) para localizar a função exata.

## V 2.99.17 — 11/12/2026

**Agenda "atualizou sozinha e perdeu tudo" (perda de dados enquanto digitava).** Relato: ao preencher a agenda, a tela se atualizou sozinha, sem mensagem, e perdeu o que estava sendo digitado. Causa: enquanto a pessoa edita a "Minha agenda", um carregamento em segundo plano terminava e disparava `renderizarTudo`, que **re-renderiza a aba Ergonomista aberta** — reconstruindo o editor do zero e descartando as edições **ainda não salvas** (que só existem na tela até clicar em "Salvar o dia"). Em máquina lenta, onde o carregamento demora, isso acontecia no meio da digitação.

Correção: enquanto houver **edição não salva** na "Minha agenda", o re-render externo é **ignorado** (flag `_agendaSuja`); a tela volta a se atualizar normalmente assim que a pessoa salva ou troca de dia/aba. Nenhuma digitação é mais apagada por atualização automática. Arquivo: `js/agenda-ergo.js`.

(Observação de desempenho: o travamento ao clicar botões em máquina mais fraca é o custo de renderização por interação; está em avaliação a redução desse custo — ver notas das versões 2.99.11/2.99.13.)

## V 2.99.16 — 10/12/2026

**1. Agenda do ergonomista: erro ao salvar / "não salva" (continuação da 2.99.15).** Além do "apaga depois de salvar" (corrigido na 2.99.15), havia o "salva e dá erro": ao editar um dia que já existia, o salvamento usava **PUT**, que lê o doc por id ANTES de gravar — e, caindo numa réplica do Cosmos que ainda não tinha a gravação anterior, devolvia **404 "Não encontrado"**. Agora a agenda do dia grava **sempre via upsert (POST)** com o id determinístico `ag-<ergo>-<data>`, que cria OU substitui pelo id e **nunca dá 404**. Arquivo: `js/agenda-ergo.js`.

**2. KPIs — Ações Cliente divididas em "impactam × não impactam no risco" (a partir de jan/2027).** No bloco "Ações Cliente" dos KPIs (Coordenação › KPIs) entram **duas colunas manuais** preenchidas pelo coordenador: **Impactam no risco** e **Não impactam no risco**. Regras:

- Aparecem **a partir de jan/2027** (ocultas nos meses anteriores), seguindo o padrão das colunas de risco (iniciadas em out/2026).
- A **soma das duas deve bater com "Ações Cliente Realizadas"** do mês — quando não bate, as células ficam destacadas em vermelho (com dica ao passar o mouse), por linha e no total.
- No **dashboard dos KPIs**, um **gráfico novo** "Ações Cliente — impacto no risco" (barras empilhadas impactam × não impactam por mês, com uma linha do total realizado para conferência), também só a partir de 2027.

Arquivo: `js/kpi-operacional.js`. Os campos são salvos junto com os demais KPIs do mês (sem mudança de API) e não são carregados de mês para mês (são manuais por mês).

## V 2.99.15 — 10/12/2026

**Agenda diária do ergonomista "apagava tudo" depois de salvar.** Ergonomistas relataram que preenchiam a agenda do dia, salvavam, e os lançamentos sumiam sozinhos. Causa: ao salvar, o `salvar()` já grava o registro no cache local com a resposta do servidor; mas o código fazia, logo em seguida, `recarregar(["agendaErgo"])` — uma re-busca da coleção inteira. Essa leitura, feita milissegundos após a gravação, podia cair numa réplica do Cosmos que ainda não tinha o dado (consistência de sessão entre instâncias diferentes da Function) e voltar **sem** o doc recém-salvo, **sobrescrevendo** o cache local correto → a agenda do dia "sumia".

- Removido o `recarregar(["agendaErgo"])` logo após salvar a agenda do dia — o `salvar()` já deixa o registro certo no local. Arquivo: `js/agenda-ergo.js`.
- `agendaErgo`/`agendaConfig` saíram da 2ª onda de carregamento (voltaram ao boot), para que nenhuma busca em segundo plano iniciada no boot possa sobrescrever um salvamento feito logo depois. Arquivo: `js/db.js`.

Observação: o mesmo padrão "recarregar logo após salvar" existe em outras abas (Cases, Contratos, Cronogramas, Documentos, KPIs). São menos sensíveis que a agenda, mas podem ter o mesmo sintoma intermitente — dá para auditá-las do mesmo jeito se aparecerem relatos.

## V 2.99.14 — 10/12/2026

**Fontes do Google bloqueadas pela CSP + erro no Service Worker (visto no Console das ergo).** O Console mostrava vários erros `Failed to convert value to 'Response'` (sw.js) e `Refused to connect ... Content Security Policy`. Causa: a CSP permitia as fontes em `style-src`/`font-src` (o navegador as carregaria sozinho), mas **não** em `connect-src`; e o Service Worker **intercepta** as fontes e faz um `fetch()` (governado por `connect-src`) — que era bloqueado. Quando a fonte não estava em cache, o `cacheEAtualiza` acabava devolvendo `undefined` e `respondWith(undefined)` quebrava. Resultado: as fontes Montserrat não carregavam (caía em fonte do sistema) e o Console enchia de erro.

- **CSP:** adicionado `https://fonts.googleapis.com https://fonts.gstatic.com` ao `connect-src`. Arquivo: `staticwebapp.config.json`.
- **Service Worker robusto:** `cacheEAtualiza` nunca mais devolve `undefined` — em falha total devolve um erro de rede válido (`Response.error()`), então nada quebra. Arquivo: `sw.js`.

(Os 403 de `contratoCoord`/`contratoConfig`/`budgetMensal` no Console são **esperados** para usuária ergo — coleções restritas a admin; a v2.99.13 já as move para a 2ª onda, em segundo plano.)

## V 2.99.13 — 10/12/2026

**Lentidão/travamento ao entrar e trocar de aba (usuários que veem muitos clientes).** Diagnóstico pelo print de Network de uma usuária (Thaiza/Adriana, ergo): a máquina é boa (Core Ultra 5, 16 GB) — não é hardware. O problema é o **carregamento**: o boot disparava **~37 requisições de API** de uma vez, cada uma com custo fixo de ~600 ms no servidor; para quem vê muitos clientes isso passava de **1 minuto** até a tela responder, e a chamada do **benchmark ficava "pending"** (sem timeout) travando aquela aba.

- **Benchmark com timeout (45 s).** A requisição `/api/benchmark` (cruza todas as empresas, é pesada) não tinha timeout e podia ficar pendurada para sempre. Agora aborta em 45 s e mostra "tente novamente". Arquivo: `js/benchmark.js`.
- **Boot em 2 ondas.** As coleções passam a carregar em duas etapas: 1ª as **essenciais** (Dashboard/estrutura/risco), que abrem a tela; 2ª as **adiáveis** (abas específicas: Contratos, Cases, 1:1, KPIs, Agenda, Cronograma, Documentos, Laudo/Certificado, Psicossocial, Coordenação, Colaboradores), logo em seguida em segundo plano. O boot caiu de ~37 para ~17 requisições. Nada fica sem dados (a 2ª onda roda em seguida) e as coleções adiáveis começam como lista vazia — nunca `undefined`. Arquivo: `js/db.js`.

Observação: continua valendo investigar, se persistir, respostas menores da API (`SELECT` só dos campos usados) — está mapeado como próximo passo.

## V 2.99.12 — 10/12/2026

**Contabilidade de tempo: ativo × ocioso (Coordenação).** A aba Coordenação passou a medir, além do **tempo ativo** (tela em uso: 1º plano e com interação nos últimos 60s — editar foto, digitar, ajustar conta como ativo), o **tempo ocioso** (logado mas sem interagir: sistema em 2º plano, minimizado ou parado). Dois níveis:

- **Por análise (AEP e AET):** na tabela "Ciclo de vida das AEP / AET" entrou a coluna **Tempo ocioso** ao lado do Tempo ativo; e na tabela "Por login" entraram **Ocioso AEP**, **Ocioso AET**.
- **Geral no sistema:** uma sessão "Sistema" (do login até sair, independente de ter análise aberta) acumula o **ocioso geral** por ergonomista — coluna **Ocioso sistema** na tabela "Por login" e um KPI "Tempo ocioso no sistema". É gravada como um documento por login/dia (upsert, a cada ~5 min e ao sair/minimizar).

Arquivos: `js/tempo.js` (medição de ocioso + sessão "Sistema"), `js/coordenacao.js` (colunas e KPIs), `js/app.js` (liga a sessão Sistema no boot). Sem mudança de API (`tempoTrabalho` já estava no whitelist; o POST faz upsert). Regra confirmada com o Alexandre: ativo = em uso; ocioso = logado sem interagir.

## V 2.99.11 — 09/12/2026

**Correção definitiva do travamento no Google Chrome ("Página sem resposta").** A V 2.99.9 já tinha evitado desenhar gráficos de painéis escondidos, mas o travamento persistia no Chrome. Investigando com a API *Long Animation Frames* num boot real, achamos a causa verdadeira: **o boot fazia 4-5 renders COMPLETOS da tela (~1,2s de main thread cada)** — um ao abrir pela cópia local e vários conforme as ~38 requisições da API chegavam **em ondas**. Em conexão de campo (internet lenta), as respostas chegam ainda mais espalhadas, então o número de renders aumentava e o Chrome somava **vários segundos de travamento em sequência**, disparando o "Página sem resposta" (o Edge, por rodar num contexto mais leve, não chegava no limite). O Chart.js (75ms p/ 17 gráficos) e os cálculos (~215ms) **não** eram o gargalo — era a repetição do render.

Correção: **carga em lote sem re-render por coleção.** Durante o boot/atualização, cada coleção que chega apenas atualiza os dados em memória; o sistema faz **UM render único no fim** (quando TODAS as coleções já entraram), não importa em quantas ondas a rede entregue. O boot passou de 4-5 renders para no máximo 2 (um da cópia local, um dos dados frescos da API), sem bursts encadeados. Arquivos: `js/db.js` (`primeDaCopia`, `carregarTudoOuCopia`, `abrirOfflineComCopia` — flag `carregandoLote` + sinal `__lote_fim__`) e `js/app.js` (`aoAtualizarColecaoDB`).

## V 2.99.10 — 09/12/2026

**Dashboard (Gestão de Riscos) — reordenação dos gráficos.** O gráfico **"Inventário de Riscos - Graduação" (por fator)** subiu e agora fica **ao lado do "Riscos ergonômicos (por avaliação)"**, na mesma linha. O **"Risco dos Postos por Setor / GHE"** passou a ocupar **uma linha inteira** logo abaixo. A tabela do Inventário passou a linha cheia. Os demais gráficos seguem como estavam. Arquivo: `index.html`. (Os gráficos por avaliação e por fator já respondiam a Geral/AEP/AET e à sobreposição da AET — só mudou a posição.)

## V 2.99.9 — 09/12/2026

**Correção de travamento no carregamento + erro ao subir documento.**

- **Sistema travando / "Página sem resposta" ao entrar (todos os clientes).** No boot, o cockpit renderizava os gráficos de TODOS os painéis de serviço, inclusive os escondidos (~2-3s de main thread travado no PC do admin; muito mais em notebook de campo → a página ficava sem resposta). Agora os gráficos de painéis escondidos não são desenhados no boot — eles são criados sob demanda quando aquele painel aparece (`desenharPendentes()` ao trocar de dashboard). Reduz drasticamente o tempo de render inicial. Arquivo: `js/app.js`.
- **Erro ao subir documento na aba Documentos (API).** O upload dava "Erro ao enviar: Erro interno" e a aba não listava. Faltavam dois registros da coleção `documento`: no mapa de containers de blob (`api/src/shared/blob.js` → container `documentos-arquivos`), que causava o 500 no upload; e no whitelist `COLECOES` (`api/src/functions/entidades.js`), que causava 404 ao salvar/listar. Corrigidos os dois. **Requer o deploy das Azure Functions** (pasta `api/`).
- **Severidade das AEP Gerdau −1:** reaplicado em produção (confirmado com o ergonomista); 1.632 fatores, AET intacta, "Muito Baixa" no piso.

## V 2.99.8 — 09/12/2026

**Dashboard no modelo Gerdau (escala própria quando só-Gerdau + de-para no ADM).** Quando a dashboard está num único cliente de matriz própria (filtro de 1 cliente = Gerdau, ou login ergo/cliente que só vê Gerdau), os gráficos de risco passam a mostrar a **escala real Gerdau** (Tolerável/Moderado/Alto/Intolerável) com as cores próprias (verde/amarelo/laranja/vermelho). Quando mistura clientes (ADM "geral Eleva"), segue a escala geral de 4 níveis com o **de-para** Tolerável→Baixo, Moderado→Médio, Alto→Alto, Intolerável→Muito Alto (já existia e foi confirmado).

- **Donuts** "Fatores por graduação" e "Risco por avaliação" (na Visão Geral e na Gestão de Riscos): nomes + cores Gerdau quando só-Gerdau; de-para quando misto.
- **Barras empilhadas** "Risco por setor" e "Evolução de riscos" + a composição do mês: como o de-para é 1:1 por ordem, só renomeiam/recolorem por posição quando só-Gerdau (a agregação canônica não muda).
- Funções novas no núcleo: `matrizEscalaPropria`, `matrizUnicaLinhas`, `distribuicaoPorNivelMatriz`; `riscoDasAvaliacoes`/`nivelDaAvaliacao` passaram a aceitar a matriz. Tudo com **fallback seguro**: sem matriz única (misto/ADM/demais clientes), o comportamento é exatamente o de antes.
- Arquivos: `js/calc.js`, `js/app.js`.

## V 2.99.7 — 09/12/2026

**Cores da graduação na tela, por matriz do fator (modelo Gerdau).** As pílulas/badges de grau nas telas passam a usar a cor própria da matriz do fator: no Gerdau, **Alto = laranja** e **Intolerável = vermelho** (antes saíam vermelho/roxo da paleta ElevaLife). Demais clientes inalterados (fallback por nome).

- Gestão de Riscos (lista, detalhe do risco, histórico, composição do mês), formulários de risco (reavaliação e checklist), pré-visualização da matriz e a pílula de risco no Plano de Ação.
- A cor é resolvida pela matriz gravada em cada fator (`corRiscoHex(grau, matriz)`), com fallback seguro quando o fator não tem matriz.
- *Ainda na próxima etapa:* os **gráficos/donuts do dashboard** (que agregam vários clientes) e o **de-para do login ADM** (dashboard "geral Eleva") — esses usam a paleta por nome/CSS e precisam do contexto de matriz + um laranja no CSS.
- **Recálculo dos riscos Gerdau já cadastrados:** concluído em produção (2.008 fatores atualizados pela nova matriz; graduação e pontuação 1–25; sem resquício de "Irrelevante/Trivial/Baixo").
- Arquivo: `js/app.js` (+ `js/laudo-padrao.js`, `js/calc.js` já na 2.99.6).

## V 2.99.6 — 09/12/2026

**Matriz de risco Gerdau atualizada (só no modelo Gerdau).** Nova matriz de pontuação, 4 graduações e cores próprias, conforme as tabelas enviadas pelo cliente. Nada muda para os demais clientes.

- **4 graduações** (antes 5): **Tolerável** (verde) · **Moderado** (amarelo) · **Alto** (laranja) · **Intolerável** (vermelho). O cruzamento de cada célula foi refeito para seguir exatamente a matriz Gerdau (faixas: Tolerável 1–6, Moderado 7–15, Alto 16–19, Intolerável 20–25).
- **Pontuação 1–25:** cada célula da matriz usa o *rank* 1–25 da matriz Gerdau (não mais o produto probabilidade × severidade). A grade do laudo mostra só a pontuação + a cor.
- **Severidade:** a tabela de definição mantém **“Muito Crítico”**; a grade da matriz rotula o topo como **“Catastrófico”**.
- **Item 6.1 da AET:** tabela “Nível de risco (faixa de pontuação) × ações de controle” conforme enviado (prazos: Tolerável sem intervenção, Moderado ≤ 1 ano, Alto ≤ 6 meses, Intolerável ação imediata/≤ 30 dias).
- **No inventário por fator (AEP e AET):** severidade e probabilidade saem **só com o nome** (sem o “(n)” ao lado); o grau sai pela matriz.
- **Cores próprias por matriz:** “Alto” fica laranja e “Intolerável” vermelho **apenas no Gerdau** — o “Alto” dos demais clientes continua vermelho.
- **Tabelas de probabilidade e severidade** já estavam conforme as imagens enviadas; sem mudança.
- *Pendente (próxima etapa):* refletir o modelo Gerdau na **dashboard/gestão de riscos** (direto quando filtrado em Gerdau ou em login que só vê Gerdau; e um **de-para** dos níveis Gerdau na dashboard “geral Eleva” do Administrador). E **recalcular os riscos Gerdau já cadastrados** pela nova matriz (dado vivo, com confirmação).
- Arquivos: `js/calc.js`, `js/laudo-textos.js`, `js/laudo-aet.js`, `js/laudo.js`, `js/laudo-padrao.js`, `js/laudo-docx.js`.

## V 2.99.5 — 08/12/2026

**Nova aba “Documentos” (banco de Word/PDF por cliente).** Um lugar para o ergonomista subir arquivos (.doc/.docx/.pdf) para consulta, com permissões por perfil.

- **Todos veem a aba.** O servidor filtra por permissão: **Administrador** vê todos os clientes; **Consultor (ergonomista)** vê só os clientes/unidades a que está vinculado e **só sobe** documentos nos clientes dele; **UsuarioCliente** vê só os documentos do seu cliente (ou unidade) — somente consulta/baixa, não sobe arquivo.
- **Subir documento (equipe):** escolhe o cliente, a unidade (opcional — vazio = cliente todo), dá um nome e uma descrição opcional e anexa o arquivo (Word ou PDF, até 50 MB). O servidor valida o tipo e a permissão sobre a empresa.
- **Consultar:** lista por cliente, com busca por cliente, nome/arquivo, descrição e data; botão **“Baixar”** abre o documento. Quem subiu (ou o Administrador) pode **excluir**.
- Tecnicamente: nova coleção `documento` (por EmpresaId + Unidade), reaproveitando o mesmo armazenamento de arquivos das AEP/AET/cases. Requer o deploy das **Azure Functions** (arquivos de `api/` no pacote).

## V 2.99.4 — 08/12/2026

**Riscos e ações manuais (análises que não são da Eleva).** Agora dá para lançar riscos à mão, escolhendo a origem, e eles entram no Inventário, nos gráficos e no Plano de Ação.

- **“+ Novo risco (manual)” na Gestão de Riscos.** Botão (equipe; cliente não vê) abre o formulário completo do fator de risco: posto (cliente, unidade, setor, posto, cargo), **Origem (AEP / AET / Psicossocial — você escolhe)**, grupo, fator, severidade × probabilidade (gradua pela matriz do cliente), segmento, medidas e **ações** (o mesmo editor de ações do fator). Entra no Inventário de Riscos, no donut de graduação e, quando tem ação, no Plano de Ação.
- **Editar / Excluir** aparecem na linha do Inventário **apenas para os riscos incluídos à mão** (os de AEP/AET/Psicossocial seguem sendo editados na própria análise). O risco manual é marcado internamente (“Inclusão Manual”) e **não** é tratado como “órfão” nas notificações.
- **Ações manuais: editar.** Na Gestão de Plano de Ação, as ações incluídas manualmente ganharam botão **“Editar”** (formulário completo), além do “Excluir” que já existia. (Criar manual e concluir já existiam.)

## V 2.99.3 — 08/12/2026

**Carregamento muito mais rápido em internet lenta (e deixa de "nem carregar").** Relato: ergonomistas com internet mais lenta reclamando da demora e, às vezes, o sistema não carregava.

- **Abertura rápida (abre com a cópia local e atualiza depois).** O sistema já guardava uma cópia local dos dados (para funcionar offline), mas só a usava quando a internet caía. Agora, havendo cópia da última visita, o sistema **abre na hora com ela** e **atualiza da API em segundo plano** — em vez de ficar no "carregando…" esperando todas as ~38 requisições. No primeiro acesso (sem cópia) o comportamento é o de antes.
- **Timeout por requisição.** Antes, uma requisição **pendurada** (internet de campo que oscila) podia travar o carregamento pra sempre — daí o "nem carrega". Agora, passados 45s, a requisição é abortada e cai para a cópia local daquela coleção, então o sistema abre mesmo com a rede ruim.
- Sem mudança de conteúdo nem de dados — é só desempenho/robustez de carregamento. O indicador de "sem internet" continua só aparecendo quando realmente não há rede.

## V 2.99.2 — 08/12/2026

**Benchmark: 2 melhorias.**

- **Escopo por permissão (seletores e ranking).** Antes, a equipe inteira — inclusive o ergonomista (Consultor) — via **todas as empresas e unidades** por nome no benchmark. Agora o benchmark identificado respeita o vínculo de cada um: o **Administrador** vê todas; o **Consultor** vê só o(s) cliente(s) da carteira dele e a(s) unidade(s) a que está vinculado; o **cliente** só a própria. A régua/base **anônima** continua sendo contra a base inteira para todos (só a lista com nomes é filtrada; nenhum número de outro cliente é exposto).
- **Comparar uma unidade com as DEMAIS do mesmo cliente.** Ao focar uma unidade (quando o cliente tem 2+ unidades), aparece um seletor **“Comparar com:”** com duas opções: **“Base geral de unidades”** (todos os clientes, como antes) ou **“Outras unidades deste cliente (N)”**. Ex.: comparar a unidade **Araçá** com as outras unidades **Gerdau**. A régua, os cards e a lista de unidades passam a mostrar a posição **dentro do próprio cliente**. A comparação intra-cliente é anônima (posição relativa), exige pelo menos 2 unidades e usa as unidades reais daquele cliente.

## V 2.99.1 — 08/12/2026

**Dois acertos relatados: fatores "fantasmas" em "sem graduação" e cases salvando incompletos.**

- **Fatores "Iluminação" que aparecem em "revisar" mas não existem na AEP (relato da Vivian — Gerdau/Porto-Vitória).** Causa: esses registros têm o nome de fator **"Iluminação"**, mas o catálogo do checklist usa **"Condições visuais precárias (iluminação insuficiente)"**. O Inventário de Riscos desenha uma linha por fator do catálogo e casa por **nome exato** — então um fator com nome fora do catálogo **nunca aparece na AEP** (e o "Abrir" não acha nada), mas ficava na notificação. Correção: a notificação "sem graduação / criticidade / segmento" passa a **ignorar fatores de AEP cujo (Grupo, Fator) não existe no catálogo** (não dá para corrigi-los pela tela mesmo). No ambiente atual isso tira 30 avisos falsos (28 Gerdau — incluindo os 7 da Vivian, 1 Kimberly, 1 Tenaris). *(Esses registros com nome abreviado — 140 "Iluminação", 23 "Ruído", 6 lixo "Existe Fator de Risco?" — podem ser normalizados/limpos no banco à parte, sob confirmação; a maioria tem graduação e conta nos gráficos pelo posto.)*
- **Cases salvando incompletos (posto, descrições, risco atual, ação vinculada em branco).** Causa: o formulário de case era **reconstruído do zero a cada `render()`** — inclusive em re-render de **segundo plano** (sincronização ao voltar para a aba, atualização de outra coleção). Isso recriava o formulário a partir do registro salvo e **apagava os campos ainda não salvos**. Correção: o formulário (1) **não é reconstruído enquanto o usuário está digitando nele** e (2) **mantém uma cópia de trabalho persistente** entre re-renders, zerada só quando o usuário salva, cancela ou abre outro case. Agora o que é preenchido não se perde.

## V 2.99 — 08/12/2026

**Desempenho — Plano de Ação e salvamento mais rápidos.** Relatos de lentidão para carregar/salvar com o volume atual de dados (planoAcao ~13 mil ações, fatorRisco ~8,9 mil). Diagnóstico ao vivo (sem alterar nada): a aba de Plano de Ação desenhava **todas as ~13 mil linhas de uma vez** (cada uma com campos de edição) e, a cada salvamento, ainda disparava **duas renderizações completas** (uma síncrona + a agrupada). Correções, sem perder nenhuma informação:

- **Lista do Plano de Ação em lotes.** A lista passa a desenhar **150 ações por vez**, com botões **“Mostrar mais (+150)”** e **“Mostrar todas”**. Os contadores por status, os filtros e a busca continuam sobre o **total filtrado** (nada muda nos números) — só o desenho da tabela é paginado, o que elimina o travamento ao abrir/editar.
- **Sem renderização dupla ao salvar.** Salvar, cancelar, reativar, excluir ou aprovar uma ação deixou de disparar uma renderização completa síncrona redundante; o re-render pesado agora é **agrupado** (como já era para as atualizações do banco). O valor salvo aparece na hora na lista.
- **Filtros do Plano instantâneos.** Trocar Cliente/Unidade/Setor/Status ou buscar não dispara mais a renderização global (esses filtros são locais à lista) — responde na hora.
- O conteúdo, os cálculos e os gráficos continuam idênticos; a mudança é só de desempenho/responsividade.

> Observação sobre o tempo para **entrar** no sistema: a medição mostrou que o maior peso na primeira carga é o **“cold start”** do servidor (as funções do Azure “acordando”) somado ao volume de dados; isso se resolve no lado da infraestrutura (manter o backend aquecido / plano com “Always On”), não no código do site. Posso detalhar essa recomendação à parte.

## V 2.98 — 08/12/2026

**Geração de laudo (AEP e AET) não trava mais a página.** Relato do Alexandre: ao gerar o laudo, a aba congelava e o navegador perguntava “aguardar ou sair da página”.

- **Causa.** O desenho do PDF era 100% síncrono — duas passadas (medição + final) e o empacotamento final — sem devolver o controle ao navegador. Em laudos grandes (muitos postos/fotos), a thread principal ficava ocupada por muito tempo e o navegador acusava a aba como “não respondendo”.
- **Correção.** A geração passou a **ceder a thread** entre as passadas, antes do empacotamento e a cada poucos postos/blocos. Assim o navegador **repinta e segue responsivo** durante a geração — sem o aviso de “aguardar ou sair”.
- **Progresso ao vivo.** Enquanto gera, a mensagem mostra o andamento (ex.: “posto 12/45”, “montando PDF”, “montando Word”), deixando claro que está trabalhando, não travado.
- **O conteúdo do laudo é idêntico** — a mudança é só de desempenho/responsividade; nada no PDF ou no Word muda. Vale para AEP e AET.

## V 2.97 — 08/12/2026

**Notificações que “não diminuíam” + importação de laudo que duplicava fatores.** Caso relatado pela Sabrina (Ultragaz): várias notificações que não baixavam mesmo depois de ela atualizar tudo.

- **Causa.** Uma importação de laudo em massa (27/11/2026) criou **cópias repetidas** de fatores de risco do mesmo posto (ex.: um fator com 13 cópias idênticas, todas sem graduação). O checklist mostra cada cópia como uma linha; ao graduar a que aparece, as cópias continuavam “sem graduação” e o contador não caía. A raiz: no importador, o casamento com o fator já existente era calculado **antes** do loop de gravação, então, quando o PDF trazia o mesmo fator repetido para o posto, cada ocorrência virava um registro novo.
- **Importação blindada (dedup no mesmo run).** Agora, ao importar, se o mesmo fator (posto + grupo + fator + circunstância) já foi criado naquela importação, o sistema **completa aquele registro** em vez de criar outro. Não duplica mais.
- **Contador resiliente a duplicata.** As notificações de ajuste (fatores sem graduação / sem criticidade / sem segmento) passam a ser contadas **por posto + fator (+ segmento)**: cada um aparece **uma vez** e, se **qualquer** cópia já estiver preenchida, o grupo sai da lista. Assim, ao preencher o que a tela mostra, o número cai de verdade.
- **Limpeza de dados (Ultragaz).** Foram removidos **58 registros duplicados vazios** da Ultragaz (sem graduação, severidade, segmento, histórico ou ação vinculada), mantendo sempre ao menos 1 registro por posto+fator — nenhum fator real, graduação, ação ou histórico foi perdido. Com isso, “sem graduação” caiu de 95 para 37 (os reais). As demais empresas não precisaram de limpeza.

## V 2.96 — 08/12/2026

**Avaliação de Ergonomistas: opção “Não avaliar neste ciclo” (dispensa).** No editor da avaliação (Coordenação → Avaliação de Ergonomistas), o coordenador pode marcar **“Não avaliar este ergonomista neste ciclo”** e informar um **motivo** (obrigatório, mín. 5 caracteres). Serve para casos como admissão recente, afastamento/férias ou sem atividade no período.

- Ao marcar, o checklist e o cálculo de nota ficam ocultos — a dispensa **não gera nota**.
- A dispensa **satisfaz o ciclo obrigatório**: aquele ergonomista sai das **pendências** e dos **lembretes** do coordenador (sino e e-mails do job trimestral), porque passa a existir um registro no ciclo.
- Na lista aparece a tag **“Não avaliado”** (com o motivo no tooltip); no painel ele é contado em **“Não avaliados (dispensa)”** e fica fora do ranking e das médias de nota.
- Reversível: basta desmarcar e preencher o checklist normalmente. Nenhum dado existente foi alterado.

## V 2.95 — 08/12/2026

**Correção: “Evolução do risco” mostrava “Reavaliação no inventário de riscos” sem a ergonomista ter feito nada.** Caso relatado pelo Alexandre (histórico do risco Moderado→Alto em 24/11/2026 que a ergonomista não fez).

- **Causa.** Ao **salvar o Inventário de Riscos**, o sistema recalculava a graduação pela matriz do cliente (severidade × probabilidade). Em fatores **importados de laudo antigo**, a graduação veio gravada “exatamente como chegou” e nem sempre batia com o que a matriz calcula. Resultado: ao salvar, o sistema “corrigia” sozinho o valor E registrava uma **reavaliação falsa** no histórico — mesmo sem ninguém mexer na severidade/probabilidade.
- **Correção.** Agora, ao salvar o inventário, **só recalcula a graduação e registra histórico quando houve mudança real**: a ergonomista alterou severidade/probabilidade, ou a matriz do cliente mudou, ou um risco eliminado foi reaberto. Se nada disso mudou, o sistema **preserva a graduação que já estava** (não recalcula por cima) e **não** cria entrada no histórico. Some o “acusa evolução onde não houve”.
- **Importante — dados existentes.** Esta correção para os registros **novos** dali em diante; as entradas falsas de 24/11 que já estão no histórico **não** foram apagadas (isso é uma limpeza de dados à parte, que faço só com seu ok). Nenhum dado foi perdido.

## V 2.94 — 08/12/2026

**Notificações: fatores “sem graduação” fantasmas + botão “Abrir” que não abria.** Caso relatado pela Vivian (11 fatores “sem graduação” que ela não encontrava nas análises; o “Abrir” não fazia nada).

- **Fatores órfãos/stale saem da revisão.** As notificações “Fatores sem graduação / sem criticidade / sem segmento — revisar” passam a ignorar registros órfãos: fator de AET cujo “AET Id” não existe mais, ou cujo fator (`AET Fator` = uid) não está mais em nenhuma atividade da AET; e fator de AEP cujo posto (Cliente+Unidade+Setor+Posto) não tem nenhuma avaliação. Assim a lista só mostra fatores que realmente existem numa análise atual — some o “acusa erro onde não há”.
- **Botão “Abrir” robusto.** Agora sempre abre algo útil: a AET (quando o fator ainda está nela), a AEP (Inventário de Riscos) ou o detalhe do fator. Antes, para um fator órfão, o `avaliacaoDoFator().abrir()` caía numa AET vazia ou não fazia nada.
- Diagnóstico feito pelo código (não consegui ver os dados ao vivo da Vivian). Se algum dos 11 for um fator REAL ainda sem graduação numa AET/AEP válida, ele continua aparecendo e o “Abrir” agora leva direto para corrigir.

## V 2.93 — 08/12/2026

**KPIs recorrentes: riscos do inventário abastecem o mês seguinte automaticamente.** As colunas de risco (Altíssimo, Alto, Moderado, Baixo, Trivial) do “Preenchimento KPI recorrentes” passam a **puxar do mês anterior** a partir de dezembro/2026 (nov → dez → jan/2027 → …), tanto os **números** quanto a **adição/remoção de linhas**:

- Ao abrir um mês (dez/2026+), ele é conciliado com o mês anterior: linhas novas entram, linhas que sumiram (e não foram editadas) saem, e cada valor de risco segue o mês anterior **enquanto não for editado à mão** naquele mês. Se o mês anterior mudar depois, o mês seguinte acompanha — até você digitar um valor próprio.
- Edição manual “ganha”: ao digitar um número diferente, aquele valor passa a ser do mês (rastreado por `_carry_<risco>`). Uma linha removida à mão (`RemovidasAnterior`) não é trazida de volta.
- Vale só de dezembro/2026 em diante; os meses históricos (até novembro/2026) não são alterados. Demais KPIs (previstos/realizados, contadores) seguem como antes.

## V 2.92 — 07/12/2026

**Plano de Ação: status “Cancelada” + excluir ações manuais.** Dois ajustes nas ações:

- **Status “Cancelada” com justificativa.** Botão **“Cancelar”** na linha (ações não concluídas): o ergonomista informa uma justificativa por escrito (mínimo de 10 caracteres, exigida também no servidor) e a ação passa a **“Cancelada”** (cinza). Ela deixa de contar como pendente/atrasada, para de disparar lembretes (sino, e-mails e o job diário), e a **quantidade de ações canceladas entra nos gráficos de status** (donut “Todas as ações”, por setor, por responsável) e no filtro de Status. **“Reativar”** desfaz. Guarda quem cancelou, quando e a justificativa (`Cancelada Por/Em`, `Justificativa Cancelamento`).
- **Excluir ações incluídas manualmente.** Botão **“Excluir”** apenas nas ações lançadas à mão (“+ Nova ação (manual)” — sem `Fator Risco Id` e origem não AET/Psicossocial). Ações geradas por uma AEP, AET ou Psicossocial **não** podem ser excluídas aqui (trava no frontend e no backend: `409`); elas saem editando o fator na avaliação, preservando o Inventário.

## V 2.91 — 07/12/2026

**Correção: edição das ações do Inventário (AEP) “não salvava”.** Ao editar uma ação existente de um fator no Inventário de Riscos e clicar em **“Salvar e continuar editando”**, a edição parecia não persistir — ao reabrir, voltava o texto antigo. Diagnóstico: a gravação (backend e cache) estava correta; o problema era o índice de ações por fator em memória (`BI.Acoes`), memoizado por referência+tamanho do array. Editar uma ação existente atualiza o registro **no mesmo lugar** (mesma referência e tamanho), então o índice continuava devolvendo o objeto **antigo**, e a lista reaberta mostrava o texto anterior. Correção: o índice passa a ser invalidado sempre que a coleção `planoAcao` muda (`invalidarIndice`, chamado em `aoAtualizarColecaoDB`). Afeta também a tabela do Inventário e os laudos, que liam do mesmo índice. Nenhum dado foi perdido — as edições anteriores estavam salvas no banco; só não apareciam até recarregar a página.

## V 2.90 — 07/12/2026

**Gestão do Plano de Ação: ordenar por número da ação.** Novo seletor **"Ordenar"** na barra de filtros da aba. A lista agora sai **sempre em ordem numérica** (número da ação), do menor para o maior por padrão. Opções:

- **Nº ↑ (menor → maior)** — padrão.
- **Nº ↓ (maior → menor)**.
- **Agrupado (cliente · setor)** — a ordenação antiga, para quem preferir.

A ordenação é numérica de verdade (A-2 vem antes de A-10, não "10 antes de 2"). Ações sem número ficam no fim. O número de cada ação aparece na coluna "Ação" (ex.: A-07).

**Lançamento oficial + Ajuda completa.** A 2.90 passa a ser o **lançamento oficial** do sistema (status). A página de **Ajuda** foi atualizada de ponta a ponta:

- **Manual (“Como usar”)**: novas seções passo a passo para Dashboard, Benchmark, Notificações, Coordenação, Ergonomista (agenda e cronogramas), Cases, Contratos & Budget, Modo Apresentação/Demonstrativo, níveis de acesso por unidade/setor e a contabilização AET×AEP no mesmo posto. Seções antigas atualizadas (menu, ordenação do Plano de Ação).
- **Fluxos (BPMN)**: novos fluxos de Avaliação de ergonomistas/KPIs, Case (antes/depois), Agenda/cronograma e Modo Demonstrativo.
- **Indicadores**: dicionário com os grupos de Benchmark e Coordenação.
- **Versão**: a aba passa a mostrar a 2.90 como lançamento oficial + destaques da linha 2.x. Todo o histórico anterior (1.0 a 1.46) foi preservado em `docs/historico-versoes-1x.md` e a linha 2.x segue neste changelog. Nenhum dado do sistema é afetado — a Ajuda é conteúdo estático.

## V 2.89 — 04/12/2026

**Modo demonstrativo isolado de verdade e com Psicossocial preenchido.** Dois vazamentos corrigidos e mais dados no demo:

- **Psicossocial (Diagnóstico organizacional):** antes mostrava os clientes REAIS do SIGE e sem resultados. O módulo roda num iframe com fetch próprio, que não recebia o marcador de demo. Agora o iframe também envia o cabeçalho de demonstração (via sessionStorage compartilhado), e o backend passa a enxergar **só a Empresa Demonstrativa**. Além disso, o seed grava os "números resumidos" (pessoas, respostas, adesão, ISO 45003, graduação dos GHEs) direto na empresa demo, então o **Painel geral já aparece preenchido** — sem precisar clicar em "Atualizar números".
- **Cadastro interno (ergonomistas, certificados, usuários) e demais coleções globais:** não apareciam filtrados no demo, então vazava gente/dado real. Agora as coleções globais respeitam o modo demo pela flag `Demo` no documento: no modo demo só aparecem os itens `Demo:true`; fora dele, esses itens somem e os reais nunca aparecem no demo. Os usuários reais ficam ocultos no modo demo.
- **Seed do demo** agora cria **ergonomistas e certificados de calibração** de demonstração (para os laudos terem responsável técnico/executor) — isolados, ids fixos (recriar não duplica).
- Exceções sempre visíveis (necessárias ao app): nomes de tipos de ação e modelos de laudo.

## V 2.88 — 04/12/2026

**Correção urgente: a Empresa Demonstrativa não dispara mais e-mails.** Ao criar/recriar a demonstração, o sistema gravava dezenas de ações "concluídas sem evidência" e cada uma disparava um e-mail de notificação (enxurrada na caixa de entrada). Agora **nenhuma notificação por e-mail é enviada para a empresa demo**, em nenhum momento:

- Na gravação (`notificarPlanoAcao` e `notificarAcaoPsico`): retorno imediato quando `EmpresaId === "empresa-demo"`, antes de qualquer envio.
- No job diário de lembretes do Plano de Ação: as ações e evidências pendentes da empresa demo são filtradas fora.

## V 2.87 — 04/12/2026

**O modo demonstrativo agora "só funciona".** Antes, ao entrar no modo demonstrativo sem ter criado a Empresa Demonstrativa, você caía numa tela vazia ("Sem dados para o filtro atual"). Agora, ao clicar em **🎦 Demonstrativo**, o sistema verifica se a demonstração já tem dados e, se estiver vazia, **cria tudo automaticamente** antes de entrar (com uma tela de progresso). Mudanças:

- Ao entrar no modo demo, se a Empresa Demonstrativa não existir, o seed completo roda sozinho (empresa, unidades, AEP + AET em todos os postos, fatores, plano de ação, psicossocial, colaboradores, HHT, absenteísmo, restritos, laudos, ações de absenteísmo e cases). Overlay de progresso enquanto prepara.
- Nova opção **↻ Recriar dados demo** na faixa do rodapé: regera os dados da demonstração sem sair do modo (útil se quiser um conjunto novo na hora). Só mexe na empresa demo.
- O seed virou chamável em modo silencioso (sem confirmações) para esses fluxos automáticos.

## V 2.86 — 04/12/2026

**Modo demonstrativo com um botão (sem precisar de login nem e-mail).** Agora o Administrador entra numa "versão demonstrativa" do próprio sistema com um clique — não precisa criar login nem vincular e-mail. No topo, ao lado de **Apresentação**, aparece o botão **🎦 Demonstrativo** (só para Administrador). Ao clicar, o sistema recarrega mostrando **apenas a Empresa Demonstrativa**, com todas as telas preenchidas para apresentar. Uma faixa no rodapé avisa que você está no modo demonstrativo e traz o botão **"Voltar ao SIGE oficial"** (o próprio botão do topo também volta). Mudanças:

- Botão **🎦 Demonstrativo** no topo (barra de exportação), visível só para Administrador. Entra/sai do modo; no modo demo ele vira **"Voltar ao SIGE"**.
- Enquanto o modo está ligado, toda chamada à API leva o cabeçalho `x-sige-demo: 1`; no backend (`shared/tenant.js`) o Administrador passa a ser tratado **exatamente como um login demonstrativo** — vê só a empresa demo e qualquer escrita fica confinada a ela. Reaproveita todo o isolamento da v2.76.
- Estado guardado em `sessionStorage` (persiste ao recarregar, some ao fechar a aba). O toggle recarrega a página para refazer o carregamento já no escopo certo.
- **Isolamento total:** fora do modo demo, a Empresa Demonstrativa continua invisível em todas as telas do SIGE oficial — os dados demo não poluem nada.
- É por requisição e só para Administrador: ninguém mais consegue forçar o modo demo, mesmo enviando o cabeçalho.

**Empresa Demonstrativa mais completa.** O seed da Empresa Demonstrativa agora também preenche, além dos módulos que já tinha (cadastros, AEP + AET em todos os postos, fatores, plano de ação em todos os status, psicossocial, colaboradores, HHT, absenteísmo, restritos, HSE): **laudos no histórico** (AEP e AET por unidade), **ações do plano de absenteísmo** (coleção própria, em vários status) e **cases antes/depois** (aprovados e pendentes). Tudo escopo da empresa demo e isolado. Os módulos de **coordenação globais** (agenda, cronograma, avaliação de ergonomistas, 1:1, KPIs, Contratos) ficam de fora de propósito: são globais, não ligados a empresa, e preenchê-los vazaria para o SIGE oficial. `caseErgo` entrou no expurgo automático da lixeira (é por empresa).

## V 2.85 — 03/12/2026

**Histórico/evolução do risco saiu do laudo (é controle interno).** A evolução do risco (risco inicial → mudanças ao longo do tempo) continua nos **gráficos de evolução** e no detalhe do fator, mas **não aparece mais no laudo** (AEP PDF, AEP Word e AET). O laudo mantém o **risco atual** por fator e as ações. Mudanças:

- Removida a linha "Evolução do risco" de cada fator (PDF, Word e AET).
- A seção "Evolução dos riscos" virou **"Resumo dos riscos (situação atual)"** — tabela com Setor·posto, Fator, Segmento e **Risco atual** (sem "Risco inicial" nem "Evolução").
- Seção 10 passou a se chamar só **"10. Plano de ação"**; a 8.3, **"8.3 Recomendações e medidas de controle"** (saiu a caixa "Como a evolução do risco é registrada").
- A tabela de "Riscos eliminados" perdeu a coluna "Evolução" (mantém Fator, Segmento, Eliminado em).

*(`js/laudo.js`, `js/laudo-docx.js`, `js/laudo-aet.js`, `js/laudo-textos.js`.)* Service worker subiu para `sige-v200`.

## V 2.84 — 03/12/2026

**Histórico de risco manual — agora onde o usuário realmente abre o fator.** No v2.83 o editor ficou só no formulário completo do fator; mas no Inventário o fator é aberto pelo **detalhe do risco** (clicar na linha), que mostrava o histórico só para leitura. Agora, nesse detalhe, há **"✏️ Editar / trazer histórico antigo (manual)"** (bloco recolhível): define a graduação inicial, lança mudanças com data/motivo e clica **"Salvar histórico"**. Vale para fatores de AEP e de AET. O editor segue também no formulário completo do fator. *(`js/app.js`.)*

Service worker subiu para `sige-v199`.

## V 2.83 — 03/12/2026

**Histórico de risco manual na AEP/AET.** No formulário de cada fator de risco (Inventário de Riscos — vale para fatores de AEP e de AET) há uma nova seção **"📈 Histórico de risco (trazer histórico antigo)"**: o ergonomista define a **graduação inicial** e lança **mudanças de graduação com data e motivo** (botão "+ Mudança de graduação"). Isso alimenta a **"Evolução dos riscos"** com o histórico anterior ao sistema. O risco **atual** continua sendo a graduação calculada; os eventos gerados pela conclusão de ações (Plano de Ação) aparecem marcados (⛓ do Plano) e são preservados. *(`js/app.js`.)*

Service worker subiu para `sige-v198`.

## V 2.82 — 03/12/2026

**Fatores de risco — AET supera AEP (dedup de fator) + "Trivial" de volta nos gráficos + ação manual no Plano.**

- **Gráfico "Fatores de risco (inventário)" por graduação (Visão Geral e Gestão de Riscos):** quando um posto tem fator da **AET** (gerada da AEP), os fatores **AEP** do mesmo posto deixam de contar — vale a graduação do fator da AET. Nas abas **"Riscos AEP"** e **"Riscos AET"** cada origem continua separada. *(Fecha a parte de "fatores" do pedido da contabilização AEP/AET.)*
- **"Trivial" voltou aos gráficos.** Graduações **"Trivial"** (e "Leve"/"Médio" acentuado) não estavam mapeadas no nível canônico e **sumiam** de todos os gráficos de risco. Agora "Trivial" entra na faixa **Baixo** (igual a "Muito Baixo"/"Tolerável"). *(`js/calc.js`.)*
- **Ação manual no Plano de Ação.** Novo botão **"+ Nova ação (manual)"** na tela do Plano de Ação: o ergonomista lança uma ação preenchendo todos os campos (posto, ação, responsável, prazo, conclusão e evidência — inclusive **evidência digitada**), sem precisar estar ligada a um fator. Útil para registrar **ações antigas já concluídas**. *(`js/app.js`.)*

*(`js/calc.js`, `js/app.js`.)* Service worker subiu para `sige-v197`.

## V 2.81 — 03/12/2026

**Risco por avaliação — a AET gerada da AEP passa a SUPERAR a AEP (não conta em dobro).** No gráfico **"Riscos ergonômicos (por avaliação)"** (Visão Geral e Gestão de Riscos → origem "Todos"), quando um posto (Cliente+Unidade+Setor+Posto+Cargo) tem uma **AET**, a **AEP do mesmo posto deixa de ser contabilizada** — o posto conta **1 risco**, pela graduação da AET (a mais fidedigna). Nas abas **"Riscos AEP"** e **"Riscos AET"** cada origem continua aparecendo separada (lá só entra uma origem, então não há o que superar). O drill-down acompanha a contagem. *Validado com dados reais (Gerdau Cotia): total caiu de 91 → 90, suprimindo a AEP do posto que já tem AET.* *(`js/calc.js`, `js/app.js`.)*

Service worker subiu para `sige-v196`.

## V 2.80 — 03/12/2026

**Painel de avaliações de ergonomistas — ranking de volta + gráfico em destaque.**

- **Ranking (classificação por nota) de volta, em destaque.** Voltou a lista ordenada dos ergonomistas (1º, 2º, 3º, com medalha), agora num bloco destacado no topo do painel.
- **Abre no ano certo.** O painel passa a abrir no ano que **tem** avaliações (antes abria em 2027 vazio e escondia o ranking/KPIs).
- **Gráfico com destaque para o 1º ciclo.** Com só um ciclo (dez/2026), o ponto aparece **maior e com o valor rotulado**; conforme entram mais ciclos, vira linha e se molda.

*(`js/aval-ergonomista.js`.)*

**Modo apresentação — anonimização de verdade em tudo.** Correção do que ainda vazava:

- **Varre a página inteira** (antes só o `<main>`), então os **filtros** do topo e modais também são anonimizados.
- **Selects/listas** (incluindo filtros nativos) têm os nomes trocados por apelidos, de forma reversível.
- **Campos digitáveis, buscas e placeholders** (ex.: “Buscar em Ultragaz…”) também.
- **Gráficos (Chart.js):** legenda, rótulos de eixo e tooltip passam a ser anonimizados por um hook global — vale para todos os gráficos, atuais e futuros. Testado: liga, anonimiza tudo e **volta ao original** ao desligar, sem erros.

*(`js/apresenta.js`.)* Service worker subiu para `sige-v195`.

## V 2.79 — 03/12/2026

**Removido o banner “Organizar as avaliações (AEP) — uma por posto e cargo”.** Postos/cargos iguais em **unidades diferentes** são avaliações **distintas** e devem ficar como estão — o sistema não mescla nem numera AEPs em lote mais. Se existirem duas análises iguais, ficam as duas do jeito que estão. A faixa de aviso (e o botão “Atualizar agora”) não aparece mais. *(A chave da AEP já considerava a Unidade.)* *(`js/app.js`.)*

Service worker subiu para `sige-v194`.

## V 2.78 — 03/12/2026

**Revisão (correções da prioridade 7).** Na revisão do lote 2.74→2.77 saíram dois ajustes na evidência digitada do plano de ação:

- Ação administrativa concluída pelo **ergonomista** com **evidência digitada** (sem foto) **não fica mais “Aguardando aprovação”** — conclui direto, como previsto. (Antes, o preparo dos dados só olhava anexos e marcava aprovação pendente.)
- A coluna de **evidência na lista do Plano de Ação** passa a mostrar **“Descrita”** quando a evidência foi digitada (antes aparecia “Sem evidência”).

*(`js/app.js`.)* Service worker subiu para `sige-v193`.

## V 2.77 — 03/12/2026

**1:1 e Feedback — “não realizado”, anotações e ações de desenvolvimento (prioridade 5).**

- **Status em vez de só “realizado”.** Para cada liderado, o 1:1 e o Feedback do mês agora têm **três estados**: Pendente, **Realizado** e **Não realizado** (antes só dava para marcar “realizado”). Marcar “Não realizado” já conta como registro do coordenador — **não fica mais pendente** nas notificações/e-mail.
- **Campo de anotações.** Ao escolher o status, abre um campo para registrar **o que foi conversado/combinado** no 1:1 / Feedback. O ergonomista vê as próprias anotações na tela dele.
- **Ações de desenvolvimento.** Em cada liderado dá para criar **ações de 1:1/Feedback** (ex.: um plano de melhoria, um estudo, uma meta), marcar **Concluir/Reabrir** e remover. Elas aparecem no **Dashboard 1:1 e Feedback** como **em andamento / concluídas**, por liderado, para acompanhar o desenvolvimento dos ergonomistas. O e-mail do dia 15 passou a considerar o novo status.

*(`js/umum.js`, `api/src/functions/lembretesPlanoAcao.js`.)*

**Plano de ação e Case — evidência / antes-depois DIGITADOS (prioridade 7).**

- **Plano de ação — evidência descrita.** Ações administrativas (ex.: manutenção de funções) não têm evidência física. Agora, ao concluir, o ergonomista pode **digitar a evidência** (campo “Evidência descrita — o que foi feito”) e isso **já vale como evidência** — conclui direto, sem precisar de foto/PDF e sem ficar aguardando aprovação. Foto/PDF continuam valendo normalmente. Regra aplicada também no servidor (`planoAcaoRegras.js`).
- **Case — antes/depois em texto.** Além da foto/vídeo, o ergonomista pode **digitar o antes e o depois** do case. A descrição aparece no detalhe do case e entra no **PPT** (inclusive no lugar da imagem, quando não há mídia).

*(`js/app.js`, `api/src/shared/planoAcaoRegras.js`, `js/cases.js`.)*

Service worker subiu para `sige-v192`.

## V 2.76 — 03/12/2026

**Empresa Demonstrativa isolada + login demonstrativo (prioridade 3).** A “Empresa Demonstrativa” deixa de poluir o SIG. Agora:

- **Login demonstrativo.** No cadastro de **Usuários** há a opção **“Login demonstrativo (só vê a Empresa Demonstrativa)”**. Marcado, o usuário só enxerga a empresa demo — **visão cliente e ergonomista** — e nada mais.
- **Isolamento total.** Os dados da empresa demo (`EmpresaId = empresa-demo`) **não aparecem em nenhuma dashboard, listagem ou filtro do SIG normal — nem para o Administrador**. O benchmark já a ignorava; agora todo o resto também. O Administrador continua podendo **criar/recriar** a empresa demo pelo botão de apresentação (a escrita é permitida; só a leitura some das telas normais).
- Regras aplicadas no servidor (`shared/tenant.js` + `entidades.js`): um login demo só lê/escreve a empresa demo; todos os demais nunca recebem os documentos dela. Flag `Demo` persistido em `usuarios` (`auth.js`, `usuarios.js`) e exposto em `/api/me`.

*(`api/src/shared/tenant.js`, `api/src/functions/entidades.js`, `api/src/functions/usuarios.js`, `api/src/functions/auth.js`, `api/src/functions/me.js`, `js/app.js`.)*

> Como usar: crie um usuário (ex.: `demo@elevalife.com.br`), marque **Login demonstrativo** e salve. Recrie a Empresa Demonstrativa pelo botão de apresentação, se ainda não existir. Entre com esse login para apresentar — ele só verá a empresa demo, e ela não aparecerá para mais ninguém.

**Agendamento dos lembretes de coordenação (GitHub Actions).** Novo workflow `.github/workflows/lembretes-coordenacao.yml`, que roda **1×/dia** e dispara os jobs de **1:1 e Feedback** e de **avaliação de ergonomistas** (cada um se auto-limita pela data). Usa o mesmo segredo `LEMBRETES_JOB_KEY`.

Service worker subiu para `sige-v191`.

## V 2.75 — 03/12/2026

**Painel de avaliações de ergonomistas — filtros, gráfico de evolução e ciclo obrigatório (prioridade 2).**

- **Filtros por período.** O Painel de avaliações (Coordenação) agora tem filtro por **Ano** e por **Ano inteiro / Semestre / Trimestre / Mês**. Os KPIs e as barras (nota por ergonomista, média por eixo) passam a respeitar o período escolhido.
- **Gráfico de evolução das notas.** Linha do tempo por **ciclo** (a cada 3 meses, começando em **dez/2026**): uma linha **Geral** (média das notas finais do ciclo) e uma linha por **ergonomista**. Cada ponto é a média das avaliações daquele ciclo.
- **Avaliação obrigatória a cada 3 meses.** Ciclos fecham em **dez/2026, mar, jun, set e dez de 2027** (e assim por diante), no último dia do mês. No mês de fechamento, o coordenador vê nas **Notificações** os ergonomistas vinculados a ele ainda **sem avaliação no ciclo**.
- **Lembrete por e-mail ao coordenador.** Novo job `POST /api/jobs/lembretes-avaliacao-ergo` (cabeçalho `x-job-key`), que dispara **3 vezes por ciclo**: no **dia 1** (≈ falta 1 mês), **15 dias antes** do último dia e no **último dia** do mês. Avisa cada coordenador dos ergonomistas vinculados ainda sem avaliação. `?force=1`, `?ano=`, `?mes=` (0-11) para testar.
- **Vínculo ergonomista ↔ coordenador.** Reutiliza o vínculo já existente em **Coordenação → 1:1 e Feedback → “Vínculos — quem coordena quem”** (mesma fonte, `umUmConfig`), para não haver dois lugares com a mesma informação. É lá que se define quem coordena cada ergonomista.

*(`js/aval-ergonomista.js`, `js/app.js`, `api/src/functions/lembretesPlanoAcao.js`.)*

> Para os e-mails do ciclo, agende `POST /api/jobs/lembretes-avaliacao-ergo` (mesmo `x-job-key` / GitHub Actions dos outros lembretes) — pode rodar **diariamente**; o job se auto-limita aos meses de fechamento e aos 3 dias-gatilho.

Service worker subiu para `sige-v190`.

## V 2.74 — 03/12/2026

Lote de ajustes (prioridades 1, 4, 6 e 8 do Alexandre). Os itens 2, 3, 5 e 7 (filtros/gráficos do painel de avaliações, login demonstrativo isolado, anotações e ações de 1:1, e evidência/antes-depois digitados) são maiores e vêm nas próximas versões.

**1) Modo apresentação — anonimização GLOBAL (novo `js/apresenta.js`).** Antes, só elementos marcados (`.ap-nome`/`.ap-dinheiro`) eram ocultados, então várias abas/sub-abas (ex.: Painel de avaliações) ainda mostravam nome/login do ergonomista, empresas e valores. Agora, ao ligar o modo apresentação, o sistema varre **todo o conteúdo renderizado** e troca por apelidos genéricos: clientes → “Cliente 01…”, unidades → “Unidade 01…”, pessoas (ergonomista/avaliador/gestor/responsável…) → “Pessoa 01…”, e-mails/logins → “usuario01@exemplo.com”, valores em R$ → “R$ •••”. Pega também telas abertas **depois** (sub-abas, modais) via MutationObserver e é **100% reversível** ao desligar. *(Obs.: rótulos dentro de gráficos em canvas não são alcançados pelo texto da página — há o utilitário `BI.Apresenta.rotulo()` para aplicar nos gráficos que usem nomes, a ligar caso a caso.)* *(`js/apresenta.js`, `js/app.js`, `index.html`, `sw.js`.)*

**4) Coluna “Unidade” ao lado de “Cliente”.** Incluída na **lista de AET** (print) e revisadas as demais tabelas do sistema: Inventário de fatores, Plano de ação, AET (cadastro), Mapa de risco, Absenteísmo, Compatíveis/Restritos. As tabelas que já traziam Unidade (AEP, Cases, Contratos, Colaboradores, Setores, Postos, Cargos, HHT) seguem iguais. *(`js/app.js`, `js/aet.js`.)*

**6) Cronograma de Validação — previsto editável mesmo sem AEPs.** No cronograma de **Validação**, o previsto mês a mês agora é editável diretamente pelo ergonomista (antes só o coordenador editava a meta), para os casos de validação sem AEP lançada no sistema. Avaliações e Blitz seguem com a meta definida pelo coordenador. *(`js/cronogramas.js`.)*

**8) Bug — unidade criada pelo ergonomista não ficava visível.** Quando um ergonomista (Consultor) restrito por unidade cria uma **unidade nova** dentro de um cliente, ela passa a ser **vinculada automaticamente ao login dele** (`UnidadesVinculadas`), para que ele veja as AEP/AET que montar nela. Só vale na criação, e só para quem já é restrito por unidade naquele cliente — quem enxerga o cliente inteiro (nível 0) não é rebaixado. *(`api/src/functions/entidades.js`.)*

Service worker subiu para `sige-v189`.

## V 2.73 — 01/12/2026

**Desempenho — correção de gargalo que travava com muitos dados.** Teste de carga com ~100× dos dados atuais (100 mil ações, 100 mil fatores, 40 mil avaliações). As agregações (dashboard, KPI, status) já eram rápidas (< 100 ms para 100 mil linhas). O problema estava numa verificação **O(n²)**: para cada ação do Plano de Ação o sistema varria TODA a lista de fatores de risco (para marcar ações “órfãs”), e isso roda no filtro do Plano **e na contagem de notificações a cada atualização de tela** — com muitos dados, ~1,7 s de congelamento por atualização (e pior em escala). Agora usa um índice (Set) reconstruído só quando os fatores mudam: **100 mil linhas em ~80 ms** (O(n²) → O(n)). As listas grandes já abrem paginadas (10–12 por página), então a tela não cresce sem limite. *(`js/app.js`.)*

Service worker subiu para `sige-v188`.

## V 2.72 — 01/12/2026

**1:1 e Feedback (novo módulo).** Três telas + notificação + e-mail:

- **Coordenação › “1:1 e Feedback”** (coordenadores = Administrador): defina em **Vínculos** quem coordena quem (os ergonomistas e também Dani/Felipe, que podem ser vinculados a você). Para cada liderado, marque mês a mês se o **1:1** e o **Feedback** foram realizados — **dois campos separados**, que salvam na hora, com a tira do ano para ver o histórico. Filtro por coordenador (abre no seu login).
- **Ergonomista › “1:1 e Feedback”**: o usuário vê o próprio histórico mês a mês (só leitura) e quem é o coordenador dele. Cada um só vê o seu (filtro no servidor por e-mail).
- **Coordenação › “Dashboard 1:1 e Feedback”**: previstos x realizados por mês (gráfico), por coordenador e por liderado.
- **Notificação + e-mail de pendência**: a partir do **dia 15**, o coordenador vê nas Notificações os liderados ainda sem 1:1/Feedback no mês, e recebe um **e-mail** (job `/api/jobs/lembretes-1a1-feedback`, dispara no dia 15).
- **Contabilização a partir de janeiro/2027** — meses anteriores não contam (dashboard, notificações e e-mail). As telas já abrem em 2027.

Coleções GLOBAIS novas: `umUmFeedback` (1 doc por liderado/ano) e `umUmConfig` (vínculos). Só o Administrador grava; o liderado lê só o dele. *(`js/umum.js`, `js/coordenacao.js`, `js/agenda-ergo.js`, `js/app.js`, `api/src/functions/entidades.js`, `api/src/functions/lembretesPlanoAcao.js`, `js/db.js`, `css/style.css`, `index.html`.)*

> Para o e-mail do dia 15 funcionar, é preciso agendar a chamada de `POST /api/jobs/lembretes-1a1-feedback` (cabeçalho `x-job-key`) — pode reaproveitar o mesmo agendamento (GitHub Actions) do lembrete do Plano de Ação; o job se auto-limita ao dia 15 e a 2027+.

Service worker subiu para `sige-v187`.

## V 2.71 — 01/12/2026

**Cases — vínculo com a ação concluída que o case representa.** No formulário de case (antes/depois), além do posto de trabalho, o ergonomista agora escolhe no campo **“Ação concluída vinculada”** qual ação do Plano de Ação aquele case representa. A lista mostra **apenas as ações concluídas** do cliente/unidade do case (nº da ação, setor/posto, descrição e data de conclusão) e se atualiza ao trocar o cliente ou a unidade. O vínculo é salvo no case e aparece no detalhe. *(`js/cases.js`.)*

Service worker subiu para `sige-v186`.

## V 2.70 — 01/12/2026

**Cadastro Interno — exclusivo do Administrador.** A aba **Cadastro Interno** (Ergonomistas, Certificado de Calibração, Usuários) estava aparecendo para o ergonomista (perfil Consultor). Agora ela só aparece para o **Administrador** (coordenador); ergonomista e cliente não veem mais essa aba. Reforço no código para também bloquear o acesso direto por link. *(`css/style.css`, `js/app.js`.)*

Service worker subiu para `sige-v185`.

## V 2.69 — 01/12/2026

**Laudo AET — sumário funcional no estilo do modelo.** O sumário foi refeito para ficar como o modelo enviado: título **“Sumário” centralizado** com régua; **nível 1 em MAIÚSCULAS e negrito** (número sem ponto, ex.: “5 MÉTODOS E METODOLOGIA UTILIZADA”); **nível 2 indentado em maiúsculas** (ex.: “5.1 ANÁLISE DA ORGANIZAÇÃO DO TRABALHO”); e agora também o **nível 3** (ex.: “5.4.1 Iluminação”, “5.4.2 Conforto acústico”, “5.4.3 Conforto térmico”), que antes não aparecia. Títulos longos (atividades) **quebram em duas linhas** com o número de página na última linha, linha pontilhada até a página (à direita) e cada item **clicável** (com marcadores no painel do PDF). Os subitens repetidos internos de cada atividade ficam fora do sumário, deixando a lista limpa como no modelo. *(`js/laudo-aet.js`, `js/laudo-padrao.js`, `js/laudo-blocos.js`.)*

Service worker subiu para `sige-v184`.

## V 2.68 — 01/12/2026

**Correção definitiva do desfoque “que fugia ao salvar” (fotos em pé).** Causa-raiz encontrada: ao girar a foto para a horizontal (automático nas fotos em pé, ou pelo botão “Girar”), a função de rotação deixava o contexto do canvas com a rotação de 90° AINDA ativa. Na conferência o preview usava uma cópia limpa, então aparecia certo; mas ao GRAVAR, o desfoque era desenhado nesse canvas com a transformação pendente e saía girado/fora do lugar (ou sumia). Agora a rotação zera a transformação ao terminar (save/restore), e o desfoque é gravado exatamente onde foi marcado — confirmado com foto real de celular (orientação EXIF), em pé e deitada, no toque e no arraste. *(`js/fotos.js`.)*

**KPIs recorrentes — volta a visão geral em tabela, com filtro.** A pedido da coordenação, o preenchimento volta a ser a **tabela de visão geral** (todos os clientes, todas as colunas), editável direto na célula — ideal para a gestão. Novidades mantidas: um **filtro** no topo (digite cliente/unidade para ver só aquela linha; vazio = todos); o botão ao lado do cliente/unidade agora **só adiciona** um novo cliente/unidade (o preenchimento é direto na tabela, sem “abrir”); **salvamento automático ao sair/trocar de mês/fechar** (não a cada tecla, para não fechar/recarregar no meio da digitação); e **linhas repetidas** (mesmo cliente+unidade) continuam sendo mescladas. *(`js/kpi-operacional.js`, `css/style.css`.)*

Service worker subiu para `sige-v183`.

## V 2.67 — 01/12/2026

**KPIs recorrentes — não fecha mais ao digitar, visão em linhas e sem duplicatas.** Três ajustes no preenchimento:

- **Digitar não fecha mais o card.** O salvamento a cada tecla disparava um re-render da aba que fechava a linha aberta. Agora o que você digita fica marcado como “não salvo” e é **gravado automaticamente ao trocar de mês/ano, mudar de página/aba ou fechar a página** (e no botão “Salvar agora”). Os cards permanecem abertos enquanto você preenche, mesmo que a tela atualize.
- **Visão em linhas (como antes).** As linhas do mês aparecem numa **lista**; clique em cada uma (cliente · unidade) para abrir e preencher — dá para abrir várias, com **filtro** para achar a linha e botões “Abrir todas / Fechar todas”. Para incluir um cliente/unidade novo, use “Adicionar / abrir”.
- **Sem linhas repetidas.** Linhas idênticas (mesmo cliente **e** unidade) são **mescladas** numa só automaticamente. Obs.: quando aparecem dois NOMES diferentes de cliente (ex.: “Haiku, a GCO” e “Haiku, a GCO do Brasil”), são dois cadastros distintos nos dados — use “Remover” na linha errada; o sistema não funde nomes diferentes sozinho para não apagar o cliente errado.

*(`js/kpi-operacional.js`, `css/style.css`.)*

Service worker subiu para `sige-v182`.

## V 2.66 — 01/12/2026

**Cases — campo “Posto de trabalho”.** O formulário de case (novo e edição) ganhou o campo **Posto de trabalho** para o ergonomista preencher (logo depois de Unidade). Ele aparece no título do case, no detalhe expandido da linha e também no cabeçalho do PPT gerado. *(`js/cases.js`.)*

Service worker subiu para `sige-v181`.

## V 2.65 — 01/12/2026

**Correção — desfoque “ia para outro lugar” nas miniaturas das fotos (o bug real).** A foto é salva certa (o desfoque é gravado exatamente onde o ergonomista marcou — confirmado para toque, arraste, foto em pé e giro). O problema estava só na EXIBIÇÃO das miniaturas: elas usavam `object-fit: cover`, que recorta a foto para preencher o quadradinho. Numa foto em pé (retrato), o `cover` cortava justamente o topo — onde fica o rosto — então o desfoque sumia da miniatura ou aparecia deslocado, dando a impressão de que “tinha ido para outro lugar”. Agora as miniaturas usam `object-fit: contain`: mostram a foto inteira, com o desfoque exatamente onde foi gravado, em qualquer orientação. Vale para as miniaturas da AET, dos cases/ações, dos campos de foto (AEP/Plano de Ação) e da galeria do laudo. O laudo em PDF já encaixava a imagem inteira, então lá nunca cortou. *(`css/style.css`, `js/app.js`.)*

Service worker subiu para `sige-v180`.

## V 2.64 — 01/12/2026

**Preenchimento dos KPIs recorrentes — por cliente/unidade e com salvamento automático.** Antes a tela era a planilha inteira (todas as linhas de todos os clientes), obrigando a rolar e arrastar para o lado. Agora o coordenador **escolhe o cliente e a unidade** e abre **só aquela linha** para preencher, num cartão organizado (sem rolagem lateral); dá para **abrir mais de uma linha** quando o ergonomista atende mais de um cliente (botão "Abrir para preencher" ou os atalhos "Abrir rápido" das linhas já existentes no mês). Cada número digitado é **salvo automaticamente** (sem precisar clicar em "Salvar" — fim do risco de esquecer e perder o preenchimento); um aviso mostra "✓ Salvo automaticamente · horário". Os % e o resumo do mês continuam calculados ao vivo, o abastecimento automático do SIGE segue igual, e as linhas dos outros clientes do mês são preservadas a cada gravação. *(`js/kpi-operacional.js`, `css/style.css`.)*

Service worker subiu para `sige-v179`.

## V 2.63 — 01/12/2026

**Anonimização — botão ✕ para apagar cada desfoque.** Os ergonomistas relataram que, ao salvar a foto, "o desfoque ia para o centro da imagem". A verificação mostrou que o desfoque que o usuário marca sai sempre no lugar certo (conferido para toque e arraste, foto em pé com giro automático e com o botão Girar). O desfoque "no centro" era, na prática, um **rosto detectado por engano pelo detector automático** (comum em fotos de veículo/interior, que acha um "rosto" no meio da imagem) e que o ergonomista não conseguia remover com facilidade. Agora **cada marcação tem um botão vermelho ✕ bem visível**: um toque nele apaga aquele desfoque — inclusive o detectado por engano. Continuam valendo "Desfazer último" e "Limpar marcações". *(`js/fotos.js`.)*

Service worker subiu para `sige-v178`.

## V 2.62 — 01/12/2026

**Notificações do ergonomista — nº da AEP/AET e abrir para editar.** Em todas as notificações de ajuste de fator (sem graduação, sem criticidade, sem segmento), a tabela agora mostra o **Nº da avaliação (AEP-NNN / AET-NNN)** com a inconsistência, e o botão **"Abrir"** já leva direto para **editar**: AET abre no editor da AET; AEP abre no checklist do Inventário daquele posto (antes abria só um detalhe em leitura). *(`js/app.js`.)*

**Correção — notificação pegava fator não selecionado (relato da ergonomista Vivian).** As notificações de fator estavam contando registros incompletos/“fantasma” — sem um fator escolhido e com "Existe Fator Risco" em branco — aparecendo como "sem graduação" mesmo sem o fator estar selecionado. Agora só entram os fatores **realmente selecionados** (com fator escolhido e "Existe Fator Risco = Sim"). Isso corrige a contagem (ex.: as 11 notificações da unidade Porto Vitória). *(`js/app.js`.)*

Service worker subiu para `sige-v177`.

## V 2.61 — 01/12/2026

**Anonimização — tocar no rosto já desfoca ali.** Os ergonomistas relataram que não conseguiam colocar o desfoque no rosto (só ficava um desfoque “no meio da foto”). O motivo: para adicionar um desfoque era preciso **arrastar** um retângulo; quem apenas **tocava/clicava** no rosto não adicionava nada (um toque só removia marcação), então sobrava apenas o rosto detectado automaticamente (em geral no centro). Agora, **tocar (ou clicar) em qualquer parte da foto adiciona um desfoque ali**; para uma área maior, continua dando para arrastar; tocar de novo em cima da marcação remove. *(`js/fotos.js`.)*

Service worker subiu para `sige-v176`.

## V 2.60 — 01/12/2026

**Anonimização de rostos — remover um desfoque feito errado.** Na tela de conferência de anonimização das fotos (AEP e AET), além de clicar numa marcação para retirá-la, agora há os botões **"↶ Desfazer último"** (remove a última marcação adicionada) e **"🗑 Limpar marcações"** (remove todas, com confirmação). O texto de ajuda da tela também deixa claro como remover um desfoque/tarja. *(`js/fotos.js`.)*

Service worker subiu para `sige-v175`.

## V 2.59 — 30/11/2026

**AET — botão "Salvar rascunho" (salvar e continuar depois).** No editor da AET há agora um botão **"Salvar rascunho"** ao lado do "Salvar AET". Ele grava a AET **como está** (status **"Em elaboração"**) para você sair e continuar depois, exigindo apenas a **identificação** (cliente, unidade, setor, posto, cargo e data) — não cobriga a preencher fatores, graduação, ferramentas, etc. Os fatores já nomeados (e suas ações) são salvos e voltam ao reabrir a AET em **AET › AETs**; fatores ainda sem nome são ignorados para não poluir o Inventário. Ao finalizar depois no "Salvar AET", a validação completa volta a valer e o status é promovido de "Em elaboração" para "A validar". *(`js/aet.js`.)*

Service worker subiu para `sige-v174`.

## V 2.58 — 30/11/2026

**Cases em lista (linhas).** A aba Cases deixou de abrir todos os cases expandidos (com vídeo) e passou a mostrar uma **tabela em linhas**: Cliente · Unidade · Mês · Risco (antes → depois) · Impacto · Ergonomista · Status. **Clicar numa linha expande** a mídia (antes/depois) e as ações (Gerar PPT, Aprovar/Reprovar, Editar/Excluir). O "Mês" é mostrado por extenso (ex.: "Setembro 2026"), pela data do case. *(`js/cases.js`, `css/style.css`.)*

Lembrete (sem mudança): o case **aprovado** abastece automaticamente a coluna "Cases reportados" do KPI operacional no **mês da data do case**, casando por cliente + unidade (um case de setembro entra no KPI de setembro). Cases pendentes não contam até serem aprovados.

Service worker subiu para `sige-v173`.

## V 2.57 — 30/11/2026

**Correção — case reportado pela ergonomista não aparecia para o ADM.** O campo "Cliente" do case é de texto livre (com sugestões). Quando o nome digitado não batia exatamente com um cliente cadastrado, o case era salvo com `EmpresaId = "GLOBAL"` e a listagem o descartava (regra que esconde dados de empresas não cadastradas) — então sumia para todos, inclusive o Administrador. Corrigido em dois pontos:

- **Bloqueio na gravação:** agora não dá para salvar um case sem **cliente cadastrado** — se o nome não corresponder a um cliente da lista, o sistema avisa e não grava (sem mais fallback "GLOBAL"). *(`js/cases.js`.)*
- **Recuperação dos cases órfãos:** os cases já salvos como "GLOBAL" voltam a aparecer para o **Administrador** (que vê tudo), para ele corrigir o cliente e aprovar. *(`api/src/functions/entidades.js`.)*

Service worker subiu para `sige-v172`.

## V 2.56 — 30/11/2026

**Notificações por papel (Administrador × Ergonomista × Cliente).** As notificações passaram a respeitar o papel do usuário:

- **Cliente (UsuarioCliente):** não vê **nenhuma** notificação (badge zerado e painel com "Você não tem notificações").
- **Administrador:** vê só o que é dele — a **cobrança do Plano de Ação** (ações atrasadas / perto do vencimento / não iniciadas, da carteira dele) e os **cases aguardando aprovação**. **Não** vê mais as pendências de ajuste técnico.
- **Ergonomista (Consultor):** vê as **pendências de ajuste** (análises faltando informações/fotos, avaliações sem fator, fatores sem graduação, sem criticidade e sem segmento corporal, importações pendentes).

**Nova notificação — Cases a aprovar.** Quem pode aprovar cases (Administrador ou e-mail na lista de aprovadores) passa a ser notificado dos **cases pendentes de aprovação** (aba Notificações + sininho de entrada + contador), com Cliente, Unidade, Data, Impacto e quem reportou, e botão "Abrir" que leva aos Cases. *(`js/app.js`, `js/cases.js`.)*

Service worker subiu para `sige-v171`.

## V 2.55 — 30/11/2026

**Correção — upload de mídia dos Cases (parte 2: "Erro interno").** Depois de liberar a coleção `caseErgo` para upload (v2.52), o envio passou a dar "Falha no envio: Erro interno" (500). Faltavam duas coisas no backend: (1) o mapeamento do **container de blobs** da coleção `caseErgo` (container `cases-midias`), e (2) a **criação do container sob demanda** no primeiro upload (como já era feito para `planoAcao` e `ergonomista`). Ambos corrigidos — agora o upload de foto/vídeo dos cases grava normalmente. *(`api/src/shared/blob.js`, `api/src/functions/arquivos.js`.)*

Service worker subiu para `sige-v170`.

## V 2.54 — 30/11/2026

**Correção urgente — AET no modelo Unimed voltou a usar a metodologia ElevaLife completa.** Na confecção da AET, clientes no modelo Unimed estavam presos ao "Checklist OCRA" (print + grau escolhido à mão, sem matriz e sem outras ferramentas). Agora o modelo Unimed usa a **mesma metodologia do padrão**: o ergonomista aplica **qualquer ferramenta** ergonômica e/ou informa **severidade × probabilidade** na matriz do cliente, e a graduação é calculada normalmente. O único extra do modelo Unimed continua sendo o campo livre **"Demanda"** (que sai na tabela do laudo Unimed). O antigo modo "só OCRA" foi aposentado. *(`js/aet.js`.)*

Service worker subiu para `sige-v169`.

## V 2.53 — 30/11/2026

**Gestão de Riscos — tabela do Inventário usa a tela toda.** A tabela do Inventário de Riscos ficava presa numa caixa de 360px, deixando muito espaço vazio embaixo. Agora ela cresce conforme a altura da janela (com mínimo de 360px), aproveitando a tela. *(`css/style.css`.)*

**Notificação — fatores sem segmento corporal.** Os fatores de risco ativos que estão **sem o segmento corporal acometido** viram notificação para o ergonomista (aba Notificações + sininho de pendências + contador). Psicossocial fica de fora (não tem segmento). Cada item tem botão "Abrir" que leva direto ao detalhe do fator para preencher o segmento. *(`js/app.js`.)*

Service worker subiu para `sige-v168`.

## V 2.52 — 30/11/2026

**Laudo de AET — modelo Unimed/SOU reformulado (igual ao modelo mais recente do cliente).** O modelo de laudo "Unimed" passou a sair com a formatação do modelo mais novo enviado pelo cliente (FedEx/SOU), **mantendo a metodologia ElevaLife** (ferramenta + severidade + probabilidade + graduação na matriz) — só muda o visual/edição do documento. Principais mudanças (só no modo Unimed; o modelo Padrão ElevaLife continua igual):

- **Capa própria:** logo do cliente no topo-direito e ao centro, título em cinza, bloco cadastral (empresa, unidade, CNPJ, endereço, cidade/UF/CEP) e "Cidade, Mês - Ano".
- **Cabeçalho/rodapé:** logo do cliente à esquerda + banner **SOU – Saúde Ocupacional Unimed** à direita em todas as páginas; rodapé com o número da página.
- **Paleta azul** (títulos, fios e detalhes) no lugar do verde do modelo Unimed antigo.
- **Metodologia é a da ElevaLife** (matriz): o caminho antigo "só OCRA, sem matriz" foi aposentado. Agora a AET Unimed usa a mesma confecção/avaliação do modelo Padrão.
- **Seções por cargo em tabelas tituladas** (faixa cinza): Descrição do Setor, Descrição da população, Descrição do cargo/atividades, Análise da Organização do Trabalho, Demandas Cognitivas e psicossociais, Análise do Posto, Visão Geral do Posto, Medições ambientais, Manifestações, Ciclo de Trabalho, Movimentação manual de carga, Análise Sistemática, Atividade NN, Recomendações específicas e **Diagnóstico Global** (sintetizado do risco do posto quando não preenchido).
- **Tabela de fatores com 6 colunas:** Fator de Risco · Demanda · Metodologia de estudo · Criticidade · Probabilidade · Grau de Risco (grau pintado pela cor da graduação).
- **Conclusão** com 11.1 Síntese dos Resultados, 11.2 Recomendações e Prioridades das Ações, 11.3 Integração ao Gerenciamento de Riscos Ocupacionais, 11.4 Acompanhamento e Revisão, e **Encerramento**, com os textos do modelo. (A numeração das seções é automática conforme o nº de cargos.)
- Correção: o título de nível 1 (ex.: "7.1") passou a respeitar a cor do tema (antes ficava sempre vinho).

*(`js/laudo-aet.js`, `js/laudo-padrao.js`, `js/laudo-blocos.js`.)*

**Correção — upload de mídia dos Cases.** Ao anexar foto/vídeo (antes/depois) de um case, o envio falhava com "Falha no envio: Coleção sem upload de arquivo: caseErgo". A coleção `caseErgo` não estava na lista de coleções autorizadas a receber upload no backend. Adicionada a regra (fotos e vídeos — JPEG/PNG/WEBP/GIF e MP4/MOV/WEBM/3GP/MKV/AVI), gravada com o EmpresaId do cliente. *(`api/src/functions/arquivos.js`.)*

Service worker subiu para `sige-v167`.

## V 2.51 — 27/11/2026

**Importação de AET por planilha (Inventário de Riscos) — Ultragaz.** Novo caminho para subir várias AETs de laudo externo de uma vez, por planilha, **centralizado em AET** (sem passar pela AEP):

- **Ponto de entrada na aba AET:** em **AET › Importar AET** há agora, além do leitor de PDF/Word, o botão **"🧩 Importar Inventário de Riscos (planilha)"**. *(`js/app.js`.)*
- **Fluxo 100% AET quando a planilha tem `Origem = AET`:** a importação cria os **fatores de risco** (Origem AET → aparecem em Gestão de Riscos e na dashboard), as **ações no Plano de Ação** (coluna "Ação de Eliminação" → Engenharia; "Controles Administrativos" → Organizacional; numeração sequencial por cliente; sem duplicar) e **uma avaliação de AET por posto** (aparece na aba AET e no gráfico de Avaliações). **Não cria AEP** nesse caso. *(`js/importador.js`, `js/app.js`.)*
- **A importação de AEP do sistema antigo continua igual.** O passo "não criar AEP" é acionado **apenas** quando todas as linhas da planilha são `Origem = AET`; planilha de inventário AEP (ou sem Origem) segue criando a **avaliação AEP** derivada como antes, e o import de laudo AEP em PDF (aba AEP › Importar Excel) está inalterado. *(`js/importador.js`.)*
- **Severidade/Probabilidade opcionais:** as colunas **Criticidade** e **Probabilidade** passam a ser **opcionais** — em branco, o fator entra **sem graduação**, para a ergonomista classificar (o sistema gera a notificação). Útil para as AETs narrativas, em que o laudo externo não traz a matriz. *(`js/app.js`.)*

Campos que a planilha não traz (Data da Análise, Ergonomista) ficam para a ergonomista completar; a Data da Análise usa a Dt Identificação da planilha ou, na falta, a data de importação (para a avaliação já entrar no gráfico). Os PDFs de cada unidade são anexados como laudo da AET à parte.

**Benchmark — tamanho da base de comparação:** o Benchmark passa a mostrar **quantas empresas e unidades** estão entrando na comparação. Há uma linha no topo ("Base de comparação atual: X empresa(s) · Y unidade(s)") e, na régua geral, a nota indica contra **quantas unidades/empresas** aquela posição está sendo comparada. *(`js/benchmark.js`, `css/style.css`.)*

Service worker subiu para `sige-v166`.

## V 2.50 — 26/11/2026

Lote de 6 solicitações (Alexandre):

**1. Restritos — gráfico "Restrições por região":** o diagrama agora conta **todos** os restritos por segmento, não só Lombar/Cervical. Antes exigia o nome exato com lado ("Ombro Direito"); um restrito cadastrado como "Ombro" (sem lado) não era contado e o gráfico ficava zerado. Agora colapsa a lateralidade (como o diagrama de absenteísmo) e joga segmentos que não existem no corpo (ex.: "Coluna", "Membros Superiores") em **"Não identificado"**, para nunca sumirem. A empresa demonstrativa passou a usar regiões válidas. *(`js/calc.js`, `js/app.js`.)*

**2. Nova aba Benchmark:** compara os indicadores da empresa com a **base inteira** (todas as empresas e unidades), de forma **anônima** — nunca mostra nome nem número de outro cliente, só a posição numa régua ("melhor que X% da base"), com N mínimo. Régua geral no topo + indicadores **agrupados** (Cobertura, Riscos, Plano de ação, Absenteísmo, Restritos), cada um com mini-régua. Inclui: **riscos por nível SEPARADO** (muito alto, alto, moderado, baixo, trivial) além do total alto/altíssimo; ações concluídas, em atraso e **não iniciadas**; absenteísmo com **taxa de frequência** (nº de atestados por milhão de horas-homem — HHT), **dias perdidos total** e **atestados total**; restritos **por 100 colaboradores e quantidade bruta** (⟐ = número bruto, para comparar volume). Comparativo entre as **unidades do próprio cliente** com **detalhe por unidade** (ver a régua e os indicadores de uma unidade específica). O **marcador** fica verde/amarelo/vermelho conforme a posição. A **equipe** (Administrador/Consultor) vê um **ranking identificado com TODAS as empresas da base** (independente da carteira/acesso de cada um) e pode alternar para a **visão do cliente** (anônima); o **UsuarioCliente** continua restrito à própria empresa e só recebe a versão **anônima** (sem nomes de outras empresas no payload). Tem também a opção **"Total ElevaLife"** (no seletor de empresa, só para a equipe): mostra os mesmos indicadores **somando todas as empresas** (cenário agregado). O benchmark **não conta a Empresa Demonstrativa nem empresas excluídas** (lixeira) — nem nos dados, nem no seletor de empresa (antes apareciam porque a rota lia o banco cru). *(`api/src/shared/benchmark.js`, `api/src/functions/benchmark.js`, `api/src/functions/entidades.js`, `js/benchmark.js`, `index.html`, `css/style.css`.)*

**3. Laudo agora fica salvo no histórico:** o laudo da AEP passa a ser **registrado no histórico de qualquer forma**, mesmo que o upload de um arquivo (PDF/Word) falhe — antes, qualquer falha no anexo cancelava o registro inteiro e o laudo sumia. Mesma robustez que o laudo da AET já tinha. *(`js/app.js`.)*

**4. Níveis de acesso do usuário cliente (automáticos pelo vínculo):** só a **empresa** marcada → vê tudo dela (nível 0); **unidade(s)** → só elas (nível 1); **setor(es)** → só esses setores da unidade (nível 2). Novo campo "Setores vinculados" no cadastro de usuário. *(`api/src/shared/tenant.js`, `api/src/functions/auth.js`, `api/src/functions/usuarios.js`, `js/app.js`.)*

**5. Carteira de cobrança do Administrador:** novo campo "Clientes sob gestão". O ADM continua **vendo tudo**, mas só recebe **notificações e e-mails de cobrança** dos clientes da carteira dele (em branco = recebe de todos). *(`api/src/functions/lembretesPlanoAcao.js`, `api/src/functions/me.js`, `api/src/shared/tenant.js`, `api/src/functions/auth.js`, `api/src/functions/usuarios.js`, `js/app.js`.)*

**6. Gráfico Avaliações (AEP/AET):** **filtro multi-mês** (seleção de um ou mais meses) e, ao clicar na bolinha, o **ergonomista que criou** a análise. A AEP já gravava o autor (auditoria do servidor) mas não aparecia no drill-down (coluna virtual não era aplicada); a AET ganhou as colunas de autor. Análises antigas mostram "-"; as novas gravam o autor. *(`js/app.js`, `css/style.css`.)*

**8. AEP — nada mais "junta" análises:** ao subir o laudo em PDF do sistema anterior, **cada posto/análise entra no SIGE exatamente como está no PDF** (mesma quantidade). Removida a sugestão por similaridade e a opção manual de ligar o posto a outra AEP — isso reduzia a quantidade de análises em relação ao laudo. A reimportação do **mesmo** laudo continua **atualizando** a AEP do mesmo posto (Setor+Posto+Cargo), sem duplicar. O banner **"Organizar as avaliações (AEP)"** (antes "Atualizar as avaliações para o novo formato") foi **mantido**, mas com **texto mais claro**: deixa explícito que, quando o mesmo posto já tinha uma avaliação, a mais recente é **mantida e completada** com os dados das demais (e com o que foi subido) — nada é apagado nem duplicado, só atualiza a que já existia. *(`js/aep-laudo-import.js`, `js/app.js`, `css/style.css`.)*

**7. Corretor ortográfico (pt-BR) no sistema:** ligado o corretor **nativo do navegador** em português nos campos de **texto livre** (descrições, observações, texto do laudo, ações recomendadas, diagnósticos, etc.) — grifa o erro e sugere a correção ao clicar com o botão direito. Fica **desligado** nos campos técnicos (CNPJ, CEP, telefone, e-mail, códigos, datas e números), onde só atrapalharia. Vale em qualquer tela, inclusive nas caixas de texto criadas dinamicamente (AET, editor de laudo). *(`js/app.js`.)*

Service worker subiu para `sige-v165`.

## V 2.49 — 24/11/2026

Aviso de atualização com "Minimizar" (Alexandre):

- O aviso de nova versão deixou de ser um overlay que **bloqueava a tela**. Agora tem o botão **"Minimizar (salvo depois)"**: ele fecha o aviso e deixa um **lembrete pequeno no canto** ("Atualização disponível · Atualizar"), para o ergonomista **terminar e salvar** o que estava fazendo sem pressa. Minimizar **para o relógio** (não recarrega sozinho).
- Quando a pessoa clica em **"Atualizar"** (no lembrete ou no aviso), o sistema **espera o save em voo terminar** antes de recarregar — não perde o último lançamento.
- Continua tendo o "Já salvei — atualizar agora" e, se ninguém interagir com o aviso cheio, ele atualiza sozinho em 2 minutos (como antes). *(`index.html`.)*

Service worker subiu para `sige-v164`.

## V 2.48 — 24/11/2026

Empresa Demonstrativa 100% completa — pronta para apresentar (Alexandre):

- **2 unidades, 5 setores por unidade, 15 postos por unidade (30 postos no total).** TODO posto tem **AEP e AET** (antes a AET ficava só em alguns postos, então “sumia” em certos filtros). Cobertura **100%** em todas as abas (Todas, AEP, AET, Psicossocial). Acabaram os “clica num tem, clica no outro não tem”.
- **Psicossocial completo nas 2 unidades e aparecendo no dashboard.** A causa de não aparecer: o dashboard do módulo Psicossocial lê a coleção **`psicoLaudo`** (laudo HSE-IT), que não estava sendo criada. Agora a demo cria: **laudo psicossocial** (tabela de 7 dimensões HSE-IT por unidade/grupo, com cores), **fatores Origem Psicossocial** (Gestão de Riscos) e o **questionário HSE-IT** (respondentes).
- **Riscos AET aparecem em qualquer filtro** (60 fatores de AET, em todos os postos, com unidade/setor preenchidos).
- **Absenteísmo do ano de 2026 inteiro** (espalhado nos meses, variado por setor) + **taxa de frequência com evolução** (HHT por setor nos 12 meses). **10 restritos** completos. Dias perdidos por segmento batem com o total.
- **Colaboradores** cadastrados por setor (operacionais + respondentes do HSE).
- **Tudo preenchido, sem pendências** (já que o foco agora é apresentar “tudo certo”).
- **Performance:** criação em **lotes paralelos** (antes ~800 chamadas em sequência, que travavam) — ficou em segundos.

Service worker subiu para `sige-v163`.

## V 2.47 — 24/11/2026

Empresa Demonstrativa: cobertura, psicossocial integrado, pendências e performance (Alexandre):

- **Bug da cobertura corrigido (postos cadastrados × avaliados).** Os cargos da demo estavam sendo criados sem o "Posto de Trabalho", então a chave não batia com as avaliações e dava "0 avaliados" mesmo havendo riscos. Agora os cargos saem completos — a cobertura mostra o número certo (AEP, AET, Total e Psicossocial).
- **Riscos Psicossociais integrados e aparecendo no dashboard.** Acabaram os "GHE — Setor" separados: o psicossocial usa o **mesmo cadastro de setor** da AEP/AET (gestão integrada — o setor é marcado como GHE). A demo cria **fatores Origem Psicossocial** (aparecem na Gestão de Riscos e na cobertura) **e** o estudo **HSE-IT** completo nos mesmos setores.
- **Mostra os dois estados também na cobertura:** há **postos cadastrados SEM avaliação** (pendentes), inclusive um posto **só com AET** (que, na aba "Todas", conta como avaliado, mas fica pendente na aba "AEP"), e um **GHE sem estudo psicossocial** (pendente na cobertura do Psicossocial).
- **Notificação "sem criticidade" também ignora fatores Psicossociais** (a graduação vem do HSE, não de severidade × probabilidade).
- **Performance:** a criação da demo passou a rodar em **lotes paralelos** (antes eram ~800 chamadas em sequência, que travavam bastante) — números e ids atribuídos na hora para não haver corrida. Ficou muito mais rápida.
- Tudo com números **variados** por setor e **consistentes** entre os gráficos (dias perdidos por segmento = total; taxa de frequência com evolução nos 6 meses).

Service worker subiu para `sige-v162`.

## V 2.46 — 24/11/2026

Notificação "sem criticidade" não cobra severidade de AET por ferramenta (Alexandre):

- **Correção.** A notificação "Fatores sem criticidade (severidade)" passou a **desconsiderar** os fatores de **AET avaliados por ferramenta ergonômica** (OCRA, REBA, RULA, etc.). Nessas AETs a graduação vem do **resultado da ferramenta**, não do cruzamento severidade × probabilidade — então a falta de criticidade é o comportamento correto, não uma pendência. O critério: o fator só é cobrado se foi avaliado pela **matriz de risco** ("Metodologia AET" = Matriz de risco, ou fator de AEP). *(`js/app.js` `fatorPrecisaCriticidade`.)*
- **Empresa Demonstrativa:** metade das AETs agora é gerada **por ferramenta** (graduação da ferramenta, sem severidade/probabilidade) e metade **por matriz** — para mostrar os dois métodos e confirmar que a notificação só cobra os de matriz.

Service worker subiu para `sige-v161`.

## V 2.45 — 24/11/2026

Cobertura AEP/AET e Empresa Demonstrativa completa (Alexandre):

- **Cobertura de avaliações — na aba "Todas", um posto com AEP OU AET já conta como avaliado.** Antes os tiles de cobertura contavam só AEP; agora, em "Todas", o posto coberto por AEP **ou** por AET entra como avaliado (na aba AEP conta só AEP, na AET só AET). *(`js/app.js`.)*
- **Empresa Demonstrativa muito mais completa, para mostrar TODAS as funções** — tudo com números **variados** (não uniformes) para os gráficos fazerem sentido:
  - **2 unidades**, ~114 colaboradores e **taxa de frequência com evolução** (lançamentos de HHT/Dias Úteis por setor nos últimos 6 meses, casando com os atestados).
  - **Absenteísmo variado por setor**, com segmento corporal e dias sempre preenchidos — o **gráfico de dias perdidos por segmento bate com o total**.
  - **Restritos variados por setor**, com todas as dimensões preenchidas (status, turno, gênero, segmento, datas) — os gráficos de restritos reconciliam.
  - **Estudo psicossocial completo** (GHEs nas 5 faixas, respondentes variados e ISO 45003).
  - **Mostra os dois estados**: a maior parte "tudo certo" e alguns casos **propositalmente incompletos** (AEP sem fator, fator sem graduação, fator sem criticidade) para demonstrar as **pendências/notificações**.
  - AEPs, fatores e ações continuam cobrindo todas as graduações e todos os status.

Service worker subiu para `sige-v160`.

## V 2.44 — 24/11/2026

Reimportação inteligente de laudo (só preenche o que falta) (Alexandre):

- Subir **o mesmo laudo de novo** passou a ser seguro: o sistema **identifica** a AEP (pelo posto: Cliente/Unidade/Setor/Posto/Cargo) e cada fator (pelo nome) e **atualiza no lugar** — **nunca duplica** avaliações nem fatores, e **não recria** ações que já existem.
- **Não estraga o que já está preenchido.** A importação passou a ser **só-preenchimento** por padrão (antes ela sobrescrevia): campos do cabeçalho e textos dos fatores que já têm conteúdo são mantidos; só os **vazios** são preenchidos com o laudo. *(`js/aep-laudo-import.js` — `sobrescrever: false`.)*
- **Recupera a criticidade/graduação que faltava.** No fator já existente, se a **severidade, a probabilidade ou a graduação** estiverem em branco, a reimportação agora **preenche** a partir do laudo (usando a leitura correta da escala da matriz — v2.40, ex.: Gerdau Brando/Moderado/Sério/Crítico). Isso resolve, via reimportação, os fatores que tinham entrado sem severidade.
- A tela de **Conferência** continua mostrando, posto a posto, qual AEP do sistema cada seção do laudo vai atualizar — dá pra revisar/trocar antes de confirmar.

Service worker subiu para `sige-v159`.

## V 2.43 — 24/11/2026

Exclusão em cascata + limpeza de fatores/ações órfãos (Alexandre):

- **Excluir uma AEP agora leva junto os fatores e as ações daquele posto** (como a AET já fazia). Antes, excluir a avaliação deixava os fatores de risco no Inventário e as ações no Plano de Ação — "soltos" (órfãos). Ações já trabalhadas (com responsável, prazo, conclusão ou evidência) ficam como histórico, mas **não aparecem mais** no Plano de Ação ativo. Só apaga os fatores do posto se não houver outra AEP no mesmo posto. *(`js/app.js`.)*
- **Excluir um fator de risco** também leva junto as ações dele (as intocadas).
- **Filtro defensivo:** o Plano de Ação (lista, indicadores, sininho e contagem de notificações) passou a **esconder ações órfãs** — ligadas a um fator que não existe mais. Ações de psicossocial nunca são afetadas.
- **Novo botão de Administrador "🧹 Limpar fatores/ações órfãos"** (Cadastro → Empresas): remove de todas as empresas o que ficou solto de avaliações já excluídas — fator Origem AEP sem nenhuma AEP no posto, fator Origem AET cujo "AET Id" sumiu, e ações ligadas a fatores que não existem mais. Mostra a contagem e pede confirmação. *(`js/app.js` `limparOrfaos`.)*

Service worker subiu para `sige-v158`.

## V 2.42 — 24/11/2026

Empresa Demonstrativa — base completa para apresentações comerciais (Alexandre):

- O antigo botão “empresa de exemplo” (só psicossocial, restrito ao Alexandre) virou **“✨ Criar/recriar Empresa Demonstrativa”**, agora visível para **qualquer Administrador** (Cadastro → Empresas). Recria do zero se já existir. *(`js/app.js`.)*
- Cria a **“Empresa Demonstrativa”** com dados fictícios **completos** cobrindo todos os módulos, para demonstração comercial:
  - **40 AEPs** (2 unidades, 9 setores, 40 postos/cargos), **103 fatores de risco** cobrindo **todas as graduações** (Muito Baixo → Altíssimo) e **104 ações** no Plano de Ação cobrindo **todos os status** (Não iniciada, Em andamento, Atrasada, Concluída, Concluída com atraso, Concluída sem evidência — com evidência-demo anexada nas concluídas).
  - **12 AETs** (com atividades e fatores), que também entram na Gestão de Riscos (Origem AET).
  - **Riscos Psicossociais**: 5 GHEs cobrindo as 5 faixas de risco.
  - **34 registros de absenteísmo** e **16 restritos**.
  - Matriz 5x5, todos os serviços habilitados.
- Validada de ponta a ponta: geração sem erros, todas as ações passam na regra do servidor (evidência/justificativa), e os painéis renderizam normalmente filtrando pela empresa.

Service worker subiu para `sige-v157`.

## V 2.41 — 24/11/2026

Nomes de severidade da matriz na planilha + limpeza da URL do laudo antigo (Alexandre):

- **Planilha de riscos — severidade/probabilidade com os nomes da matriz do cliente.** A coluna Criticidade (e a Probabilidade) agora sai com os **nomes próprios da matriz** (ex.: Gerdau — Brando/Moderado/Sério/Crítico/Muito Crítico), e não mais o valor interno (Muito Baixa/Baixa/…). O valor gravado continua o interno; é só exibição, igual ao que aparece no sistema. *(`js/app.js`.)*
- **Bug da URL do laudo antigo no meio do texto.** Na importação de PDF, o rodapé do sistema antigo (ex.: `https://elevalife-digital.com.br/sistema-gestao-integrada/laudo 57/130`) grudava no meio de textos (Descrição da Atividade, etc.). Corrigido em três frentes: *(1)* a **importação** agora remove essa URL/paginação na entrada (`js/calc.js` `limparUrlLaudo`, `js/aep-laudo-import.js`); *(2)* a **planilha** também remove (`limparTextoLaudo`); *(3)* novo botão de Administrador **“🧽 Limpar URLs do laudo antigo”** (no Cadastro de Empresas) que varre **todas as análises** (AEPs, fatores e ações), remove só a URL e grava apenas o que mudou — sem alterar o resto. *(`js/app.js` `limparUrlsImportadas`.)*

Service worker subiu para `sige-v156`.

## V 2.40 — 24/11/2026

Importação de laudo (PDF): severidade lida pelos rótulos próprios da matriz (Alexandre):

- **Correção do leitor de laudo.** A importação de AEP usava um dicionário genérico de sinônimos para a severidade (criticidade). Esse dicionário **não conhecia “Brando”** (a severidade mais baixa da escala Gerdau), então o campo ficava **vazio**; e mapeava **Moderado/Sério/Crítico um nível acima** do correto. Agora o leitor usa **primeiro os rótulos próprios da matriz** do cliente (ex.: Gerdau — Brando→Muito Baixa, Moderado→Baixa, Sério→Media, Crítico→Alta, Muito Crítico→Muito Alta) e só recorre ao dicionário genérico se não casar. *(`js/calc.js` `valorDaEscalaPorRotulo`, `js/aep-laudo-import.js`.)*
- Validado contra o laudo real da Gerdau Araçariguama: em todos os fatores, a graduação recalculada com a severidade lida **bate exatamente** com a graduação do laudo.
- **Importante (dados já no sistema):** esta correção vale para os **próximos** laudos importados. Os fatores já importados com a severidade vazia aparecem na notificação “Fatores sem criticidade” (v2.39) para o ergonomista preencher; se preferir, **reimportar os laudos** agora (com o leitor corrigido) preenche a severidade certa de uma vez — tanto os “Brando” vazios quanto os Moderado/Sério/Crítico que estavam deslocados.

Service worker subiu para `sige-v155`.

## V 2.39 — 24/11/2026

Notificação: fatores sem criticidade (severidade) (Alexandre):

- Nova notificação **“Fatores sem criticidade (severidade) — revisar”** na aba **Notificações** e na tela de pendências que abre no login. Lista os fatores de risco **ativos, com graduação, mas sem a criticidade** preenchida — caso típico de laudo antigo importado em que a importação não capturou a célula da severidade. Mostra empresa, unidade, setor › posto › cargo, fator, graduação, probabilidade e ergonomista, com botão **“Abrir”** que leva direto ao fator para preencher. *(`js/app.js`, `fatoresSemCriticidadeNotif`.)*
- Entra na contagem do sininho/aba (badge) junto com as demais pendências do ergonomista. Fatores **sem graduação** continuam na sua própria notificação; **eliminados** e os que **já têm criticidade** não aparecem aqui.
- **Nada é reconstruído ou estimado**: a severidade que falta é preenchida pelo próprio ergonomista (ou virá correta numa futura reimportação do laudo). A planilha de riscos (v2.38) segue mostrando exatamente o que está gravado.

Service worker subiu para `sige-v154`.

## V 2.38 — 24/11/2026

Planilha de riscos — campos limpos, nº da EP, criticidade do sistema, status/responsável/prazo da ação (Alexandre):

- **Cada coluna traz só o seu próprio texto.** Alguns laudos de AEP foram importados com “lixo” de PDF grudado no fim do texto (depois da ação/dos controles vinha o cabeçalho da seção — “4.29. Setor … - Cargo” — e todo o contexto da avaliação: Data da avaliação, Setor, Cargo, Jornada, Descrição da Atividade, Imagens…). A planilha agora **corta tudo a partir desses marcadores**, deixando em “Ação” e “Controles administrativos e organizacionais” apenas o texto real. Afetava poucos fatores, mas aparecia feio. *(`js/app.js`, `limparTextoLaudo`.)*
- **Nº da análise** passou a sair como **“AEP-###” / “AET-###”** (ex.: `AEP-869`) e usa o **maior número registrado naquele posto** (a avaliação mais recente), em vez de um número solto. O fator não guarda o nº da EP; a ligação é feita por Cliente/Unidade/Setor/Posto/Cargo.
- **Criticidade (severidade):** a coluna traz **exatamente o que está gravado no fator** (campo “Criticidade”). Não é reconstruída nem estimada. Alguns fatores vieram sem criticidade porque a importação do laudo (PDF) não conseguiu capturar aquela célula — a graduação, nesses casos, foi lida direto do texto do laudo, independente da criticidade. Onde o sistema não tem o dado, a coluna fica em branco.
- **Status agora é o status da AÇÃO** (Não iniciada / Em andamento / Atrasada / Concluída…), não mais o status do fator. Fator eliminado aparece como “Eliminado”; fator sem ação fica em branco.
- **Duas colunas novas: “Responsável” e “Prazo”** da ação. Ficam **em branco nas ações “não iniciadas”** (como você pediu) e preenchidas nas demais.

Service worker subiu para `sige-v153`. *(Inclui tudo da v2.24 → v2.37.)*

## V 2.37 — 24/11/2026

Planilha de riscos — aba única, eliminados e ações concluídas (Alexandre):

- Na **Gestão de Riscos**, o botão **“⬇ Excel”** da barra de cima passou a gerar **a mesma planilha formatada** do botão “Planilha de riscos” — **uma aba só** (“Resumo de Riscos”), com apenas as colunas pedidas. Acabaram as abas cruas “Risco por Posto” e “Plano Ação” e as colunas extras do inventário. *(`js/app.js`.)*
- A planilha agora inclui os **riscos eliminados** (graduação “Eliminado”, pintada de cinza-azulado) e as **ações concluídas** (marcadas “· concluída” na coluna Ação) — inclusive a ação que eliminou o risco. Fatores marcados “Existe Fator de Risco = Não” continuam fora.

Service worker subiu para `sige-v152`. *(Inclui tudo da v2.24 → v2.36.)*

## V 2.36 — 24/11/2026

Exportar planilha de riscos (Excel formatado) na Gestão de Riscos (Alexandre):

- Novo botão **“⬇ Planilha de riscos (Excel)”** na aba Gestão de Riscos. Gera um **.xlsx formatado no padrão ElevaLife** (faixa de título vinho, cabeçalho vinho com texto branco, zebra, bordas) com o **resumo de todos os riscos**, respeitando os filtros atuais (cliente/unidade e origem AEP/AET/Psicossocial). *(`index.html`, `js/app.js`, `css/style.css`.)*
- Colunas: Cliente, Unidade, Origem, Nº da análise, Setor, Cargo, Posto de trabalho, Grupo do fator de risco, Fator de risco, Circunstância geradora, Medida de controle existente, Criticidade, Probabilidade, **Graduação do risco (pintada com a cor da graduação)**, Ação, Controles administrativos e organizacionais, Status.
- **Uma linha por fator**; se o fator tem **mais de uma ação**, vira **mais de uma linha** (repetindo as demais informações).
- Passou a carregar a biblioteca **ExcelJS** (já vendorada) para o estilo/cores. *(`index.html`, `sw.js`.)*

Service worker subiu para `sige-v151`. *(Inclui tudo da v2.24 → v2.35.)*

## V 2.35 — 24/11/2026

Novo status "Concluída sem evidência" nos gráficos do Plano de Ação (Alexandre):

- Ação concluída mas com a **evidência pendente** (ergonomista aguardando aprovação do ADM, ou o ADM deu prazo para anexar) agora é uma **categoria própria** nos gráficos de status do Plano de Ação — cor âmbar, rótulo “Concluída sem evidência”. *(`js/calc.js`, `js/rotulos.js`.)*
- Ações **com evidência**, ou que o ADM **aceitou de fato sem evidência**, ou antigas (legado), continuam como **Concluída** normal.

Primeira parte do pacote de conclusão do Plano de Ação. As próximas (justificativa obrigatória do ergonomista, aprovação do ADM com dois botões, redirect ao inventário para reavaliar o risco, e “Eliminado” nos donuts) vêm em seguida.

Service worker subiu para `sige-v150`. *(Inclui tudo da v2.24 → v2.34.)*

## V 2.34 — 24/11/2026

Tela de notificações ao entrar no sistema (Alexandre):

- Ao entrar no SIGE, abre automaticamente uma **tela (modal) com as pendências de ajuste** do usuário logado, reunindo num lugar só: ações atrasadas, ações perto do vencimento, análises faltando informações/fotos, avaliações sem fator de risco, fatores sem graduação e importações pendentes. *(`js/app.js`.)*
- Cada item é clicável e leva à aba **Notificações**; botões **“Ver notificações”** e **“Agora não”**. Só aparece quando há algo pendente (não incomoda quando está tudo em dia). Como os dados já vêm filtrados por cliente, cada ergonomista vê só as suas.

Service worker subiu para `sige-v149`. *(Inclui tudo da v2.24 → v2.33.)*

## V 2.33 — 23/11/2026

Aviso de atualização não perde mais o que foi salvo (Alexandre):

- **Bug:** quando o aviso de nova versão aparecia e o ergonomista salvava a análise, ao atualizar a análise **não ficava salva**. Causa: o salvamento online é um `fetch` direto (não passa pela fila offline), e o reload da página **cortava o `fetch` no meio**. *(`js/db.js`, `index.html`.)*
- **Correção:** o aviso agora **espera o salvamento terminar antes de recarregar** — tanto no botão “Já salvei — atualizar agora” quanto na atualização automática ao fim dos 2 minutos. Enquanto termina de salvar, mostra “Salvando antes de atualizar…” e só então recarrega. Cobre o `fetch` online em voo e itens ainda na fila offline (espera até 30s por segurança).
- Novo `BI.DB.temGravacaoPendente()` indica se há gravação em andamento.

Service worker subiu para `sige-v148`. *(Inclui tudo da v2.24 → v2.32.)*

## V 2.32 — 23/11/2026

Donuts do Dashboard padronizados — rótulos fora, em todas as fatias (Alexandre):

- Os rótulos (**número + %**) agora ficam **fora** do donut, em **todas** as fatias, ligados por uma **linha-guia** à fatia, em **letra preta e pequena** (mas legível). *(`js/app.js`.)*
- **Sem sobreposição:** as fatias pequenas (Alto/Muito Alto) têm os rótulos **empilhados** de cada lado sem colar um no outro (antes, fora do gráfico, viravam um amontoado ilegível).
- Padronizado nos donuts da **Visão Geral** e da **Gestão de Riscos** (riscos por avaliação, fatores/inventário, status do plano e status do inventário). O **%** usa os valores reais, batendo com a legenda.

Service worker subiu para `sige-v147`. *(Inclui tudo da v2.24 → v2.31.)*

## V 2.31 — 23/11/2026

Visualização dos donuts do Dashboard melhorada (Alexandre):

- Os rótulos das fatias pequenas (Alto/Muito Alto) estavam **se sobrepondo** quando jogados para fora (ficava ilegível). Agora o rótulo **número + %** aparece **dentro** apenas das fatias **grandes** (que cabem sem poluir); as fatias pequenas aparecem como arco colorido e ficam **na legenda**, que mostra **número + %** de todos os níveis, sempre visível. *(`js/app.js`.)*
- O **%** dos rótulos e da legenda continua calculado sobre os valores **reais** (bate entre si). Números grandes com separador de milhar na legenda.

Service worker subiu para `sige-v146`. *(Inclui tudo da v2.24 → v2.30.)*

## V 2.30 — 23/11/2026

Fatores vigentes = só os com graduação + rótulos dos donuts (Alexandre):

- **“Fatores vigentes” agora conta só fatores COM graduação** (bate com o gráfico). Antes o KPI contava todos os ativos (ex.: 7.083) e o gráfico só os graduados (ex.: 6.371) — a diferença eram fatores ativos **sem graduação**, que não deviam contar como vigentes. *(`js/calc.js`, `js/app.js`.)*
- **Fatores sem graduação viram notificação:** nova lista em **Notificações › “Fatores sem graduação — revisar”** (origem, empresa, unidade, local, fator, ergonomista) com botão **Abrir**. Cada ergonomista vê só os dos seus clientes. *(`js/app.js`.)*
- **Rótulos dos donuts (Dashboard):** cada fatia agora mostra **número + %** e **aparece sempre** — fatias pequenas (Alto/Muito Alto) saem **para fora** do donut em vez de sumir. O **%** passou a ser calculado sobre os valores **reais**, então **bate com a legenda** (antes o donut usava o valor “inflado” das fatias pequenas e mostrava um % diferente). *(`js/app.js`.)*

Service worker subiu para `sige-v145`. *(Inclui tudo da v2.24 → v2.29.)*

## V 2.29 — 23/11/2026

Riscos ergonômicos POR AVALIAÇÃO + fatores de risco (Alexandre):

- **Riscos ergonômicos (por avaliação):** o gráfico passou a contar **por avaliação (AEP + AET)**, não mais por posto. Cada avaliação entra pela **maior graduação** dos fatores do seu posto (casando pela origem, para a AEP não herdar fator de AET). *(`js/calc.js`, `js/app.js`.)*
- **Avaliação sem fator fica de fora e vira notificação:** avaliações sem nenhum fator de risco **não entram** no gráfico e aparecem em **Notificações › “Avaliações sem fator de risco — revisar”**, com empresa, unidade, local e ergonomista, e botão **Abrir** para corrigir. Como os dados já vêm filtrados por cliente, cada ergonomista vê só as suas. *(`js/app.js`.)*
- **Fatores de risco (inventário):** voltou à **Visão Geral** o gráfico de pizza dos **fatores vigentes por graduação** (quantos Alto, Moderado, Baixo, Muito Alto).
- **Na Gestão de Riscos:** o antigo **“Risco Global dos Postos”** foi **substituído** pelo **“Riscos ergonômicos (por avaliação)”**, respeitando o filtro de origem — **Todas / AEP / AET**, e no **Psicossocial** conta **por GHE avaliado**. O gráfico de fatores (Inventário – Graduação) continua lá. *(`index.html`, `js/app.js`.)*

Service worker subiu para `sige-v144`. *(Inclui tudo da v2.24 → v2.28.)*

## V 2.28 — 19/11/2026

Agenda › Horas por dia da semana — ativar/desativar e excluir ergonomista (Alexandre):

- **Ativar/desativar:** cada ergonomista tem agora uma caixinha **“Ativa”**. Ao **desativar**, ele **some dos gráficos** (seletor e Painel da agenda), mas continua na tabela (esmaecido) para reativar quando quiser. *(`js/agenda-ergo.js`, `css/style.css`.)*
- **Excluir:** botão **×** remove o ergonomista da agenda — ele some dos gráficos **e** da lista. É reversível: aparece a opção **“Mostrar removidos”**, de onde dá para **Restaurar**. As horas e lançamentos já salvos não são apagados. *(`js/agenda-ergo.js`.)*
- O “Salvar horas” passou a preservar esses estados e a salvar só as linhas visíveis.

Service worker subiu para `sige-v143`. *(Inclui tudo da v2.24 → v2.27.)*

## V 2.27 — 19/11/2026

Overhaul Gestão de Riscos — fase 3 (Alexandre):

- **Evolução mensal dos fatores:** novo gráfico (linha) com a **quantidade de fatores de risco identificados em cada mês** (todos os níveis), logo abaixo da “Evolução mensal dos riscos” (que é por nível). Clicar num mês abre os fatores daquele mês. Aparece na dashboard de Gestão de Riscos e responde à origem (AEP/AET/Psicossocial). *(`index.html`, `js/app.js`.)*

Service worker subiu para `sige-v142`. *(Inclui tudo da v2.24 → v2.26.)*

## V 2.26 — 19/11/2026

Overhaul Gestão de Riscos — fase 2 (Alexandre):

- **Visão Geral:** removido o card de **inventário** (“Gestão de Riscos” = rosca de fatores por graduação). Ficou só o card **“Riscos ergonômicos (por análise/posto)”**, que agora também mostra o KPI **Fatores vigentes**. *(`js/app.js`.)*
- **Risco por setor (aba Gestão de Riscos):** o gráfico passou a mostrar só os **top 10 setores** (os com mais postos), em vez de todos. Vale para Gestão de Riscos, AEP, AET e Psicossocial (o mesmo gráfico responde à origem). *(`js/app.js`.)*
- **Cobertura clicável:** os números **“Já avaliados”** e **“Pendentes”** do cartão de cobertura agora são **clicáveis** e abrem a lista de postos/GHEs daquele grupo (como já acontecia no gráfico ao lado). *(`js/app.js`, `css/style.css`.)*

> Já existiam e foram mantidos: **top 3 setores**, **evolução dos riscos** e o número de **avaliações registradas**. Ficou pendente de alinhamento o que “evolução dos fatores” deve mostrar além da evolução dos riscos.

Service worker subiu para `sige-v141`.

## V 2.25 — 19/11/2026

Painel de Contratos — hover (tooltip) refeito + modo apresentação sem vazar R$ (Alexandre):

- **Modo apresentação não vaza mais valores no hover.** Todos os gráficos do painel passaram a usar o tooltip **nativo** do Chart.js (o tooltip global mostrava os R$ ao passar o mouse, mesmo apresentando). Agora, no modo apresentação, o hover mostra só **% / diferenças relativas** — nunca R$. *(`js/contratos.js`.)*
- **Faturado × previsto:** linha de **100% (meta)** nos **dois modos** (no normal é a linha “Previsto (100%)” tracejada; na apresentação, uma linha tracejada de 100% sobre as barras de %). O **hover mostra a diferença previsto − faturado** e o % atingido.
- **% Faturamento / % saldo:** o hover mostra o **%** nos dois modos; no modo normal acrescenta o **valor faturado** e o **gasto (MO+BEN)** do mês.
- **Somas por coordenador, cliente e unidade:** cada barra agora tem o **% do total** em cima e no hover (R$ só no modo normal).
- **Por ergonomista (contratos):** hover mostra o **% do total** (R$ só no modo normal).
- **Por ergonomista (MO/BEN):** o hover mostra a **diferença disponível (teto − consumido)** e o **% disponível** sobre o total da ElevaLife e sobre o total dos contratos do filtro — **sem a linha de “Total”**.

Service worker subiu para `sige-v140`. *(Esta versão inclui também tudo da v2.24.)*

## V 2.24 — 19/11/2026

Dashboard KPI Recorrentes em página única + aviso de atualização (Alexandre):

- **Dashboard KPI Recorrentes numa única página:** acabaram os chips de alternância. Agora **Análises, Validações, Ações Cliente, Ações ElevaLife e Riscos ergonômicos** aparecem todos juntos, um embaixo do outro. *(`js/kpi-operacional.js`.)*
- **Filtro de meses virou lista suspensa com checkbox** (dá para tickar vários meses) e ele atualiza **todos os gráficos** da página — antes só mexia nos riscos. Tem opção **“Todos os meses”**. O popover fica aberto enquanto você marca.
- **Composição das Ações ElevaLife** ganhou **filtro de mês próprio** (um seletor só dele) — você escolhe o mês e vê a composição daquele mês.
- **Inconsistências Sólides** continua ao final da página.
- **Aviso de atualização:** quando sai uma nova versão, em vez de a página recarregar na hora (e o ergonomista perder o que estava preenchendo), aparece um **quadro avisando para salvar**, com contagem de **2 minutos**. Dá para **atualizar agora** depois de salvar; passados os 2 min a página recarrega sozinha. *(`index.html`.)*

Service worker subiu para `sige-v139`.

## V 2.23 — 19/11/2026

Dashboard Geral + ajustes (Alexandre):

- **Visão Geral:** novo card **“Riscos ergonômicos (por análise/posto)”** — cada análise/posto entra pela **maior graduação**; o total bate com os postos avaliados. *(`js/app.js`.)*
- **Avaliações (AEP/AET):** agora mostra **AEPs criadas mês a mês** e **AETs criadas mês a mês** lado a lado.
- **Restritos** passou a ocupar **uma linha inteira**; e o card **Absenteísmo** mostra **Atestados mês a mês** + **Dias perdidos mês a mês** lado a lado. *(`css/style.css`.)*
- **Cases:** a **descrição do impacto** passou a ser pedida **sempre** (antes só no “Outro”). *(`js/cases.js`.)*
- **Painel de Contratos:** removidos os cards **“% faturado (últ. mês)”** e **“% saldo budget (últ. mês)”**. *(`js/contratos.js`.)*

Service worker subiu para `sige-v138`.

## V 2.22 — 19/11/2026

Dashboard KPI Recorrentes e Preenchimento (Alexandre):

- **Dashboard com filtro único no topo** (Ano + vários meses) — o filtro antigo que não ajudava foi removido; o de baixo subiu e virou o único, melhorado (multi-mês + “Todos os meses”). Cards e composição agregam os meses escolhidos. *(`js/kpi-operacional.js`.)*
- **Visões em chips:** Análises, Validações, Ações Cliente, Ações ElevaLife, **Riscos ergonômicos** e **Inconsistências Sólides**. Cada gráfico só aparece quando a visão é escolhida. Os gráficos de **risco** (distribuição + redução) e de **inconsistências** (mês + por colaborador) passaram a viver aqui.
- A sub-aba **Inconsistências Sólides** fica agora só com o **preenchimento** (a grade); os gráficos dela foram para o Dashboard.
- **Preenchimento KPI:** a **coluna Cliente** e a **linha de cabeçalho (vermelha)** ficam **fixas** ao rolar para o lado/baixo. E a **Unidade** preenchida num mês passa a valer para os **meses seguintes** (outubro como base), **sem alterar os anteriores**. *(`js/kpi-operacional.js`, `css/style.css`.)*

Service worker subiu para `sige-v137`.

## V 2.21 — 19/11/2026

Ajustes de gráficos, R$ e organização do KPI (Alexandre):

- **“% Faturamento e % saldo do budget por mês”:** o **% Faturamento** continua **linha** (azul) e o **% Saldo budget** vira **coluna** (verde). *(`js/contratos.js`.)*
- **“Faturado × previsto por mês”:** o **Previsto** vira **linha** (cinza) e o **Faturado** continua **coluna** (vermelho), com o % em cima. *(`js/contratos.js`.)*
- **R$ como padrão nos campos de dinheiro** também na **Análise mensal** (Total previsto, Total faturado, MO utilizada, Benef. utilizado) — juntando-se à grade de Contratos e aos valores calculados, que já mostram R$. *(`js/contratos.js`.)*
- **Gráficos de risco do inventário: filtro de vários meses.** Agora dá para **selecionar vários meses** (multi-seleção) ou “Todos os meses”. *(`js/kpi-operacional.js`.)*
- **KPI Recorrentes separado em duas sub-abas da Coordenação:** **“Dashboard KPI Recorrentes”** (só os gráficos) e **“Preenchimento KPI recorrentes”** (a grade de lançamento). *(`js/kpi-operacional.js`, `js/coordenacao.js`, `js/app.js`.)*

Service worker subiu para `sige-v136`.

## V 2.20 — 19/11/2026

- **Apresentação mais próxima da diretoria (Alexandre).** O gerador de apresentação ganhou: um slide de **Composição das Ações ElevaLife** (rosca com as porcentagens: Jurídico, PCD/Restritos, DDS/Treino/Blitz, COERGO, Outras) e **um slide por case aprovado** (até 6), com **antes/depois em imagem**, risco e impacto — no estilo dos cases da apresentação da diretoria. *(`js/apresentacao.js`.)*

Service worker subiu para `sige-v135`.

## V 2.19 — 19/11/2026

- **Cronograma de Avaliações: importação por planilha (Alexandre).** Além do cadastro manual, agora há **“⬆ Importar planilha”** (e **“⬇ Modelo”**) no cronograma de Avaliações. A planilha (Excel/CSV) com colunas **Cliente, Unidade, Setor, Cargo, Posto, Qtd** é lida e **agrupada por cliente+unidade** (as linhas viram os itens de setor/cargo/posto, somando o Total necessário). Depois é só conferir e Salvar. *(`js/cronogramas.js`.)*

Service worker subiu para `sige-v134`.

## V 2.18 — 19/11/2026

Bloco Gerar apresentação (Alexandre) — sub-aba da Coordenação:

- **Nova sub-aba “Gerar apresentação”** (Coordenação). Com um clique, monta um **PowerPoint padrão Eleva** com os KPIs do mês escolhido (ano/mês): capa, divisor “Recorrentes”, **performance dos 4 indicadores** (previsto × realizado, com % e gráfico), **riscos do inventário**, **inconsistências Sólides** (ano), **faturamento** e **gastos** (quando há budget), **cases aprovados** do mês e encerramento. *(Versão simplificada, no espírito da apresentação mensal da diretoria; evolui depois para ficar idêntica.)* Usa a biblioteca PptxGenJS. *(`js/apresentacao.js`, `js/coordenacao.js`, `index.html`.)*

Service worker subiu para `sige-v133`.

## V 2.17 — 19/11/2026

Bloco CASES (Alexandre) — aba nova de reporte de cases:

- **Nova aba “Cases”** (equipe; escondida para o cliente). O ergonomista reporta um case com **cliente**, **unidade**, **data**, **risco antigo → atual**, **impacto** (redução de tempo, melhora de produtividade ou “Outro”) e **mídia do ANTES e do DEPOIS** — **foto ou vídeo por upload**.
- **Aprovação do coordenador:** o case nasce “Pendente”. Só depois de **Aprovado** (por quem está na lista de aprovadores — padrão: o Administrador; dá para editar a lista) ele conta. Há também Reprovar.
- **KPI:** nova coluna **“Cases reportados”** no KPI recorrente, abastecida automaticamente pelos cases **aprovados** no mês (pela data do case), respeitando o vínculo **cliente+unidade**.
- **PPT de 1 slide padrão Eleva**: botão “Gerar PPT” em cada case monta um slide com antes/depois (imagens; vídeo entra como aviso), risco e impacto. Biblioteca **PptxGenJS** incluída em `vendor/libs/`.
- Coleções novas no backend: **`caseErgo`** (1 doc por case, por cliente) e **`caseConfig`** (aprovadores, GLOBAL). *(`js/cases.js`, `js/kpi-operacional.js`, `js/app.js`, `js/db.js`, `api/src/functions/entidades.js`, `index.html`, `css/style.css`, `vendor/libs/pptxgen.bundle.js`.)* **Mexe no backend — requer republicar a API.**

Service worker subiu para `sige-v132`.

## V 2.16 — 19/11/2026

Bloco Cronogramas (Alexandre) — módulo novo, sub-aba do Ergonomista:

- **Nova sub-aba “Cronogramas”** (Ergonomista), com três cronogramas: **Avaliações**, **Validação** e **Blitz ergonômica**. Um cronograma por ergonomista/ano; cada linha marca **cliente+unidade** (regra de vínculo do KPI).
- **Avaliações:** para cada cliente+unidade, detalhe de **setores/cargos/postos + quantidade** (a soma vira o “Total necessário”). A **meta mensal** (coordenador) abastece o **previsto de Análises** do KPI; o **real** do mês vem automaticamente das AEP **criadas** no mês.
- **Validação:** total = AEP criadas no sistema (cliente+unidade). Meta mensal (coordenador) → **previsto de Validações**; real do mês = AEP que viram **“Concluída”**.
- **Blitz:** sem total. Meta mensal (coordenador) → **previsto de Ações ElevaLife**; o ergonomista preenche o **real** mês a mês, que abastece a coluna **“DDS / Treinamento / Blitz”** do KPI.
- Abastecimento do KPI é **idempotente** (não duplica) e **só** para linhas com cliente E unidade. Nova coleção **`cronograma`** no backend. *(`js/cronogramas.js`, `js/kpi-operacional.js`, `js/agenda-ergo.js`, `js/db.js`, `api/src/functions/entidades.js`, `index.html`.)* **Mexe no backend — requer republicar a API.**
- *Pendente da próxima iteração:* importação do cadastro de avaliações **por planilha** (hoje o cadastro é manual).

Service worker subiu para `sige-v131`.

## V 2.15 — 19/11/2026

Bloco Gráficos KPI/Coordenação (Alexandre):

- **Risco do inventário mês a mês.** O gráfico de distribuição de risco passou a mostrar **mês a mês** dentro do ano (2026 começa em outubro, quando há dados), com uma série por nível (Altíssimo…Trivial). *(`js/kpi-operacional.js`.)*
- **Gráfico separado de “Redução de riscos por mês”** (comparação mês a mês).
- **Filtro de Ano e Mês** para os dois gráficos de risco (Mês = “Todos os meses” mostra o ano inteiro).
- **Donut “Composição das Ações ElevaLife”:** mostra **todas as porcentagens** (rótulo numa caixinha fora da fatia) e **só aparece quando o indicador escolhido em cima é “Ações ElevaLife”**.
- **Modo apresentação corrigido na Inconsistência Sólides:** nomes de colaborador/coordenador agora somem (grade) e o gráfico “Por colaborador” usa rótulos genéricos (“Colaborador 1, 2…”).

Service worker subiu para `sige-v130`.

## V 2.14 — 18/11/2026

Bloco Contratos (Alexandre):

- **Dashboard em tela cheia.** O `main` era um item flex sem largura definida e, em abas de conteúdo estreito (como o Painel de Contratos), encolhia e ficava “centralizado”. Agora ocupa toda a largura, como as outras dashboards. *(`css/style.css`.)*
- **Filtro por Cliente / Unidade / Ergonomista** na aba Contratos e no Painel — aplica nas **linhas da grade** e em **todos os números/gráficos** do painel (some só o que for do recorte). Botão “Limpar filtros”. *(`js/contratos.js`.)*
- **Cards de soma de MO atual e BEN atual** (com % utilizada) no Painel.
- **Gráfico novo: por ergonomista — MO e BEN disponível (teto) × consumido**, pelos clientes/unidades que ele atende.
- **R$ padronizado**: os campos editáveis (\\$ CTT, MO atual, Benef. atual) agora mostram **R$** antes do número, igual aos calculados.
- **“% Faturamento e % saldo do budget” começa em setembro** (ignora meses iniciais sem saldo utilizado).

Service worker subiu para `sige-v129`.

## V 2.13 — 18/11/2026

Ajustes de gráficos e rótulos (Alexandre) — primeiro bloco do pacote grande:

- **“Inconsistências por mês”: números sempre visíveis** em cima de cada ponto (sem precisar passar o mouse). *(`js/kpi-operacional.js`.)*
- **“Faturado × previsto por mês”: % em cima das barras** — a cinza (previsto) marca 100% e a vermelha mostra o % faturado em relação ao previsto. *(`js/contratos.js`.)*
- **Aba “Coordenadores” renomeada para “Contratos”.** *(`js/contratos.js`.)*

Service worker subiu para `sige-v128`.

## V 2.12 — 18/11/2026

Vínculo do KPI por linha (cliente + unidade) — Alexandre:

- **Planilha de KPI: vincular Cliente e Unidade por linha.** Cada linha do KPI operacional ganhou os campos **Cliente** e **Unidade** (com sugestões do cadastro). É esse vínculo que define o que abastece a linha. **Linha sem Cliente E Unidade = 100% manual.** Cliente/unidade que não alimenta nenhuma linha não tem problema. *(`js/kpi-operacional.js`.)*
- **Abastecimento automático agora casa por cliente + unidade** (antes era só pelo nome do cliente). Só **AEP/AET novas** contam em Análises (editar uma já existente não conta de novo, pois a contagem é por data de criação); Validações, pelas concluídas.
- **Ações Cliente — Previsto automático.** O Previsto passa a ser a quantidade de ações do Plano de Ação com **vencimento (Dt Programada) no mês** daquele cliente/unidade; o Real continua sendo as ações concluídas no mês.
- **Fim do pop-up de KPI ao finalizar AEP/AET.** Como o vínculo agora está na planilha de KPI, a caixa que perguntava “qual cliente do KPI” ao salvar a análise foi **removida**. *(`js/app.js`, `js/aet.js`.)*

Service worker subiu para `sige-v127`.

## V 2.11 — 18/11/2026

- **Fechar a análise: opção “Não vincular a nenhum KPI” (Alexandre).** No painel que aparece ao finalizar uma AEP/AET (confirmação do cliente do KPI), além de “Confirmar e salvar” e “Voltar a editar”, agora há o botão **“Não vincular a nenhum KPI”**. Serve para análises que não entram no KPI recorrente (ex.: time de pontuais): a análise é salva normalmente, só não abastece nenhum KPI operacional. *(`js/app.js`.)* Service worker subiu para `sige-v126`.

## V 2.10 — 18/11/2026

Desempenho, Usuários e Agenda (Alexandre):

- **Sistema mais leve.** As telas voltavam a desenhar tudo várias vezes a cada atualização de dados (no boot e ao recarregar coleções). Agora há um *debounce*: uma única redesenhada por rajada de atualizações, deixando o sistema bem mais responsivo. *(`js/app.js`.)*
- **Gráfico “Por colaborador (total no ano)”: todos os nomes aparecem.** A altura era fixa e o Chart.js escondia rótulos alternados quando havia muitos colaboradores. Agora a altura cresce com a quantidade de pessoas e o *autoSkip* fica desligado — **todos os nomes aparecem**. *(`js/kpi-operacional.js`.)*
- **Usuário: campo “Nome”.** Em Cadastro Interno › Usuários, o usuário agora tem **Nome** (para identificar quem é), exibido numa nova coluna da lista e usado nas telas (agenda etc.). *(`js/app.js`, `api/src/functions/usuarios.js`, `api/src/functions/auth.js`.)* **Mexe no backend — requer republicar a API.**
- **Correção: campo ficava em branco até atualizar.** Ao criar/editar um usuário, a linha agora aparece já preenchida na hora (atualização otimista), sem precisar recarregar a página. *(`js/app.js`.)*
- **Agenda: vincular o usuário (login) a cada agenda.** Na tela **Montar agendas**, cada ergonomista ganhou um seletor de **Usuário (login)**. A agenda passa a “pertencer” àquele login — a pessoa vê e edita em **Minha agenda**, mesmo quando o e-mail de login é diferente do e-mail do cadastro de ergonomista. Painel e seletores do coordenador passam a listar os donos de agenda. *(`js/agenda-ergo.js`.)*
- **Agenda: data das atividades em destaque.** Mesmo com a carga horária fixa por dia da semana, o ergonomista **informa a data** em que fez as atividades — o seletor de data agora tem rótulo explícito “Data das atividades”. *(`js/agenda-ergo.js`.)*
- **Dashboard de contratos (saldos coloridos + BEN + cabeçalho fixo).** Saldos (MO, BEN e total) ficam **verde** quando positivos e **vermelho** quando zerados/negativos; os cartões de resumo agora trazem também **Teto BEN** e **% BEN utilizada**; e o cabeçalho das colunas fica fixo ao rolar a grade (não precisa subir/descer). *(`js/contratos.js`, `css/style.css`.)*

Service worker subiu para `sige-v125`.

## V 2.09 — 18/11/2026

- **Coluna C (Total Faturado) — fluxo assistido (Alexandre).** O sistema de faturamento lê o SharePoint via login Microsoft, então não dá para o SIGE puxar o número sozinho sem integração de TI. O botão **“↻”** na coluna C agora **abre a dashboard do faturamento** e deixa o campo pronto para você colar o valor de **“Ergonomia · reconhecido · mês vigente”** (regime caixa). O gancho para automação total (via Graph/Azure) já está no código, caso a TI habilite depois. *(`js/contratos.js`.)* Service worker subiu para `sige-v124`.

## V 2.08 — 18/11/2026

- **Desligar usuário (reversível), preservando tudo que ele criou (Alexandre).** Em Cadastro Interno › Usuários, cada usuário ganhou o botão **“Desligar”** (e **“Reativar”**). Desligar **bloqueia o acesso** da pessoa ao sistema, mas **mantém o cadastro e tudo que ela criou** (AEP, AET, laudos, agenda, análises…) — é reversível. O backend passa a tratar `StatusConta = "Desligado"` revogando o papel no login (sem apagar nada). O botão **“Excluir”** continua para remoção definitiva do acesso, agora com aviso deixando claro que os dados da pessoa permanecem. *Observação: isso é o **login/acesso**; o cadastro do ergonomista (nome/assinatura usados nos laudos) é separado e não é afetado, para os laudos antigos continuarem válidos.* *(Arquivos: `api/src/shared/tenant.js`, `api/src/functions/usuarios.js`, `js/app.js`, `css/style.css`.)* **Mexe no backend — requer republicar a API.** Service worker subiu para `sige-v123`.

## V 2.07 — 17/11/2026

Ajustes de Contratos & Budget (Alexandre):

- **Gerdau Porto duplicado removido.** Era um resíduo solto abaixo da linha de total da planilha. A soma dos contratos agora é **R$ 177.442,96** (bate com o total da própria planilha). **Gerdau Pinda** continua com as **duas unidades** (Pinda CM e Pinda CL), que são corretas.
- **Nomes padronizados:** tudo que é **Gerdau** vira **cliente “GERDAU”** e o nome seguinte vira **unidade** (Araçá, Cosigua, Cotia, Cumbica, Pinda CM/CL, SJC, Escritório, Hana, Vitória…). **KC** passou a se chamar **Kimberly**.
- **Dashboard do contrato (Painel) ampliada:** além de faturado×previsto e % por mês, agora traz **por cliente**, **top unidades por valor**, **por coordenador** e **por ergonomista** (soma de contratos + nº de unidades). No modo apresentação, nomes de ergonomistas/coordenadores e valores em R$ somem (clientes e % permanecem). *(`js/contratos.js`, `js/contratos-dados.js`.)* Service worker subiu para `sige-v122`.

## V 2.06 — 17/11/2026

- **Contratos & Budget: agrupado por cliente + pacotes (células mescladas) (Alexandre).** A aba Coordenadores passou a **agrupar por cliente** (GERDAU, CLARIANT, KC, TENARIS…) com uma linha por unidade e subtotal por cliente. Clientes em **pacote** (várias unidades num só contrato — células mescladas na planilha, ex.: CLARIANT com 6 unidades) somam o valor **uma única vez**: o valor fica na unidade principal e as demais aparecem como “(pacote)”, com os campos travados. A importação foi refeita lendo as mesclagens da planilha nova e agora traz **todas as 35 unidades** (antes o GERDAU PORTO duplicado era perdido). **Soma dos contratos correta: R$ 182.222,96.** *(`js/contratos.js`, `js/contratos-dados.js`, `css/style.css`.)* Service worker subiu para `sige-v121`.

## V 2.05 — 17/11/2026

Novo módulo **Contratos & Budget** + **Modo apresentação** (Alexandre).

- **Aba “Contratos & Budget” (acesso restrito).** Só os usuários da lista veem e editam (padrão inicial: alexandre.berloffa e joao). Qualquer um da lista pode incluir/remover usuários na sub-aba **Acessos**. Sub-abas:
  - **Coordenadores**: grade por cliente/contrato, todos os campos editáveis; CH Coord. (=CH×10%), Teto MO (=$ CTT×30%), Teto Benefício (=$ CTT×5%) e os Saldos são calculados. Dá para adicionar clientes e **inativar** (vai para “Clientes inativos” com o mês).
  - **Clientes inativos**: clientes inativados, com o mês de saída; é possível **reativar**.
  - **Análise mensal**: grade por mês com as fórmulas da planilha — B = soma dos contratos ativos (snapshot editável), C = Total Faturado, D=C/B, E=H+K, F=I+L, G=F/E, H=C×30%, I manual, J=I/H, K=C×5%, L manual, M=L/K. Botões **+ Mês** e **+ Ano** criam os períodos seguintes já com B preenchido. A coluna C tem botão **↻ (puxar do faturamento)** e link para a dashboard de faturamento.
  - **Painel**: dashboard corporativa (faturado × previsto, % faturamento e % saldo por mês, contratos por coordenador, KPIs).
  - Importação única da planilha original (**⬇ Importar da planilha**) com os 35 clientes e os meses já lançados.
- **Modo apresentação (sistema todo).** Botão **“Apresentação”** no topo liga/desliga: oculta **nomes de usuários/ergonomistas** e **valores em dinheiro** em todas as telas; mantém **nomes de clientes** e **porcentagens**. Fica salvo no aparelho. *(Arquivos: `js/contratos.js` e `js/contratos-dados.js` (novos), `js/app.js`, `index.html`, `css/style.css`, `api/src/functions/entidades.js`, `js/db.js`.)*
- **Coluna C (faturado):** a ligação automática com o sistema de faturamento ainda depende de inspecionar aquele sistema (feito quando ele estiver acessível). Por ora, o valor é digitado (com link e botão prontos para o automático). **Esta versão mexe no backend (novas coleções) — requer republicar a API.** Service worker subiu para `sige-v120`.

## V 2.04 — 17/11/2026

- **Gráfico “Inconsistências por mês” que não aparecia (Alexandre).** Ele era desenhado antes do seu espaço (canvas) existir na página, então saía em branco. Agora é desenhado depois que o canvas entra na tela e o gráfico de linha aparece normalmente. *(`js/kpi-operacional.js`.)* Service worker subiu para `sige-v119`.

## V 2.03 — 17/11/2026

- **Atualização automática do app (Alexandre).** Antes, ao publicar uma versão nova, era preciso recarregar duas vezes para o sistema atualizar (“tem que atualizar duas vezes”). Agora, assim que a versão nova é publicada, a página **recarrega sozinha uma vez** e já abre atualizada (sem recarregar na primeiríssima instalação); o app também checa por atualização ao abrir e a cada 30 min. *(`index.html`.)* **Importante:** esse comportamento passa a valer **a partir desta versão** — para pegar a 2.03 nos aparelhos que ainda estão numa versão antiga, recarregue uma vez (no celular/tablet, feche e reabra o app). Service worker subiu para `sige-v118`.
- **Confirmação do “Cliente no KPI” ao finalizar a análise (Alexandre).** Em vez de um campo fixo no cabeçalho, ao **Salvar** a AEP ou a AET abre um **painel na própria página** (não é uma janela do navegador) perguntando qual cliente do KPI aquela análise abastece — já sugerido pelo nome do cadastro. Confirme, edite (quando o nome no KPI for diferente) ou deixe em branco para não abastecer. “Voltar a editar” cancela o salvamento. *(`js/app.js`, `js/aet.js`, `js/kpi-operacional.js`, `css/style.css`.)*
- **Coordenador vê a agenda de qualquer ergonomista (Alexandre).** Na aba **Ergonomista › Minha agenda**, o Administrador (coordenador) ganhou um **seletor de ergonomista** e passa a visualizar a agenda de cada um (somente leitura; cada ergonomista edita a própria). *(`js/agenda-ergo.js`.)*

## V 2.02 — 17/11/2026

Status das avaliações + indicador na dashboard + abastecimento automático dos KPIs (Alexandre).

- **Status “A validar / Concluída” nas AEP e AET (Etapa 1).** Toda AEP e AET agora tem um **Status** (inicial “A validar”; “Concluída” = já validada) e um campo de **data de conclusão** (obrigatório ao concluir — define o mês no KPI). *(`js/app.js`, `js/aet.js`.)*
- **Novo indicador na dashboard (Visão Geral › Avaliações).** Para AEP e AET: **criadas / a validar / concluídas** (criadas = a validar + concluídas). Registros antigos sem status contam como “a validar”. *(`js/app.js`.)*
- **Plano de Ação.** A conclusão de uma ação continua exigindo a **data de conclusão** (preenchida ao concluir), que passa a alimentar o KPI de Ações Cliente no mês da conclusão.
- **Abastecimento automático dos KPIs operacionais (Etapa 2), a partir de novembro/2026.** No módulo KPI (Coordenação › KPI operacionais), o **Real** é preenchido com o que foi feito no SIGE, por cliente e mês:
  - Criação de **AEP/AET** → **Análises**; conclusão de **AEP/AET** → **Validações** (mês da conclusão).
  - **Toda ação concluída** no mês → **Ações Cliente**.
  - **Restritos** iniciados no mês → coluna **PCD/Restritos**.
  - **Lançamento de absenteísmo** no mês → **1** em **Outras demandas**, com a observação “lançamento de absenteísmos” (independe de quantos atestados).
  - O valor é **somado ao que foi digitado/importado, sem duplicar** (idempotente) e **continua editável** — ajuste e Salve. Botão **“↻ Atualizar do SIGE”** relê os dados a qualquer momento.
- **Cliente no KPI (confirmação).** AEP e AET têm um campo **“Cliente no KPI”** já sugerido com o nome do cliente (edite quando o nome no KPI for diferente); é por ele que o abastecimento casa o registro com a linha do KPI. *(`js/kpi-operacional.js`, `js/app.js`, `js/aet.js`.)*

*Observação: esta versão **não** mexe no backend — os novos campos são gravados junto do registro. Basta subir os arquivos ao GitHub.* Service worker subiu para `sige-v117`.

## V 2.01 — 17/11/2026

- **Agenda diária do ergonomista — nova aba “Ergonomista” (Alexandre).** Nova aba no menu lateral (menu suspenso, como a Coordenação), visível para a equipe, com sub-abas por perfil:
  - **Minha avaliação** (equipe): o ergonomista vê o resultado da própria avaliação.
  - **Minha agenda** (equipe): registro do dia com **atividade padronizada**, **horário (início e fim)**, **duração automática** e **quantidade** — ex.: “08:00–09:00 · Montar AEP (SIGE) · 5”. Navegação por dia, total lançado × previsto no rodapé e **puxada automática do SIGE** (as montagens de AEP/AET feitas no dia entram como sugestão, já com horário e quantidade, editáveis). A agenda **começa em dezembro/2026**.
  - **Montar agendas** (coordenador): **horas por dia da semana** de cada ergonomista (referência de “previsto” do painel) e cadastro dos **tipos de atividade** (o coordenador pode criar novas).
  - **Painel da agenda** (coordenador): acompanhamento corporativo, geral e por ergonomista — **horas previstas × lançadas**, **aderência**, **dias com lançamento** e **distribuição por atividade** (gráficos + tabela), com filtro de mês/ano e por ergonomista.
- Atividades padronizadas: Montar AEP/AET (SIGE), Coleta de dados (AEP/AET), Gemba, Visita a restrito, COERGO, Validação de análise, Parecer técnico, Auditoria de ação implementada, Jurídico, Reunião, Lançamento de absenteísmo, Outras demandas e Almoço.
- Coleções novas **GLOBAIS**: `agendaErgo` (1 doc por ergonomista/dia — cada ergonomista grava a própria, o coordenador vê todas) e `agendaConfig` (horas por dia da semana, só o coordenador monta). *(Arquivos: `js/agenda-ergo.js` (novo), `js/app.js`, `index.html`, `css/style.css`, `api/src/functions/entidades.js`, `js/db.js`.)* **Inclui mudança no backend (API) — requer novo deploy da API.** Service worker subiu para `sige-v116`.

## V 2.00 — 17/11/2026

- **Gráficos dos KPIs: correções (Alexandre).** (1) Alguns gráficos apareciam em branco por uma corrida de layout (o canvas era medido antes do painel assentar) — agora todo gráfico do módulo é redimensionado no quadro seguinte, então todos os dados aparecem. (2) O gráfico **“Distribuição de risco no inventário”** passou a mostrar também a barra **“Reduzidos”** (quantidade de riscos reduzidos no mês). (3) Na rosca **“Composição das Ações ElevaLife”**, a legenda agora traz o **número e o % de cada item** (inclusive fatias pequenas), para nenhum dado ficar escondido. *(Arquivo: `js/kpi-operacional.js`.)* Service worker subiu para `sige-v115`.

## V 1.99 — 17/11/2026

- **KPIs operacionais dentro do SIGE, substituindo a planilha (Alexandre).** Nova sub-aba **“KPI operacionais - recorrentes”** na Coordenação (só o coordenador/Administrador vê e edita). Grade mensal por cliente. Ordem das colunas: primeiro o **controle de riscos do inventário** (Altíssimo, Alto, Moderado, Baixo, Trivial e Redução), depois **Análises, Validações, Ações Cliente** (previstas × realizadas, % e totais automáticos), os contadores **Jurídico, PCD/Restritos, DDS/Treinamento/Blitz, COERGO e Outras demandas** (+ coluna **“Obs. outras demandas”** para descrever a demanda) e, por fim, **Ações ElevaLife** — cujo **“Real.” é a soma dos contadores** (por isso ficam lado a lado). Os **riscos são herdados do mês anterior** (acumulam mês a mês, atravessando anos; a Redução reinicia). Seletor de **Ano e Mês** e botão **“+ Ano”** para começar um novo ano (ex.: 2027). Gráficos: **evolução por indicador** (filtro por indicador, coluna = % do mês com o número realizadas/previstas e o % sempre visíveis, linha tracejada de **meta** — 95%, exceto Ações Cliente 75% — e resumo do total/% no ano), **composição das Ações ElevaLife** no mês e **distribuição de risco** no mês. Botão **“Importar 2026”** traz, de uma vez, os 12 meses e as inconsistências da planilha original (com os riscos de outubro já herdados por nov/dez).
- **Inconsistências Sólides (Alexandre).** Nova sub-aba na Coordenação (só coordenador): grade por colaborador (+ coordenador) com uma contagem por mês (Jan–Dez), total por colaborador e por mês, **faixas de cor** por quantidade (0 · 1 · 2 a 4 · 5 · ≥ 6) e gráficos (por mês e por colaborador no ano). Aceita **“NA”** no mês em que o colaborador não fazia parte do time (fica em preto e sai das somas) — na importação, as células pretas da planilha vêm como NA. Multi-ano, com **seletor de ano + botão “+ Ano”** (e opção “+ Novo ano…” no próprio seletor) para abrir um novo ano quando precisar.
- Coleções novas **GLOBAIS e restritas ao Administrador**: `kpiOperacional` (1 doc por ano/mês) e `kpiInconsistencia` (1 doc por ano). *(Arquivos: `js/kpi-operacional.js` (novo), `js/kpi-dados-2026.js` (semente de importação), `js/coordenacao.js`, `js/app.js`, `css/style.css`, `index.html`, `api/src/functions/entidades.js`, `js/db.js`.)* Service worker subiu para `sige-v114`.

## V 1.98 — 17/11/2026

- **Dashboard › Gestão de Riscos: AEP e AET também escondem “Sem risco” (Alexandre).** Agora, ao escolher qualquer origem específica (AEP, AET ou Psicossocial), a rosca “Risco Global” e o detalhamento mostram só os avaliados com risco — sem a fatia “Sem risco” dos postos cadastrados, igual já era no psicossocial. Em “Todas” a visão geral continua com o “Sem risco”. *(`js/app.js`.)*
- **Gráfico “Risco por Setor / GHE” que aparecia em branco (Alexandre).** Era uma corrida de layout: ao abrir uma dashboard, o gráfico era medido antes de o painel ganhar tamanho e saía vazio. Agora, ao trocar de dashboard, os gráficos são redimensionados no quadro seguinte (já com o painel visível). *(`js/app.js`.)*
- **Coordenação vira menu suspenso no lateral (Alexandre).** A Coordenação passou a ser um grupo expansível no menu lateral (igual a Cadastro Empresa/Interno), abrindo direto as sub-abas: **Contabilidade de tempo**, **Avaliação de Ergonomistas** e o novo **Painel de avaliações**. O Consultor vê só a Avaliação (a própria). *(`index.html`, `js/app.js`, `js/coordenacao.js`, `css/style.css`.)*
- **Novo “Painel de avaliações” na Coordenação (Alexandre).** Dashboard das avaliações de ergonomistas: KPIs (nº de avaliações, ergonomistas avaliados, nota média geral e por bloco A/B), **nota final por ergonomista**, **média por eixo** (12 eixos), **pontos de atenção** (Respeito B3 < 60 trava promoção; dimensões < 60) e o **catálogo do que é avaliado** (blocos, eixos, pesos e nº de itens). Só o Administrador. *(`js/aval-ergonomista.js`, `js/coordenacao.js`.)* Service worker subiu para `sige-v113`.

## V 1.97 — 17/11/2026

Ajustes no **laudo da AET** (Alexandre):

- **Subtítulo da capa enxugado.** No modelo padrão, o subtítulo deixou de trazer “, com ferramentas ergonômicas e matriz de risco do cliente” — agora fica apenas **“AET conforme NR-17”**. O modelo Unimed (OCRA) não muda. *(`js/laudo-aet.js`.)*
- **Menos espaço em branco no topo das páginas.** O conteúdo das páginas internas passou a começar mais perto do cabeçalho (margem superior de 70 → 54 pt, alinhada à inferior), tirando o vão em branco no começo da página. Afeta só o laudo da AET. *(`js/laudo-blocos.js`.)*
- **Coluna “Ação” (nº A-NNNN) removida.** Na tabela de recomendações específicas (Plano de Ação por atividade), saiu a coluna com o número da ação; ficam **Tipo, Recomendação e Efeito no risco**, com as larguras redistribuídas. *(`js/laudo-aet.js`.)*

Service worker subiu para `sige-v112`.

## V 1.96 — 17/11/2026

- **Fotos entram sempre na horizontal, com botão para girar (Alexandre).** Toda foto inserida no sistema (AET, fotos das análises/AEP, evidências do Plano de Ação e as importações de AET/laudo) passa a ficar na **horizontal (paisagem)**: se vier em pé (retrato), é deitada automaticamente ao inserir. Na janela de conferência que aparece ao **criar ou editar as análises**, há agora um botão **“⟳ Girar 90°”** para ajustar a orientação da foto antes de enviar (as marcações de rosto giram junto). *(Arquivo: `js/fotos.js`.)* Service worker subiu para `sige-v111`.

## V 1.95 — 17/11/2026

- **Exclusão de empresa apaga também o psicossocial (Alexandre).** Ao apagar uma empresa, ela some na hora de todas as telas — inclusive do módulo Riscos Psicossociais (a lista de empresas do módulo vem do cadastro de clientes, que já ignora as da lixeira); restaurar a empresa traz tudo de volta. A exclusão definitiva (botão da lixeira) e o expurgo automático de 30 dias passam a apagar de vez também o **laudo psicossocial importado** (`psicoLaudo`), que antes ficava para trás no expurgo automático. A coleta/respostas do módulo (partição `e_sige-<empresa>`) já era apagada na exclusão definitiva. *(Arquivo: `api/src/shared/empresaExclusao.js`.)*
- **Empresa de exemplo agora é só Riscos Psicossociais, cobrindo todas as faixas (Alexandre).** O botão “Criar empresa de exemplo” (visível só para você) deixou de criar AEP, AET, absenteísmo, restritos e plano — passa a criar **apenas dados psicossociais fictícios**, com **5 GHEs**, cada um numa **faixa de risco diferente** (muito baixa, baixa, moderada, alta e muito alta), além do checklist ISO 45003. O exemplo é **recriado do zero** a cada clique: antes de criar, apaga de vez a empresa de exemplo anterior (cadastro + dados por empresa + psicossocial, mesmo se estiver na lixeira), evitando duplicatas e dados velhos. *(Arquivo: `js/app.js`.)*
- **Dashboard › Gestão de Riscos no Psicossocial não mostra mais “Sem risco” (Alexandre).** Ao escolher a origem **Psicossocial**, a rosca “Risco Global” (e o detalhamento ao clicar) deixa de incluir a fatia “Sem risco” dos postos cadastrados — mostra só os **GHEs efetivamente avaliados** e sua graduação. A cobertura (avaliados × pendentes) continua no cartão de cobertura. Nas demais origens (AEP/AET/Todas) nada muda. *(Arquivo: `js/app.js`.)* Service worker subiu para `sige-v110`.

## V 1.94 — 16/11/2026

- **Avaliação de desempenho dos ergonomistas (Alexandre).** Nova sub-aba **"Avaliação de Ergonomistas"** dentro de **Coordenação**, com o checklist oficial **v1.2** embutido: **35 itens** em **12 eixos**, divididos em **Bloco A — Entregas técnicas (70%)** e **Bloco B — DNA 2.0, competências comportamentais (30%)**. O **Administrador** escolhe o ergonomista a avaliar (lista montada a partir dos **ergonomistas cadastrados** — com e-mail — e dos **usuários da equipe**), define o ciclo e a data e dá a nota de cada item numa **escala ancorada** (Referência 100 · Acima 85 · Esperado 70 · Em desenvolvimento 45 · Insuficiente 20 · N/A fora do cálculo). A **nota final** é calculada ao vivo (média ponderada dos eixos e blocos), respeitando as regras do checklist: **cobertura mínima de 50%** por eixo (eixo com menos itens avaliados é descartado e o peso redistribuído), **item ≤ 45 exige evidência escrita**, **Respeito (B3) < 60 trava promoção** e **dimensão < 60 sinaliza plano de correção**. Quando o **ergonomista** acessa com o usuário dele, ele vê a **própria avaliação em modo somente leitura** (a Coordenação passou a aparecer para a equipe, mas a Contabilidade de tempo continua exclusiva do Administrador). Backend: nova coleção **global** `avaliacaoErgonomista` (só o Administrador grava; o ergonomista lê a própria pelo campo `EmailErgonomista`). *(Arquivos: `js/aval-ergonomista.js` (novo), `js/coordenacao.js`, `js/db.js`, `js/app.js`, `css/style.css`, `index.html`, `api/src/functions/entidades.js`.)* Service worker subiu para `sige-v109`.

## V 1.93 — 16/11/2026

- **AEP e AET podem ter mais de um cargo (Alexandre).** Uma avaliação (AEP ou AET) pode cobrir vários cargos do mesmo posto. No cadastro, além do **Cargo principal** (cascata), há o campo **"Outros cargos desta avaliação"** (multi-seleção, lista só os cargos do posto escolhido). A lista completa de cargos é salva em `Cargos` e **aparece em todo lugar onde a avaliação aparece**: tabela de Avaliações (AEP), lista e cabeçalho da AET, laudos (AEP e AET), notificações e nas tabelas do Inventário de Riscos. Ao **filtrar** por um cargo específico, a avaliação e os riscos dela aparecem se aquele cargo estiver na lista. Compatível com avaliações antigas (um cargo só). *(Arquivos: `js/app.js`, `js/aet.js`, `js/acoes.js`, `js/calc.js`, `js/laudo.js`, `js/laudo-aet.js`.)* Service worker subiu para `sige-v108`.

## V 1.92 — 16/11/2026

- **Vincular usuário: a lista de "Unidades vinculadas" mostra só as unidades das empresas marcadas (Alexandre).** Antes a lista trazia todas as unidades de todos os clientes. Agora ela reage às "Empresas vinculadas" selecionadas: aparecem apenas as unidades dos clientes marcados; ao desmarcar uma empresa, as unidades dela saem do vínculo. Sem empresa marcada, a lista mostra a dica para marcar uma empresa primeiro. *(Arquivo: `js/app.js`.)*
- **Regra de acesso por unidade confirmada (Alexandre).** Ergonomista/Cliente vinculado a um cliente **sem** marcar unidade vê o cliente inteiro (todas as unidades); vinculado a uma ou mais **unidades**, vê só os dados dessas unidades. (Já implementado no backend — depende do deploy da API a partir da V1.89.) Service worker subiu para `sige-v107`.

## V 1.91 — 12/11/2026

- **Seletor de "Segmento(s) acometido(s)" corrigido de vez (Alexandre).** O checkbox do seletor herdava `width:100%` da regra geral dos campos da AET, esticando a caixa e jogando o rótulo para a direita (lista torta). Agora o checkbox tem largura própria (inline + CSS), então a lista aparece certinha (checkbox à esquerda, rótulo ao lado). *(Arquivos: `js/acoes.js`, `css/style.css`.)*
- **Perfil do UsuarioCliente revisado (Alexandre).** Confirmado e ajustado: o Cliente vê apenas os clientes/unidades vinculados (filtro por empresa e unidade no backend), vê AEP, AET, Gestão de Riscos, Absenteísmo e Restritos, **não edita nada** e **não vê** Cadastro Empresa, Cadastro Interno nem Coordenação. Ajuste: o Cliente agora consegue **abrir o Inventário de Riscos da AEP em modo somente leitura** (antes ficava totalmente bloqueado). *(Arquivo: `js/app.js`.)* Service worker subiu para `sige-v106`.

## V 1.90 — 11/11/2026

- **Cadastro de Unidade: edição voltou a mostrar os dados já salvos (Alexandre).** Ao clicar em **Editar** uma unidade, o formulário abria apagando o Cliente/Unidade (e o usuário não conseguia corrigir). A função de construção do formulário da Unidade não repassava os valores iniciais à cascata, que então repopulava os campos vazios. Corrigido: a edição agora preenche Cliente, Nome da Unidade, CNPJ, CNAE, Grau de Risco, endereço e demais campos salvos. *(Arquivo: `js/app.js`.)* Service worker subiu para `sige-v105`.

## V 1.89 — 11/11/2026

- **Usuários: vínculo de UNIDADES agora é salvo (Alexandre).** Ao editar/convidar um usuário, as **Unidades vinculadas** não estavam sendo gravadas (só o papel e as empresas). O backend passou a persistir e devolver `UnidadesVinculadas` no criar (convite), no editar (PUT) e na listagem (GET). Agora clientes e unidades vinculados a um usuário ficam salvos corretamente. *(Arquivos: `api/src/functions/auth.js`, `api/src/functions/usuarios.js`.)*
- **Dashboard: filtros que apareciam "sem dados" corrigidos (Alexandre).** Alguns filtros (ex.: cliente "Gerdau HANA", setor "Escritório") deixavam a dashboard como se não houvesse dados, mesmo havendo. A comparação do filtro era exata (sensível a maiúsculas/minúsculas, acentos e espaços); passou a ser **normalizada** (sem acento, minúsculas, sem espaços nas pontas), então o filtro casa com os registros mesmo com pequenas diferenças de digitação entre cadastros/coleções. *(Arquivo: `js/calc.js`.)*
  Service worker subiu para `sige-v104`.

## V 1.88 — 11/11/2026

- **AET › Análise do ambiente: campos de texto unidos em um só (Alexandre).** Na seção "6. Análise do ambiente (conforto)", os campos de texto separados **Descrição do ambiente, Iluminação, Ruído e Temperatura** viraram um único campo **"Descrição do ambiente"** (maior), onde o ergonomista descreve tudo junto. A **tabela de medições ambientais** (iluminação/ruído/temperatura com medição, parâmetro e condição) e as **considerações técnicas** continuam como estavam. Dados antigos (AETs já preenchidas com os campos separados) ficam preservados e seguem saindo no laudo. *(Arquivo: `js/aet.js`.)* Service worker subiu para `sige-v103`.

## V 1.87 — 11/11/2026

- **AET: voltou a dar para cadastrar setor/GHE, posto e cargo direto na aba de Identificação (Alexandre).** Com o cliente escolhido, os campos **Unidade, Setor/GHE, Posto de trabalho e Cargo/função** já oferecem a opção **"+ Cadastrar novo…"** — antes só liberava o cadastro de um nível depois de preencher o nível de cima. As opções já existentes continuam em cascata e a hierarquia é montada ao salvar a AET. *(Arquivo: `js/aet.js`.)*
- **Correção do seletor de "Segmento(s) acometido(s)" (Alexandre).** O menu de múltiplos segmentos (AEP/AET) estava com o layout quebrado em instalações sem o CSS novo. Agora o widget tem estilos próprios embutidos e aparece sempre como um menu suspenso correto (lista compacta, rolável), independente do CSS. *(Arquivo: `js/acoes.js`.)*
  Service worker subiu para `sige-v102`.

## V 1.86 — 06/11/2026

- **Notificações: coluna "Unidade" nas análises pendentes (Alexandre).** Na aba **Notificações**, na lista **"Análises faltando informações ou fotos"**, foi adicionada a coluna **Unidade** (entre Empresa e "Setor › posto › cargo"), para identificar de qual unidade é cada AEP/AET pendente. A mesma coluna foi incluída na lista **"Importações com pendência para corrigir"**. *(Arquivo: `js/app.js`.)* Service worker subiu para `sige-v101`.

## V 1.85 — 05/11/2026

- **Novo modelo de laudo de AET: "Unimed" (SOU – Saúde Ocupacional Unimed), por cliente (Alexandre).**
  - No **Cadastro de Cliente** há um campo novo, **"Modelo do laudo da AET"** (Padrão ElevaLife / Unimed). Quando marcado como **Unimed**, todas as AETs daquele cliente passam a usar o modelo Unimed. Vale só para o cliente escolhido.
  - **Confecção (modo Unimed):** a análise usa somente a ferramenta **Checklist OCRA**. Em cada fator, o ergonomista **anexa o print do resultado final do OCRA** (que vale como o risco da atividade) e **escolhe o grau de risco** numa lista própria (Risco Ausente · Aceitável · Risco no Limite · Baixo · Médio · Alto), já pintado pela cor da graduação. **Não é cruzado probabilidade × severidade** (o cliente Unimed não usa matriz). Há também um campo livre **"Demanda"** (ex.: "Biomecânica / Membros superiores"), que só aparece no modelo Unimed. O restante da confecção da AET é igual ao padrão atual.
  - **Laudo (modo Unimed):** marca **UNIMED – Saúde Ocupacional (SOU)** na capa, cabeçalho e rodapé (banner oficial), paleta **verde Unimed**, apresentação "desenvolvido pela UNIMED". A tabela de fatores por atividade passa a ter **4 colunas — Fator de Risco · Demanda · Metodologia de estudo · Grau de Risco**. O **print do OCRA** sai logo após a tabela (no lugar do memorial de cálculo). As seções de severidade/probabilidade/matriz saem do documento; entra a escala de graduações do OCRA. Sai em **PDF e Word**.
  Service worker subiu para `sige-v100`. *(Arquivos: `js/app.js`, `js/aet.js`, `js/calc.js`, `js/laudo-aet.js`, `js/logo-unimed.js` (novo), `index.html`.)*

## V 1.84 — 05/11/2026

- **Cadastro de Restritos: só o Cliente é obrigatório (Alexandre).** No cadastro de Restritos, todos os campos deixaram de ser obrigatórios para salvar — exceto o **Cliente**, que continua obrigatório para o registro ser alocado à empresa e aparecer nos filtros. Assim dá para salvar uma restrição com as informações que já se tem e completar o resto depois. *(Arquivo: `js/app.js`.)*
- **Segmento corporal: pode escolher mais de um segmento na AEP e na AET (Alexandre).**
  - Na **AEP (Inventário de Riscos / checklist)** e na **AET**, o campo de segmento acometido deixou de ser uma escolha única e virou um **seletor de múltiplos segmentos** ("escolha um ou mais").
  - Ao salvar, cada segmento escolhido gera **um registro no Inventário de Riscos** (um por segmento), mantendo o modelo de dados de um segmento por registro — então os diagramas corporais, gráficos por segmento e demais relatórios continuam funcionando sem mudança. É o mesmo comportamento do antigo "+ Repetir este fator (outro segmento)", agora em um único passo.
  - Na AET, o primeiro segmento mantém o vínculo com o Plano de Ação e o laudo; os demais são registros adicionais no Inventário. Compatível com AETs/AEPs antigas (segmento em texto único continua aparecendo marcado).
- **Fatores de risco na AEP: vários fatores no mesmo grupo macro / repetição (Alexandre).** Confirmado que o **checklist do Inventário de Riscos** já permite marcar **quantos fatores quiser dentro de um mesmo grupo macro** (cada fator tem seu próprio seletor, sem exclusão mútua) e **repetir o mesmo fator** (botão "+ Repetir este fator"). Nenhuma trava existe no código atual — se na sua tela só dá para escolher um fator por grupo, é porque a versão publicada está desatualizada; esta atualização garante o comportamento correto.
  Service worker subiu para `sige-v99`. *(Arquivos: `js/app.js`, `js/aet.js`, `js/acoes.js`, `js/laudo-aet.js`, `css/style.css`.)*

## V 1.83 — 05/11/2026

- **AET — campos "Consequências" e "Fonte geradora" separados (Alexandre).**
  - No fator da AET, o campo que estava rotulado como **"Fonte geradora"** (mas que, na prática, guardava a *consequência* à saúde) voltou a se chamar **"Consequências"**, mantendo a lista de **textos recomendados** por fator.
  - Foi criado um campo próprio de **"Fonte geradora"** (ex.: elevação dos membros superiores; aplicação de força) — é o que gera o risco. Ele alimenta a "Circunstância Geradora" no laudo. (Era o antigo campo "Observação", que a V 1.69 havia renomeado; voltou a ter o nome correto.)
  - Ordem dos campos: **Fonte geradora → Consequências → Segmento** (causa → efeito → região).
  - Ao gerar a AET a partir da AEP, os dois campos já vêm preenchidos da AEP (consequência e fonte geradora).
  - **Laudo da AET:** a tabela de fatores passou a ter **duas colunas distintas — "Fonte geradora" e "Consequências"** — em vez de uma só rotulada errado.
  Service worker subiu para `sige-v98`. *(Arquivos: `js/aet.js`, `js/laudo-aet.js`.)*

## V 1.82 — 03/11/2026

- **Gráficos de barras empilhadas: valores pequenos agora aparecem (Alexandre).**
  - Nos gráficos **"Evolução mensal dos riscos"** e **"Risco dos Postos por Setor / GHE"** (e nos demais de barras empilhadas: ações por responsável/por setor, restritos por setor/turno), os segmentos pequenos ficavam **invisíveis** quando havia um nível ou setor muito maior que os outros (ex.: muitos "Baixo"/"Moderado" e poucos "Alto"/"Muito Alto"; ou um setor com muito mais postos esticando a escala e sumindo com os demais). Era o caso do gráfico "por Setor" aparecer **em branco** em "Todas"/"Riscos AEP".
  - Agora todo segmento com valor **maior que zero recebe um tamanho mínimo visível** (mesma lógica que já existia nas roscas) e o zero não desenha barra. Os números na dica (tooltip), nas legendas e nos totais continuam exatos.
- **Clicar em qualquer gráfico abre os detalhes (Alexandre).** Completado o padrão de *drill-down* para os gráficos que ainda não tinham: **Cobertura das avaliações** (abre os postos avaliados/pendentes), **Atestados por mês** e **Ações de absenteísmo (propostas/concluídas) por mês**. Todos os gráficos do sistema agora respondem ao clique mostrando as informações por trás do número.
  Service worker subiu para `sige-v97`. *(Arquivo: `js/app.js`.)*

## V 1.81 — 03/11/2026

- **Dashboard mais corporativa: Visão Geral com resumo por serviço + navegação por serviço (Alexandre).**
  - **Botões de serviço no topo** (voltaram): uma barra com **Visão Geral · Gestão de Riscos · Plano de Ação · Absenteísmo · Restritos**. Clicar **troca a visão** e mostra o dashboard completo daquele serviço (um por vez). Cada serviço só aparece quando o(s) cliente(s) do filtro o contratam.
  - **Visão Geral = resumo de cada serviço:** um cartão executivo por serviço com os números-chave em destaque **e um mini-gráfico**:
    - Gestão de Riscos — postos avaliados, postos críticos (em destaque vermelho) e fatores vigentes + rosca do Inventário por nível;
    - Plano de Ação — ações abertas, concluídas e % de conclusão + rosca por status;
    - Avaliações (AEP/AET) — AEPs e AETs realizadas + evolução mensal;
    - Restritos — em restrição/acompanhamento + evolução mensal;
    - Absenteísmo — atestados e dias perdidos + evolução mensal.
    Cada cartão tem **"Abrir dashboard →"** que leva ao serviço correspondente.
  - Visual **sóbrio/executivo** na paleta ElevaLife (cartões brancos, KPIs em destaque, mini-gráficos). A Visão Geral e os botões acompanham o filtro geral em tempo real.
  - A barra de **Origem** (Todas/AEP/AET/Psicossocial) voltou a ficar **dentro do painel da Gestão de Riscos** (só aparece quando esse serviço está selecionado), em vez de no topo da página.
  Service worker subiu para `sige-v96`. *(Arquivos: `js/app.js`, `css/style.css`.)*

## V 1.80 — 29/10/2026

- **Filtros muito mais rápidos em todos os serviços (Alexandre).**
  - A cada mudança de filtro, o sistema reconstruía TODAS as tabelas de cadastro (de todos os grupos) e a lista do Plano de Ação — inclusive quando elas nem estavam na tela (ex.: no Dashboard). Com bases grandes isso deixava cada clique de filtro lento (~1,2–1,5 s de reprocessamento).
  - Agora cada filtro reprocessa **só o que está visível**: no Dashboard, apenas os gráficos; nas abas de cadastro, só as tabelas daquele grupo; a lista do Plano de Ação só na própria aba. As tabelas das outras abas são montadas quando você abre aquela aba, sempre respeitando o filtro atual. Em testes com base grande, o tempo de cada filtro caiu de ~1,25 s para ~0,24 s (cerca de **5× mais rápido**).
  - A lista do Plano de Ação, que antes era montada **duas vezes** a cada filtro, passou a ser montada uma vez só.
  - O filtro continua valendo em todos os serviços (Gestão de Riscos, Plano de Ação, Absenteísmo, Restritos e Cadastros) — só ficou mais leve.
  Service worker subiu para `sige-v95`. *(Arquivo: `js/app.js`.)*

## V 1.79 — 29/10/2026

- **Dashboard — fim do "Resumo por serviço" e filtro de Origem no topo da página (Alexandre).**
  - **Removido o bloco "Resumo por serviço"** (os cartões com KPIs e os botões "Ver dashboard →"): como a aba Dashboard já mostra todos os gráficos de todos os serviços de uma vez, o resumo era redundante.
  - **Filtro de Origem (Todas / Riscos AEP / Riscos AET / Psicossocial) foi para o começo da página**, acima de todos os painéis, em vez de ficar dentro da seção "Gestão de Riscos".
  Service worker subiu para `sige-v94`. *(Arquivo: `js/app.js`.)*

## V 1.78 — 29/10/2026

- **Conclusão de ação — evidência, aprovação do ADM e foto do fator ao reduzir risco (Alexandre).**
  - **Conclusão sem evidência vai para o Administrador aprovar:** antes, o ergonomista (Consultor) era **bloqueado** ao concluir uma ação sem anexar a evidência. Agora ele **pode** concluir sem evidência, e a ação fica marcada **"Aguardando aprovação"**. No Plano de Ação, essas ações mostram a etiqueta e, para o **Administrador**, um botão **"Aprovar"** que confirma a conclusão (registra quem aprovou e quando). Ação com evidência não fica pendente.
  - **Reduzir o risco exige a nova foto do fator + atualiza a análise:** ao concluir **qualquer** ação marcada para reduzir/eliminar o risco (antes isso só valia para a eliminação da AET), é obrigatório anexar nas evidências a **nova foto do fator de risco** (situação após a ação). Essa foto passa a ser a foto "após a ação" no Inventário (a anterior vira "Antes:") e a **reavaliação** (nova probabilidade/severidade ou risco eliminado) atualiza a análise automaticamente, como já acontecia.
  Service worker subiu para `sige-v93`. *(Arquivo: `js/app.js`.)*

## V 1.77 — 29/10/2026

- **Gestão de Riscos — clicar no risco abre a análise, o histórico e as fotos (Alexandre).**
  - Ao clicar em um fator no Inventário de Riscos, abre um painel com: a **análise completa** (origem, posto, consequência/fonte geradora, segmento, metodologia, criticidade, probabilidade, pontuação e risco atual); o **histórico do risco** (graduação inicial, cada reavaliação com data e motivo, e as ações do plano ligadas ao fator); e as **fotos** do fator e do posto.
  Service worker subiu para `sige-v92`. *(Arquivo: `js/app.js`.)*

## V 1.76 — 29/10/2026

- **Dashboard — todos os serviços de uma vez, sem o seletor por serviço (Alexandre).**
  - A aba Dashboard passa a mostrar **todos os gráficos de todos os serviços contratados** empilhados (Visão geral + Gestão de Riscos + Plano de Ação + Absenteísmo + Restritos), cada bloco com seu título. O **seletor por serviço (chips) foi removido** — o filtro do topo faz o detalhamento por serviço.
  - Cada serviço só aparece quando o(s) cliente(s) do filtro o contratam (Gestão de Riscos e Plano valem para todos). Sem cliente no filtro, aparecem todos os que existem.
  Service worker subiu para `sige-v91`. *(Arquivo: `js/app.js`.)*

## V 1.75 — 29/10/2026

- **Dashboard e Plano de Ação — ajustes (Alexandre).**
  - **Fatias pequenas aparecem nos gráficos de risco:** um risco com poucos fatores (ex.: 3 "Alto" em 991) ficava invisível na rosca. Agora toda fatia não-nula tem um tamanho mínimo visível; os números reais seguem corretos na legenda, no tooltip e no centro.
  - **"Riscos ergonômicos globais"** (antes "Risco Global dos Postos", no dashboard Geral): passa a contar **cada análise** (AEP + AET) no maior risco do seu posto — o total bate com a quantidade de análises existentes (ex.: 317), não com os postos distintos. Postos/análises sem fator entram em "Sem risco".
  - **Plano de Ação — filtro por Cliente:** além de Unidade, Setor/GHE, Status e Buscar, o Plano ganhou o filtro **Cliente** (aparece quando há mais de um cliente). Unidade e Setor passam a respeitar o cliente escolhido.
  Service worker subiu para `sige-v90`. *(Arquivos: `js/app.js`, `js/calc.js`.)*

## V 1.74 — 29/10/2026

- **Vincular unidade a outra empresa — mover unidade (e seus dados) entre empresas (Alexandre).**
  - No Cadastro de Unidades, cada linha ganhou (para o Administrador) o botão **"Vincular a outra empresa"**: escolhe a empresa de destino e move a unidade e **todos os dados dela** (avaliações, fatores de risco, AET, plano de ação, colaboradores, etc.) para lá.
  - A operação é feita **no servidor** (`POST /api/mover-unidade`), de forma atômica: mantém os **ids** de todos os registros (as referências cruzadas — plano → fator → AET — continuam válidas) e só troca a empresa (EmpresaId) e o nome do cliente; cria na empresa de destino e remove da origem, sem duplicar nem perder nada. Recusa se a empresa de destino já tiver uma unidade com o mesmo nome.
  Service worker subiu para `sige-v89`. *(Arquivos: `api/src/functions/entidades.js`, `js/db.js`, `js/app.js`.)*

## V 1.73 — 29/10/2026

- **Import de laudo AEP puxa criticidade/probabilidade/graduação/ações + dashboard do Ergonomista vinculado (Alexandre).**
  - **Import AEP (ex.: OPELLA):** a importação do laudo em PDF já trazia os fatores, as fotos, a circunstância geradora e a consequência, mas **não trazia a criticidade (severidade), a probabilidade, a graduação do risco nem as ações**. A causa: a linha de valores da tabela de risco só era reconhecida quando começava por "baixa/alta/..." — laudos cuja criticidade é **"Leve"** (como o OPELLA) ficavam sem esses dados. Agora a linha de valores é detectada pela estrutura (tem a pontuação numérica), então **criticidade, probabilidade, pontuação, graduação e a ação para eliminação** passam a ser importadas. Mapeamento de escala ampliado (Leve, Grave, Crítico, Tolerável, Intolerável, Irrelevante, Trivial, etc.).
  - **Dashboard do Ergonomista/Consultor vinculado só à empresa:** quem estava vinculado a uma **empresa** mas não tinha nenhuma **unidade** marcada nela não via NADA (dashboard vazio — caso da Jackeline na AGCO). Agora, sem unidade marcada, o acesso é no **nível da empresa** (vê todas as unidades dela); a restrição por unidade só vale quando o usuário marca unidades.
  Service worker subiu para `sige-v88`. *(Arquivos: `js/aep-laudo-import.js`, `api/src/shared/tenant.js`.)*

## V 1.72 — 29/10/2026

- **Dashboard — "Risco Global dos Postos" passa a bater com a cobertura (Alexandre).**
  - O gráfico de rosca contava só os postos COM fator de risco (ex.: 165) enquanto a cobertura mostrava todos os postos cadastrados (ex.: 309). Agora o gráfico conta TODOS os postos: cada um na sua graduação (o maior risco entre os seus fatores) e os postos sem nenhum fator entram numa fatia à parte **"Sem risco"** (cinza). O total do gráfico passa a bater com a contagem de postos cadastrados. Vale para o dashboard Geral e para a Gestão de Riscos.
  Service worker subiu para `sige-v87`. *(Arquivos: `js/calc.js`, `js/app.js`.)*

## V 1.71 — 29/10/2026

- **Usuários (HTTP 500) — diagnóstico e provisionamento (Alexandre).**
  - A lista de usuários passa a **garantir o container** (`createIfNotExists`) antes de consultar — se a base de usuários não existir no ambiente, ela é criada em vez de estourar 500.
  - Quando ainda assim houver erro, o backend devolve o **motivo real** (campo `detalhe`) e a tela de Usuários mostra esse motivo, em vez de só "tente novamente" — para identificar a causa de uma vez.
  Service worker subiu para `sige-v86`. *(Arquivos: `api/src/functions/usuarios.js`, `js/app.js`.)*

## V 1.70 — 29/10/2026

- **Renomear cliente/unidade não orfana mais os dados + exclusão em cascata + filtro hierárquico estrito (Alexandre).**
  - **Renomear mantém tudo ligado:** editar o nome de um Cliente (ou Unidade/Setor/Posto/Cargo) agora mantém o `id` e o `EmpresaId` estáveis e propaga o novo nome para TODOS os registros abaixo (unidades, avaliações, fatores, AET, plano de ação, colaboradores...). Nada é movido de partição nem excluído — as informações prévias continuam alocadas na edição. (Antes, renomear o cliente "soltava" as unidades/avaliações, que só apareciam filtrando pela unidade com o cliente em branco.)
  - **Excluir unidade/cliente leva os dados junto:** excluir uma Unidade (ou Setor/Posto/Cargo) agora apaga em cascata todas as avaliações, fatores, AET, plano e demais cadastros abaixo dela. O Cliente continua indo para a Lixeira (que já apaga tudo).
  - **Filtro em cascata estrito:** a Unidade só oferece opções depois de escolher a Empresa; o Setor só depois da Unidade; o Posto só depois do Setor; o Cargo só depois do Posto. Assim a Unidade nunca aparece "solta" e não mistura unidades de clientes diferentes.
  Service worker subiu para `sige-v85`. *(Arquivos: `js/app.js`, `js/calc.js`.)*

## V 1.69 — 27/10/2026

- **Legenda de riscos e impactos após a matriz (AEP, AET e psicossocial) + "Consequência" → "Fonte geradora" na AET (Alexandre).**
  - **Legenda de graduações × impacto:** logo após a matriz de risco, os três laudos passam a trazer uma tabela com cada graduação (na cor e com o nome que a matriz do cliente produz) e o impacto correspondente: Altíssimo/Muito Alto/Intolerável – iminente probabilidade de problemas; Alto – inadequações importantes e alta probabilidade; Moderado – inadequações de menor importância e baixa probabilidade; Baixo/Tolerável – inadequações inexistentes ou mínimas; Muito Baixo/Trivial/Irrelevante – sem inadequações ou riscos. (Helper central `Calc.impactoRisco`, por cor, para funcionar com qualquer matriz.)
  - **AET — "Consequência" renomeado para "Fonte geradora"** na tabela de fatores do laudo e no cadastro (campo e validação). O antigo campo "Fonte geradora / observação" passou a se chamar apenas "Observação", para não duplicar o rótulo.
  Service worker subiu para `sige-v84`. *(Arquivos: `js/calc.js`, `js/laudo.js`, `js/laudo-aet.js`, `js/aet.js`, `psicossocial.html`.)*

## V 1.68 — 27/10/2026

- **Laudo AET — certificado sem a validade e menos espaço em branco (Alexandre).**
  - **Certificados de calibração:** o título de cada certificado no laudo passa a mostrar **somente o nome** (ex.: "10.1 THDL 400"), sem o "(validade dd/mm/aaaa)". A validade continua aparecendo só na tela de seleção.
  - **Menos espaço em branco:** as reservas de quebra de página (introduzidas na V1.66 para evitar títulos órfãos) eram grandes demais (130/150 pt) e deixavam vãos no rodapé quando um título/rótulo caía perto do fim da página. Reduzidas para valores moderados (60–72 pt) — ainda evitam o título órfão, mas sem desperdiçar espaço.
  Service worker subiu para `sige-v83`. *(Arquivos: `js/laudo-aet.js`, `js/laudo-blocos.js`.)*

## V 1.67 — 27/10/2026

- **Laudo AET — "Memorial de cálculo" não se separa mais da tabela (Alexandre).**
  - O rótulo **"Memorial de cálculo"** ficava em uma página e a tabela da ferramenta (ex.: Equação de NIOSH com todos os dados preenchidos) pulava inteira para a página seguinte, deixando um grande vão em branco.
  - Agora, quando a tabela da ferramenta é alta (NIOSH preenchida, etc.), ela **flui na página** em vez de pular inteira; a primeira linha (título da ferramenta) **se repete no topo** quando a tabela quebra para a próxima página. As tabelas curtas continuam viajando juntas, sem quebra.
  Service worker subiu para `sige-v82`. *(Arquivo: `js/laudo-aet.js`.)*

## V 1.66 — 27/10/2026

- **Laudos AEP e AET — ajustes de conteúdo e formatação (Alexandre).**
  - **Campo "Abrangência" removido** de todo o documento (capa e Informações cadastrais), no AEP e no AET.
  - **Capa** passa a mostrar o **Responsável técnico E o Ergonomista responsável** (antes só o responsável técnico) — no AEP, no AET e no Word.
  - **AET — formatação/quebras de página:** títulos (seção, atividade) não ficam mais órfãos no fim da página; o "Memorial de cálculo", "Registro fotográfico" e "Recomendações" viajam junto com o conteúdo seguinte; o título de atividade sem nome próprio não repete ("Atividade 01" em vez de "Atividade 01: Atividade 01"); e textos de preenchimento ("Aguardando", "ATUALIZAR INFORMAÇÕES") não são mais impressos nas descrições de setor/cargo/posto.
  - **AET — conclusão como a da AEP:** traz os números do laudo (postos, atividades, fatores, ações), o quadro-resumo dos postos com os fatores determinantes e o risco, e a distribuição dos fatores por graduação.
  - **AET — página de Referências** (normas, ISO e metodologias), como já havia na AEP.
  Service worker subiu para `sige-v81`. *(Arquivos: `js/laudo.js`, `js/laudo-docx.js`, `js/laudo-aet.js`, `js/laudo-blocos.js`.)*

## V 1.65 — 27/10/2026

- **Sumário do laudo corrigido + divisão por unidade no sumário (Alexandre).** No laudo (PDF e Word):
  - **Títulos longos não colidem mais com o número da página.** Antes, nomes grandes de posto passavam por cima do número; agora o título é encurtado com "…" e o número fica sempre alinhado à direita, com o pontilhado entre eles.
  - **A divisão por unidade agora aparece no sumário.** No laudo da empresa toda, cada unidade entra como um item ("Unidade: …") e os postos daquela unidade ficam recuados logo abaixo (sumário em 3 níveis: seção › unidade › posto). No Word, o sumário é um campo nativo: ao abrir, aceite "Atualizar campo" para ver os números. Service worker subiu para `sige-v80`. *(Arquivos: `js/laudo.js`, `js/laudo-docx.js`.)*

## V 1.64 — 27/10/2026

- **Aviso claro quando a sessão expira (Alexandre).** Ao tentar enviar foto na AET (ou outra ação) com a sessão vencida, o servidor responde `401` e antes aparecia o erro cru "Não foi possível enviar … : Não autenticado", sem dizer o que fazer. Agora: a mensagem de erro explica que a sessão expirou e, principalmente, aparece um **aviso fixo no topo** com o botão **"Entrar novamente"**. Os lançamentos pendentes continuam guardados no aparelho e são enviados assim que o usuário entra de novo. *(Causa do erro relatado: a sessão de login — cookie — não valia mais; o upload de foto não pode ir para a fila offline, então falhava de imediato enquanto as gravações de texto iam para a fila silenciosamente.)* Service worker subiu para `sige-v79`. *(Arquivos: `js/db.js`, `js/app.js`.)*

## V 1.63 — 27/10/2026

- **Cadastro de Cliente simplificado + dados cadastrais na Unidade (Alexandre).** O cadastro do **Cliente** passou a ter só o essencial: **Nome, Matriz de Risco, Serviços contratados e Logotipo**. Todos os dados cadastrais (CNPJ, Inscrição Estadual, CNAE, Grau de Risco NR-4, telefone e endereço completo) foram para o cadastro de **Unidade** — cada unidade tem o seu CNPJ e endereço. A consulta automática de CNPJ (BrasilAPI, que preenche CNAE/endereço) também passou para a tela de Unidade. *Migração automática:* para empresas com **uma única unidade**, os dados cadastrais antigos do cliente são copiados para a unidade (empresas com várias unidades ficam manuais); e o laudo usa o dado antigo do cliente como reserva, então nada se perde. *(Arquivos: `js/app.js`.)*
- **Laudo por empresa ou por unidade (AEP, AET, PDF e Word) (Alexandre).** Na emissão do laudo:
  - **Por unidade** (escolhendo a unidade, e opcionalmente setor/cargo/posto): as *Informações Cadastrais* saem daquela unidade e o corpo traz só as avaliações dela.
  - **Por empresa** (sem escolher unidade): as *Informações Cadastrais* trazem uma **tabela resumida de todas as unidades** (CNPJ, cidade/UF, CNAE, grau) e, no corpo, as avaliações ficam **agrupadas por unidade**, com um **cabeçalho de unidade** (nome, CNPJ, cidade) abrindo o bloco de cada uma.
  *(Arquivos: `js/laudo.js`, `js/laudo-docx.js`, `js/laudo-aet.js`.)*
- **Visibilidade por unidade (reforço do que já vinha da V1.55).** ADM vê tudo; Ergonomista e Cliente veem apenas os clientes/unidades aos quais estão vinculados. (Sem mudança de código nesta versão — comportamento confirmado.)
- **Import de laudo psicossocial removido (Alexandre).** A opção de importar o laudo psicossocial em Word (aba e entrada no Dashboard) foi retirada, conforme pedido ("ficou muito estranha e confusa"). O questionário HSE-IT padrão e os demais módulos psicossociais seguem intactos.
- **Importar AET:** o casamento automático da empresa por CNPJ agora procura o CNPJ nas **unidades** (onde ele passou a viver), e o CNPJ lido do laudo é gravado na unidade criada, não no cliente.

  Service worker subiu para `sige-v78`.

## V 1.62 — 23/10/2026

- **Importar AET em Word — leitura completa do modelo ElevaLife e input mais fácil (Alexandre).** A importação de AET (Word .docx) agora lê **tudo** do laudo e transcreve para o sistema, deixando só o que faltar para o ergonomista revisar no fim:
  - **Empresa, Unidade e CNPJ** vêm do cabeçalho do documento; a empresa é **casada automaticamente com a já cadastrada** — primeiro por **CNPJ** (ex.: arquivo "IMERYS DO BRASIL… LTDA" → cadastro "Imerys"), depois por nome.
  - Cada função do laudo (seção "SETOR – CARGO: …") vira uma AET com **setor, posto, cargo**, descrição do cargo, organização do trabalho, ambiente, ciclo, **fotos do posto**, e cada **atividade** com descrição, **fotos**, **fatores de risco** (consequência, metodologia/ferramenta, criticidade, probabilidade e grau) e **recomendações**.
  - Correções que faziam o modelo não importar: o **Sumário** (TOC) era lido como se fossem atividades; o nome da empresa não era capturado; a coluna **"Demanda"** da tabela de riscos não entrava como consequência (todo fator ficava "sem consequência"); e um fator chamado "Movimentação manual de cargas" se perdia por colidir com o bloco de cargas. No laudo de exemplo (IMERYS, 15 funções): **15 AETs, 23 atividades, 23 fatores e 99 fotos**, tudo lido.
  - **Botão "Preparar todas as AETs"**: cadastra empresa/unidades/setores/cargos e envia as fotos de **todas** as funções de uma vez; depois é só abrir cada AET (instantâneo), revisar e salvar.
  Service worker subiu para `sige-v77`. *(Arquivo: `js/aet-import.js`.)*

## V 1.61 — 23/10/2026

- **Dashboard "Geral" com gráficos consolidados (Alexandre).** A aba **Geral** do Dashboard passou a trazer, no topo (seção "Visão geral"), os **gráficos consolidados de todos os serviços**: Risco Global dos Postos, Inventário de Riscos por nível, Plano de Ação por status, AEPs realizadas (mês a mês) e Atestados (mês a mês). Logo abaixo ("Resumo por serviço") seguem os cartões de KPIs com o atalho "Ver dashboard →". O seletor (Geral + um por serviço) continua no topo, como já era. Tudo responde ao filtro global. Service worker subiu para `sige-v76`. *(Arquivo: `js/app.js`.)*

## V 1.60 — 23/10/2026

- **Falha ao listar usuários não derruba mais o sistema (Alexandre).** Se o endpoint de usuários (recurso só do Administrador) falhar — por exemplo um `HTTP 500` do servidor/Cosmos —, antes aparecia o banner vermelho "Não foi possível carregar o S.I.G.E", dando a impressão de que o sistema inteiro caiu. Agora o erro aparece **apenas dentro da aba Usuários** ("Não foi possível carregar a lista de usuários… o restante do sistema funciona normalmente") e todo o resto do SIGE (dashboards, cadastros, registros) abre normalmente. *Obs.: isto trata o sintoma no app; um 500 nesse endpoint é do lado do servidor (Cosmos/implantação) e deve ser investigado nos logs da Azure Function `/api/usuarios`.* Service worker subiu para `sige-v75`. *(Arquivo: `js/app.js`.)*

## V 1.59 — 23/10/2026

- **Dashboard como tela inicial, reunindo os dashboards de cada serviço (Alexandre).** Nova aba **Dashboard**, agora a **tela inicial** do sistema. No topo há um seletor: **Geral** + um dashboard por serviço (Gestão de Riscos, Plano de Ação, Absenteísmo, Restritos, Laudo Psicossocial). **Os gráficos saíram das abas de serviço e passaram a viver só no Dashboard** — as abas de serviço ficaram com a parte operacional (as tabelas/cadastro/registro): a Gestão de Riscos mantém o Inventário de Riscos (tabela), a Gestão de Absenteísmo mantém o Plano de Ação do absenteísmo, a Gestão do Plano de Ação mantém a lista de ações. A aba **Gestão de Restritos** (que era só gráficos) saiu do menu — seu dashboard está no seletor. O dashboard **Geral** mostra um resumo de KPIs de todos os serviços (postos avaliados, postos críticos, fatores vigentes, AEPs/AETs, ações abertas/concluídas e % de conclusão, atestados e dias perdidos, restritos, áreas psicossociais em risco), cada bloco com um atalho "Ver dashboard →". Tudo responde aos filtros globais e aos filtros de origem de cada serviço. Service worker subiu para `sige-v74`. *(Arquivos: `index.html`, `css/style.css`, `js/app.js`, `sw.js`.)*

## V 1.58 — 23/10/2026

- **Psicossocial — importar laudo em Word (.docx) e montar a dashboard (Alexandre).** Nova tela **Laudo Psicossocial (importado)**: a equipe escolhe a empresa, sobe o laudo psicossocial em Word e o sistema transcreve, por **Unidade × Grupo Ocupacional**, os **7 fatores do HSE-IT** (Demandas, Controle, Apoio da chefia, Apoio dos colegas, Relacionamentos, Cargo, Comunicação e mudanças) com score + classificação de risco, e a média de cada área. Antes de gravar, mostra tudo numa tabela de conferência (os valores podem ser ajustados). Ao confirmar, grava uma área por Unidade × Grupo e, opcionalmente, lança as ações do "Plano de ação" do laudo no **Plano de Ação** (origem *Riscos Psicossociais*, sem repetir ações idênticas). A dashboard abaixo mostra os riscos e o resultado (de-para) desse cliente, nos dois níveis (Unidade e Grupo). A leitura é feita direto no navegador (sem servidor), com 100% de fidelidade validada no laudo de exemplo (142 áreas, 7 dimensões). Isto é **separado** do questionário HSE-IT padrão — não altera o módulo Psicossocial existente. Service worker subiu para `sige-v73`. *(Arquivos: `js/psico-laudo-import.js` (novo), `js/app.js`, `js/db.js`, `api/src/functions/entidades.js`, `index.html`, `sw.js`.)*

## V 1.57 — 23/10/2026

- **Performance (Etapa 1) — salvar e excluir instantâneos (Alexandre).** Antes, ao salvar ou excluir **um** registro, o sistema recarregava a **coleção inteira** do servidor — o que ficava lento com muita informação (ex.: milhares de atestados). Agora só o registro gravado/excluído entra, atualiza ou sai do cache local, na hora, sem recarregar a coleção. Vale para todas as telas de cadastro/registro (AEP, AET, Absenteísmo, Restritos, Plano de Ação, etc.). *(Primeira etapa da melhoria de performance; próximas etapas tratam do carregamento inicial e de filtros/dashboards.)* Service worker subiu para `sige-v72`. *(Arquivo: `js/db.js`.)*

## V 1.56 — 23/10/2026

- **Performance — exclusão de empresas em bloco instantânea (Alexandre).** A exclusão em bloco de empresas também passou a podar o cache local em vez de recarregar todos os dados do servidor (como já era na exclusão individual na V1.54). *(Primeiro passo da melhoria de performance; o rework completo de carregamento sob demanda é uma etapa à parte.)* Service worker subiu para `sige-v71`. *(Arquivo: `js/db.js`.)*

## V 1.55 — 23/10/2026

- **Visibilidade por unidade (vínculo de usuário por empresa E unidade) (Alexandre).** No cadastro de usuário há agora **Unidades vinculadas** (além de Empresas vinculadas). Regras:
  - **Administrador** vê tudo (independente das listas).
  - **Ergonomista (Consultor)** e **Cliente** veem **apenas as unidades marcadas** — e as empresas dessas unidades. Mapa de riscos, plano de ação, AEP/AET, absenteísmo e restritos são filtrados por unidade no servidor.
  - É **obrigatório marcar unidade**: um ergo/cliente **sem nenhuma unidade marcada não vê dados**.
  - Chaves de API não são afetadas (continuam por empresa).
  
  ⚠️ **Importante ao publicar:** os usuários ergonomista/cliente **já existentes** não têm unidades marcadas ainda — ao subir esta versão, eles deixam de ver dados **até um Administrador editar cada um e marcar as unidades**. Reserve um momento para revisar esses cadastros logo após o deploy. Service worker subiu para `sige-v70`. *(Arquivos: `api/src/shared/tenant.js`, `api/src/functions/entidades.js`, `js/app.js`.)*
  
  *(Obs.: o módulo **Psicossocial** continua filtrado por empresa; o filtro por unidade nele é uma etapa à parte, porque usa um caminho de dados próprio.)*

## V 1.54 — 23/10/2026

- **Coordenação — ciclo de vida por função do sistema (Alexandre).** Novo card que agrega o tempo de cada função do SIGE (AEP, AET, Plano de Ação, Psicossocial, Absenteísmo, Restritos, Laudos, Cadastro), da mais rápida à mais demorada, com itens trabalhados, sessões, tempo total e médio. *(Obs.: Psicossocial só aparecerá com tempo quando esse módulo passar a cronometrar; os demais já cronometram.)* *(Arquivo: `js/coordenacao.js`.)*
- **Excluir empresa — rápido e direto para a lixeira (Alexandre).** Excluir uma empresa (Admin) agora é instantâneo: vai para a lixeira (restaurável) e some na hora das telas, sem recarregar todos os dados do servidor — o que antes deixava a exclusão lenta e dava a impressão de que “algumas não apagavam”. A mensagem de confirmação deixou claro que vai para a lixeira. *(Arquivos: `js/db.js`, `js/app.js`.)*
- **CNPJ por unidade (Alexandre).** A unidade passou a ter um campo **CNPJ** próprio (opcional). No **laudo por unidade**, o CNPJ da unidade sai como o principal; no **laudo da empresa toda**, todos os CNPJs cadastrados (empresa + unidades) são listados. A empresa pode ser cadastrada sem CNPJ. *(Arquivos: `js/app.js`, `js/laudo.js`, `js/laudo-docx.js`.)* Service worker subiu para `sige-v69`.

## V 1.53 — 22/10/2026

- **Importação — “Posto de Trabalho” opcional (Alexandre).** Na importação de Absenteísmo e de Restritos, a coluna Posto de Trabalho deixou de ser obrigatória (como as demais). Linhas sem posto são importadas normalmente. Service worker subiu para `sige-v68`. *(Arquivo: `js/app.js`.)*

## V 1.52 — 22/10/2026

- **Importar mesmo com linhas incompletas (Absenteísmo e Restritos) (Alexandre).** Agora dá para confirmar a importação mesmo com linhas faltando informação — nenhuma coluna é obrigatória na importação. A linha incompleta (ex.: absenteísmo sem CID/data/dias; restrito sem status/turno/início) é **importada assim mesmo**, fica marcada como pendente e:
  - aparece na **aba Notificações**, numa seção “Importações com pendência para corrigir”, com botão **Abrir** que leva direto ao registro para o ergonomista completar;
  - **não entra no gráfico de absenteísmo** enquanto estiver pendente;
  - **sai da lista** assim que o registro é corrigido e salvo (a pendência é limpa automaticamente ao salvar pelo formulário).
  
  O contador (badge) da aba Notificações passa a incluir essas pendências. Service worker subiu para `sige-v67`. *(Arquivo: `js/app.js`.)*

## V 1.51 — 22/10/2026

- **Importação de Absenteísmo e Restritos — melhorias (Alexandre).**
  - **Limite de linhas** subiu de 2.000 para 50.000 por arquivo.
  - **Linhas repetidas são contabilizadas**: cada linha da planilha vira um registro próprio (antes a 2ª linha igual virava “linha repetida” e era descartada). Isso também corrige os Restritos, que estavam puxando praticamente só a 1ª linha.
  - **Cabeçalho detectado corretamente** mesmo quando a planilha tem uma linha de título acima do cabeçalho real (ex.: “CONTADOR DE COMPATÍVEIS” na planilha de Restritos) — antes o título era lido como cabeçalho e as colunas não mapeavam.
  - **Segmento corporal com lado**: “JOELHO DIREITO/ESQUERDO” passa a ser entendido como “Joelho” (o segmento, sem o lado); vazio ou “não informado/especificado” vira **“Não identificado”**.
  - **Nome e Matrícula não são mais obrigatórios** na importação (de Absenteísmo e de Restritos). Service worker subiu para `sige-v66`. *(Arquivos: `js/importador.js`, `js/calc.js`, `js/app.js`.)*

## V 1.50 — 22/10/2026

- **AET — botões “Como definir o risco do fator” corrigidos (Alexandre).** Os dois botões (“Seguir o risco da ferramenta” / “Informar a probabilidade”) ficavam marcados ao mesmo tempo e não dava para alternar, porque cada um recebia um nome diferente e não formavam um grupo de rádio. Agora selecionar um desmarca o outro, como esperado (`js/aet.js`).
- **AET — resultado da ferramenta no relatório (Alexandre).** Quando a ferramenta não está concluída, o laudo não imprime mais o texto de interface “Preencha os campos da ferramenta”; mostra o resultado quando há pontuação, o nível atribuído pelo ergonomista quando houver, ou “Ferramenta não concluída — faltam dados para calcular a pontuação” (`js/laudo-aet.js`). *Obs.: ferramentas como a REBA precisam de todos os campos preenchidos (tronco, pescoço, pernas, carga, braço, antebraço, punho, pega e atividade) e do botão “Aplicar” para gerar a pontuação.*
- **Migração do laudo anterior — “N/A” em vez de citar o sistema antigo (Alexandre).** Campos sem dado no laudo migrado (jornada, pausas, rodízio, características dos trabalhadores, histórico de acidentes) passam a ficar como **N/A**, sem nenhuma referência ao “laudo do sistema anterior”. Textos antigos com essa frase também são trocados por N/A ao reimportar (`js/aep-laudo-import.js`).
- **Migração do laudo anterior — fim do “Máquina/linha/célula:” na descrição (Alexandre).** A descrição da atividade não recebe mais o prefixo “Máquina/linha/célula: …”, que estava vazando para esse campo indevidamente (`js/aep-laudo-import.js`). Service worker subiu para `sige-v65`.

## V 1.49 — 19/10/2026

- **Aba de Notificações: Nº da AEP e “Abrir” leva ao registro exato (Alexandre).** Na lista de análises com informações/fotos faltando, passou a aparecer uma coluna **Nº** com o número da avaliação (ex.: AEP-001 · para AET, o Nº AET quando houver). O botão **“Abrir”** agora não leva mais só para a aba: abre **diretamente o registro exato** que precisa de ajuste, já no formulário de edição (AEP abre a avaliação na aba AEP; AET abre o editor daquela AET). Service worker subiu para `sige-v64`.

## V 1.48 — 19/10/2026

- **Número da avaliação (AEP) editável e define a ordem do laudo (Alexandre).** Cada avaliação já recebia um número automático por empresa ao ser cadastrada (1, 2, 3…), fixo depois. Agora esse número é **editável manualmente** no formulário da avaliação (campo “Nº da avaliação”; em branco = numeração automática) e passou a ser **a ordem em que as avaliações saem no laudo** (seção 9) — antes a ordem era alfabética por unidade/setor/cargo. Avaliações sem número vão para o fim, aí em ordem alfabética. O servidor respeita o número informado, mantém o existente quando não se mexe nele, e atribui o próximo da sequência quando não há nenhum (`api/src/functions/entidades.js` e `publicApi.js`).
- **Foto do fator de risco no laudo (Alexandre).** Ao graduar um fator de risco, há um novo campo **opcional** para anexar foto(s) do fator (JPG/PNG, rostos anonimizados no envio). Quando preenchido, a foto sai **no laudo (PDF e Word), junto do fator**, além da(s) foto(s) gerais do posto. Se o campo ficar em branco, nada aparece para aquele fator (não é obrigatório e não bloqueia o cadastro). As fotos dos fatores também são comprimidas antes de entrar no laudo. Service worker subiu para `sige-v63`.

## V 1.47 — 19/10/2026

- **Correção definitiva do erro 413 ao emitir laudo (envio do arquivo em pedaços) (Alexandre).** Mesmo com as fotos comprimidas, um laudo grande podia estourar o **limite de tamanho de requisição da própria plataforma (Azure Static Web Apps)** — a requisição era barrada *antes* de chegar na API (erro 413 “seco”, sem mensagem). Agora, arquivos acima de 2 MB sobem **em pedaços de 1 MB**: cada pedaço é uma requisição pequena que o servidor guarda como “bloco” no armazenamento e, no fim, os blocos são confirmados e o arquivo é montado inteiro (`api/src/functions/arquivos.js` + `js/db.js`). Isso **não depende de nenhuma configuração extra na Azure** e funciona para qualquer tamanho de laudo. Testado com remontagem byte a byte idêntica ao original (conferência por SHA-256). Arquivos pequenos continuam indo em uma requisição só. Service worker subiu para `sige-v62`.
- **Correção: erro na API ao emitir o laudo da AGCO (e de clientes com muitas fotos) (Alexandre).** As fotos das análises entravam no laudo (PDF e Word) no tamanho e na codificação originais — fotos de celular de 3 a 5 MB cada. Em clientes com vários postos, o laudo final passava de dezenas de MB; como o arquivo é enviado para a API em base64 (que ainda infla ~33%), estourava o **limite de tamanho de requisição da plataforma (Azure)** e dava erro ao salvar. Agora cada foto é **redimensionada (lado maior ≤ 1600 px) e recomprimida em JPEG** antes de entrar no laudo (`js/laudo.js`, no preparo comum ao PDF e ao Word). Uma foto típica cai ~83% (ex.: 589 KB → 101 KB), mantendo boa legibilidade, e o laudo final fica em poucos MB — bem dentro do limite. Se a compressão falhar por algum motivo, a foto original é mantida (não quebra o laudo). Compressão reforçada (lado maior ≤ 1280 px, qualidade JPEG 0,70): um laudo com 20 fotos de celular (≈14 MB de originais) sai com ~3,5 MB de PDF (envio em base64 de ~4,7 MB), bem abaixo do limite da plataforma. Service worker subiu para `sige-v61` — **importante:** a correção só roda quando o navegador carrega o `js/laudo.js` novo; enquanto o service worker servir a versão antiga em cache, o erro 413 continua. O bump do service worker força todos os aparelhos a baixarem o código novo.

## V 1.46 — 19/10/2026

- **Nova aba “Notificações” (abre ao entrar no SIGE) (Alexandre).** Logo após o login, o sistema abre a aba de Notificações, com três cartões: ações **não iniciadas**, **atrasadas** e **perto do vencimento** (próximos 7 dias), somando as empresas que o usuário acompanha. Para o **ergonomista (Consultor)** e o **Administrador**, mostra também a lista das análises (AEP/AET) dos clientes dele que estão **faltando informações ou fotos** (ex.: AEP sem fotos ou sem descrição da atividade; AET sem fotos, sem atividades ou sem diagnóstico), com um botão para abrir cada uma. O item do menu tem um contador (badge) com os pendentes.
- **Laudo da AEP/AET — vários ajustes (Alexandre).**
  - **Emissão sem trava de tamanho:** o laudo gerado (PDF/Word) não é mais barrado por tamanho; os dois campos de upload manual (“Arquivo do Laudo” e “Laudo em Word”) saíram da tela de emissão (o arquivo gerado continua anexado automaticamente e aparece para baixar).
  - **Informações cadastrais padronizadas:** razão social sempre em MAIÚSCULO; unidade e endereço em “Primeira Maiúscula” (preservando siglas como SP/ETE); a abrangência sai como foi cadastrada.
  - **Item 7.2:** saiu a tabela “Norma/ferramenta × Aplicação”; fica só a explicação da AEP e os critérios para AET.
  - **Item 7.3:** a tabela passa a listar os fatores que compõem cada grupo (não só a contagem); removida a frase final sobre “Ruído inadequado”.
  - **Item 7.4 (“Guias de referência para graduação”) removido;** o antigo 7.5 (Interfaces) virou 7.4.
  - **Item 8.3** renomeado para “Recomendações e evolução do risco” (os tipos listados já são os cadastráveis no sistema).
  - **Fotos da análise sem legenda.**
  - **Correção de quebra de página:** o cabeçalho de uma tabela (ex.: a de ações de um fator) não fica mais sozinho no fim da página — ele vai junto com a primeira linha. Isso corrigia o efeito de “fator sem ação” quando a ação caía na página seguinte.
  - **Item 10 (plano de ação):** colunas Ação, Setor, Fator (coluna própria), Tipo e Descrição; saíram Responsável, Prazo e Situação (continuam no Plano de Ação do sistema).
  - **Referências** foram para o fim do documento, em página própria (última seção).
- **Correção crítica: empresas não colidem mais no mesmo código (evita perda/mistura de dados ao excluir) (Alexandre).** O código interno de cada empresa (`EmpresaId`) é gerado a partir do nome. Quando duas empresas geravam o mesmo código (nomes parecidos que viram o mesmo “slug”, ou a mesma empresa cadastrada de novo com nome ligeiramente diferente), a criação fazia **upsert** e as duas passavam a compartilhar o mesmo código — então **excluir uma afetava/apagava os dados da outra**. Agora o servidor (`api/src/functions/entidades.js`) **bloqueia** criar uma empresa cujo código bata com o de outra empresa já existente (inclusive uma que esteja na lixeira), com uma mensagem clara pedindo um nome um pouco diferente, em vez de sobrescrever. Re-salvar/editar a **mesma** empresa continua funcionando normalmente. **Observação:** empresas que já haviam sido mescladas por esse problema precisam ser recadastradas (o código não consegue “desmesclar” dados que já nasceram com o mesmo código).
- **Limite de tamanho de arquivo praticamente removido (laudos AEP/AET e arquivos da AET) (Alexandre).** O app não limita mais o tamanho em 15MB (laudo) / 20MB (AET) — vale tanto para o envio manual quanto para o laudo final que o sistema gera e guarda. O limite do app virou “quase infinito” (1 GB) nos três pontos: servidor (`api/src/functions/arquivos.js`) e as duas validações do navegador (`js/app.js`). **Observação importante:** o upload é enviado como base64 dentro da requisição, então o teto que resta é o **limite de tamanho de requisição da plataforma (Azure Static Web Apps, ~100MB nas functions gerenciadas)**, que não é configurável no nosso código — arquivos acima disso precisariam de um envio direto ao armazenamento (recurso à parte). Service worker subiu para `sige-v57` para os aparelhos pegarem a versão nova.
- **Importar AEP — transcrição completa e automática (Alexandre).** Ao subir o laudo em PDF do sistema anterior, o SIGE agora traz **tudo** automaticamente: dados do posto, fotos, fatores de risco **com a graduação** (criticidade, probabilidade, pontuação e graduação do risco) e as recomendações (eliminação → ação de Engenharia; administrativas/organizacionais → Organizacional). Correção: a tabela de risco do laudo antigo vinha com o cabeçalho quebrado em duas linhas (“Graduação do” / “Risco”), o que sujava o campo “Medida de controle” e **fazia o fator entrar sem a graduação** — agora o cabeçalho é reconhecido e a graduação é transcrita corretamente. Saíram as opções (checkboxes) da tela de importação: tudo é importado de uma vez, sem passos extras. E o **PDF do laudo antigo não fica mais guardado** no sistema. Testado de ponta a ponta com o laudo da AGCO (postos, fotos, fatores com graduação e ações migrados sem erro).
- **Cache do app renovado (service worker v56) e precache tolerante a falhas.** A versão do cache subiu para `sige-v56`, o que faz todos os aparelhos descartarem o cache antigo na próxima abertura (corrige telas presas numa versão anterior em cache, como o erro “Cannot read properties of undefined (reading 'fatorRisco')” causado por um `app.js` velho guardado no navegador). Além disso, o precache passou a guardar cada arquivo por conta própria: antes, um único arquivo faltando (por exemplo `vendor/libs` mal publicado) abortava todo o cache offline. **Atenção à publicação:** a pasta de bibliotecas tem que ficar em **`vendor/libs/`** (e não dentro de `vendor/face-api/`).
- **Geração de laudos tolerante a falhas (AEP e AET).** Ao gerar o laudo em PDF, o SIGE depende das bibliotecas jsPDF e Chart.js. Se a cópia local (`vendor/libs/`) não tiver sido publicada no deploy, o sistema parava com “A biblioteca de geração de PDF não carregou (script externo bloqueado ou indisponível)”. Agora todas as bibliotecas servidas em `vendor/libs/` (Chart.js e o plugin de rótulos, jsPDF, SheetJS/xlsx, pdf.js e o leitor de QR) têm **fallback automático para o CDN**: cada `<script>` tenta primeiro a cópia local e, se ela não existir no deploy, carrega a versão equivalente do cdnjs — sem travar o sistema. Vale para o laudo da AEP e da AET (ambos usam o jsPDF sob demanda no momento da geração). **Importante:** o ideal continua sendo publicar a pasta `vendor/libs/` no deploy; o fallback é a rede de segurança para quando ela não chega ao site.

## V 1.45 — 16/10/2026

- **Leitor de PDF tolerante a falhas (importação da AEP e da AET).** Ao subir o laudo em PDF, o SIGE agora carrega o leitor de PDF sob demanda: tenta primeiro a cópia local (`vendor/libs/pdf.min.js`) e, se ela não estiver disponível, o CDN — assim a importação funciona mesmo que um dos caminhos falhe. Antes, se a biblioteca não tivesse carregado na abertura da página, a importação parava com “O leitor de PDF não carregou”. A mensagem de erro, quando ocorre, agora orienta a conferir se a pasta `vendor/libs` foi publicada. **Importante:** confirme que a pasta `vendor/libs/` está no deploy (abra `…/vendor/libs/pdf.min.js` no navegador: deve mostrar código JavaScript, não a página do sistema).

## V 1.44 — 16/10/2026

- **Anonimização de rostos nas fotos da AET (e nas importações).** As fotos anexadas no editor da AET já tinham a conferência de anonimização (igual à AEP); agora as fotos que entram pela **importação de AET (Word/PDF)** e pela **importação do laudo antigo da AEP (PDF)** também têm os rostos desfocados — automaticamente, sem abrir uma conferência por foto (seria inviável em lote). Em resumo: os rostos são anonimizados em todas as fotos, tanto na AEP quanto na AET, inclusive nas importadas.

## V 1.43.1 — 15/10/2026

Correção crítica: a tela de login voltou a abrir mesmo se os gráficos não carregarem.

- **Login não depende mais do Chart.js.** Antes, se a biblioteca de gráficos (Chart.js) não carregasse, o sistema travava na abertura com o erro “A biblioteca Chart.js não carregou” — e **nem a tela de login aparecia**. Agora o SIGE abre normalmente: a tela de login, os cadastros e todas as telas funcionam; apenas os gráficos que dependem da biblioteca aparecem com um aviso “Gráfico indisponível”. Combinado com a V 1.43 (bibliotecas hospedadas no próprio sistema), os gráficos também voltam a funcionar em redes que bloqueiam o cdnjs.
- **Importante ao atualizar:** a pasta **`vendor/libs/`** precisa ir no deploy (é onde ficam as bibliotecas). Depois de publicar, force a atualização no navegador (Ctrl+Shift+R) para descartar o cache antigo.

## V 1.43 — 15/10/2026

Correção importante: o sistema deixou de depender de um CDN externo (cdnjs) para carregar.

- **Bibliotecas hospedadas no próprio sistema (fim do erro “Chart.js não carregou”).** As bibliotecas que antes vinham do cdnjs.cloudflare.com (Chart.js e o plugin de rótulos, jsPDF, SheetJS/xlsx, pdf.js e o leitor de QR) passaram a ser servidas pelo próprio SIGE, em `vendor/libs/`. Em redes corporativas que bloqueiam o cdnjs, o sistema abria com o erro “A biblioteca Chart.js não carregou (script externo bloqueado ou indisponível)”. Agora o SIGE carrega normalmente mesmo com o cdnjs bloqueado (testado com o CDN e as fontes externas bloqueados). Vale para o painel principal e para o módulo de Riscos Psicossociais. O cache offline (service worker) também guarda essas bibliotecas.

## V 1.42 — 15/10/2026

Rodada de ajustes do Alexandre: importação da AEP só pelo PDF, Gestão de Absenteísmo (modelo + importação, plano de ação próprio, gráficos e análise crítica), ergonomista com acesso ao cadastro de empresa, e correções (Coordenação, admin, filtros, exemplo ElevaLife).

- **Importar AEP — só o PDF.** O ergonomista envia apenas o laudo em PDF do sistema anterior. O SIGE lê tudo (dados do posto, fotos, fatores de risco e as recomendações) e transcreve para o novo sistema; depois abre a conferência (comparação posto a posto). As recomendações entram automaticamente: **eliminação vira ação de Engenharia** e **medidas administrativas/organizacionais viram Organizacional**. Saiu o passo da planilha Excel.
- **Absenteísmo — modelo + importação por Excel** (vários atestados de uma vez, com modelo para baixar). O mesmo já existia em **HHT / Taxa de frequência** e **Restritos**. No cadastro de Absenteísmo saiu o campo Atividade e entraram **Nome** e **Matrícula** do colaborador. Todos respondem ao filtro.
- **Gestão de Absenteísmo — aba reforçada:** gráfico **mês a mês de atestados e dias perdidos**; **Plano de Ação do Absenteísmo** próprio (coleção separada do Plano geral), com cadastro de ações por mês de referência e **gráfico de evolução (propostas × concluídas)**; e botão **“Gerar análise crítica”** que produz um documento (PDF + Word) cruzando o absenteísmo com os riscos ergonômicos por setor/posto e com as ações concluídas (Plano geral + Plano do Absenteísmo).
- **Ergonomista (Consultor) no Cadastro Empresa:** agora cadastra e edita empresas (fica vinculado à empresa que criar); **só o Administrador exclui** empresas.
- **Correções:** a aba **Coordenação** voltou a ocupar a largura toda e a sub-aba “Contabilidade de tempo” aparece corretamente; o **Administrador volta a ver todo o conteúdo** mesmo em empresas com poucos serviços (o bloqueio de “serviço não contratado” é só para o Cliente); a Coordenação **responde ao filtro** e volta ao limpar; o botão **“Criar empresa de exemplo (ElevaLife)”** agora cria também os **Riscos Psicossociais** (respostas nos GHEs) e o absenteísmo com os campos corretos.

## V 1.41 — 15/10/2026

Rodada de ajustes pedida pelo Alexandre: importação da AEP numa opção só, lixeira de empresas, empresa de exemplo, papéis/serviços, Coordenação com sub-aba e telas mais legíveis.

- **Importar AEP — uma opção só (planilha + laudo).** A sub-aba Importar da AEP virou um cartão único: a pessoa escolhe a planilha (Excel, com as avaliações/inventário) e o laudo (PDF, com a análise) e clica em “Importar e comparar”. O SIGE importa a planilha e abre a conferência do laudo, ligando posto a posto e comparando para o ergonomista decidir (mesma conferência de antes, agora encadeada). Saíram as opções separadas (Avaliações, Inventário, Laudo) que confundiam.
- **Lixeira de empresas (restaurar + expurgo automático).** Excluir uma empresa agora manda para a **lixeira** (os dados ficam guardados e somem das telas) em vez de apagar de vez. Em Cadastro Empresa › “🗑 Lixeira de empresas” (Administrador) dá para **Restaurar** ou **Excluir definitivamente**. Empresas na lixeira há mais de **30 dias** são apagadas definitivamente de forma automática (expurgo no job diário). A exclusão definitiva (manual ou automática) é a única que apaga os dados de verdade.
- **Papéis e serviços.** Administrador vê tudo e todas as empresas; o Ergonomista (Consultor) vê só as empresas vinculadas e os serviços de cada uma; o Cliente vê as abas de serviço (nas não contratadas aparece a mensagem para procurar a ElevaLife) e não vê Cadastro/Interno/Usuários/Coordenação. **Gestão de Riscos e Gestão do Plano de Ação ficam sempre disponíveis** (etapa final de qualquer serviço, sem a mensagem de “não contratado”).
- **Serviços ao criar empresa.** Ao criar uma empresa — no Cadastro ou ao subir uma AET/AEP cuja empresa ainda não existe — o SIGE abre o Cadastro Empresa já preenchido para completar os dados e **escolher os serviços** (depois é só repetir a importação).
- **Empresa de exemplo (ElevaLife).** Botão em Cadastro Empresa (só para o Alexandre) que cria a empresa ElevaLife com AEP, AET, Riscos Psicossociais, Gestão de Riscos, Plano de Ação, colaboradores, absenteísmo e restritos — para apresentação.
- **Coordenação com sub-aba.** A contabilidade de tempo foi para a sub-aba “Contabilidade de tempo”. Botão “⏱ Gerar tempos (exemplo)” (só para o Alexandre) cria tempos de exemplo para apresentação.
- **Fator de risco: grupo → subdivisão.** Na AET e no Inventário (AEP), primeiro escolhe-se o **grupo** e só então aparecem os **fatores daquele grupo** (na AET “Outros” continua junto aos grupos; dentro de cada grupo também há “Outro (digitar)”). O Inventário mostra os grupos recolhidos e abre o grupo ao clicar.
- **Telas mais legíveis.** AEP, AET e Psicossocial com janelas um pouco mais largas e fontes ligeiramente menores, para ficar menos apertado.

## V 1.40 — 14/10/2026

Melhorias pedidas pelo Alexandre: aba Coordenação (contabilidade de tempo), gráfico de cobertura no topo da Gestão de Riscos e geração de AET a partir da AEP.

- **Nova aba Coordenação (só Administrador) — contabilidade de tempo (`js/tempo.js`, `js/coordenacao.js`, coleção `tempoTrabalho`).** Mede, por login, quanto tempo cada ergonomista levou para cadastrar cada entidade (empresa, colaboradores, setores, etc.) e para fazer as AEP/AET. São medidos **os dois**: o tempo **ativo** de edição (só conta com a tela visível, em foco e com interação nos últimos 60 s — não conta janela aberta e esquecida) e o **ciclo de vida** da AEP/AET, do início (primeira abertura) à finalização (último salvamento). Cada sessão de trabalho salva gera um registro em `tempoTrabalho` (por EmpresaId; só a equipe grava, nunca o UsuarioCliente). A aba mostra KPIs, uma tabela por login, uma por tipo de cadastro e o ciclo de vida de cada AEP/AET. A gravação do tempo é em segundo plano: se falhar, não afeta o trabalho do usuário. A aba e o item de menu só aparecem para o Administrador (`body.perfil-admin`).
- **Gestão de Riscos — gráfico de cobertura no topo (`js/calc.js` `coberturaPorOrigem`, `js/app.js` `renderCoberturaPostos`).** Abaixo dos filtros, um cartão mostra quantos postos de trabalho estão cadastrados e quantos já foram avaliados (com os números e uma barra). Respeita o filtro de origem da aba: em AEP conta postos com AEP, em AET postos com AET, em "Todas" qualquer um dos dois; quando a origem é **Psicossocial**, troca para quantidade de **GHEs** cadastrados × avaliados.
- **AEP → "Gerar AET" (`js/aet.js` `gerarDaAEP`, botão na lista de Avaliações).** Na aba Avaliações, cada AEP tem o botão "🛠 Gerar AET": o ergonomista escolhe quais fatores de risco do Inventário (origem AEP) vão para a AET e o sistema cria uma **AET nova** já preenchida com o que dá para aproveitar (posto, fator, consequência, segmento, fonte, severidade, probabilidade e graduação da AEP), numa atividade "Atividade 01". A AEP **não é alterada**. O editor abre com um aviso explicando que é uma AET gerada a partir da AEP, para o ergonomista completar o que falta (descrição da atividade, fotos, ferramentas) e salvar.

## V 1.39 — 13/10/2026

Revisão de segurança (pen test) e teste de estresse do sistema, mais o gráfico de cobertura (ver V 1.40 abaixo também). As seções datadas a seguir detalham as correções; entram oficialmente nesta versão.

## Desempenho sob carga (teste de estresse) — 13/10/2026

Teste de estresse (até ~500% de uma empresa já grande: 80 mil fatores de risco e 240 mil ações) revelou um ponto que travava o sistema em empresas muito grandes; corrigido.

- **Plano de Ação por fator — O(fatores × ações) → índice (ALTA).** `BI.Acoes.acoesDoFator` (`js/acoes.js`) varria TODO o Plano de Ação a cada fator. Nas telas que chamam isso por fator (tabela do Inventário, geração dos laudos AEP/AET), com dezenas de milhares de fatores o tempo explodia (em teste, >2 min, travando). Agora um índice por "Fator Risco Id" é construído uma vez por coleção e reaproveitado: o mesmo cenário caiu de "travado" para <1 s (e o caso de 12 mil fatores, de ~3,1 s para ~0,2 s).
- **Tamanho do corpo das requisições (robustez).** A API (`entidades.js` e `publicApi.js`) passou a recusar corpos acima de 1,9 MB com 413 (o Cosmos rejeita documentos acima de ~2 MB; antes virava um 500 confuso) e JSON malformado com 400 (antes 500). Os anexos continuam indo pelo upload de arquivos (Storage), não dentro do registro.
- **Concorrência:** 800 gravações simultâneas e 1.000 requisições mistas passaram sem erro; os endpoints públicos sob rajada (500 chamadas) respeitam o limite de requisições sem vazar memória nem derrubar o serviço.

## Correções de segurança (pen test) — 13/10/2026

Correções aplicadas após a revisão de segurança (pen test caixa-branca) do código. Entram oficialmente na V 1.39.

- **Endpoints públicos sem limite de requisições (ALTA).** `/api/psicopub/*` (telas do QR Code do HSE-IT) e `/api/verificar` ganharam limite de requisições por IP (`api/src/shared/rateLimit.js`). Na consulta de matrícula, a proteção conta as **tentativas que falham** (matrícula inexistente): um colaborador legítimo acerta a própria matrícula, quem tenta mapear a força de trabalho gera muitas falhas e é bloqueado — sem prejudicar vários colaboradores que respondem pela mesma rede/IP.
- **Link de redefinição de senha via cabeçalho (MÉDIA).** `montarLink` (`api/src/functions/auth.js`) passou a montar o link de convite/redefinição a partir de `URL_PUBLICA` (ou do domínio oficial fixo `https://sige-ergo.elevalife.com.br` quando ela não está configurada); nunca mais a partir de `x-forwarded-host` (evita sequestro de conta por link forjado). Não exige configuração extra para o domínio oficial.
- **API pública de escrita contornava as regras (MÉDIA).** `publicApi.js` (POST) agora passa pela mesma esteira da API interna: unicidade do código de laudo, Nr Avaliação atribuído pelo servidor, regras/evidência do Plano de Ação e auditoria; e remove campos internos (`_...`) enviados pelo cliente (fim da injeção de trilha de auditoria / dispensa de evidência).
- **Injeção de HTML no corpo dos e-mails (BAIXA).** `email.js` escapa todos os campos armazenados nos modelos (`escHtml`). O e-mail dos Riscos Psicossociais já escapava.
- **JWT sem algoritmo fixado (BAIXA).** `verificarSessao` fixa `algorithms: ["HS256"]`.
- **Configuração / política (BAIXA).** `staticwebapp.config.json`: Content-Security-Policy completa (além de `frame-ancestors`), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, e bloqueio dos arquivos de teste `data/seed_db*.json` (o `mock_data.json` continua acessível porque o app o usa para abrir antes do login). Política de senha de 8 a 72 caracteres.

## V 1.38 — 09/10/2026

Rodada de ajustes após o teste de estresse: AET (ferramentas, cadastro, duplicação), fotos anonimizadas, revisão das ferramentas pela planilha, Plano de Ação e separação dos laudos AEP x AET.

- **AET – ferramenta (`js/aet.js`, `abrirFerramenta`):** resultado fixo no topo da janela (atualiza a cada campo), prévia do risco do fator e memorial recolhível; escolha explícita "Seguir o risco da ferramenta" × "Informar a probabilidade" (com a probabilidade na própria janela); aviso rápido com o resultado ao aplicar (`BI.avisar`). Uma ferramenta por fator: sem "+ Aplicar ferramenta…" depois da primeira; os botões de recomendação trocam a ferramenta (com confirmação); registros antigos com várias ferramentas mostram aviso.
- **AET – identificação e fatores:** unidade, setor, posto e cargo com "+ Cadastrar novo…" (listas também a partir das tabelas `unidade`, `setor`, `posto`), gravados no Cadastro Empresa ao salvar (`BI.garantirHierarquia`). Lista única de fatores (o grupo é preenchido sozinho). AEP: o mesmo "+ Cadastrar novo…" nos selects em cascata do formulário (`comCascata(..., true)`, `permiteNovoNaCascata`).
- **Duplicar AET (`duplicarAET`):** nova AET com atividades, fatores, ferramentas e ações propostas (`criarEditor({ acoesIniciais })`), empresa e posto editáveis; as fotos são copiadas para a empresa da nova AET ao salvar (`copiarFotosDuplicadas`).
- **Ferramentas (`js/ferramentas.js`, revisão pela planilha FERRAMENTAS_ERGONOMIA_GERAL):** REBA bilateral (braço, antebraço e punho uma vez; registros antigos usam o lado mais exigido); Checklist OCRA tradicional refeito (peças por turno → ciclo, frequência sem interrupções pela tabela da planilha, recuperação calculada pelo turno e pausas ou informada, força moderada + picos fortes + picos intensos somados, postura por segmento + estereotipia por lado, complementares físicos por lado + organizacionais); Checklist OCRA com "mãos acima da cabeça" (ombro × 2); ICE com as opções de calor da planilha e itens críticos (B3, B5 = 20); NR-17 com percentual sobre os 48 itens; KIM-PP com aviso das combinações críticas; HAL com 10,1 no texto. Imagens: `reba-1.jpg` (tronco) e `niosh-38.jpg` (medidas H, V, D) incluídas; imagens do OCRA tradicional por segmento; legenda corrigida de `kimPp-88`. Mantidos de propósito (diferença da planilha, para decisão): tabela C do REBA (linha A = 11), coluna B do ICE somando B8, fator de duração 1 em 480 min, ombro ausente = 0 e tabela de horas 390/420 em ordem, pescoço do QEC sem o +1.
- **Fotos (`js/fotos.js`, `vendor/face-api/`):** `BI.Fotos.prepararLista` reduz (1920 px, JPEG 85%), detecta rostos no navegador (face-api, SSD MobileNet v1; backends WebGL/WASM/CPU) e abre a conferência (retirar/marcar rostos, desfocar em mosaico ou tarja, "anonimizar as próximas automaticamente"). Usado nas fotos da AET (sem limite, "+ Adicionar mais fotos"), nas fotos da AEP (`anonimizarRostos`), nas imagens de exemplo das ações e nas evidências do Plano. Campos de vários arquivos ganharam o botão "+ Adicionar / + Adicionar mais".
- **Ações (`js/acoes.js`):** imagens de exemplo por ação (AET, `Imagens Exemplo`); "+ Usar" não propaga o clique (a edição do Inventário não fecha). Inventário da AEP com "Salvar e continuar editando".
- **Eliminação (Plano de Ação):** ação de eliminação da AET só conclui com a foto da nova situação nas evidências; ao concluir, a foto é copiada para a AET e vira a foto atual da atividade (`atualizarFotoAtividadeAET`; as anteriores ficam "Antes").
- **Gestão do Plano de Ação:** cards "Todas as ações" e "Postos Críticos" (saiu "Inventário de Riscos - Status"); gráficos respondem também aos filtros da lista (`filtroListaPlano`). Excel: botão do topo habilitado na aba (`TITULOS_ABA.registro`) e planilha legível (`linhasPlanoExcel`) também no "Baixar Excel" da lista; PDF da aba.
- **Serviços:** aviso de serviço não contratado/ativo também em Psicossocial (e demais abas), "Procure o gestor do contrato ElevaLife"; faixa quando parte das empresas filtradas não tem o serviço.
- **Contraste:** textos e textos secundários mais escuros (claro) e mais claros (escuro); legendas dos gráficos na cor do texto.
- **AEP:** sem ferramentas ergonômicas no checklist; laudo da AEP sem certificados de calibração e só com fatores de origem AEP (`js/laudo.js`).
- **Importar AET:** sem bloqueio por campo ausente — sobe com "ATUALIZAR INFORMAÇÕES" (destacado no editor) e fator sem graduação marcado (`semGraduacaoImportada`, "Atualizar Informacoes" no Inventário); fotos sem limite.
- **Ajuda, fluxo da AET, versão 1.38 e cache (`sw.js` v47)** atualizados.

## V 1.37 — 09/10/2026

Recomendações por fator de risco (ferramentas e ações), memorial completo no laudo da AET, foto da atividade no e-mail da ação e exclusão completa da empresa.

- **Biblioteca de recomendações (`js/recomendacoes.js`, `BI.Recomendacoes`):** para cada um dos 42 fatores da ISO/TS 20646 (e um conjunto geral para "Outro"), as ferramentas ergonômicas indicadas (ids de `js/ferramentas.js`, a 1ª é a mais indicada, com observação de avaliação quantitativa quando cabe — NHO-01/06/09/10/11) e as ações padronizadas `[tipo, texto, complexidade, nivelMinimo, nivelMaximo?]` (base: NR-17, NR-01/GRO, ISO 11228-1/-2/-3, ISO 11226, ISO/TS 20646, ISO 9241, ISO 10075, ISO 45003). `acoesParaNivel(fator, ordemNivel)` filtra pelo nível de risco: baixo = manutenção/monitoramento; moderado = + engenharia e organização; alto ou acima = + eliminação/substituição.
- **AET (`js/aet.js`):** no fator, botões "Ferramentas recomendadas para este fator" (★ a mais indicada; clique aplica e abre a ferramenta) e `+ Aplicar ferramenta…` com o grupo "Recomendadas para este fator" primeiro. Fotos acima de 700 KB são reduzidas no navegador antes do envio (até 1920 px, JPEG 85%).
- **Editor de ações (`js/acoes.js`, AEP e AET):** painel "Recomendações padronizadas para este fator · risco X (n)" com tipo, texto e complexidade; "+ Usar" cria a ação preenchida (Eliminação já marcada como "Elimina o risco"), "✓ Incluída" marca as já usadas; opção de ver as recomendações dos demais níveis. O botão passou a "+ Outra ação (digitar)" (ação livre). As sugestões do campo Ação trazem primeiro as do fator.
- **AEP (`js/app.js`, checklist do Inventário):** em cada fator, as ferramentas recomendadas para a avaliação aprofundada.
- **Laudo da AET (`js/laudo-aet.js`, `BI.Ferramentas.entradas`):** o memorial de cálculo passou a trazer "Dados preenchidos na ferramenta" (cada campo, por seção, com esquerdo/direito), depois "Cálculo" e o resultado — antes saíam só os escores intermediários.
- **E-mail da ação da AET (`api/src/shared/fotosAET.js`, `email.js`):** `enviarEmail({ anexos })` envia anexos inline (Microsoft Graph, `isInline`/`contentId`); a atribuição (`entidades.js`) e os lembretes do prazo (`lembretesPlanoAcao.js`) das ações de origem AET levam até 4 fotos da atividade (cada uma até 2 MB, total até 2,7 MB; a que não couber é indicada no texto). O e-mail mostra também a atividade e o fator de risco.
- **Plano de Ação:** "✕ Excluir responsável e prazo" em cada ação (apaga prazo, responsável e e-mail; status volta a "Não iniciada").
- **Exclusão de empresa (`api/src/shared/empresaExclusao.js`):** `DELETE /api/cliente/{id}` apaga, em lotes, todos os documentos da empresa nas coleções por empresa (com os arquivos no Storage), os dados do módulo Riscos Psicossociais (partição `e_sige-<id>` e documento raiz) e tira a empresa de `EmpresasVinculadas`; enquanto houver dados responde `202 { restante: true }` e o navegador repete (`fetchExcluir` em `js/db.js`); o cadastro sai por último e o app recarrega todas as coleções. As listas (`listarComFiltro`) não devolvem mais documentos de empresa sem cadastro. `GET/POST /api/manutencao/orfaos` (só Administrador) lista e apaga os dados de empresas excluídas antes desta versão — botão "🧹 Dados de empresas excluídas" em Cadastro Empresa › Cliente.
- **Ajuda, fluxo da AET e cache (`sw.js` v46)** atualizados.

## V 1.36 — 09/10/2026

Migração completa do sistema anterior: laudo da AEP em PDF.

- **Laudo do sistema anterior (`js/aep-laudo-import.js`, AEP › Importar Excel):** lê o laudo "Análise Ergonômica Preliminar" do Sistema de Gestão Integrada (PDF): capa (empresa e unidade), cada posto da seção 4 (data, setor, cargo, posto, máquina/linha/célula, jornada, características dos trabalhadores, pausas, rodízio, histórico de acidentes, descrição da atividade e do setor), as fotos da interação com o posto (bytes originais da imagem do PDF, via pdf.js) e os fatores de risco (seções 4.N.M: grupo, fator, existe fator, circunstância geradora, consequência, medida de controle, criticidade, probabilidade, pontuação, graduação, propor ação, ação para eliminação e controles administrativos).
- **Conferência e gravação:** cada posto é ligado à AEP da planilha (chave Cliente + Unidade + Setor + Posto + Cargo, ou a mais parecida — o usuário confirma ou escolhe outra, ou manda criar nova). Campos vazios são completados (opção para trocar os preenchidos); obrigatórios ausentes no laudo ficam "Não informado no laudo do sistema anterior". Fotos com hash (`Fotos Laudo Anterior`) não se repetem; fatores existentes são completados (inclui segmento pela consequência), os que faltam são criados com a escala do cliente e a graduação do laudo; as ações (eliminação e controles administrativos) viram ações do Plano de Ação (uma vez por fator). O PDF antigo vai para AEP › Laudos.
- **Riscos Psicossociais (`psicossocial.html`):** cópia de segurança das respostas do HSE-IT em Excel (`baixarBackupExcel`, ExcelJS) — anônima (sem matrícula nem nome), com aplicação, unidade, setor/GHE, tipo, data, situação e P1–P35 (1 a 5), abas "Perguntas e escala" e "Resumo por setor-GHE". A cópia técnica em JSON continua como opção.
- **Ajuda, fluxo "Migração do sistema anterior" e cache (`sw.js` v45)** atualizados.

## V 1.35 — 08/10/2026

Menu reorganizado, sub-abas da AEP e da AET, Gestão de Riscos e Plano de Ação com filtro de origem, laudos com recorte em cascata e certificados no arquivo, importação de AET e aviso de vencimento de certificados.

- **Menu (`index.html`, `js/app.js`):** ordem AEP, AET, Psicossocial, Gestão de Riscos, Gestão do Plano de Ação, Gestão de Absenteísmo, Gestão de Restritos, Cadastro Empresa, Cadastro Interno e Ajuda. Usuários virou sub-aba do Cadastro Interno (`SUBABAS_EXTRAS.usuarios`); a aba Configurações saiu (os nomes de tipos de ação já gravados continuam valendo).
- **Sub-abas de tela própria (`SUBABAS_EXTRAS`, `chavesDoGrupo(grupo, paraMenu)`):** AEP › Avaliações, Laudos, Importar Excel (avaliações e inventário do sistema anterior) e Editor de texto (só campos da AEP; os da AET são preservados ao salvar). AET › AETs, Laudos, Importar AET e Editor de texto. O Inventário de Riscos (AEP) e as AETs anexadas saem do menu (`semMenu`); os registros continuam guardados.
- **Serviços contratados:** um por aba (AEP, AET, Psicossocial, Gestão de Riscos, Gestão do Plano de Ação, Absenteísmo e Restritos). Cadastro antigo com "Gestão de Risco" conta como AEP, AET e Plano de Ação (`empresaTemServico`).
- **Gestão de Riscos:** filtro de origem no topo (`estadoOrigemAba`, aplicado depois do filtro geral); Risco Global dos Postos e Inventário em rosca com total no centro (`pluginTotalCentro`) e texto explicativo; Evolução mensal logo abaixo do risco por setor, com o total de cada mês e drill-down por seções (graduações, reduzidos de/para, eliminados); tabela do Inventário com busca. Saíram Inventário - Prazos e AET - Arquivos anexados.
- **Gestão do Plano de Ação:** filtro de origem no topo, valendo para gráficos, Status do Inventário e lista (saiu o filtro Origem da lista); lista com quebra de texto nas colunas (antes o texto passava por cima das vizinhas).
- **Laudo da AEP:** recorte em cascata Unidade › Setor › Cargo › Posto ("Todas as unidades" = empresa toda); certificados marcados saem no próprio arquivo (seção 13, uma página por certificado; PDF página a página via `LaudoPadrao.paginasDoArquivo`), em PDF e em Word. A lista mostra só os laudos da AEP.
- **Laudo da AET (`js/laudo-aet.js`):** sub-aba com emissão pelo recorte em cascata e histórico dos laudos emitidos (download PDF/Word); editor de texto próprio (`renderEditorTexto`); certificados em imagem ou PDF.
- **Importar AET (`js/aet-import.js`):** Word (.docx, com fotos) ou PDF (texto com posição, tabelas reconstruídas). Identifica empresa, setor, posto, cargo, organização, demandas, ambiente e medições, ciclo, cargas, atividades, fatores (com sinônimos para a lista ISO/TS 20646, consequência, segmento, metodologia, criticidade, probabilidade e grau) e diagnóstico. Conferência com criação do que falta no Cadastro Empresa (`BI.garantirHierarquia`) e abertura no editor da AET (`abrirEditor(null, rascunho)`). Fator sem ferramenta preenchida usa a severidade e a probabilidade do documento ou o grau informado (`grauImportado`).
- **Ferramentas:** imagens de referência da planilha FERRAMENTAS_ERGONOMIA_GERAL junto de cada campo (RULA, REBA, OCRA, ROSA, KIM-LHC, KIM-PP e Checklist OCRA) - `js/ferramentas-imagens.js`, `img/ferramentas/`.
- **Certificado de calibração:** validade obrigatória; certificado em PDF ou imagem (até 10 MB, `api/src/functions/arquivos.js`); o job diário (`api/src/functions/lembretesPlanoAcao.js`, `executarCertificados`) avisa os Administradores por e-mail 30 dias antes de vencer e no vencimento (controle em `_notifVenc`, recomeça quando a validade muda).
- **Ajuda, fluxos (AET importada, Certificado de calibração), indicadores e cache (`sw.js` v44)** atualizados.

## V 1.34 — 08/10/2026

Módulo AET completo: análise por posto e atividade, ferramentas ergonômicas, Inventário, Plano de Ação e laudo.

- **AET no sistema (`js/aet.js`, aba AET):** AET por posto de trabalho e cargo (cadastro do Cadastro Cliente), coleção `aet` com `Tipo Registro` = "AET". Seções: identificação, setor/população/cargo, organização do trabalho, demandas cognitivas e psicossociais, posto (foto geral, até 2), ambiente e medições, manifestações/ciclo/cargas, atividades (descrição, até 4 fotos, fatores, ações, recomendações) e diagnóstico global (com sugestão automática).
- **Fatores e graduação:** lista ISO/TS 20646 por grupo ou "Outro"; consequência e segmento. Ferramenta com tempo de exposição define o risco (nível 0–4 levado à graduação mais próxima da matriz do cliente); ferramenta sem exposição dá a severidade, cruzada com a probabilidade (categoria de exposição na jornada da matriz: 5x5 e 4x4 do modelo AET, Gerdau pelas faixas do cliente, 3x3 com <10%, 10–50% e >50%). Sem ferramenta, severidade × probabilidade. Vale a maior graduação.
- **Ferramentas (`js/ferramentas.js`, `js/ferramentas-dados.js`):** 18 ferramentas da planilha FERRAMENTAS_ERGONOMIA_GERAL 2025 com as tabelas e o memorial de cálculo — Strain Index, RULA, REBA, HAL/ACGIH, QEC, Rodgers, PLIBEL, NIOSH, Checklist OCRA, OCRA tradicional, ROSA, KIM-LHC, KIM-PP, Liberty Mutual (Snook), ERGOS, NASA-TLX, ICE e Check NR-17. PLIBEL, NASA-TLX e Check NR-17 não classificam (nível atribuído pelo ergonomista). O ergonomista pode marcar/desmarcar se a métrica considera a exposição.
- **Inventário e Plano:** um `fatorRisco` por fator (`aet-{aetId}-{fatorUid}`, Origem "AET", `Atividade`, `Metodologia AET`), ações pelo editor de ações com origem "AET". Reabrir e mudar as entradas do fator recalcula e grava `Historico Risco` ("Reavaliação na AET"). Fator removido sai do Inventário com as ações não trabalhadas; excluir a AET faz o mesmo.
- **Laudo da AET (`js/laudo-aet.js`, `js/laudo-blocos.js`):** PDF e Word no padrão dos laudos do sistema (capa, cabeçalho/rodapé, sumário clicável, cores e fonte), estrutura do modelo AET 2026: apresentação, fundamentação, demanda, informações cadastrais, métodos (5.1–5.5 com severidade, probabilidade e matriz do cliente), recomendações e conduta, uma seção por setor – posto – cargo (identificação, organização, demandas, posto com foto geral, ambiente, ciclo e cargas, atividades com fotos, fatores, evolução, ações e memorial de cálculo, diagnóstico), conclusão, encerramento com QR Code, certificados de calibração (Cadastro Interno) e métodos aplicados. Abrangência pelo filtro: empresa, unidade, setor / GHE, cargo ou posto. Registro em Laudos (Tipo "Laudo AET") e revisão carimbada nas ações. Novo bloco "fotos" no Word (`js/laudo-docx.js`).
- **Editor de Texto:** campos "AET · ..." com os textos padrão do laudo.
- **API (`api/src/functions/arquivos.js`):** a coleção `aet` aceita fotos JPG e PNG.
- **AETs anexadas:** a lista antiga passa a se chamar "AETs anexadas (arquivos de análises feitas fora do sistema)"; a classificação automática vale só para elas.
- **Carregamento (`js/app.js`):** gráfico cujo `<canvas>` não existe no `index.html` (index de outra versão em cache) é ignorado, em vez de travar o S.I.G.E com "Cannot read properties of null (reading 'getContext')".
- **Ajuda, fluxos, indicadores e cache (`sw.js` v43)** atualizados.

## V 1.33 — 08/10/2026

Gestão de Risco só com riscos, Plano de Ação no formato do antigo plano do Psicossocial e Editor de Texto direto.

- **Gestão de Risco (`index.html`, `js/app.js`):** cenário de todos os riscos (AEP, AET e Psicossocial). Ficam Risco Global, Risco por Setor / GHE, Top 3 Setores críticos, Inventário (graduação, evolução mensal, prazos) e Avaliações realizadas (cobertura da AEP, novos `chart-aep-mensal` e `chart-aet-mensal`, AET por classificação). Saíram Top Setores - Riscos em Aberto e Laudos e Certificados por Tipo; os gráficos de ações e o Status do Inventário foram para o Plano de Ação.
- **Plano de Ação:** aba logo depois da Gestão de Risco; indicadores das ações no topo (`#painel-plano`); lista de todas as ações (`renderPlanoLista`) com filtros Unidade, Setor / GHE, Origem, Status e Buscar, resumo por status e Prazo, Responsável e E-mail editáveis na linha; botão Concluir abre o formulário (evidência e reavaliação). Campos antigos escondidos no formulário (atividade, auditoria, medida ADM, fator pós ação, segmento).
- **E-mail do responsável (`api/src/shared/planoAcaoRegras.js`, `api/src/functions/entidades.js`):** só com prazo; sai ao informar ou trocar o e-mail (ou ao definir o prazo de uma ação que já tinha e-mail), com registro `_notifAtrib` e reenvio (`_reenviarAcao`); Psicossocial sem exigir o nome do responsável. Sem e-mail, nada é enviado ao responsável.
- **Cadastro Interno:** Editor de Texto primeiro e aberto direto no texto do laudo (sem modelo gravado, abre um novo já preenchido).
- **Ajuda, fluxos e indicadores** atualizados.

## V 1.32 — 08/10/2026

Matriz Gerdau, ações pela matriz do cliente e Editor de Texto igual ao laudo.

- **Matriz 5x5 Gerdau (`js/calc.js`):** nomes e definições do cliente — probabilidade Muito Baixa a Muito Alta (pelo % do tempo amostral), severidade Brando, Moderado, Sério, Crítico e Muito Crítico (`rotulosSeveridade`, `rotuloEscala(..., "severidade")`), graduações Irrelevante, Tolerável, Moderado, Alto e Intolerável. A grade é a mesma da 5x5 ElevaLife. Cores pelas equivalentes do padrão (Irrelevante = muito baixo, Tolerável = baixo, Intolerável = muito alto); nos indicadores, Irrelevante e Tolerável contam como Baixo e Intolerável como Muito Alto. Nova escala única `Calc.ordemNivel` e `Calc.niveisDaMatriz`.
- **Ações (`js/acoes.js`):** "Reduz o risco para" usa as graduações da matriz cadastrada no cliente.
- **Laudo da AEP:** textos 8.1 e 8.2 próprios da Gerdau (`Gravidade Gerdau`, `Probabilidade Gerdau`, `Graduacao Gerdau`); severidade sem citar doenças; "severidade" no lugar de "gravidade" nos textos da matriz.
- **Editor de Texto (`js/app.js`, `js/laudo-textos.js`):** cada campo mostra o texto que sai no laudo (`textoEfetivo`), com marca "alterado" e "Restaurar padrão"; campo igual ao padrão é gravado vazio.
- **Psicossocial:** graduações e severidade da Gerdau na análise e no laudo.

## V 1.31 — 08/10/2026

Evolução do risco, reavaliação ao concluir ações e reaplicação do psicossocial.

- **Segmentos (`js/acoes.js`, `js/calc.js`, `js/diagramas.js`, `js/app.js`):** "Não identificado" e "Psicossocial" em todas as escolhas de segmento (Inventário, Absenteísmo, Restritos) e nos diagramas, em cartões ao lado da figura (Psicossocial com ícone de cérebro).
- **Inventário:** segmento acometido obrigatório no fator (sai da ação); "Gravidade" passa a "Severidade". Mudança de graduação no checklist entra no histórico do fator.
- **Ações (`js/acoes.js`):** tipo, complexidade e ação escrita; marcação "Esta ação vai reduzir ou eliminar o risco" com a graduação esperada ("Reduz para X" ou "Elimina o risco"). Responsável, prazo e status só no Plano de Ação.
- **Plano de Ação:** ao concluir (com evidência) uma ação redutora da AEP/AET, abre a janela de reavaliação (nova Probabilidade e Severidade → novo risco pela matriz, ou Risco eliminado), que grava `Historico Risco` no fator. Ações do Psicossocial concluem só com evidência. Nova coluna "Revisão do laudo" (`Revisao Laudo`), carimbada na emissão do laudo.
- **Inventário — evolução:** campos `Historico Risco`, `Graduacao Inicial`, `Risco Eliminado`, `Eliminado Em`; coluna "Evolução do risco" (ex.: "Iniciou Alto · Ação A-01 concluída: Moderado"). Risco eliminado sai do risco do posto e dos indicadores atuais.
- **Gestão de Risco:** gráfico "Evolução mensal dos riscos" (`chart-evolucao-riscos`, `Calc.evolucaoMensalRiscos`), clicável.
- **Laudo da AEP (`js/laudo.js`, `js/laudo-docx.js`, `js/laudo-textos.js`):** por fator, risco do fator, probabilidade, severidade e segmento acometido, com a evolução; ações com tipo e efeito no risco; riscos eliminados do posto; seção 10 "Plano de ação e evolução dos riscos". Sempre o risco mais atual.
- **Riscos Psicossociais (`psicossocial.html`, `api/src/functions/psicossocial.js`):** reaplicação do projeto (HSE-IT › Aplicações do projeto). Cada aplicação tem coleta, ISO 45003, taxa de frequência, análise e laudo próprios (`empresas/{eid}/ciclos/{n}` a partir da 2ª). Mapa de Risco e Inventário sempre da aplicação mais recente (mudança de graduação vai ao histórico do fator); ações de aplicações anteriores ficam no Plano como histórico. Fatores psicossociais com segmento "Psicossocial". Laudo com a aplicação na capa e na identificação, comparativo entre aplicações, revisão carimbada nas ações e QR Code de validação.
- **Ajuda, fluxos e indicadores** atualizados.

## V 1.30 — 08/10/2026

Padronização dos laudos e das cores.

- **Padrão único de laudo (`js/laudo-padrao.js`, novo):** capa, cabeçalho (logotipo + título + "Doc. código · Rev."), rodapé (cliente + "Página X de Y"), títulos, sumário, assinaturas, ciência do cliente e validação por QR Code, usados pelo laudo da AEP (`js/laudo.js`, `js/laudo-docx.js`) e pelo laudo de Riscos Psicossociais (`psicossocial.html`).
- **Laudo psicossocial:** mesma formatação do laudo da AEP (margens, corpo, títulos "1. Título", sumário, capa e fechamento); passa a sair também em Word (`BI.LaudoDocx.deBlocos`); encerramento, assinaturas e validação no fim do documento; registrado no histórico de laudos do cliente (AEP › Laudos) com código, revisão, hash SHA-256, PDF e Word.
- **Cores padrão** (`css/style.css`, `js/calc.js`): risco — trivial/muito baixo #8CCBEB, baixo #2E8B57, moderado #F2C230, alto #C62828, muito alto/altíssimo #6A3D9A; ações — não iniciada #E8833A, em andamento #F2C230, atrasada #C62828, concluída #2E8B57 (com atraso #1E6B44). Texto escuro sobre azul-claro e amarelo. Mesmas cores no tema claro e escuro, nos laudos, no Word e na página /verificar.
- **Metodologia da AEP no laudo:** graduações da matriz do cliente no panorama e no diagnóstico; tabela 8.2 com as pontuações de cada graduação e nota explicando que a graduação vem da célula da matriz; textos padrão "Matriz Intro", "Medidas Intro" e "ISO Legenda" revistos (responsável e prazo no Plano de Ação; ação organizacional / de controle; fator "Ruído inadequado").
- **Melhorias do laudo psicossocial levadas à AEP:** quadro-resumo dos postos com os fatores determinantes, contagem de fatores por graduação por grupo da ISO/TS 20646 e grupos que mais concentram risco moderado ou superior; números do plano por situação (não iniciadas, em andamento, atrasadas, concluídas).
- **Status das ações:** com prazo e não vencida, a ação conta como "Em andamento" também nos indicadores.

## V 1.29 — 08/10/2026

Plano de Ação único, risco do posto pelo Inventário e fim da aba Registro.

- **Plano de Ação único (`index.html`, `js/app.js`, `js/acoes.js`):** menu próprio; recebe as ações da AEP (Inventário) e do Psicossocial (AET quando o módulo existir), com a coluna e o filtro **Origem**. Não se cria ação nova no Plano: a descrição, o segmento e a redução do risco ficam somente leitura (vêm da origem); aqui se definem responsável, e-mail, prazo, conclusão e evidência. Status automático (com prazo = Em andamento; vencido = Atrasada) e e-mail ao responsável mantidos.
- **Psicossocial (`psicossocial.html`):** a aba "Plano de ação" do módulo saiu; a escolha das ações por setor/GHE e as ações já realizadas foram para a Análise de risco, com o botão "Abrir no Plano de Ação do SIGE". A taxa de frequência e o Editor de texto do módulo continuam como estavam.
- **Gestão de Risco (`js/calc.js`, `js/app.js`):** o risco do posto passa a ser a **maior graduação entre os fatores** do Inventário (AEP, Psicossocial e AET), no lugar do Mapa de Risco manual de 12 notas (que saiu do menu; os registros antigos ficam). Cards e drill-down mantidos; cobertura da AEP por posto e cargo cadastrados; "postos críticos" pelo risco atual do posto; Excel da aba com "Risco por Posto" e "Inventário".
- **Filtro único:** novo filtro Origem (AEP, AET, Psicossocial) e rótulo Setor / GHE; os filtros de página que já existiam continuam.
- **Cadastro Cliente:** recebe Absenteísmo, HHT / Taxa de frequência e Restritos (individual ou por Excel). A aba Registro deixou de existir.
- **Absenteísmo:** segmento corporal geral (sem direito/esquerdo) no cadastro, na lista e no diagrama; registros antigos com lado entram no segmento geral.
- **AET:** aba própria, marcada como módulo em desenvolvimento (filtro e coluna Origem já preparados).
- **Laudo da AEP:** "Risco do posto" em cada posto e explicação na metodologia (item 8.2).
- **Ajuda, fluxos e indicadores** atualizados.

## V 1.28 — 08/10/2026

Reestruturação da AEP, do menu e da emissão do laudo.

- **Filtro geral (`js/app.js`, `psicossocial.html`):** o filtro Cliente lista só os clientes vinculados ao usuário; todas as abas respondem ao filtro, inclusive Riscos Psicossociais (com um único cliente filtrado, o módulo abre a página dele).
- **Menu (`index.html`, `js/app.js`):** "Cadastro Cliente" no topo (Cliente, Unidade, Setor / GHE, Colaboradores, Cargo, Posto de Trabalho, Atividade — a hierarquia de dados não muda); nova aba "Cadastro Interno" (Certificado de calibração, Editor de texto, Ergonomistas, com e-mail); nova aba "AEP" (Avaliações, Inventário de Riscos, Laudos).
- **AEP:** sem atividade (por posto e cargo); número por cliente atribuído pelo servidor (`api/src/functions/entidades.js`, AEP-001…); lista com número, data/ergonomista do cadastro, data/ergonomista da última atualização; "Mais detalhes" com dados, inventário e histórico de atualizações; aviso para o Administrador juntar as AEPs antigas do mesmo posto e cargo, retirar a atividade e numerar.
- **Inventário (`js/app.js`, `js/calc.js`, `js/acoes.js`):** fator "Ruído inadequado" em "Influência de fatores do meio ambiente"; lista padrão de consequências por fator; não salva com campo em branco; "Repetir este fator" com todas as informações e contador de cadastros; ações sem responsável/e-mail/prazo (ficam no Plano de Ação), risco atual automático pela graduação e opção "Não reduz (ação organizacional / de controle)". Importação Excel com a mesma lógica (sem atividade).
- **Laudo (`js/laudo.js`, `js/laudo-docx.js`):** responde ao filtro geral, com painel "Emitir laudo atual" e histórico de laudos emitidos do cliente; abrangência empresa toda / unidade / setor / cargo / posto de trabalho; cada posto traz o número da AEP, o cargo e a data da última atualização; ação que não reduz a graduação aparece como organizacional / de controle.
- **Ajuda:** manual, fluxos e indicadores atualizados para os novos menus.

## V 1.27 — 07/10/2026

SIGE e Riscos Psicossociais passam a ser um pacote único. (A V 1.26 não chegou a ser publicada; dela ficam a planilha do plano de ação mais enxuta e o prazo só quando informado. Os vínculos separados SIGE/Psicossocial foram substituídos pela lista única abaixo.)

- **Laudo psicossocial adaptado a qualquer matriz (`psicossocial.html`):**
  - Correção: o módulo guardava a matriz da empresa do momento em que foi aberto; ao trocar a matriz no Cadastro (ex.: 4x4 → 3x3) o laudo saía com a antiga. Agora a matriz é relida ao abrir a empresa, ao voltar para a aba e ao emitir o laudo.
  - A metodologia (item 4) gera automaticamente, para a matriz da empresa (3x3, 4x4, 5x5 ou Gerdau), a tabela de conversão da probabilidade, as faixas de Severidade Final por nível, a matriz com pontuações, a conduta por nível e os níveis da conclusão. Textos salvos no Editor não conseguem mais contradizer a matriz.
  - **Matriz 3x3 no modelo ElevaLife (`js/calc.js`, vale para Inventário e Psicossocial):** escala Leve/Média/Alta (o valor gravado continua "Baixa" e é exibido como "Leve") e graduação por pontuação 1–2 Baixo, 3–4 Moderado, 6–9 Alto (antes: 3 era Baixo e 6 era Moderado). Formulários, checklist e laudos (`js/laudo.js`, `js/laudo-docx.js`) usam o novo rótulo via `Calc.rotuloEscala`.
  - Formatação do PDF: tabelas com linhas alternadas, cabeçalho que não fica sozinho no fim da página, quebra de palavras longas, justificação sem espaços exagerados, plano de ação por GHE em 3 colunas (Fator · código, Recomendação, Indicador) e capítulo de resultados por unidade iniciando em página nova.

- **Ajustes após a apresentação à diretoria:**
  - Laudos (psicossocial, AEP em PDF e Word): a formação/cargo do profissional gravada toda em maiúsculas sai com iniciais maiúsculas, mantendo siglas (ABERGO, CREFITO, NR...) e preposições em minúsculas (`Calc.formatarCargo`).
  - Plano de ação: ação com prazo passa automaticamente a "Em andamento"; prazo vencido e não concluída aparece como "Atrasada"; tirar o prazo volta a "Não iniciada". Concluir continua exigindo evidência. Vale para o módulo psicossocial e para o Plano de Ação do SIGE (`calcularStatusAcao` e formulário).
  - Laudo psicossocial: a data do checklist ISO 45003 é sempre a da última atualização das respostas.
- **Evidência organizacional só pela taxa de frequência:** saiu o ajuste manual da EO (a lista "Ajustada" na aba Diagnóstico organizacional). A EO passa a ser sempre definida pela taxa de frequência do setor/GHE (menor que 2% = 1; 2% a menos de 5% = 2; 5% a 20% = 3; acima de 20% = 4) e pelos casos graves registrados (= 5); ajustes manuais gravados antes são ignorados. Textos do laudo e da Ajuda atualizados.
- **Empresas de teste (Administrador):** no Painel geral do módulo, "Empresas de teste" cria (ou exclui) três clientes fictícios com o HSE-IT respondido para graduação muito baixa, moderada e muito alta, ISO 45003 em gestão intermediária e taxa de frequência 0%, para testar a taxa de frequência e a graduação.
- **Tabulação do HSE-IT conferida (sem mudança no cálculo):** itens por fator e os 12 itens invertidos (3, 5, 6, 9, 12, 14, 16, 18, 20, 21, 22 e 34, de Demandas e Relacionamentos) conferem com o instrumento original do HSE; média do fator = média das respostas dos seus itens; média geral = média dos 7 fatores. Resultado idêntico à planilha antiga de extratificação em 5 fatores; a diferença em Apoio da chefia e Relacionamentos vem do item 33, que a planilha antiga classificava em Relacionamentos (tradução "Tenho suportado trabalhos emocionalmente exigentes"), quando no original é Apoio da chefia ("Eu recebo apoio para lidar com trabalho emocionalmente exigente"). O laudo passa a mostrar a tabela de itens por fator, o sentido da pontuação e as faixas de graduação; o anexo de perguntas traz o número de cada item.
- **Graduação revisada em todas as matrizes (`js/calc.js`, `psicossocial.html`, `js/ajuda.js`):**
  - As matrizes 3x3, 4x4 e 5x5 (e a 5x5 Gerdau, igual à 5x5 até haver modelo próprio) passam a usar as matrizes modelo ElevaLife célula a célula, no lugar da faixa genérica de pontuação (que deixava, por exemplo, 3 × 5 = 15 como Moderado na 5x5, quando o modelo é Altíssimo). A 4x4 ganha o nível Muito Baixo (1 × 1). Rótulos: 4x4 Leve/Média/Alta/Muito Alta; 5x5 com "Moderada" no nível do meio. Vale para o Inventário de Riscos (AEP) e para os Riscos Psicossociais.
  - Riscos psicossociais conforme o Manual SIF: a Severidade Final é enquadrada no inteiro mais próximo, 0,50 para cima (Tabela 6: 1 Baixa, 2 Moderada, 3 Alta, 4 Crítica), e levada à matriz por equivalência (4x4 direto; 5x5 colunas 1, 3, 4 e 5; 3x3 Leve, Média, Alta, Alta). A probabilidade do método (1 a 5) vai para a matriz por equivalência de nomes (5x5 direto; 4x4 1-1-2-3-4; 3x3 1-1-2-3-3). Acabou a conversão proporcional.
  - O laudo mostra, para a matriz da empresa, a tabela SF → nível do método → severidade na matriz.
  - Correção: ao mudar a taxa de frequência (ou a EO, as respostas do HSE-IT, o ISO 45003 ou a matriz), a graduação muda e o plano recomendado automaticamente é refeito para acompanhar a nova graduação, enquanto a equipe não tiver mexido nele (ação incluída/retirada à mão, responsável, e-mail, prazo, status ou evidência). Isso acontece na sincronização com o Registro, ao baixar o plano em Excel e ao emitir o laudo.
- **Logotipos oficiais da ElevaLife:** versão bordô (fundo claro) e branca (fundo vinho) em `img/logo-elevalife.png` e `img/logo-elevalife-branco.png`. Usadas na tela de acesso, carregamento, barra lateral (símbolo), módulo psicossocial (barra superior, telas do QR code, kit de teste, capa e cabeçalho do laudo), laudo AEP em PDF (capa e cabeçalho) e Word (capa) e cabeçalho dos e-mails (requer a variável `URL_PUBLICA`).
- **Termo de consentimento (LGPD) no HSE-IT:** depois de confirmar a matrícula, o colaborador lê o termo (versão 1.0 · out/2026) e marca o aceite para começar, ou não aceita. A recusa conta como participação, sem respostas (`POST /api/psicopub/resposta` com `recusa: true`); a participação guarda `termo` e `termoVersao`. Também no kit de teste avulso.
  - Aba HSE-IT e visão do cliente: "Participaram" = responderam + não aceitaram o termo; tabelas e gráficos (adesão por unidade, respostas por dia) separam as duas quantidades.
  - Laudo: o item Dados gerais traz cadastrados, participantes, quantos responderam e quantos não aceitaram o termo (com % do total); cada unidade e cada setor/GHE do item 7 informa cadastrados, respondentes e recusas. Novos marcadores no Editor de texto: {nPart}, {nRec}, {resumoParticipacao}.

- **Cadastro único (`js/app.js`, `js/db.js`, `api/src/functions/entidades.js`):**
  - **Cliente:** novo campo **Serviços contratados** (Gestão de Risco, Gestão de Absenteísmo, Gestão de Restritos, Riscos Psicossociais), em caixas de marcar. A Matriz de Risco do cliente passa a valer também para os Riscos Psicossociais. Cliente antigo sem o campo = todos os serviços.
  - **Aviso de serviço não contratado:** a aba continua no menu; se nenhuma empresa do filtro (ou das empresas do usuário) tem o serviço, o conteúdo dá lugar ao aviso "não possui o serviço… procure o time de especialistas da ElevaLife" (`aplicarServicosContratados`). No módulo psicossocial, o aviso aparece ao escolher a empresa.
  - **Setor / GHE:** o cadastro de Setor ganhou o campo "É setor ou GHE?" (`Tipo Setor`).
  - **Colaboradores:** nova coleção `colaborador` (Cliente, Unidade, Setor/GHE, Matrícula, Nome, Cargo opcional), id = Cliente + Matrícula (nunca duplica), busca, exclusão individual e em lote, importação por Excel (até 12 mil linhas por arquivo). Container criado sob demanda.
  - Novo tipo de campo `checklist` (caixas de marcar com busca) e `?empresa=<id>` no GET da API genérica (só estreita o que o perfil já vê).
- **Riscos Psicossociais (`psicossocial.html`, `js/psicossocial-sige.js`, `api/src/functions/psicossocial.js`):**
  - A empresa do módulo é o Cliente do SIGE (`e_sige-<id do cliente>`). Unidades, setores/GHE, colaboradores e ergonomistas vêm do cadastro do SIGE; o módulo guarda só coleta, respostas, ISO 45003, taxa de frequência e análise. O questionário público localiza a matrícula na coleção `colaborador`.
  - Abas: **Diagnóstico organizacional** (checklist ISO 45003, taxa de frequência e evidência organizacional por setor/GHE, ações já realizadas, planilha de solicitação, cópia de segurança), **HSE-IT**, **Análise de risco**, **Plano de ação**, **Laudo** e **Editor de texto**. Saíram Cadastro de empresa, Colaboradores, Ergonomistas, Severidade e Probabilidade (as explicações foram para a Ajuda).
  - **Metodologia com as matrizes do SIGE** (3x3, 4x4, 5x5, 5x5 Gerdau; mesma grade do Inventário, `js/calc.js`): probabilidade (graduação HSE × ISO 45003, 1 a 5) e severidade final (SIF × 0,75 + EOaj × 0,25, de 0,75 a 4,00) convertidas proporcionalmente para a escala da matriz; nomes e cores dos níveis conforme a matriz.
  - **Análise de risco:** sem escolha de matriz e sem seleção de ações; resumo por empresa, unidade e setor/GHE com probabilidade, severidade e graduação de cada um dos 7 fatores; gráfico de quantidade de fatores por graduação com filtros (unidade, setor/GHE, fator); matriz com a contagem de fatores.
  - **Integração com o Registro:** 1 linha "Risco psicossocial" por setor/GHE no Mapa de Risco (Risco Global = graduação do setor/GHE), 1 linha por fator no Inventário de Riscos e 1 ação por linha no Plano de Ação, todas com `Origem = "Riscos Psicossociais"` e contando 1 nos indicadores. A sincronização roda ao abrir a empresa e a cada mudança (botão "Atualizar Registro agora" na Análise).
  - **Plano de ação:** a ação do módulo é a mesma do Registro › Plano de Ação (prazo, responsável, e-mail, status e evidências são de lá; regras de evidência do SIGE para concluir). O e-mail ao responsável usa o modelo do psicossocial (`notificarAcaoPsico` em `entidades.js`) e os lembretes diários do SIGE passam a valer. Seleção de ações no quadro "Ajustar ações recomendadas".
  - **Laudo:** ergonomista e responsável técnico do cadastro de Ergonomistas do SIGE; logotipo do cadastro do cliente; metodologia, tabelas de probabilidade, severidade e matriz conforme a matriz do cliente; marcador `{matriz}` no Editor de texto.
  - **Perfis:** Administrador vê tudo; Consultor (ergonomista) e Usuário Cliente só as empresas vinculadas ao usuário.
  - **Migração:** no painel do módulo, o Administrador migra cada empresa da versão anterior (`POST /api/psico/migrar`, em etapas): empresa → Cliente (novo ou existente), unidades, GHEs (setor do tipo GHE) e colaboradores → cadastro do SIGE; respostas, participação, ISO 45003 e análise → nova empresa; profissionais → Ergonomistas. O código da coleta e os QR codes continuam valendo. Nada é apagado.
- **Usuários:** volta a ser uma lista única de empresas vinculadas, agora em caixas de marcar com busca.
- **Perfil Usuário Cliente:** sem acesso ao Cadastro (o item some do menu). No Registro, só consulta e baixa cada aba em Excel: sem Novo registro, Importar, Editar, Excluir ou seleção em lote. A API recusa qualquer gravação desse perfil (`entidades.js`) e envio/exclusão de arquivos (`arquivos.js`). Nos Riscos Psicossociais o cliente continua respondendo o checklist ISO 45003.
- **Baixar Excel:** cada aba do Cadastro e do Registro ganhou o botão "⬇ Baixar Excel", com a busca e os filtros da tela.
- **Ajuda:** manual de Cadastro e de Riscos Psicossociais atualizados, novo tópico "probabilidade, severidade e graduação", novo fluxo "Riscos Psicossociais" e notas nos indicadores de Mapa de Risco, Inventário e Plano de Ação.
- **Plano de ação em Excel (da V 1.26):** sem as colunas Risco encontrado, Resultado esperado, Indicador de eficácia, Evidência organizacional e Origem; "Achado" no lugar de Risco encontrado; prazo em branco quando não foi informado.

## V 1.25 — 07/10/2026

- **Riscos Psicossociais · navegação por subabas, perfis de acesso, plano de ação com e-mail e laudo em PDF.**
  - **Menu lateral (`index.html`):** "Riscos Psicossociais" virou grupo expansível (como "Registro"), com as subabas publicadas pelo módulo conforme o perfil: Cadastro de empresa, Colaboradores, Checklist ISO 45003, HSE-IT, Severidade, Probabilidade, Análise de risco, Plano de ação, Laudo, Ergonomistas e Editor de texto. O módulo ocupa toda a largura da área principal (correção da tela "reduzida": `main` deixava de esticar com o iframe). Removido o recolhimento automático do menu da V 1.21.
  - **Perfis:**
    - Administrador: tudo.
    - Consultor (ergonomista): todas as abas de trabalho; não exclui empresa; Editor de texto só leitura ("solicite ao coordenador"); sem acesso à aba Ergonomistas. A API recusa (403) exclusão de empresa e gravação em `profissionais/*` e `config/*` para Consultor.
    - UsuarioCliente: só Checklist ISO 45003 (responder, editar e ver o resultado), HSE-IT (quantidade de respostas por empresa, unidade e GHE) e Plano de ação (ações, prazos e gráfico de status). Vê apenas as empresas cujo "Cliente vinculado no SIGE" está em `empresasVinculadas`. Rotas novas: `GET /api/psico/eu`, `GET /api/psico/cli-empresas`, `GET /api/psico/cli-dados?e=`, `PUT /api/psico/cli-iso?e=`.
  - **Cadastro de empresa:** dados, vínculo com o cliente do SIGE (sugestão automática pelo CNPJ), ações já realizadas, logo, planilha de solicitação, cópia de segurança e "Excluir empresa" (só Administrador).
  - **HSE-IT:** QR code/link por empresa, adesão e respostas por empresa, unidade e GHE, com gráficos (adesão por unidade, respostas por dia, distribuição das respostas).
  - **Severidade:** explicação do SIF, taxa de frequência por GHE e resultado da severidade final por fator (empresa, unidade e GHE). **Probabilidade:** resultado por fator (empresa, unidade e GHE).
  - **Análise de risco:** escolha da matriz (5×5 ou 4×4), matriz com a contagem de GHEs, gráfico por graduação, classificação por unidade/GHE e seleção das ações por GHE.
  - **Plano de ação:** só as ações selecionadas; prazo, responsável e e-mail começam em branco. Com os três preenchidos, o responsável recebe um e-mail (via Microsoft Graph, mesma configuração `GRAPH_*` do SIGE) com a ação, o prazo e a importância da conclusão; não reenvia se nada mudou (botão "Reenviar" disponível). Novo `POST /api/psico/notificar-acao`. Status: Não iniciada (laranja), Em andamento (amarelo), Atrasada (vermelho, prazo vencido) e Concluída (verde), com gráfico e filtros. Excel com Prazo, Responsável, E-mail e Status coloridos e aba "Resumo" por status.
  - **Laudo:** emitido em PDF (jsPDF + fontes Montserrat de `js/pdf-fonts.js`), escolhendo ergonomista e responsável técnico; sumário com páginas e links; removida a seção "Plano de ação consolidado"; removidos de "Resultados gerais da empresa" o parágrafo de graduação da empresa como um todo e o quadro de distribuição dos grupos ocupacionais por graduação; a graduação de cada GHE e a conclusão citam todos os fatores que atingiram a maior graduação (não só o primeiro), e a tabela da conclusão passou a "Fatores determinantes"; NR-01 e NR-17 sempre nas referências bibliográficas (último capítulo).
  - **Editor de texto:** todos os textos padrão do laudo, da capa ao encerramento e referências, editáveis pelo Administrador (`config/laudo`), com "Restaurar padrão" por campo.
  - **Ergonomistas:** cadastro de ergonomistas e responsáveis técnicos.
  - **Gráficos:** Chart.js no padrão do SIGE (rosca 62%, barras arredondadas, rótulos em %), com as cores de risco (trivial azul-claro, baixo verde, moderado amarelo, alto vermelho, altíssimo roxo).

## V 1.24 — 07/10/2026

- **Riscos Psicossociais · escala e confiabilidade (empresas com até ~10 mil colaboradores, sem perda de dados).**
  - **API (`api/src/functions/psicossocial.js`):**
    - `/api/psico/col` paginado (`{ docs, next }`, 2.000 por página; o cliente segue `next`).
    - Consulta de matrícula das telas públicas por índice em memória por empresa (TTL 90 s, invalidado quando a equipe grava um GHE; se não achar, confere de novo sem cache), em vez de ler todos os GHEs a cada colaborador.
    - **Envio do HSE-IT idempotente:** o navegador manda um token `t`. A participação guarda só `sha256("p:"+t)` e a resposta usa id `r`+`sha256("r:"+t)`, então o hash da participação não leva ao id da resposta e o anonimato se mantém. Reenviar o mesmo envio (rede caiu, confirmação perdida, falha entre as duas gravações) completa o que faltou sem duplicar. Se a resposta não puder ser gravada, a matrícula é liberada e volta 503 `retry`.
    - Novas tentativas com espera crescente em falhas transitórias (408/429/449/5xx).
    - Novo `DELETE /api/psico/empresa?e=<eid>`: exclusão em lotes de todos os documentos da empresa, até ~20 s por chamada; o cliente repete enquanto vier `{ restante: true }`.
  - **Adaptador (`js/psicossocial-sige.js`):**
    - Todas as chamadas repetem sozinhas em falhas transitórias (sem rede, 408, 425, 429, 5xx), até 6–7 tentativas.
    - Listagens paginadas e cache de leitura de 10 s.
    - Token do envio guardado no aparelho até a confirmação.
    - `ELEVA_DB.excluirEmpresa`.
    - Reenvio do ISO 45003 já gravado tratado como sucesso.
  - **Tela (`psicossocial.html`):**
    - As respostas do colaborador ficam guardadas no aparelho até o envio ser confirmado. Recarregar a página ou perder a conexão não perde nada: ao digitar a matrícula de novo, ele continua de onde parou.
    - Mensagem de "tentando de novo" durante o envio.
    - Cálculos reaproveitados a cada desenho de tela (respostas agrupadas por GHE).
    - Busca com espera.
    - Importação em paralelo (4 gravações), com limite por GHE (~20 mil colaboradores por registro). Se a importação for interrompida, os dados são recarregados do servidor, com orientação para reimportar; reimportar não duplica.
    - Exclusão de empresa pelo servidor.
    - Botão "Baixar cópia de segurança (JSON)" em Cadastro.
  - **Teste de carga (servidor simulado com 5% de falhas transitórias aleatórias):**
    - Cadastro de 10.000 colaboradores (80 GHEs) e 9.000 respostas concorrentes (60 simultâneas), mais 262 reenvios do mesmo envio e 84 tentativas de segunda resposta: 9.000 respostas = 9.000 participações, nenhuma perdida ou duplicada, segundas respostas barradas.
    - Abrir a empresa: 0,5 s. Trocar de aba: 0,1–0,7 s. Laudo (169 páginas): 2,3 s. Excel: 0,2 s.
    - Importar planilha de 10.000 linhas: leitura 0,25 s, gravação ~9 s. Reimportar não duplica.
- **Recomendação de infraestrutura (Azure):** ativar o backup contínuo (restauração a um ponto no tempo) da conta Cosmos DB `cosmos-bi-ergonomia` em Azure Portal › conta Cosmos › Backup e restauração.
- Service worker: cache `sige-v27`.

## V 1.23 — 07/10/2026

- **Riscos Psicossociais · laudo:**
  - **Sumário:** passa a sair já preenchido com os títulos numerados (capítulos e subitens), mesmo antes de o Word atualizar os campos ou em visualizadores que não atualizam (Word on-line); ao aceitar "atualizar campos", o Word completa os números de página. Estilos `toc 1`/`toc 2` no padrão ElevaLife. Unidades cujo nome já começa com "Unidade" não repetem o prefixo ("Unidade – Unidade Betim" → "Unidade Betim").
  - **Conclusão reescrita** com a nova metodologia: fontes da avaliação (HSE-IT, ISO 45003, SIF ajustada pelas evidências), fatores fortes e de atenção, graduação da empresa, quadro dos grupos ocupacionais (unidade, GHE, fator determinante, graduação), fatores mais frequentes com risco moderado ou acima, resumo do plano e, ao final, tabela com a quantidade de fatores por graduação (fatores × Trivial…Altíssimo, com total).
  - **Referências bibliográficas** como último capítulo (depois do encerramento e das assinaturas) e lista padrão ampliada com as portarias citadas no relatório modelo e na Biblioteca Mestre (Portaria SEPRT 6.730/2020, Portaria MTE 1.419/2024, Portaria MTP 423/2021).
- Service worker: cache `sige-v26`. Sem alteração na API.

## V 1.22 — 06/10/2026

- **Riscos Psicossociais · laudo mais natural:** a análise de cada fator (empresa e GHEs) foi reescrita em linguagem corrida — probabilidade (média do HSE-IT e gestão pelo ISO 45003) e severidade (gravidade do fator segundo a literatura, com o motivo resumido, ajustada pelas evidências de dano do grupo, sem a conta SF = …; a fórmula fica só na metodologia, item 4.4). A graduação do risco de cada fator passa a ser uma tabela de três colunas (probabilidade, severidade e graduação), colorida.
- **Matriz 4 × 4 = modelo ElevaLife:** graduação final linhas P1→P4: Trivial, Baixo, Baixo, Moderado / Baixo, Baixo, Moderado, Alto / Baixo, Moderado, Alto, Alto / Moderado, Alto, Alto, Altíssimo. Service worker: cache `sige-v25`.

## V 1.21 — 06/10/2026

- **Riscos Psicossociais · layout em notebooks:** o módulo roda num iframe e o layout dele depende da largura disponível; com o menu lateral aberto, em telas de notebook sobravam ~800 px e as telas empilhavam como no celular. Agora, ao abrir a aba, o menu lateral é recolhido automaticamente (sem alterar a preferência salva; volta ao sair da aba) e a área do módulo perde o limite de largura e o espaçamento extra (`body.psico-ativo`, script inline em `index.html`). No módulo, os pontos de quebra para uma coluna caíram (etapas: 800 px; painéis lado a lado: 820 px) e a fonte fica um pouco menor entre 641 e 1280 px. Service worker: cache `sige-v24`.

## V 1.20 — 06/10/2026

- **Riscos Psicossociais · Excel do plano de ação:** removida a aba "Resumo por GHE" (ficam "Plano de ação" e, quando houver, "Ações a manter"). Service worker: cache `sige-v23`.

## V 1.19 — 06/10/2026

- **Riscos Psicossociais · laudo:** o capítulo "Resultados gerais da empresa" passa a ter a mesma estrutura dos GHEs — resultado HSE-IT e gráfico, interpretação por fator (probabilidade, severidade e graduação), quadro-resumo e graduação da empresa — seguido da distribuição dos GHEs por graduação. Service worker: cache `sige-v22`.

## V 1.18 — 06/10/2026

- **Riscos Psicossociais · matriz 5 × 5 = modelo ElevaLife** (graduação final igual à matriz de criticidade × probabilidade da empresa, com a célula Trivial em probabilidade 1 × severidade 1). A SF 1 é lida na coluna 1 (colunas 1 e 2 equivalem à SF 1); SF 2, 3 e 4 → colunas 3, 4 e 5. Service worker: cache `sige-v21`.

## V 1.17 — 06/10/2026

- **Riscos Psicossociais · cores das graduações** (variáveis `--g0`…`--g4`, aplicadas a risco, graduação HSE, probabilidade, severidade, EO, distribuição de respostas e checklist ISO, na tela, no Word e no Excel): trivial/muito baixo azul claro `#8CCBEB`, baixo verde `#2E8B57`, moderado amarelo `#F2C230`, alto vermelho `#C62828`, muito alto/altíssimo/crítico roxo `#6A3D9A`. Texto escuro sobre azul claro e amarelo.
- **Laudo, por GHE:** interpretação por fator (probabilidade: média HSE-IT e graduação × resultado ISO 45003; severidade: SIF × evidência organizacional/fator atenuante com o cálculo da SF; graduação do risco), depois quadro-resumo com probabilidade, severidade e graduação de cada fator e, por fim, o plano de ação para os riscos identificados. As tabelas de graduação (empresa e GHE) mostram só probabilidade, severidade e graduação.
- **Excel do plano:** colunas "Probabilidade do fator" e "Severidade do fator" na aba Plano de ação; aba Resumo por GHE só com Unidade, GHE e a graduação de cada fator. Service worker: cache `sige-v20`. Sem alteração na API.

## V 1.16 — 06/10/2026

- **Riscos Psicossociais · Manual SIF HSE-IT ElevaLife.** SIF fixa por domínio (Demandas, Apoio da chefia e Relacionamentos 4; Controle, Apoio dos colegas, Cargo e Comunicação e mudanças 3), sem edição por empresa. Severidade Final SF = SIF × 0,75 + EOaj × 0,25 (EOaj = EO − 1), arredondada no inteiro mais próximo (0,50 sobe) — mesma tabela da V 1.15. A EO continua sugerida pela taxa de frequência (casos graves = 5) e pode ser ajustada por GHE (`eoMan`) com outros indicadores.
- **Matriz 5 × 5 de volta:** colunas 1 e 2 da severidade equivalem à SF 1 e usam os valores da coluna 2 da matriz original (critério conservador); SF 2, 3 e 4 → colunas 3, 4 e 5. Matriz 4 × 4 sem mudança.
- **Laudo:** item 4.4 reescrito com o manual (SIF, escala, justificativa por domínio, EO/EOaj, fórmula da SF, matriz SIF × EO e limitações); referências padrão = lista do manual + NR-7, Portaria MTE 765/2025, ISO 45001 e OIT/OMS 1984. Service worker: cache `sige-v19`. Sem alteração na API.

## V 1.15 — 06/10/2026

- **Riscos Psicossociais · nova metodologia de severidade.** Probabilidade continua HSE × ISO 45003, agora calculada por fator do HSE (graduação do fator × resultado do checklist). Severidade = SIF do fator (1 Baixa a 4 Crítica; padrão Demandas 4, Controle 3, Apoio da chefia 4, Apoio dos colegas 3, Relacionamentos 4, Cargo 3, Comunicação e mudanças 3; editável por empresa) × evidência organizacional (EO 1 a 5: TF < 2%, 2 a < 5%, 5 a 20%, > 20%, casos graves). Matrizes 5 × 4 (colunas 1 a 4 da 5 × 5 original) e 4 × 4. A graduação do GHE é a do fator de maior risco; a recomendação automática usa os fatores com risco moderado ou acima.
- **Tela:** sem a lista lateral de empresas (seletor no topo), etapas numeradas em ordem de preenchimento com status, layout de computador; a aba Taxa de frequência passa a ser "Severidade (SIF e TF)".
- **Laudo:** responsável técnico citado e assinado uma vez quando é o próprio ergonomista; razão social em caixa normal no texto; "Resultados gerais da empresa"; graduação moderada/alta no HSE e na probabilidade; ISO 45003 com gestão eficaz / intermediária / ineficaz; sem a coluna Prazo e sem a frase sobre o cruzamento no plano; lista das ações já realizadas; nova metodologia nos itens 4.3 a 4.5; capítulo de referências bibliográficas (editável em Cadastro, documento `config/laudo`).
- Aba Riscos Psicossociais: iframe mais alto. Service worker: cache `sige-v18`. Sem alteração na API.

## V 1.14 — 06/10/2026

- **Novo módulo Riscos Psicossociais (versão de testes)** em `psicossocial.html`, aberto pela aba Riscos Psicossociais (embutido) ou em tela cheia. Fluxo: cadastro da empresa pelo CNPJ (usa `/api/cnpj`) → planilha de solicitação ao cliente (unidades, colaboradores/GHEs, taxa de frequência, ações já realizadas) → coleta do HSE-IT por QR code ou código curto, com matrícula (resposta única; a matrícula não é gravada junto das respostas) → checklist ISO 45003 pelo gestor do contrato → análise de risco (probabilidade = HSE × ISO 45003; severidade = taxa de frequência do GHE; matriz 4x4 ou 5x5) → plano de ação com a Biblioteca Mestre (450 ações) → relatório Word.
- **API:** duas rotas novas no dispatcher (`ROTAS_ESPECIAIS`): `/api/psico/{doc|col|eu}` (equipe: sessão + papel Administrador/Consultor) e `/api/psicopub/{codigo|empresa|matricula|resposta|iso}` (pública, sem login, usada pelas telas do QR code). Dados no Cosmos, container `psicossocial` (criado sob demanda, partição `/EmpresaId`). Ver `api/src/functions/psicossocial.js`.
- `staticwebapp.config.json`: `/psicossocial.html` pode ser embutido no próprio SIGE (`X-Frame-Options: SAMEORIGIN`). Service worker: cache `sige-v17`.

## V 1.13 — 06/10/2026

- **Importação única do histórico do sistema anterior.** Importar o relatório de Inventário de Riscos agora distribui tudo de uma vez, com uma única prévia de validação: (1) cria os cadastros que faltam (Cliente › Unidade › Setor › Posto › Cargo › Atividade), (2) cria a **Avaliação Ergonômica (AEP) de cada posto/cargo** a que os fatores pertencem — só com os dados da planilha (jornada, pausas e rodízio ficam para preencher depois) e **reaproveitando as AEP que já existem** (chave: Cliente, Unidade, Setor, Posto, Cargo, Atividade) — e (3) grava os fatores no Inventário. A criação da AEP é uma caixa marcada na prévia (padrão: marcada).
- **Da tela de AEP:** ao selecionar uma planilha de Inventário de Riscos (Grupo, Fator, Criticidade/Probabilidade/Graduação) em Avaliação Ergonômica › Importar Excel, o sistema abre automaticamente a importação do histórico já com a planilha carregada (não é preciso escolher o arquivo de novo). Planilhas de AEP comuns seguem no fluxo de AEP.
- **Interpretação de valores:** "Temperatura" (sistema anterior) passa a ser reconhecido como "Ambiente de trabalho extremamente quente ou frio" (sinônimo); grafias parecidas continuam em revisão (nomes unificados, correspondência de valores, duplicadas).
- Motor (`js/importador.js`): novos recursos opcionais `derivados` (registros criados junto), `redirecionar` (planilha de outro tipo) e `abrir(def, ctx, inicial)` (arquivo já lido). Sem rota nova na API. Service worker: cache `sige-v16`.

## V 1.12 — 06/10/2026

- **Aviso na importação da Avaliação Ergonômica (AEP):** se a planilha tiver colunas de Inventário de Riscos (Grupo, Fator, Criticidade, Probabilidade, Graduação…), a prévia mostra um aviso para usar Registro › Inventário de Riscos (AEP) › Importar Excel. Motivo: o relatório do sistema anterior tem Empresa/Unidade/Setor/Posto/Cargo, e importado na AEP só a hierarquia entra (e avaliações vazias), enquanto os fatores de risco são ignorados. Novo recurso opcional `avisoPlanilha(cabecalhos)` no motor (`js/importador.js`); só a AEP o usa. O aviso não bloqueia a importação. Service worker: cache `sige-v15`.

## V 1.11 — 06/10/2026

- **Atividade e Data deixam de ser obrigatórias nas importações** do Inventário de Riscos (Atividade, Data de identificação) e da Avaliação Ergonômica/AEP (Atividade, Data da avaliação): o sistema anterior não as traz. Sem coluna ou com célula vazia, o campo fica em branco; os "valores padrão" da prévia passam a começar vazios (a V 1.10 sugeria "Atividade não informada – histórico" e a data de hoje) e continuam editáveis, caso o usuário queira preencher as linhas sem dado. Não cria mais cadastros de Atividade fictícios.
- Efeito na chave de duplicidade: sem Atividade e sem Data, duas linhas com o mesmo Posto + Cargo (AEP) caem na mesma chave — a segunda é marcada como repetida/atualiza a primeira. Formulários de cadastro manual seguem com os campos obrigatórios. Nenhuma rota da API alterada. Service worker: cache `sige-v14`.

## V 1.10 — 06/10/2026

- **Importação do Inventário de Riscos do sistema anterior** (Registro › Inventário de Riscos › "Importar Excel", coleção `fatorRisco`): lê o relatório exportado do sistema anterior (Empresa, Unidade, Setor, Cargo, Posto de trabalho, Grupo, Fator, Existe fator, Circunstância geradora, Consequência, Medida de controle, Criticidade, Probabilidade, Pontuação, Graduação, Propor ação, ação para eliminação, controles administrativos, Status, SLA, Observação, Válido até). Decisão de negócio: **a Graduação e a Pontuação do sistema anterior são gravadas exatamente como vieram** (o S.I.G.E. só calcula se a planilha não trouxer); as linhas em que a graduação difere da matriz do S.I.G.E. são marcadas (chip, filtro e aviso por linha). Textos de ação do legado vão para `Acao Eliminacao` / `Controles Administrativos` (convertíveis em ação do Plano de Ação), `Propor Acao` e `Matriz` (a do cliente; novo cliente nasce em "Matriz 4x4"). Observação recebe "Importado do sistema anterior em dd/mm/aaaa.".
- **Criar cadastros ausentes** (todas as importações com hierarquia): se Cliente › Unidade › Setor › Posto de Trabalho › Cargo › Atividade não existir, a prévia mostra o que falta e oferece "Criar automaticamente os cadastros que faltam" (opção desligada por padrão). Cria nível a nível, de cima para baixo, com os mesmos ids do cadastro manual (`idCadastroMestre`); só Administrador cria Cliente (regra já existente na API); falha em um nível bloqueia os dependentes e é informada no final, sem deixar registros sem cadastro.
- **Revisão de duplicadas:** linhas com a mesma chave (Cliente…Atividade + Grupo + Fator + Fonte geradora) dentro do arquivo ou já gravadas no S.I.G.E. — idênticas (padrão: pular) ou parecidas (padrão: importar; contra o sistema, pular), com decisão por linha, ações em bloco, filtro e coluna "difere em". Reimportar o mesmo arquivo não duplica.
- **Nomes parecidos:** dentro do mesmo cliente, nomes que são a mesma coisa escrita de formas diferentes (sem acento/pontuação/palavras de ligação/plural, ou um erro de digitação em uma palavra) são agrupados para o usuário escolher a grafia (padrão: a já cadastrada, senão a mais frequente) ou manter separados; números, algarismos romanos e siglas nunca são unificados.
- **Correspondência de valores:** Grupo/Fator (lista ISO/TS 20646) e a escala da matriz (Leve = Baixa, Alto = Alta…) com equivalente automático conferível; o que não tem equivalente ("Temperatura") o usuário mapeia na prévia ou rejeita as linhas.
- **Valores padrão editáveis** para o que a planilha não traz (Atividade padrão "Atividade não informada – histórico"; Data de identificação = hoje); `_x000A_` vira quebra de linha e "-", "N/A", "Não informado" viram vazio; **Relatório de revisão** (.xlsx) com duplicadas, grafias, correspondências, cadastros a criar e rejeitadas.
- Motor (`js/importador.js`): `analisar` passa a devolver `grafias`, `correspondencias`, `plano`/`pendente` e `padroesUsados`; novos recursos (`hierarquia`, `padroes`, `correspondencia`, `duplicidade`, `marcas`, `valoresVazios`) são opcionais — HHT, Restritos e AEP mantêm o comportamento anterior. Nenhuma rota nova na API; nenhuma regra de cálculo alterada. Service worker: cache `sige-v13`.

## V 1.9 — 06/10/2026

- **Editor de Texto cobre todo o Laudo** (Cadastro › Editor de Texto, coleção `modeloLaudo`): de 12 para 48 campos, em ordem do documento — capa (lema, título, subtítulo), títulos das seções (campo "Títulos": uma linha `chave | título`), apresentação, ElevaLife, responsabilidade, demanda, fundamentação, pilares, metodologia, etapas, PDCA, técnicas, ISO/TS 20646, guias de graduação (ADM, escalas), interfaces, gravidade/probabilidade/graduação, medidas, avaliações, recomendações, referências, conclusão e texto de validação. Campo vazio = texto padrão (`js/laudo-textos.js`); sem edição, o PDF permanece idêntico ao da V 1.8. Novos marcadores: `{nFatoresISO}`, `{nGruposISO}`, `{matriz}`, `{dataBase}`, `{nomes}`, `{emissao}`, `{codigo}`, `{revisao}`.
- **Laudo em PDF e Word (.docx):** "Gerar Laudo" produz os dois arquivos a partir do mesmo conteúdo. Novo `js/laudo-docx.js` (sem biblioteca externa): estilos Título 1/2/3, sumário como campo do Word, cabeçalho/rodapé com "Página X de Y", tabelas, imagens (logotipo, fotos, assinaturas) e QR Code nativos. `js/laudo.js` passa a ter `preparar()` (dados e texto compartilhados) e `BI.Laudo.gerarDocx`.
- Novo campo `Arquivo Word` no cadastro de Laudo e botão "⬇ Word" na lista. API de arquivos: coleção `laudo` aceita `.docx` (assinatura PK conferida). Hash SHA-256 e verificação continuam referindo-se ao PDF.
- Limites: cabeçalhos das colunas das tabelas e alguns rótulos estruturais seguem fixos no código. Laudos anteriores não têm Word. Service worker: cache `sige-v12`.

## V 1.8 — 05/10/2026

- **Importação do histórico de AEP** (Registro › Avaliação Ergonômica › "Importar Excel"), no mesmo motor da V 1.6 (`js/importador.js`): modelo para baixar, **apelidos de colunas** comuns de sistemas anteriores (Empresa, Filial, Área, Posto, Função, Data da AEP, Jornada…) reconhecidos automaticamente, mapeamento manual, prévia e confirmação. Chave natural: Cliente + Unidade + Setor + Posto + Cargo + Atividade + Data da avaliação (atualiza, não duplica).
- Jornada, Pausas e Rodízio ficam opcionais **só na importação** (no formulário continuam obrigatórios). Fotos não são importadas. Nenhuma rota nova na API; AET e gráficos inalterados.
- Pendente (aguarda planilha real do sistema legado): mapeamento exato das colunas e dos 5 níveis de risco legados para os 4 níveis do S.I.G.E.
- Service worker: cache `sige-v11`.

## V 1.7 — 05/10/2026

Revisão de segurança (pen test: código + testes seguros em produção). Relatório completo em `docs/relatorio-seguranca-v1.7.md`.

- **Convites (crítico):** `POST /api/auth/convidar` e `POST /api/usuarios` não reenviam/zeram convite de conta ativa (409); Consultor só convida `UsuarioCliente` e só para empresas às quais está vinculado; `reenviar-convite` de Consultor limitado a `UsuarioCliente`.
- **RBAC:** `UsuarioCliente` não grava `laudo`, `cliente`, `ergonomista`, `modeloLaudo` nem `certificadoCalibracao` (API interna, uploads e chave de API de empresa); API pública não grava coleções globais. `Codigo Verificacao` do laudo único (409).
- **Arquivos:** chave `<EmpresaId>/<colecao>/<arquivo>` validada (3 partes, sem `..`, `\`, `%`), bloqueando path traversal; assinatura (bytes iniciais) conferida para JPEG, PNG, PDF e XLSX; `X-Content-Type-Options: nosniff` no download.
- **Login:** 5 senhas erradas bloqueiam a conta por 15 min (HTTP 429); resposta com custo de tempo igual para e-mail inexistente; "Esqueci minha senha" com intervalo mínimo de 1 min por conta; `/api/auth/*` só aceita POST (405).
- **Front:** `pdfjsLib.getDocument(..., { isEvalSupported:false })` (CVE-2024-4367, pdf.js 3.11.174).
- **Config:** `/MANUAL.md`, `/docs/*.md` e `/data/*.py` respondem 404; cabeçalhos `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'` e `Permissions-Policy`.
- Service worker: cache `sige-v10`.

## V 1.6 — 05/10/2026

- **Importação por Excel** (novo `js/importador.js`, motor genérico reutilizável): botão "Importar Excel" em Registro › HHT / Dias Úteis e Registro › Restritos (Compatíveis). Fluxo: baixar modelo (abas Dados, Instruções, Exemplo e Referências) ou "Baixar dados atuais" → enviar a planilha → **prévia** (novo, atualiza, sem alteração, erro, com motivo por linha e mapeamento de colunas ajustável) → **confirmação** → gravação em lote com relatório. Linhas com erro nunca são gravadas; há download das linhas rejeitadas.
- Validações: obrigatórios, números (aceita vírgula decimal), datas dd/mm/aaaa e número de série do Excel, mês (mm/aaaa, mmm/aaaa), listas fechadas e hierarquia Cliente › Unidade › Setor › … contra o Cadastro (grafia padronizada). Limite de 2.000 linhas por arquivo.
- **Sem duplicidade:** HHT / Dias Úteis passa a aceitar um lançamento por Cliente + Unidade + Setor + mês (formulário e importação). Importação atualiza o existente; Restritos usa Cliente + Matrícula + Início da restrição.
- `BI.DB.salvarEmLote` (js/db.js): mesmas rotas e regras de empresa/permissão do cadastro manual; 4 requisições em paralelo e uma única recarga ao final. Nenhuma rota nova na API e nenhuma regra de cálculo alterada.
- Textos de Ajuda (Manual e Histórico) atualizados. Service worker: cache `sige-v9`.

## V 1.5 — 05/10/2026

- **Textos de Ajuda:** manual de uso reescrito em linguagem técnica e padronizada, com "Objetivo" e "Perfis" em cada seção; seções novas (Absenteísmo, HHT e Restritos; Usuários, perfis e configurações) e conteúdo atualizado conforme V 1.2–1.4 (ações por fator, evidência, Gerar Laudo em uma etapa, verificação).
- **Dicionário de indicadores** (botão "i" e Ajuda › Indicadores) e **fluxos BPMN** com redação técnica; histórico de versões revisado. Nenhuma regra de cálculo foi alterada.
- Renderização do manual: `js/ajuda.js` (campos opcionais `objetivo` e `perfis`); estilo `.ajuda-objetivo` em `css/style.css`. Service worker: cache `sige-v8`.

## V 1.4 — 05/10/2026

- **Laudo:** formulário enxuto (12 campos visíveis); `Texto`, `Emitido Por`, `Hash Documento`, `Registro Responsavel` e `Registro Executor` ficam ocultos e são gravados na geração. Revisão inicial "00", Tipo "Laudo" e Emitido em (hoje) por padrão; certificado de calibração só aparece com "Incluir = Sim".
- **Rodapé:** botão primário "Gerar Laudo" (gera, anexa e salva em um clique; exige Cliente e Responsável técnico) ao lado de "Salvar sem gerar" e "Cancelar".
- **Menus:** Ergonomistas, Certificado Calibração e Editor de Texto movidos para Cadastro; "Compatíveis" → "Restritos (Compatíveis)" no menu Registro. Sem mudança de dados.
- Service worker: cache `sige-v7`.

## V 1.3 — 05/10/2026

- **Laudo (AEP) oficial:** gerador novo (`js/laudo.js`), A4 retrato, capa com logotipo do cliente, sumário clicável (links internos + marcadores do PDF), cabeçalho/rodapé corridos com "Página X de Y" e código do documento. Seções: apresentação, a ElevaLife, responsabilidade técnica, demanda, dados da empresa, fundamentação (ergonomia, cinco pilares, NR-17, NR-01/GRO/PGR), métodos (cinco etapas, PDCA, técnicas, ISO/TS 20646, guias de graduação, interfaces), classificação do risco (gravidade, probabilidade, matriz do cliente, tipos de ação, risco residual), avaliações por posto (fotos numeradas, descrição, panorama, grupos, fatores com ações e risco previsto/realizado), plano de ação, risco residual por fator, referências e conclusão.
- **Texto editável:** `js/laudo-textos.js` guarda o texto padrão; a área técnica substitui cada trecho em Registro › Editor de Texto (campo vazio = padrão; botão "Preencher campos vazios com o texto padrão"). Marcadores: `{cliente}`, `{unidade}`, `{setores}`, `{nPostos}`, `{nFatores}`, `{nAcoes}`, `{resumoNiveis}`. Tabelas e quadros (pilares, etapas, PDCA, métodos, guias de graduação, interfaces) seguem fixos no código.
- **Ergonomistas (coleção global `ergonomista`):** nome, formação/certificações, registro profissional e imagem da assinatura (container `ergonomistas-assinaturas`, criado sob demanda). O Laudo ganha "Responsável técnico" e "Ergonomista executor".
- **Validação:** o Laudo grava `Codigo Verificacao` (ELV-AEP-AAAA-XXXXXX), `Hash Documento` (SHA-256 do PDF), `Revisao` e os registros profissionais. Última página: assinaturas (imagem), campo do cliente e QR Code. `GET /api/verificar/{codigo}` é público e devolve só tipo, cliente, emissão, revisão, ergonomistas e hash; a página `/verificar/{codigo}` confere o arquivo no navegador (o PDF não sai do aparelho). Só vale depois de salvar o registro do Laudo.
- QR Code: biblioteca `qrcode-generator` (cdnjs). Service worker: cache `sige-v6`.
- O gerador anterior (V 1.2) permanece em `app.js` apenas como reserva e será removido na próxima versão.

## V 1.2 — 05/10/2026

- **Ações por fator de risco:** o Inventário de Riscos troca "Ação para Eliminação"/"Ação Organizacional" (texto) e o risco "após a melhoria" digitado por uma **lista de ações**. Cada ação é um registro do Plano de Ação ligado ao fator (`Fator Risco Id`) com tipo, descrição, segmento corporal, "reduz o risco de [atual] para [menor nível]", complexidade (Baixa/Média/Alta), responsável (nome + e-mail), prazo e status (Não iniciada / Em andamento / Concluída). A ação precisa levar o segmento a um nível menor que o atual.
- **Risco residual calculado:** por segmento, previsto = menor alvo entre as ações; realizado = idem só com as concluídas; o fator fica no maior nível entre os segmentos. Sem ação, o residual não se aplica.
- **Configurações (Administrador):** novos nomes para os três tipos de ação (códigos internos fixos `Eliminacao`, `Engenharia`, `Organizacional`); coleção global `configuracao`.
- **Evidência obrigatória:** para concluir é preciso anexar foto (JPG/PNG) ou PDF (até 15 MB) — regra aplicada no servidor (`api/src/shared/planoAcaoRegras.js`). Só o Administrador pode concluir sem evidência, com justificativa (mín. 10 caracteres) e data-limite (até 180 dias); o servidor grava `_dispensa` (quem, quando, justificativa, prazo) e os lembretes diários cobram a evidência (3 dias antes, no dia, e a cada 7 dias de atraso) do responsável e do Administrador. Anexar a evidência regulariza a dispensa.
- **E-mail de atribuição** só na criação da ação ou quando o e-mail do responsável muda (acaba o reenvio a cada gravação / reenvio da fila offline).
- **Compatibilidade:** registros antigos intactos (campos e risco pós antigos ficam gravados); textos antigos viram ação com um clique; ações concluídas antes da V 1.2 seguem editáveis sem evidência.
- **Plano de Ação:** campos novos (fator vinculado, tipo, segmento, risco atual/alvo, complexidade, situação, evidências) e coluna "Evidência" (Anexada (n) / Pendente até dd/mm / Sem evidência). Ações podem ser criadas offline (fila).
- **Laudo:** a seção do Inventário lista as ações e o risco previsto/realizado.
- Correção: histórico não registra mais alteração falsa quando só muda o tipo do valor.

## V 1.1 — 05/10/2026

- **Ano/Mês só com data lançada:** as opções vêm das datas realmente registradas e o filtro só traz registros com a data preenchida. Campos novos: Data da avaliação (Mapa de Risco e Avaliação Ergonômica) e Data da identificação (Inventário de Riscos).
- **Datas em DD/MM/AAAA** em todas as telas, com máscara automática e calendário; o banco continua guardando AAAA-MM-DD (ordena e filtra certo). Excel exporta em DD/MM/AAAA.
- **Histórico de cada registro:** o servidor grava quem criou, quem editou por último e quando (`_criadoEm/_criadoPor/_editadoEm/_editadoPor/_historico`); o navegador não consegue forjar. Botão "Mais detalhes" em cada linha mostra o histórico campo a campo (valor atual, autor, data/hora e valor anterior). Registros anteriores à V 1.1 aparecem com "usuário não identificado".
- **Inventário de Riscos:** o checklist passa a mostrar Fonte Geradora, Consequência, Medidas de Controle Existentes, Ação para Eliminação, Ação Organizacional e a classificação após a melhoria (Criticidade/Probabilidade pós, graduação calculada pela matriz do cliente). O formulário do cadastro ganhou a mesma seção.
- **Menos campos abertos:** SLA em lista (24 horas a 90 dias); e-mail do responsável validado e preenchido a partir de ações anteriores; máscaras de CNPJ, CEP e telefone; sugestões em Queixa Principal, Restrição Médica, Atividade Compatível (recomendada) e Emitido por.
- Restritos: o filtro Ano/Mês agora considera o Início da Restrição.

## V 1.0 — 04/10/2026

Primeira versão numerada: fecha o pacote de melhorias de 04/10/2026.

- Coleta offline da Avaliação Ergonômica (AEP) com fotos, fila de envios, conflitos e sessão expirada.
- Exclusão de dados com ou sem internet; fotos e arquivos saem do Storage junto com o registro.
- Endereço oficial `sige-ergo.elevalife.com.br` (URL pública dos e-mails e do job de lembretes).
- Visual limpo: textos de apoio dos cards, introduções de página e notas de rodapé removidos; a explicação de cada indicador fica no botão "i" e em Ajuda.
- Dicionário de indicadores (Gestão de Risco, Absenteísmo, Restritos) — ver `docs/indicadores-gestao-de-risco.md`.
- Correção: graduação do Inventário de Riscos agora conta "Moderado", "Muito Baixo" e "Altíssimo".
- Correção: fatores marcados "Não" não entram mais nos indicadores do Inventário.
- Correção: card de Prazos do Inventário considera só fatores em aberto.
- Nova tela Riscos Psicossociais (em construção).
- Nova página Ajuda: manual de uso, 7 fluxos BPMN, indicadores e histórico de versões.
- Marco zero: base de dados e Storage zerados, mantido apenas o login do Administrador responsável.
