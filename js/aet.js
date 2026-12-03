/* ==========================================================================
   S.I.G.E - ElevaLife · V 1.34
   Modulo AET (Analise Ergonomica do Trabalho), modelo AET ElevaLife 2026.

   Uma AET e feita por posto de trabalho (Cliente > Unidade > Setor/GHE >
   Posto > Cargo/funcao) e tem varias ATIVIDADES. Em cada atividade o
   ergonomista descreve a tarefa, anexa fotos, identifica os fatores de risco
   (lista ISO/TS 20646 + "Outro"), aplica uma ou mais ferramentas ergonomicas
   (js/ferramentas.js) e propoe as acoes.

   Graduacao do fator (pedido do Alexandre, 08/10/2026):
     - ferramenta cuja metrica JA considera o tempo de exposicao: o resultado
       da ferramenta define o risco (graduacao equivalente na matriz do cliente);
     - ferramenta SEM tempo de exposicao: o resultado vira a severidade e e
       cruzado na matriz do cliente com a probabilidade (categoria de exposicao
       do modelo: % do limite de exposicao ocupacional na jornada);
     - sem ferramenta: severidade e probabilidade escolhidas pelo ergonomista.
     Com varias ferramentas, vale a maior graduacao.

   Gravacao: o documento da AET fica na colecao "aet" ("Tipo Registro" = "AET");
   cada fator vira uma linha do Inventario de Riscos (fatorRisco, Origem "AET",
   com a Atividade) e as acoes vao para o Plano de Acao (Origem "AET"). Depois
   de gravado, o risco vigente e o do Inventario (as reavaliacoes feitas ao
   concluir acoes valem); se as entradas do fator nao mudarem, a AET nao
   sobrescreve a graduacao reavaliada.
   ========================================================================== */
(function (g) {
  "use strict";
  const BI = (g.BI = g.BI || {});
  const Calc = () => BI.Calc;
  const F = () => BI.Ferramentas;
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const clone = (o) => JSON.parse(JSON.stringify(o == null ? null : o));
  const T = (t) => (BI.Rotulos && BI.Rotulos.texto ? BI.Rotulos.texto(t) : t);
  const hojeISO = () => new Date().toISOString().slice(0, 10);
  const dataBR = (iso) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : iso || "");

  // Categorias de exposicao (probabilidade) por matriz - modelo AET ElevaLife 2026 (% do limite de exposicao
  // ocupacional - LEO - na jornada). Gerdau: tabela de indice de probabilidade do cliente (% do tempo amostral).
  const EXPOSICAO = {
    "Matriz 5x5": ["Muito baixa – exposições de 0% a 3% do LEO", "Baixa – exposições de 3% a 10% do LEO", "Moderada – exposições de 10% a 50% do LEO", "Alta – exposições de 50% a 70% do LEO", "Muito alta – exposições de 70% a 100% do LEO"],
    "Matriz 5x5 Gerdau": ["Muito baixa – menos de 10% do tempo amostral", "Baixa – entre 11% e 40% do tempo amostral", "Média – entre 41% e 70% do tempo amostral", "Alta – entre 71% e 80% do tempo amostral", "Muito alta – acima de 81% do tempo amostral"],
    "Matriz 4x4": ["Exposição a níveis muito baixos – menos de 10% do LEO", "Exposição baixa – de 10% a 50% do LEO", "Exposição moderada – de 50% a 70% do LEO", "Exposição excessiva – de 70% a 100% do LEO"],
    "Matriz 3x3": ["Baixa – menos de 10% do LEO", "Média – de 10% a 50% do LEO", "Alta – acima de 50% do LEO"],
  };
  const exposicaoDe = (mz) => EXPOSICAO[mz] || EXPOSICAO["Matriz 5x5"];

  const DEMANDAS = [
    ["estresse", "Estresse", "Não foram observadas situações de estresse no desenvolvimento das atividades."],
    ["sobrecarga", "Sobrecarga mental", "Não foram observadas nem relatadas situações que possam causar sobrecarga mental."],
    ["concentracao", "Nível de concentração, memória e atenção", "Os níveis de concentração, memória e atenção são adequados."],
    ["conflitos", "Conflitos hierárquicos", "Não foram observadas nem relatadas situações de conflitos."],
    ["comunicacao", "Comunicação", "Os meios de comunicação utilizados são adequados."],
    ["divergentes", "Demandas divergentes", "Não foram observadas nem relatadas demandas divergentes."],
    ["multiplas", "Múltiplas tarefas (alta demanda cognitiva)", "Não foram observadas situações de múltiplas tarefas."],
    ["autonomia", "Autonomia no trabalho", "Possui autonomia adequada para o desenvolvimento do trabalho."],
    ["insatisfacao", "Insatisfação no trabalho", "Não houve relatos de insatisfação no trabalho."],
  ];
  const ORGANIZACAO = [
    ["Jornada", "Jornada de trabalho", "Ex.: de segunda a sexta-feira, das 08h00 às 17h00."],
    ["Ritmo", "Ritmo de trabalho", "Ex.: ritmo ditado pela máquina, lento."],
    ["Rodizio", "Rotatividade de atividades", "Ex.: não há rodízio pré-estabelecido."],
    ["Necessidades", "Necessidades fisiológicas", "Ex.: pausa livre; bebedouro e banheiro próximos."],
    ["Pausas", "Micropausas e pausas", "Ex.: micropausas livres; cadeiras para alternância postural."],
  ];
  const AMBIENTE = [["Descricao Ambiente", "Descrição do ambiente"], ["Iluminacao", "Iluminação"], ["Ruido", "Ruído"], ["Temperatura", "Temperatura"]];

  function aetsNativas() { return (BI.dados.aet || []).filter((a) => a["Tipo Registro"] === "AET"); }
  function matrizDe(cliente) { return Calc().matrizDoCliente(BI.dados.cliente || [], cliente); }
  // graduacao da matriz mais proxima de um nivel 0-4 da ferramenta (empate: a maior)
  function nivelNaMatriz(mz, nivel) {
    const ns = Calc().niveisDaMatriz(mz); let melhor = ns[0], dist = 99;
    ns.forEach((n) => { const d = Math.abs(Calc().ordemNivel(n) - nivel); if (d < dist || (d === dist && Calc().ordemNivel(n) > Calc().ordemNivel(melhor))) { dist = d; melhor = n; } });
    return melhor;
  }
  function severidadeDeNivel(mz, nivel) { const esc = Calc().escalaDaMatriz(mz); return esc[Math.max(0, Math.min(esc.length - 1, Math.round(nivel * (esc.length - 1) / 4)))]; }
  function nivelDaFerramenta(item) {
    const def = F().porId(item.id); if (!def) return null;
    const r = F().calcular(item.id, item.valores || {});
    if (r.nivel != null && r.ok) return r.nivel;
    return item.nivelManual != null && item.nivelManual !== "" ? Number(item.nivelManual) : null;
  }
  const comExposicao = (item) => { const def = F().porId(item.id); return item.exposicao != null ? !!item.exposicao : !!(def && def.exposicao); };

  // Graduacao do fator a partir das ferramentas / escolhas do ergonomista.
  function avaliarFator(fa, mz) {
    const C = Calc(); const esc = C.escalaDaMatriz(mz);
    // V 1.85 (Alexandre): modo Unimed — o risco é escolhido pelo ergonomista a partir
    // do print do resultado OCRA (sem matriz, sem cruzar probabilidade × severidade).
    if (fa.modoUnimed) {
      return { graduacao: fa.riscoManual || "", criticidade: "", probabilidade: "", pontuacao: null, metodo: "ocra",
        detalhe: fa.pontuacaoOcra ? "Resultado OCRA: " + fa.pontuacaoOcra : "Resultado da ferramenta OCRA (print anexado)",
        pendente: fa.riscoManual ? "" : "escolha o grau de risco a partir do print do OCRA" };
    }
    const itens = (fa.ferramentas || []).map((it) => ({ it, nivel: nivelDaFerramenta(it), exp: comExposicao(it) })).filter((x) => x.nivel != null);
    const comExp = itens.filter((x) => x.exp), semExp = itens.filter((x) => !x.exp);
    const cand = []; let crit = null, prob = null, pont = null; const partes = [];
    if (comExp.length) { const n = Math.max(...comExp.map((x) => x.nivel)); const gr = nivelNaMatriz(mz, n); cand.push(gr); partes.push(`ferramenta com tempo de exposição (${comExp.map((x) => F().porId(x.it.id).sigla).join(", ")}): ${gr}`); }
    if (semExp.length || !itens.length) {
      const pIdx = fa.exposicao != null && fa.exposicao !== "" ? Number(fa.exposicao) : null;
      prob = pIdx != null ? esc[pIdx] || null : null;
      crit = semExp.length ? severidadeDeNivel(mz, Math.max(...semExp.map((x) => x.nivel))) : (fa.severidade || null);
      if (crit && prob) { const gr = C.nivelDaMatriz(mz, prob, crit); pont = C.pontuacaoDaMatriz(mz, prob, crit); cand.push(gr); partes.push(semExp.length ? `${semExp.map((x) => F().porId(x.it.id).sigla).join(", ")} (severidade ${C.rotuloEscala(mz, crit, "severidade")}) × exposição ${C.rotuloEscala(mz, prob)}: ${gr}` : `severidade ${C.rotuloEscala(mz, crit, "severidade")} × probabilidade ${C.rotuloEscala(mz, prob)}: ${gr}`); }
    }
    // V 1.35: AET importada (Word/PDF) - sem ferramenta preenchida nem severidade x probabilidade, vale o grau
    // de risco informado no documento (levado a graduacao equivalente da matriz do cliente) ate o ergonomista revisar.
    if (!cand.length && fa.grauImportado) { const gr = nivelNaMatriz(mz, C.ordemNivel(fa.grauImportado)); if (gr) { cand.push(gr); partes.push(`grau de risco informado na AET importada (${fa.grauImportado}): ${gr}`); } }
    const graduacao = cand.sort((a, b) => C.ordemNivel(b) - C.ordemNivel(a))[0] || "";
    const pendente = !graduacao ? (itens.length ? (semExp.length || !comExp.length ? "informe a probabilidade (exposição)" : "") : "informe a severidade e a probabilidade (exposição) ou aplique uma ferramenta") : "";
    return { graduacao, criticidade: crit, probabilidade: prob, pontuacao: pont, metodo: comExp.length && !semExp.length ? "ferramenta" : itens.length ? "ferramenta x exposicao" : "matriz", detalhe: partes.join(" · "), pendente };
  }
  const assinaturaFator = (fa) => JSON.stringify([fa.ferramentas || [], fa.exposicao == null ? "" : fa.exposicao, fa.severidade || "", fa.grauImportado || "", fa.riscoManual || "", fa.pontuacaoOcra || ""]);
  const idFatorRow = (aetId, fa) => "aet-" + aetId + "-" + fa.uid;
  // V 1.84 (Alexandre): o segmento corporal passa a aceitar vários segmentos.
  // Normaliza para array (compatível com AETs antigas que salvaram texto único).
  const segArr = (fa) => (Array.isArray(fa.segmento) ? fa.segmento.filter(Boolean) : (fa.segmento ? [fa.segmento] : []));

  // ------------------------------------------------------------------ painel da aba AET
  function podeEditar() { const i = BI.DB && BI.DB.estado.identidade; return !(i && i.papel === "UsuarioCliente") && !(BI.DB && BI.DB.estado.somenteLeitura); }
  function riscoDaAET(a) {
    const fs = (BI.dados.fatorRisco || []).filter((f) => f["AET Id"] === (a._id || a.id) && Calc().riscoAtivo(f));
    return fs.map((f) => f["Graduacao Risco"]).filter(Boolean).sort((x, y) => Calc().ordemNivel(y) - Calc().ordemNivel(x))[0] || "";
  }
  function renderPainel() {
    const raiz = document.getElementById("aet-modulo"); if (!raiz) return;
    raiz.innerHTML = "";
    const cartao = h("div", "cartao col-12 aet-painel");
    const cab = h("div", "cadastro-cabecalho");
    const tit = h("div", "cartao-titulo", "Análises Ergonômicas do Trabalho (AET)"); cab.appendChild(tit);
    const lista = Calc().filtrar(aetsNativas(), BI.filtros, ["Data Analise"]).sort((a, b) => String(b["Data Analise"] || "").localeCompare(String(a["Data Analise"] || "")));
    tit.appendChild(h("span", "contagem-tabela", ` (${lista.length})`));
    const barra = h("div", "aet-botoes");
    if (podeEditar()) { const bn = h("button", "btn-novo-registro", "+ Nova AET"); bn.type = "button"; bn.addEventListener("click", () => abrirEditor(null)); barra.appendChild(bn); }
    cab.appendChild(barra); cartao.appendChild(cab); // V 1.35: o laudo tem sub-aba propria (AET › Laudos)
    cartao.appendChild(h("p", "aet-ajuda", "A AET é feita por posto de trabalho e cargo. Em cada atividade, descreva a tarefa, anexe as fotos, identifique os fatores de risco, aplique as ferramentas ergonômicas e proponha as ações. Os riscos vão para o Inventário de Riscos e as ações para o Plano de Ação, com a origem AET."));
    if (!lista.length) { cartao.appendChild(h("div", "plano-vazio", "Nenhuma AET para o filtro atual." + (podeEditar() ? " Clique em “+ Nova AET”." : ""))); raiz.appendChild(cartao); return; }
    const wrap = h("div", "tabela-scroll"); const tb = h("table", "tabela-dados");
    const trh = h("tr"); ["Nº", "Cliente", "Unidade", "Setor / GHE", "Posto", "Cargo", "Data", "Atividades", "Risco do posto", ""].forEach((c) => trh.appendChild(h("th", null, c)));
    const th = h("thead"); th.appendChild(trh); tb.appendChild(th); const tbody = h("tbody");
    lista.forEach((a) => {
      const tr = h("tr");
      [a["Nr AET"] ? "AET-" + String(a["Nr AET"]).padStart(3, "0") : "-", a.Cliente, a.Unidade, a.Setor, a["Posto Trabalho"], Calc().rotuloCargos(a), dataBR(a["Data Analise"]), String((a.Atividades || []).length)].forEach((x) => tr.appendChild(h("td", null, x || "-")));
      const r = riscoDaAET(a); const tdR = h("td"); if (r) { const p = h("span", "plano-pilula", r); const hx = Calc().corRiscoHex(r); if (hx) { p.style.background = "#" + hx; p.style.color = "#" + Calc().textoSobreHex(hx); } tdR.appendChild(p); } else tdR.textContent = "-"; tr.appendChild(tdR);
      const tdA = h("td", "aet-acoes-linha");
      const bA = h("button", "btn-cad-secundario", podeEditar() ? "Abrir" : "Ver"); bA.type = "button"; bA.addEventListener("click", () => abrirEditor(a)); tdA.appendChild(bA);
      if (podeEditar()) { const bD = h("button", "btn-cad-secundario", "Duplicar"); bD.type = "button"; bD.title = "Cria uma nova AET a partir desta (empresa, unidade, setor, posto e cargo editáveis)"; bD.addEventListener("click", () => duplicarAET(a)); tdA.appendChild(bD); }
      if (podeEditar()) { const bX = h("button", "btn-excluir", "Excluir"); bX.type = "button"; bX.addEventListener("click", () => excluirAET(a)); tdA.appendChild(bX); }
      tr.appendChild(tdA); tbody.appendChild(tr);
    });
    tb.appendChild(tbody); wrap.appendChild(tb); cartao.appendChild(wrap); raiz.appendChild(cartao);
  }

  // V 1.38: duplicar/copiar AET - abre como nova, com empresa, unidade, setor, posto e cargo editaveis;
  // copia atividades, fatores, ferramentas e as acoes propostas (sem responsavel/prazo); fotos sao copiadas ao salvar.
  function duplicarAET(a) {
    const r = clone(a); const idOrig = a._id || a.id;
    ["_id", "id", "Nr AET", "EmpresaId", "_criadoEm", "_criadoPor", "_editadoEm", "_editadoPor", "_historico", "Ultima Atualizacao Em", "Arquivo Importado"].forEach((k) => delete r[k]);
    Object.keys(r).forEach((k) => { if (k[0] === "_") delete r[k]; });
    r["Data Analise"] = hojeISO(); r["Duplicada De"] = a["Nr AET"] ? "AET-" + String(a["Nr AET"]).padStart(3, "0") + " · " + (a.Cliente || "") : idOrig;
    const marcarFotos = (l) => (l || []).map((f) => Object.assign({}, f, { copiada: true }));
    r["Foto Geral"] = marcarFotos(r["Foto Geral"]);
    r.Atividades = (r.Atividades || []).map((at) => Object.assign({}, at, { uid: uid(), fotos: marcarFotos(at.fotos), fatores: (at.fatores || []).map((fa) => {
      const acs = (BI.dados.planoAcao || []).filter((p) => p["Fator Risco Id"] === idFatorRow(idOrig, fa)).map((p) => ({ "Tipo Acao": p["Tipo Acao"], "Acao Recomendada": p["Acao Recomendada"], Complexidade: p.Complexidade, "Gestao Acao": p["Gestao Acao"], "Reduz Risco": p["Reduz Risco"], "Risco Apos Acao": p["Risco Apos Acao"], "Imagens Exemplo": p["Imagens Exemplo"] || [] }));
      return Object.assign({}, fa, { uid: uid(), _acoesCopia: acs });
    }) }));
    abrirEditor(null, r, { duplicada: true });
  }

  async function excluirAET(a) {
    if (!window.confirm(`Excluir a AET de ${a["Posto Trabalho"] || ""} (${a.Cargo || ""})? Os fatores de risco dela saem do Inventário; as ações já trabalhadas no Plano de Ação ficam como histórico.`)) return;
    const id = a._id || a.id;
    try {
      for (const f of (BI.dados.fatorRisco || []).filter((x) => x["AET Id"] === id)) {
        for (const ac of (BI.dados.planoAcao || []).filter((p) => p["Fator Risco Id"] === f._id)) { if (acaoIntocada(ac)) await BI.DB.excluir("planoAcao", ac._id); }
        await BI.DB.excluir("fatorRisco", f._id);
      }
      await BI.DB.excluir("aet", id);
      if (BI.recarregar) await BI.recarregar(); renderPainel();
    } catch (e) { window.alert("Não foi possível excluir: " + (e && e.message ? e.message : e)); }
  }
  const acaoIntocada = (r) => !r["Responsavel Acao"] && !r["E-mail Responsavel"] && !r["Dt Programada"] && !r["Dt Conclusao"] && (!r["Status Execucao"] || r["Status Execucao"] === "Nao iniciada") && !(Array.isArray(r.Evidencias) && r.Evidencias.length);

  // ------------------------------------------------------------------ editor
  function novaAET() {
    const f = BI.filtros || {}; const um = (d) => (f[d] && f[d].length === 1 ? f[d][0] : "");
    const i = BI.DB && BI.DB.estado.identidade; const erg = (BI.dados.ergonomista || []).find((e) => i && e.Email && e.Email.toLowerCase() === String(i.email || "").toLowerCase());
    const d = { "Tipo Registro": "AET", Cliente: um("Cliente"), Unidade: um("Unidade"), Setor: um("Setor"), "Posto Trabalho": um("Posto Trabalho"), Cargo: um("Cargo"), "Data Analise": hojeISO(), Ergonomista: erg ? erg.Nome : "", "Status Avaliacao": "A validar", Demandas: {}, Medicoes: [], Ciclos: [], Cargas: [], Atividades: [], "Foto Geral": [] };
    DEMANDAS.forEach(([k, , t]) => { d.Demandas[k] = t; });
    d.Medicoes = [{ fator: "Iluminação", medicao: "", parametro: "300 lux (NHO-11)", condicao: "" }, { fator: "Ruído", medicao: "", parametro: "até 65 dB(A)", condicao: "" }, { fator: "Temperatura", medicao: "", parametro: "Entre 18 °C e 25 °C", condicao: "" }];
    return d;
  }
  function novaAtividade(n) { return { uid: uid(), nome: "Atividade " + String(n).padStart(2, "0"), descricao: "", fotos: [], fatores: [], recomendacoes: "" }; }
  function novoFator() { return { uid: uid(), grupo: "", fator: "", outro: "", consequencia: "", segmento: [], fonte: "", ferramentas: [], exposicao: "", severidade: "", demanda: "", riscoManual: "", pontuacaoOcra: "", printsOcra: [] }; }

  // V 1.35: "rascunho" = AET montada pela importacao (Word/PDF), aberta como nova para conferir e salvar.
  function abrirEditor(aet, rascunho, opcAbrir) {
    const editar = podeEditar();
    const st = aet ? clone(Object.assign({}, aet)) : rascunho ? Object.assign(novaAET(), clone(rascunho)) : novaAET();
    const idAET = aet ? (aet._id || aet.id) : null;
    ["Demandas"].forEach((k) => { st[k] = st[k] || {}; }); ["Medicoes", "Ciclos", "Cargas", "Atividades", "Foto Geral"].forEach((k) => { st[k] = Array.isArray(st[k]) ? st[k] : []; });
    const editores = new Map(); // uid do fator -> editor de acoes
    let sujo = !!rascunho; const marcar = () => { sujo = true; };

    const fundo = h("div", "aet-overlay"); const caixa = h("div", "aet-editor"); fundo.appendChild(caixa);
    const topo = h("div", "aet-topo"); const titulo = h("div", "aet-topo-titulo"); topo.appendChild(titulo);
    const acoesTopo = h("div", "aet-topo-acoes"); const msg = h("div", "aet-msg"); msg.hidden = true;
    const bFechar = h("button", "btn-cad-secundario", "Fechar"); bFechar.type = "button";
    // V 2.59 (Alexandre): "Salvar rascunho" grava a AET como está (Em elaboração) para continuar
    // depois — exige só a identificação (cliente/unidade/setor/posto/cargo/data), sem os fatores.
    const bRascunho = h("button", "btn-cad-secundario", "Salvar rascunho"); bRascunho.type = "button"; bRascunho.hidden = !editar;
    bRascunho.title = "Salva a AET como está (Em elaboração) para você continuar depois, sem exigir todos os campos.";
    const bSalvar = h("button", "btn-cad-primario", "Salvar AET"); bSalvar.type = "button"; bSalvar.hidden = !editar;
    acoesTopo.appendChild(bFechar); acoesTopo.appendChild(bRascunho); acoesTopo.appendChild(bSalvar); topo.appendChild(acoesTopo);
    caixa.appendChild(topo); caixa.appendChild(msg);
    if (rascunho && opcAbrir && opcAbrir.duplicada) { const av = h("div", "aet-msg"); av.textContent = `Cópia da ${rascunho["Duplicada De"] || "AET"}. Escolha a empresa, a unidade, o setor, o posto e o cargo da nova AET, revise e clique em Salvar AET. As ações propostas foram copiadas (sem responsável e prazo).`; caixa.appendChild(av); }
    else if (rascunho && opcAbrir && opcAbrir.daAEP) { const av = h("div", "aet-msg"); av.textContent = "AET gerada a partir da AEP deste posto. Os fatores selecionados foram trazidos com a fonte geradora, as consequências, o segmento e a graduação da AEP. Revise, descreva a atividade, anexe as fotos, aplique as ferramentas e complete o que faltar; depois clique em Salvar AET. A AEP de origem não é alterada."; caixa.appendChild(av); }
    else if (rascunho) { const av = h("div", "aet-msg"); av.textContent = `AET importada de “${rascunho["Arquivo Importado"] || "arquivo"}”. Confira os dados, complete o que faltar (ferramentas, severidade e probabilidade, ações) e clique em Salvar AET.`; caixa.appendChild(av); }
    const corpo = h("div", "aet-corpo"); const nav = h("nav", "aet-nav"); const area = h("div", "aet-area"); corpo.appendChild(nav); corpo.appendChild(area); caixa.appendChild(corpo);
    document.body.appendChild(fundo); document.body.classList.add("aet-aberta");
    // V 1.40: contabilidade de tempo (aba Coordenacao) - sessao de edicao da AET.
    if (editar && BI.Tempo) BI.Tempo.iniciar("aet:editor", { Categoria: "AET", Tipo: "aet", Acao: idAET ? "editar" : "criar", RefId: idAET || "", Cliente: st.Cliente, Unidade: st.Unidade, Setor: st.Setor, "Posto Trabalho": st["Posto Trabalho"], Cargo: st.Cargo });
    const fechar = () => { if (sujo && editar && !window.confirm("Há alterações não salvas na AET. Fechar mesmo assim?")) return; if (BI.Tempo) BI.Tempo.descartar("aet:editor"); fundo.remove(); document.body.classList.remove("aet-aberta"); };
    bFechar.addEventListener("click", fechar);
    const atualizarTitulo = () => { titulo.textContent = `AET${st["Nr AET"] ? " " + String(st["Nr AET"]).padStart(3, "0") : " (nova)"} · ${[st.Setor, st["Posto Trabalho"], Calc().rotuloCargos(st)].filter(Boolean).join(" › ") || "posto não definido"}`; };

    // -------- helpers de campo
    const campoTexto = (obj, chave, rot, opc) => {
      opc = opc || {}; const d = h("label", "aet-campo" + (opc.largo ? " aet-campo--largo" : "")); d.appendChild(h("span", "aet-rot", rot));
      const el = opc.linhas ? h("textarea") : h("input"); if (opc.linhas) el.rows = opc.linhas; else el.type = opc.tipo || "text";
      el.value = obj[chave] != null ? obj[chave] : ""; if (opc.ph) el.placeholder = opc.ph; el.disabled = !editar;
      el.addEventListener("input", () => { obj[chave] = el.type === "number" ? (el.value === "" ? null : Number(el.value)) : el.value; marcar(); if (opc.aoMudar) opc.aoMudar(); });
      d.appendChild(el); return d;
    };
    const campoSelect = (obj, chave, rot, opcoes, aoMudar, opc) => {
      opc = opc || {}; const d = h("label", "aet-campo" + (opc.largo ? " aet-campo--largo" : "")); d.appendChild(h("span", "aet-rot", rot));
      const s = h("select"); const o0 = h("option", null, opc.vazio || "-"); o0.value = ""; s.appendChild(o0);
      opcoes.forEach((o) => { const op = h("option", null, Array.isArray(o) ? o[1] : o); op.value = Array.isArray(o) ? o[0] : o; s.appendChild(op); });
      s.value = obj[chave] != null ? String(obj[chave]) : ""; if (s.value !== String(obj[chave] == null ? "" : obj[chave]) && obj[chave]) { const op = h("option", null, obj[chave] + (opc.novo ? " (novo)" : "")); op.value = obj[chave]; s.appendChild(op); s.value = obj[chave]; }
      // V 1.38: "+ Cadastrar novo…" (unidade, setor, posto e cargo) - entra no Cadastro Empresa ao salvar a AET
      if (opc.novo && editar) { const op = h("option", null, "+ Cadastrar novo…"); op.value = "__novo__"; s.appendChild(op); }
      s.disabled = !editar || !!opc.desabilitado;
      s.addEventListener("change", () => {
        if (s.value === "__novo__") { const nome = String(window.prompt(`Nome do novo ${opc.novo}:`) || "").trim(); if (!nome) { s.value = obj[chave] || ""; return; } obj[chave] = nome; if (!Array.from(s.options).some((o) => o.value === nome)) { const op = h("option", null, nome + " (novo)"); op.value = nome; s.insertBefore(op, s.lastChild); } s.value = nome; }
        else obj[chave] = s.value;
        marcar(); if (aoMudar) aoMudar(obj[chave]);
      });
      d.appendChild(s); return d;
    };
    const secao = (id, rot) => { const s = h("section", "aet-secao"); s.id = "aet-sec-" + id; s.appendChild(h("h3", "aet-secao-titulo", rot)); const b = h("a", null, rot); b.href = "#"; b.addEventListener("click", (ev) => { ev.preventDefault(); s.scrollIntoView({ behavior: "smooth", block: "start" }); }); nav.appendChild(b); area.appendChild(s); return s; };
    const grade = (pai) => { const gr = h("div", "aet-grade"); pai.appendChild(gr); return gr; };
    // V 1.37: foto grande (celular) e reduzida antes do envio - ate 1920 px no maior lado, JPEG 85%.
    // Deixa o laudo mais leve e permite que a foto va no e-mail da acao ao responsavel.
    async function reduzirFoto(arq) {
      try {
        if (arq.size <= 700 * 1024 || !g.createImageBitmap) return arq;
        const bmp = await g.createImageBitmap(arq); const lado = Math.max(bmp.width, bmp.height); const k = Math.min(1, 1920 / lado);
        const cv = document.createElement("canvas"); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
        const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(bmp, 0, 0, cv.width, cv.height);
        const blob = await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.85));
        if (!blob || blob.size >= arq.size) return arq;
        return new File([blob], arq.name.replace(/\.(png|jpe?g)$/i, "") + ".jpg", { type: "image/jpeg" });
      } catch (e) { return arq; }
    }
    async function enviarFotos(lista, input, depois) {
      const emp = (BI.dados.cliente || []).find((c) => c.Cliente === st.Cliente); const empresaId = emp ? (emp.id || emp._id) : null;
      if (!empresaId) { window.alert("Escolha o cliente antes de anexar fotos."); return; }
      const validos = Array.from(input.files || []).filter((arq) => { if (/^image\/(jpeg|png)$/.test(arq.type)) return true; window.alert(`${arq.name}: use JPG ou PNG.`); return false; });
      // V 1.38: reduz e anonimiza os rostos (conferencia) antes de enviar
      const prontos = BI.Fotos ? await BI.Fotos.prepararLista(validos) : await Promise.all(validos.map(reduzirFoto));
      for (const f of prontos) {
        try { const r = await BI.DB.enviarArquivo("aet", empresaId, f); lista.push({ chave: r.chave, nomeArquivo: r.nomeArquivo || f.name }); marcar(); } catch (e) { window.alert(`Não foi possível enviar ${f.name}: ${e && e.message ? e.message : e}`); }
      }
      input.value = ""; depois();
    }
    const blocoFotos = (lista, max, rot) => {
      const d = h("div", "aet-fotos"); d.appendChild(h("span", "aet-rot", rot));
      const linha = h("div", "aet-fotos-linha"); d.appendChild(linha);
      const desenhar = () => {
        linha.innerHTML = "";
        lista.forEach((f, i) => { const c = h("div", "aet-foto"); const img = h("img"); img.src = BI.DB.urlArquivo(f.chave); img.alt = f.nomeArquivo || "foto"; c.appendChild(img); const leg = h("input"); leg.type = "text"; leg.placeholder = "Legenda (opcional)"; leg.value = f.legenda || ""; leg.disabled = !editar; leg.addEventListener("input", () => { f.legenda = leg.value; marcar(); }); c.appendChild(leg);
          if (editar) { const x = h("button", "aet-foto-x", "×"); x.type = "button"; x.title = "Remover"; x.addEventListener("click", () => { lista.splice(i, 1); marcar(); desenhar(); }); c.appendChild(x); } linha.appendChild(c); });
        if (editar && lista.length < max) { const lb = h("label", "aet-foto-add"); lb.appendChild(h("span", null, lista.length ? "+ Adicionar mais fotos" : "+ Adicionar fotos")); const inp = h("input"); inp.type = "file"; inp.accept = "image/jpeg,image/png"; inp.multiple = true; inp.addEventListener("change", () => enviarFotos(lista, inp, desenhar)); lb.appendChild(inp); linha.appendChild(lb); }
      };
      desenhar(); return d;
    };
    const tabelaEditavel = (lista, cols, rot, novo) => {
      const d = h("div", "aet-tabela"); if (rot) d.appendChild(h("div", "aet-subtitulo", rot));
      const tb = h("table", "tabela-dados aet-tab"); d.appendChild(tb);
      const desenhar = () => {
        tb.innerHTML = ""; const tr0 = h("tr"); cols.forEach(([, r]) => tr0.appendChild(h("th", null, r))); if (editar) tr0.appendChild(h("th", null, "")); const th = h("thead"); th.appendChild(tr0); tb.appendChild(th);
        const tbody = h("tbody");
        lista.forEach((row, i) => { const tr = h("tr"); cols.forEach(([k]) => { const td = h("td"); const inp = h("input"); inp.type = "text"; inp.value = row[k] || ""; inp.disabled = !editar; inp.addEventListener("input", () => { row[k] = inp.value; marcar(); }); td.appendChild(inp); tr.appendChild(td); });
          if (editar) { const td = h("td"); const x = h("button", "btn-excluir", "Excluir"); x.type = "button"; x.addEventListener("click", () => { lista.splice(i, 1); marcar(); desenhar(); }); td.appendChild(x); tr.appendChild(td); } tbody.appendChild(tr); });
        tb.appendChild(tbody);
      };
      desenhar();
      if (editar) { const b = h("button", "btn-cad-secundario aet-add", "+ Linha"); b.type = "button"; b.addEventListener("click", () => { lista.push(novo()); marcar(); desenhar(); }); d.appendChild(b); }
      return d;
    };

    // -------- desenho completo
    function desenhar() {
      nav.innerHTML = ""; area.innerHTML = ""; atualizarTitulo();
      const C = Calc(); const mz = matrizDe(st.Cliente);
      // 1. Identificacao
      const s1 = secao("id", "1. Identificação"); const g1 = grade(s1);
      const cargos = (BI.dados.cargo || []);
      const uniq = (arr) => Array.from(new Set(arr.filter(Boolean))).sort((a, b) => a.localeCompare(b, "pt-BR"));
      const clientes = uniq((BI.dados.cliente || []).map((c) => c.Cliente));
      const filtroC = (d) => cargos.filter((c) => (!st.Cliente || c.Cliente === st.Cliente) && (d < 1 || !st.Unidade || c.Unidade === st.Unidade) && (d < 2 || !st.Setor || c.Setor === st.Setor) && (d < 3 || !st["Posto Trabalho"] || c["Posto Trabalho"] === st["Posto Trabalho"]));
      const casc = (k, nivel) => () => { ["Unidade", "Setor", "Posto Trabalho", "Cargo"].slice(nivel).forEach((x) => { st[x] = ""; }); desenhar(); };
      g1.appendChild(campoSelect(st, "Cliente", "Cliente *", clientes, casc("Cliente", 0), { desabilitado: !!idAET }));
      // V 1.38: unidade/setor/posto/cargo vem das tabelas proprias (nao so dos cargos ja cadastrados) e aceitam "+ Cadastrar novo…"
      const de = (col, campo, d) => uniq(filtroC(d).map((c) => c[campo]).concat((BI.dados[col] || []).filter((x) => (!st.Cliente || x.Cliente === st.Cliente) && (d < 1 || !st.Unidade || x.Unidade === st.Unidade) && (d < 2 || !st.Setor || x.Setor === st.Setor) && (d < 3 || !st["Posto Trabalho"] || x["Posto Trabalho"] === st["Posto Trabalho"])).map((x) => x[campo])));
      // V 1.87 (Alexandre): com o cliente escolhido, já dá para cadastrar unidade, setor/GHE,
      // posto e cargo direto aqui (antes só liberava o "+ Cadastrar novo…" do nível depois de
      // preencher o pai). As opções existentes continuam em cascata; a hierarquia é montada ao salvar.
      g1.appendChild(campoSelect(st, "Unidade", "Unidade *", st.Cliente ? de("unidade", "Unidade", 0) : [], casc("Unidade", 1), { novo: st.Cliente ? "unidade" : "" }));
      g1.appendChild(campoSelect(st, "Setor", "Setor / GHE *", st.Unidade ? de("setor", "Setor", 1) : [], casc("Setor", 2), { novo: st.Cliente ? "setor / GHE" : "" }));
      g1.appendChild(campoSelect(st, "Posto Trabalho", "Posto de trabalho *", st.Setor ? de("posto", "Posto Trabalho", 2) : [], casc("Posto Trabalho", 3), { novo: st.Cliente ? "posto de trabalho" : "" }));
      g1.appendChild(campoSelect(st, "Cargo", "Cargo / função *", st["Posto Trabalho"] ? de("cargo", "Cargo", 3) : [], atualizarTitulo, { novo: st.Cliente ? "cargo / função" : "" }));
      // V 1.93 (Alexandre): a AET pode cobrir vários cargos (o "Cargo" acima é o principal). Os
      // cargos adicionais vão para st.Cargos e aparecem em todo lugar (lista, cabeçalho, laudo, inventário).
      { if (!Array.isArray(st._cargosExtras)) st._cargosExtras = C.cargosDe(st).filter((c) => c && c !== st.Cargo);
        const opcoesCargos = () => de("cargo", "Cargo", 3).filter((c) => c && c !== st.Cargo);
        const wCargos = BI.Acoes && BI.Acoes.criarSeletorMulti ? BI.Acoes.criarSeletorMulti(opcoesCargos, st._cargosExtras, (vals) => { st._cargosExtras = vals.slice(); }, { placeholder: "Nenhum (só o cargo principal)", plural: "cargos adicionais", vazio: "Escolha o posto e o cargo principal primeiro." }) : null;
        if (wCargos) { if (!editar && wCargos.setDisabled) wCargos.setDisabled(true); const lab = h("div", "aet-campo aet-campo--largo"); lab.appendChild(h("span", "aet-rot", "Outros cargos desta AET (além do principal)")); lab.appendChild(wCargos); g1.appendChild(lab); } }
      g1.appendChild(campoTexto(st, "Data Analise", "Data da análise *", { tipo: "date" }));
      g1.appendChild(campoSelect(st, "Ergonomista", "Ergonomista responsável pela análise", uniq((BI.dados.ergonomista || []).map((e) => e.Nome))));
      // V 2.02 (Alexandre): status da AET para o indicador/KPI. "A validar" é o inicial;
      // "Concluída" (já validada) exige a data de conclusão (define o mês no KPI).
      if (!st["Status Avaliacao"]) st["Status Avaliacao"] = "A validar";
      g1.appendChild(campoSelect(st, "Status Avaliacao", "Status *", ["Em elaboração", "A validar", "Concluída"]));
      g1.appendChild(campoTexto(st, "Dt Conclusao Avaliacao", "Data de conclusão (quando concluída/validada)", { tipo: "date" }));
      // V 2.03 (Alexandre): o "Cliente no KPI" é confirmado num painel na própria página ao
      // FINALIZAR (Salvar) a AET (ver salvar()), não mais num campo fixo aqui.
      s1.appendChild(h("p", "aet-nota", `Matriz de risco do cliente: ${mz}. O cadastro de unidade, setor/GHE, posto e cargo é o do Cadastro Cliente.`));
      // 2. Setor e populacao
      const s2 = secao("setor", "2. Setor, população e cargo"); const g2 = grade(s2);
      g2.appendChild(campoTexto(st, "Descricao Setor", "Descrição do setor", { linhas: 4, largo: true }));
      g2.appendChild(campoTexto(st, "Populacao Total", "População (colaboradores)", { tipo: "number" }));
      g2.appendChild(campoTexto(st, "Populacao Masculina", "Sexo masculino", { tipo: "number" }));
      g2.appendChild(campoTexto(st, "Populacao Feminina", "Sexo feminino", { tipo: "number" }));
      g2.appendChild(campoTexto(st, "Descricao Cargo", "Descrição do cargo / atividades (uma por linha)", { linhas: 4, largo: true }));
      // 3. Organizacao
      const s3 = secao("org", "3. Análise da organização do trabalho"); const g3 = grade(s3);
      ORGANIZACAO.forEach(([k, r, ph]) => g3.appendChild(campoTexto(st, k, r, { linhas: 2, ph, largo: true })));
      // 4. Demandas cognitivas
      const s4 = secao("cog", "4. Demandas cognitivas e psicossociais"); const g4 = grade(s4);
      DEMANDAS.forEach(([k, r]) => g4.appendChild(campoTexto(st.Demandas, k, r, { linhas: 2, largo: true })));
      // 5. Posto
      const s5 = secao("posto", "5. Análise do posto de trabalho"); const g5 = grade(s5);
      g5.appendChild(campoTexto(st, "Descricao Posto", "Posto de trabalho (equipamentos, cargas e pesos, dimensões)", { linhas: 4, largo: true }));
      s5.appendChild(blocoFotos(st["Foto Geral"], Infinity, "Visão geral do posto de trabalho (fotos gerais)"));
      // 6. Ambiente
      const s6 = secao("amb", "6. Análise do ambiente (conforto)"); const g6 = grade(s6);
      // V 1.88 (Alexandre): os campos de texto de ambiente (iluminação, ruído, temperatura)
      // foram unidos em um só "Descrição do ambiente". As medições quantitativas continuam
      // na tabela abaixo. Dados antigos (Iluminacao/Ruido/Temperatura) ficam preservados no
      // registro e seguem saindo no laudo de AETs já preenchidas.
      g6.appendChild(campoTexto(st, "Descricao Ambiente", "Descrição do ambiente (iluminação, ruído, temperatura, ventilação, piso, cores, etc.)", { linhas: 6, largo: true }));
      s6.appendChild(tabelaEditavel(st.Medicoes, [["fator", "Fator"], ["local", "Local / medição"], ["medicao", "Medição"], ["parametro", "Parâmetro"], ["condicao", "Condição"]], "Medições ambientais (NR-17, item 17.8, e NHO 11)", () => ({ fator: "", local: "", medicao: "", parametro: "", condicao: "" })));
      const g6b = grade(s6); g6b.appendChild(campoTexto(st, "Consideracoes Ambiente", "Considerações técnicas e observações (ex.: avaliação qualitativa do ruído)", { linhas: 3, largo: true }));
      // 7. Manifestacoes, ciclo e cargas
      const s7 = secao("manif", "7. Manifestações, ciclo de trabalho e cargas"); const g7 = grade(s7);
      g7.appendChild(campoTexto(st, "Manifestacoes", "Manifestações dos trabalhadores", { linhas: 3, largo: true }));
      s7.appendChild(tabelaEditavel(st.Ciclos, [["atividade", "Atividade"], ["tempo", "Tempo do ciclo"], ["ciclos", "Nº de ciclos por turno"]], "Ciclo de trabalho", () => ({ atividade: "", tempo: "", ciclos: "" })));
      s7.appendChild(tabelaEditavel(st.Cargas, [["carga", "Carga movimentada"], ["peso", "Peso da carga"], ["padrao", "Padrão da movimentação"], ["vezes", "Nº de movimentações na jornada"]], "Movimentação manual de carga", () => ({ carga: "", peso: "", padrao: "", vezes: "" })));
      // 8. Atividades
      const s8 = secao("ativ", "8. Atividades – análise sistemática dos fatores de risco");
      s8.appendChild(h("p", "aet-nota", "Cadastre cada atividade do posto: descrição detalhada (processo, pesos, alturas, distâncias, tempos de exposição), fotos, fatores de risco com as ferramentas ergonômicas e as ações. Depois passe para a próxima atividade."));
      st.Atividades.forEach((at, ai) => s8.appendChild(cartaoAtividade(at, ai, mz)));
      if (editar) { const b = h("button", "btn-cad-primario aet-add", "+ Adicionar atividade"); b.type = "button"; b.addEventListener("click", () => { st.Atividades.push(novaAtividade(st.Atividades.length + 1)); marcar(); desenhar(); const ult = area.querySelector(".aet-atividade:last-of-type"); if (ult) ult.scrollIntoView({ behavior: "smooth" }); }); s8.appendChild(b); }
      // 9. Diagnostico
      const s9 = secao("diag", "9. Diagnóstico global"); const g9 = grade(s9);
      const cDiag = campoTexto(st, "Diagnostico Global", "Diagnóstico global do posto", { linhas: 4, largo: true }); g9.appendChild(cDiag);
      // V 1.38: destaca o que a importacao marcou como "ATUALIZAR INFORMAÇÕES"
      setTimeout(() => area.querySelectorAll("input, select, textarea").forEach((x) => x.classList.toggle("campo-atualizar", x.value === "ATUALIZAR INFORMAÇÕES" || (x.tagName === "SELECT" && x.selectedOptions[0] && /ATUALIZAR INFORMAÇÕES/.test(x.selectedOptions[0].textContent)))), 0);
      if (editar) { const b = h("button", "btn-cad-secundario", "Sugerir texto a partir das atividades"); b.type = "button"; b.addEventListener("click", () => { st["Diagnostico Global"] = sugerirDiagnostico(st, mz); cDiag.querySelector("textarea").value = st["Diagnostico Global"]; marcar(); }); s9.appendChild(b); }
    }

    function cartaoAtividade(at, ai, mz) {
      const C = Calc(); const card = h("div", "aet-atividade");
      const cab = h("div", "aet-ativ-cab"); cab.appendChild(h("strong", null, `Atividade ${String(ai + 1).padStart(2, "0")}`));
      if (editar) { const x = h("button", "btn-excluir", "Excluir atividade"); x.type = "button"; x.addEventListener("click", () => { if (!window.confirm(`Excluir a atividade “${at.nome}” e os seus fatores?`)) return; st.Atividades.splice(ai, 1); marcar(); desenhar(); }); cab.appendChild(x); }
      card.appendChild(cab);
      const gA = grade(card); gA.appendChild(campoTexto(at, "nome", "Nome da atividade *", { aoMudar: () => {} }));
      gA.appendChild(campoTexto(at, "descricao", "Descrição detalhada da atividade (processo, pesos, alturas, distâncias, tempos de exposição, duração)", { linhas: 5, largo: true }));
      card.appendChild(blocoFotos(at.fotos, Infinity, "Registro fotográfico da atividade")); // V 1.38: sem limite de fotos
      card.appendChild(h("div", "aet-subtitulo", "Fatores de risco da atividade"));
      at.fatores.forEach((fa, fi) => card.appendChild(cartaoFator(at, fa, fi, mz)));
      if (editar) { const b = h("button", "btn-cad-secundario aet-add", "+ Fator de risco"); b.type = "button"; b.addEventListener("click", () => { at.fatores.push(novoFator()); marcar(); desenhar(); }); card.appendChild(b); }
      const gR = grade(card); gR.appendChild(campoTexto(at, "recomendacoes", "Recomendações específicas (texto complementar às ações)", { linhas: 3, largo: true }));
      return card;
    }

    function cartaoFator(at, fa, fi, mz) {
      const C = Calc(); const card = h("div", "aet-fator");
      // V 2.53 (Alexandre): o modelo Unimed passou a usar a METODOLOGIA ELEVALIFE (matriz:
      // severidade × probabilidade + qualquer ferramenta), igual ao padrão. O "uni" agora só
      // habilita o campo livre "Demanda" (que sai na tabela do laudo Unimed). O antigo modo
      // "só OCRA" (modoUnimed) foi aposentado.
      const uni = C.ehModeloUnimed(BI.dados.cliente || [], st.Cliente); fa.modoUnimed = false;
      const cab = h("div", "aet-fator-cab"); const tit = h("strong", null, `Fator ${fi + 1}`); cab.appendChild(tit);
      const pill = h("span", "plano-pilula aet-grau"); cab.appendChild(pill);
      if (editar) { const x = h("button", "btn-excluir", "Excluir fator"); x.type = "button"; x.addEventListener("click", () => { if (!window.confirm("Excluir este fator de risco (e as ações dele ainda não trabalhadas)?")) return; at.fatores.splice(fi, 1); editores.delete(fa.uid); marcar(); desenhar(); }); cab.appendChild(x); }
      card.appendChild(cab);
      const detalhe = h("div", "aet-grau-detalhe");
      const pintar = () => {
        const r = avaliarFator(fa, mz); fa._av = r; if (r.graduacao && fa.semGraduacaoImportada) delete fa.semGraduacaoImportada;
        pill.textContent = r.graduacao || "sem graduação"; const hx = r.graduacao ? (fa.modoUnimed && C.corRiscoOcra ? C.corRiscoOcra(r.graduacao) : C.corRiscoHex(r.graduacao)) : null; pill.style.background = hx ? "#" + hx : ""; pill.style.color = hx ? "#" + C.textoSobreHex(hx) : "";
        detalhe.textContent = r.graduacao ? `Risco do fator: ${r.graduacao}${r.pontuacao != null ? " (pontuação " + r.pontuacao + ")" : ""} · ${r.detalhe}` : "Pendente: " + r.pendente;
        const ed = editores.get(fa.uid); if (ed) ed.atualizarNivel();
        tit.textContent = `Fator ${fi + 1}${fa.fator ? " · " + (fa.fator === "__outro" ? fa.outro || "outro" : fa.fator) : ""}`;
      };
      const g = grade(card);
      // V 1.41: primeiro o GRUPO, depois só os fatores daquele grupo (grupo -> subdivisão).
      // "Outros" fica junto aos grupos; dentro de cada grupo também há "Outro (digitar)".
      const grupos = C.GRUPOS_FATOR_RISCO || [];
      const grupoDe = (f) => grupos.find((g0) => (C.fatoresDoGrupo(g0) || []).includes(f)) || "";
      if (fa.fator && fa.fator !== "__outro" && !fa.grupo) fa.grupo = grupoDe(fa.fator);
      if (fa.fator === "__outro" && !fa.grupo) fa.grupo = "Outros";
      g.appendChild(campoSelect(fa, "grupo", "Grupo do fator (ISO/TS 20646) *", grupos.concat(["Outros"]).map((x) => [x, x]), (gv) => {
        if (gv === "Outros") fa.fator = "__outro";
        else if (fa.fator === "__outro" || (fa.fator && grupoDe(fa.fator) !== gv)) { fa.fator = ""; fa.outro = ""; }
        desenhar();
      }, { largo: true }));
      if (fa.grupo === "Outros") {
        fa.fator = "__outro";
        g.appendChild(campoTexto(fa, "outro", "Qual fator? *", { aoMudar: pintar }));
      } else if (fa.grupo) {
        const fsGrupo = C.fatoresDoGrupo(fa.grupo) || [];
        g.appendChild(campoSelect(fa, "fator", "Fator de risco *", fsGrupo.map((x) => [x, x]).concat([["__outro", "Outro (digitar)"]]), () => desenhar(), { largo: true }));
        if (fa.fator === "__outro") g.appendChild(campoTexto(fa, "outro", "Qual fator? *", { aoMudar: pintar }));
      }
      // V 1.83 (Alexandre): "Fonte geradora" (o que gera o risco → vai para "Circunstancia Geradora"
      // no laudo) e "Consequências" (efeito à saúde, com a lista de textos recomendados por fator)
      // voltam a ser campos DISTINTOS. Antes (V 1.69) a consequência aparecia rotulada como "Fonte
      // geradora" e a fonte geradora ficava escondida no campo "Observação".
      g.appendChild(campoTexto(fa, "fonte", "Fonte geradora (ex.: elevação dos membros superiores; aplicação de força)", { largo: true }));
      const conseq = fa.fator && fa.fator !== "__outro" ? C.consequenciasDoFator(fa.fator) : [];
      const cC = campoTexto(fa, "consequencia", "Consequências *", { largo: true }); g.appendChild(cC);
      if (conseq.length && editar) { const s = h("select", "aet-sugestao"); const o0 = h("option", null, "Sugestões da lista padrão…"); o0.value = ""; s.appendChild(o0); conseq.forEach((c) => { const o = h("option", null, c); o.value = c; s.appendChild(o); }); s.addEventListener("change", () => { if (!s.value) return; const inp = cC.querySelector("input"); inp.value = inp.value ? inp.value + "; " + s.value : s.value; fa.consequencia = inp.value; s.value = ""; marcar(); }); cC.appendChild(s); }
      // V 1.84 (Alexandre): seleção de um ou mais segmentos corporais.
      { const segInicial = segArr(fa); fa.segmento = segInicial;
        const wSeg = BI.Acoes && BI.Acoes.criarSeletorSegmentos
          ? BI.Acoes.criarSeletorSegmentos(segInicial, (vals) => { fa.segmento = vals; marcar(); })
          : (function () { const s = campoSelect(fa, "segmento", "", (BI.Acoes ? BI.Acoes.segmentosDisponiveis() : [])); return s; })();
        if (!editar && wSeg.setDisabled) wSeg.setDisabled(true);
        const lab = h("div", "aet-campo aet-campo--largo"); lab.appendChild(h("span", "aet-rot", "Segmento(s) acometido(s) * — escolha um ou mais")); lab.appendChild(wSeg);
        g.appendChild(lab); }
      // V 2.53 (Alexandre): no modelo Unimed, mantém só o campo livre "Demanda" (sai na tabela do
      // laudo). A avaliação segue a metodologia normal da ElevaLife — ferramentas + severidade ×
      // probabilidade — igual ao padrão (o ergonomista pode aplicar QUALQUER ferramenta).
      if (uni) g.appendChild(campoTexto(fa, "demanda", "Demanda (ex.: Biomecânica / Coluna lombar e membros inferiores)", { largo: true }));
      {
      // ferramentas
      const blocoF = h("div", "aet-ferramentas"); blocoF.appendChild(h("div", "aet-subtitulo", "Ferramentas ergonômicas (metodologia de estudo)"));
      const listaF = h("div", "aet-ferr-lista"); blocoF.appendChild(listaF);
      // V 1.37: ferramentas recomendadas para o fator (js/recomendacoes.js) - clique aplica a ferramenta.
      const recF = h("div", "aet-ferr-rec"); blocoF.insertBefore(recF, listaF);
      const nomeFatorAtual = () => (fa.fator === "__outro" ? fa.outro : fa.fator) || "";
      // V 1.38: uma ferramenta por fator (para outra ferramenta, adicione outro fator). Escolher outra troca a atual.
      const aplicarNova = (id) => {
        if (fa.ferramentas.length) {
          const atual = fa.ferramentas.map((x) => (F().porId(x.id) || {}).sigla || x.id).join(", ");
          if (!window.confirm(`Cada fator aceita uma ferramenta. Trocar ${atual} por ${(F().porId(id) || {}).sigla || id}? (Para usar as duas, adicione outro fator.)`)) return;
          fa.ferramentas.splice(0, fa.ferramentas.length);
        }
        const it = { id, valores: {}, exposicao: null, nivelManual: "" }; fa.ferramentas.push(it); marcar(); desenharFerr(); pintar(); desenharExp();
        abrirFerramenta(it, () => { marcar(); desenharFerr(); pintar(); desenharExp(); }, fa, mz);
      };
      const desenharRecF = () => {
        recF.innerHTML = ""; const RC = BI.Recomendacoes; const nome = nomeFatorAtual();
        if (!RC || !nome) { recF.hidden = true; return; } recF.hidden = false;
        const recs = RC.ferramentasDoFator(nome);
        recF.appendChild(h("span", "aet-rot", "Ferramentas recomendadas para este fator: "));
        recs.forEach((r) => {
          const usada = fa.ferramentas.some((it) => it.id === r.id);
          // V 1.38: uma ferramenta por fator - com ferramenta aplicada, o botao troca a ferramenta
          const b = h("button", "aet-ferr-chip" + (r.principal ? " aet-ferr-chip--principal" : "") + (usada ? " aet-ferr-chip--usada" : ""), (r.principal ? "★ " : "") + r.sigla + (usada ? " ✓" : ""));
          b.type = "button"; b.title = r.nome + (r.principal ? " (mais indicada)" : "") + (usada ? " – já aplicada" : editar ? " – clique para aplicar" : "");
          b.disabled = !editar || usada; b.addEventListener("click", () => aplicarNova(r.id)); recF.appendChild(b);
          if (fa.ferramentas.length && !usada) b.title = `Trocar a ferramenta aplicada por ${r.sigla}`;
        });
        const obs = RC.observacaoDoFator(nome); if (obs) recF.appendChild(h("div", "aet-nota", obs));
      };
      const desenharFerr = () => {
        desenharRecF();
        listaF.innerHTML = "";
        if (!fa.ferramentas.length) listaF.appendChild(h("div", "aet-nota", "Nenhuma ferramenta aplicada: informe a severidade e a probabilidade abaixo."));
        fa.ferramentas.forEach((it, ii) => {
          const def = F().porId(it.id); const r = F().calcular(it.id, it.valores || {}); const linha = h("div", "aet-ferr-item");
          linha.appendChild(h("strong", null, def ? def.sigla : it.id));
          const nv = r.ok && r.nivel != null ? r.nivel : (it.nivelManual !== "" && it.nivelManual != null ? Number(it.nivelManual) : null);
          linha.appendChild(h("span", "aet-ferr-res", r.ok ? `${r.pontuacao} · ${r.classe}${nv != null ? " → nível " + F().NIVEIS[nv].toLowerCase() : ""}` : r.classe));
          linha.appendChild(h("span", "aet-ferr-exp", comExposicao(it) ? "risco pela ferramenta" : "probabilidade informada pelo ergonomista"));
          const bE = h("button", "btn-cad-secundario", editar ? "Preencher" : "Ver"); bE.type = "button"; bE.addEventListener("click", () => abrirFerramenta(it, () => { marcar(); desenharFerr(); pintar(); desenharExp(); }, fa, mz)); linha.appendChild(bE);
          if (editar) { const x = h("button", "btn-excluir", "Remover"); x.type = "button"; x.addEventListener("click", () => { fa.ferramentas.splice(ii, 1); marcar(); desenharFerr(); pintar(); desenharExp(); }); linha.appendChild(x); }
          listaF.appendChild(linha);
        });
        if (fa.ferramentas.length > 1) listaF.appendChild(h("div", "aet-nota aet-aviso-ferr", "Este fator tem mais de uma ferramenta (registro anterior à V 1.38). A regra agora é uma ferramenta por fator: mantenha uma e crie outro fator para as demais."));
        if (editar && !fa.ferramentas.length) {
          const add = h("div", "aet-ferr-add"); const s = h("select"); const o0 = h("option", null, "+ Aplicar ferramenta…"); o0.value = ""; s.appendChild(o0);
          const recIds = BI.Recomendacoes ? BI.Recomendacoes.ferramentasDoFator(nomeFatorAtual()).map((r) => r.id) : [];
          const grp = (rot, defs) => { if (!defs.length) return; const og = h("optgroup"); og.label = rot; defs.forEach((d) => { const o = h("option", null, d.nome); o.value = d.id; og.appendChild(o); }); s.appendChild(og); };
          if (recIds.length) { grp("Recomendadas para este fator", recIds.map((id) => F().porId(id)).filter(Boolean)); grp("Demais ferramentas", F().LISTA.filter((d) => !recIds.includes(d.id))); }
          else F().LISTA.forEach((d) => { const o = h("option", null, d.nome); o.value = d.id; s.appendChild(o); });
          s.addEventListener("change", () => { if (!s.value) return; const id = s.value; s.value = ""; aplicarNova(id); });
          add.appendChild(s); listaF.appendChild(add);
        }
      };
      card.appendChild(blocoF);
      // severidade / exposicao (quando necessario)
      const blocoExp = h("div", "aet-grade"); card.appendChild(blocoExp);
      const desenharExp = () => {
        blocoExp.innerHTML = "";
        const itens = fa.ferramentas.filter((it) => nivelDaFerramenta(it) != null);
        const precisaProb = !itens.length || itens.some((it) => !comExposicao(it));
        if (!itens.length) blocoExp.appendChild(campoSelect(fa, "severidade", "Severidade *", C.escalaDaMatriz(mz).map((v) => [v, C.rotuloEscala(mz, v, "severidade")]), pintar));
        if (precisaProb) blocoExp.appendChild(campoSelect(fa, "exposicao", "Probabilidade – exposição na jornada *", exposicaoDe(mz).map((t, i) => [String(i), t]), pintar, { largo: true }));
      };
      desenharFerr(); desenharExp();
      }
      card.appendChild(detalhe);
      // acoes
      card.appendChild(h("div", "aet-subtitulo", "Ações / recomendações para o fator"));
      let ed = editores.get(fa.uid);
      if (!ed && BI.Acoes) {
        const rowId = idAET ? idFatorRow(idAET, fa) : null;
        ed = BI.Acoes.criarEditor({
          fatorId: rowId, podeEditar: editar, origem: "AET",
          contexto: () => ({ Cliente: st.Cliente, Unidade: st.Unidade, Setor: st.Setor, Cargo: st.Cargo, "Posto Trabalho": st["Posto Trabalho"], Atividade: at.nome }),
          nivelAtual: () => (fa._av && fa._av.graduacao) || "", matriz: () => matrizDe(st.Cliente),
          nomeFator: () => (fa.fator === "__outro" ? fa.outro : fa.fator) || "", segmento: () => segArr(fa)[0] || "",
          aoMudar: marcar, acoesIniciais: fa._acoesCopia || null, comImagens: true,
        });
        editores.set(fa.uid, ed);
      }
      if (ed) card.appendChild(ed.el);
      pintar();
      return card;
    }

    // V 1.38: resultado no topo (atualiza a cada campo) e escolha de como o risco do fator e definido:
    // seguir o risco da ferramenta ou informar a probabilidade (o resultado vira a severidade) - decisao do ergonomista.
    function abrirFerramenta(it, depois, fa, mz) {
      const def = F().porId(it.id); if (!def) return;
      const C = Calc(); mz = mz || matrizDe(st.Cliente);
      const fundo2 = h("div", "aet-modal-fundo"); const cx = h("div", "aet-modal");
      cx.appendChild(h("div", "aet-modal-titulo", def.nome)); cx.appendChild(h("div", "aet-nota", def.ref));
      let valores = clone(it.valores || {});
      const resBox = h("div", "aet-ferr-resultado aet-ferr-resultado--topo"); cx.appendChild(resBox);
      // modo do risco
      const modoBox = h("div", "aet-modo-risco"); modoBox.appendChild(h("div", "aet-subtitulo", "Como definir o risco do fator"));
      let modo = comExposicao(it) ? "ferramenta" : "prob";
      // V 1.50 (Alexandre): os dois rádios precisam do MESMO name para formarem um
      // grupo - antes cada um recebia um name diferente (Math.random por rádio),
      // então os dois ficavam marcados ao mesmo tempo e não dava para alternar.
      const nomeGrupoModo = "modo-" + it.id;
      const radio = (val, txt, nota) => { const l = h("label", "aet-radio"); const r = h("input"); r.type = "radio"; r.name = nomeGrupoModo; r.value = val; r.checked = modo === val; r.disabled = !editar; r.addEventListener("change", () => { modo = val; mostrar(); }); l.appendChild(r); const t = h("span"); t.appendChild(h("strong", null, txt)); t.appendChild(h("span", "aet-nota", " " + nota)); l.appendChild(t); return l; };
      const r1 = radio("ferramenta", "Seguir o risco da ferramenta", "– o resultado da ferramenta define a graduação do fator (indicado quando a métrica já considera o tempo de exposição)."); const r2 = radio("prob", "Informar a probabilidade", "– o resultado da ferramenta vira a severidade, cruzada com a probabilidade (exposição na jornada) na matriz do cliente.");
      modoBox.appendChild(r1); modoBox.appendChild(r2);
      const probL = h("label", "aet-campo aet-campo--largo"); probL.appendChild(h("span", "aet-rot", "Probabilidade – exposição na jornada *"));
      const probS = h("select"); [["", "-"]].concat(exposicaoDe(mz).map((t, i) => [String(i), t])).forEach(([v0, t]) => { const o = h("option", null, t); o.value = v0; probS.appendChild(o); });
      probS.value = fa && fa.exposicao != null ? String(fa.exposicao) : ""; probS.disabled = !editar; probS.addEventListener("change", mostrar); probL.appendChild(probS); modoBox.appendChild(probL);
      modoBox.appendChild(h("div", "aet-nota", def.exposicao ? "Padrão desta ferramenta: seguir o risco da ferramenta." : "Padrão desta ferramenta: informar a probabilidade."));
      const manual = h("label", "aet-campo"); manual.appendChild(h("span", "aet-rot", "Nível atribuído pelo ergonomista (a ferramenta não classifica)")); const sm = h("select"); [["", "-"]].concat(F().NIVEIS.map((n, i) => [String(i), n])).forEach(([v0, t]) => { const o = h("option", null, t); o.value = v0; sm.appendChild(o); }); sm.value = it.nivelManual != null ? String(it.nivelManual) : ""; sm.disabled = !editar; sm.addEventListener("change", () => mostrar()); manual.appendChild(sm);
      function mostrar() {
        const r = F().calcular(it.id, valores); resBox.innerHTML = "";
        const nv = r.ok && r.nivel != null ? r.nivel : (sm.value !== "" ? Number(sm.value) : null);
        const cab = h("div", "aet-ferr-res-cab"); cab.appendChild(h("span", "aet-rot", "Resultado da ferramenta")); cab.appendChild(h("strong", null, r.ok ? `${r.pontuacao} – ${r.classe}` : r.classe)); resBox.appendChild(cab);
        if (nv != null) resBox.appendChild(h("div", null, "Nível da ferramenta: " + F().NIVEIS[nv].toLowerCase()));
        probL.hidden = modo !== "prob";
        if (fa) { // previa do risco do fator com a escolha atual
          const tmp = clone(fa); tmp.ferramentas = [Object.assign({}, it, { valores, exposicao: modo === "ferramenta", nivelManual: sm.value })]; tmp.exposicao = probS.value;
          const av = avaliarFator(tmp, mz); const p = h("div", "aet-ferr-res-risco"); p.appendChild(document.createTextNode("Risco do fator: ")); const pil = h("span", "plano-pilula", av.graduacao || "pendente"); const hx = av.graduacao ? C.corRiscoHex(av.graduacao) : null; if (hx) { pil.style.background = "#" + hx; pil.style.color = "#" + C.textoSobreHex(hx); } p.appendChild(pil); p.appendChild(document.createTextNode(av.graduacao ? " · " + av.detalhe : " · " + av.pendente)); resBox.appendChild(p);
        }
        const det = h("details", "aet-ferr-memorial"); det.appendChild(h("summary", null, "Memorial de cálculo")); (r.memorial || []).forEach(([k, v0]) => { const l = h("div"); l.appendChild(h("span", "aet-rot", k + ": ")); l.appendChild(document.createTextNode(v0)); det.appendChild(l); }); if ((r.memorial || []).length) resBox.appendChild(det);
        manual.hidden = !(def.manual || (r.ok && r.nivel == null));
      }
      const form = F().formulario(it.id, valores, (v) => { valores = v; mostrar(); }, !editar);
      cx.appendChild(form);
      const opc = h("div", "aet-grade"); opc.appendChild(manual); cx.appendChild(opc); cx.appendChild(modoBox);
      const barra = h("div", "reav-barra"); const bC = h("button", "btn-cad-secundario", editar ? "Cancelar" : "Fechar"); bC.type = "button"; const bO = h("button", "btn-cad-primario", "Aplicar"); bO.type = "button"; bO.hidden = !editar; barra.appendChild(bC); barra.appendChild(bO); cx.appendChild(barra);
      bC.addEventListener("click", () => fundo2.remove());
      bO.addEventListener("click", () => {
        if (modo === "prob" && probS.value === "" && !window.confirm("A probabilidade ainda não foi informada. Aplicar assim mesmo? (o fator fica pendente)")) return;
        it.valores = valores; it.exposicao = modo === "ferramenta"; it.nivelManual = sm.value; if (fa && modo === "prob") fa.exposicao = probS.value;
        fundo2.remove(); depois();
        const r = F().calcular(it.id, valores); if (BI.avisar) BI.avisar(`${def.sigla}: ${r.ok ? r.pontuacao + " – " : ""}${r.classe}`);
      });
      fundo2.appendChild(cx); document.body.appendChild(fundo2); mostrar();
    }

    function validar(rascunho) {
      const falta = ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo", "Data Analise"].filter((k) => !st[k]);
      if (falta.length) return "Identificação: preencha " + falta.map((k) => T(k).replace("Posto Trabalho", "Posto de trabalho").replace("Data Analise", "Data da análise")).join(", ") + ".";
      // V 2.59 (Alexandre): rascunho (Salvar rascunho) exige só a identificação acima — o resto fica
      // para completar depois. A validação completa (fatores, graduação, etc.) é só no "Salvar AET".
      if (rascunho) return null;
      // V 2.02 (Alexandre): "Concluída" exige data de conclusão (mês do KPI).
      if (st["Status Avaliacao"] === "Concluída" && !st["Dt Conclusao Avaliacao"]) return "Para marcar a AET como “Concluída”, informe a data de conclusão.";
      if (!st.Atividades.length) return "Cadastre ao menos uma atividade.";
      const mz = matrizDe(st.Cliente);
      const uni = Calc().ehModeloUnimed(BI.dados.cliente || [], st.Cliente);
      for (const at of st.Atividades) {
        if (!String(at.nome || "").trim()) return "Há atividade sem nome.";
        for (const fa of at.fatores) {
          fa.modoUnimed = false;
          const nome = fa.fator === "__outro" ? fa.outro : fa.fator;
          if (!nome) return `Atividade “${at.nome}”: escolha o fator de risco.`;
          if (!fa.consequencia) return `Atividade “${at.nome}”, fator “${nome}”: informe as consequências.`;
          if (!segArr(fa).length) return `Atividade “${at.nome}”, fator “${nome}”: informe ao menos um segmento acometido.`;
          const r = avaliarFator(fa, mz); if (!r.graduacao && !fa.semGraduacaoImportada) return `Atividade “${at.nome}”, fator “${nome}”: ${r.pendente}.`;
          const ed = editores.get(fa.uid); const e = ed && ed.validar(); if (e) return `Atividade “${at.nome}”, fator “${nome}”: ${e}`;
        }
      }
      return null;
    }

    async function copiarFotosDuplicadas() {
      const emp = (BI.dados.cliente || []).find((c) => c.Cliente === st.Cliente); const empresaId = emp ? (emp.id || emp._id) : null; if (!empresaId) return;
      const listas = [st["Foto Geral"]].concat(st.Atividades.map((at) => at.fotos || []));
      for (const lista of listas) for (const f of lista) {
        if (!f || !f.copiada) continue;
        try {
          const r0 = await fetch(BI.DB.urlArquivo(f.chave), { credentials: "same-origin" }); if (!r0.ok) throw new Error("HTTP " + r0.status);
          const b = await r0.blob(); const arq = new File([b], f.nomeArquivo || "foto.jpg", { type: b.type || "image/jpeg" });
          const r = await BI.DB.enviarArquivo("aet", empresaId, arq); f.chave = r.chave; delete f.copiada;
        } catch (e) { throw new Error(`não foi possível copiar a foto “${f.nomeArquivo || f.chave}”: ${e && e.message ? e.message : e}`); }
      }
    }

    async function salvar(rascunho) {
      const erro = validar(rascunho); if (erro) { msg.hidden = false; msg.className = "aet-msg erro"; msg.textContent = erro; msg.scrollIntoView({ block: "nearest" }); return; }
      // V 2.12 (Alexandre): vínculo com o KPI agora é por linha do KPI (cliente+unidade), então
      // não se pergunta mais o cliente do KPI ao finalizar a AET — a contagem é automática.
      bSalvar.disabled = true; bRascunho.disabled = true; msg.hidden = false; msg.className = "aet-msg"; msg.textContent = rascunho ? "Salvando o rascunho…" : "Salvando a AET…";
      try {
        // V 1.38: unidade/setor/posto/cargo novos entram no Cadastro Empresa
        if (BI.garantirHierarquia) await BI.garantirHierarquia({ Cliente: st.Cliente, Unidade: st.Unidade, Setor: st.Setor, "Posto Trabalho": st["Posto Trabalho"], Cargo: st.Cargo });
        const novo = !idAET; const id = idAET || (g.crypto && g.crypto.randomUUID ? g.crypto.randomUUID() : "aet" + uid());
        // V 1.38: AET duplicada - as fotos sao copiadas para a empresa da nova AET (arquivos proprios)
        await copiarFotosDuplicadas();
        if (!st["Nr AET"]) { const nrs = aetsNativas().filter((a) => a.Cliente === st.Cliente).map((a) => Number(a["Nr AET"]) || 0); st["Nr AET"] = (nrs.length ? Math.max(...nrs) : 0) + 1; }
        const emp = (BI.dados.cliente || []).find((c) => c.Cliente === st.Cliente);
        // V 1.93 (Alexandre): lista completa de cargos (principal + adicionais) salva em "Cargos".
        st.Cargos = Array.from(new Set([st.Cargo].concat(Array.isArray(st._cargosExtras) ? st._cargosExtras : []))).filter(Boolean);
        const doc = {}; Object.keys(st).forEach((k) => { if (k[0] !== "_" && k !== "id") doc[k] = st[k]; });
        doc.EmpresaId = emp ? (emp.id || emp._id) : doc.EmpresaId; doc["Tipo Registro"] = "AET";
        const mz = matrizDe(st.Cliente);
        doc.Atividades = st.Atividades.map((at) => Object.assign({}, at, { fatores: at.fatores.map((fa) => { const o = Object.assign({}, fa); delete o._av; delete o._acoesCopia; return o; }) }));
        doc["Ultima Atualizacao Em"] = new Date().toISOString();
        // V 2.59 (Alexandre): rascunho fica "Em elaboração"; ao finalizar (Salvar AET), promove de volta.
        if (rascunho) { doc["Status Avaliacao"] = "Em elaboração"; st["Status Avaliacao"] = "Em elaboração"; }
        else if (doc["Status Avaliacao"] === "Em elaboração") { doc["Status Avaliacao"] = "A validar"; st["Status Avaliacao"] = "A validar"; }
        await BI.DB.salvar("aet", id, doc, novo);
        // Inventario de riscos. V 2.59: no rascunho, os fatores ainda SEM NOME são pulados (não viram
        // lixo no Inventário); os já nomeados entram normalmente (mesmo incompletos — caem nas
        // notificações do ergonomista) para que as ações e a graduação fiquem salvas e voltem ao reabrir.
        const existentes = (BI.dados.fatorRisco || []).filter((f) => f["AET Id"] === id); const vistos = new Set();
        const uniSalvar = Calc().ehModeloUnimed(BI.dados.cliente || [], st.Cliente);
        for (const at of st.Atividades) {
          for (const fa of at.fatores) {
            fa.modoUnimed = false;
            const nome = fa.fator === "__outro" ? fa.outro : fa.fator;
            if (rascunho && !String(nome || "").trim()) continue; // rascunho: pula fator ainda sem nome
            const r = avaliarFator(fa, mz); const sig = assinaturaFator(fa);
            // V 1.84 (Alexandre): um fator pode acometer vários segmentos. Gera um
            // registro no Inventário por segmento. O 1º mantém o id padrão (laudo e
            // Plano de Ação ligam a ele); os demais recebem sufixo "-s<i>".
            const segList = segArr(fa); const segs = segList.length ? segList : [null];
            for (let si = 0; si < segs.length; si++) {
              const rid = si === 0 ? idFatorRow(id, fa) : idFatorRow(id, fa) + "-s" + si; vistos.add(rid);
              const ex = existentes.find((f) => f._id === rid);
              const base = { Cliente: st.Cliente, EmpresaId: doc.EmpresaId, Unidade: st.Unidade, Setor: st.Setor, "Posto Trabalho": st["Posto Trabalho"], Cargo: st.Cargo, Cargos: st.Cargos, Atividade: at.nome, Origem: "AET", "AET Id": id, "AET Fator": fa.uid,
                "Atualizar Informacoes": fa.semGraduacaoImportada && !r.graduacao ? "Sim" : null,
                Grupo: fa.grupo || ((Calc().GRUPOS_FATOR_RISCO || []).find((g0) => (Calc().fatoresDoGrupo(g0) || []).includes(fa.fator))) || "Outros", Fator: nome, "Existe Fator Risco": "Sim", Consequencia: fa.consequencia, "Circunstancia Geradora": fa.fonte || at.nome, "Segmento Corporal": segs[si],
                Demanda: fa.demanda || null,
                "Metodologia AET": ((fa.ferramentas || []).map((it) => (F().porId(it.id) || {}).sigla).filter(Boolean).join(", ") || "Matriz de risco"), Matriz: mz, "Dt Identificacao": st["Data Analise"], "Assinatura AET": sig };
              let dados;
              if (ex) {
                dados = {}; Object.keys(ex).forEach((k) => { if (k[0] !== "_" && k !== "id") dados[k] = ex[k]; }); Object.assign(dados, base);
                if (ex["Assinatura AET"] !== sig) { // entradas mudaram: a AET recalcula o risco (e registra no historico)
                  if (ex["Graduacao Risco"] && (ex["Graduacao Risco"] !== r.graduacao || ex["Risco Eliminado"] === "Sim")) dados["Historico Risco"] = (ex["Historico Risco"] || []).concat([{ data: hojeISO(), de: ex["Risco Eliminado"] === "Sim" ? "Eliminado" : ex["Graduacao Risco"], para: r.graduacao, probabilidade: r.probabilidade, severidade: r.criticidade, motivo: "Reavaliação na AET" }]);
                  Object.assign(dados, { Criticidade: r.criticidade, Probabilidade: r.probabilidade, "Graduacao Risco": r.graduacao, "Pontuacao Risco": r.pontuacao, "Risco Eliminado": null, "Eliminado Em": null });
                }
              } else {
                dados = Object.assign({}, base, { Criticidade: r.criticidade, Probabilidade: r.probabilidade, "Graduacao Risco": r.graduacao, "Graduacao Inicial": r.graduacao, "Pontuacao Risco": r.pontuacao, Status: "Em andamento" });
              }
              await BI.DB.salvar("fatorRisco", rid, dados, !ex);
              if (si === 0) { const ed = editores.get(fa.uid); if (ed) await ed.salvar(rid); }
            }
          }
        }
        for (const f of existentes) {
          if (vistos.has(f._id)) continue;
          for (const ac of (BI.dados.planoAcao || []).filter((p) => p["Fator Risco Id"] === f._id)) { if (acaoIntocada(ac)) await BI.DB.excluir("planoAcao", ac._id); }
          await BI.DB.excluir("fatorRisco", f._id);
        }
        sujo = false;
        if (BI.Tempo) BI.Tempo.salvar("aet:editor", { RefId: id, RefNome: [st.Setor, st["Posto Trabalho"], st.Cargo].filter(Boolean).join(" › "), Acao: novo ? "criar" : "editar", Cliente: st.Cliente, Unidade: st.Unidade, Setor: st.Setor, "Posto Trabalho": st["Posto Trabalho"], Cargo: st.Cargo, EmpresaId: doc.EmpresaId });
        if (BI.recarregar) await BI.recarregar();
        fundo.remove(); document.body.classList.remove("aet-aberta"); renderPainel();
        if (BI.avisar) BI.avisar(rascunho ? "Rascunho salvo. Continue depois em AET › AETs (status “Em elaboração”)." : "AET salva. Riscos no Inventário e ações no Plano de Ação (origem AET).");
      } catch (e) {
        console.error("AET", e); msg.className = "aet-msg erro"; msg.textContent = "Não foi possível salvar: " + (e && e.message ? e.message : e);
      } finally { bSalvar.disabled = false; bRascunho.disabled = false; }
    }
    bSalvar.addEventListener("click", () => salvar(false));
    bRascunho.addEventListener("click", () => salvar(true));
    desenhar();
  }

  function sugerirDiagnostico(st, mz) {
    const C = Calc(); const linhas = [];
    const porAt = st.Atividades.map((at) => { const gs = at.fatores.map((fa) => avaliarFator(fa, mz).graduacao).filter(Boolean).sort((a, b) => C.ordemNivel(b) - C.ordemNivel(a)); return { at, g: gs[0] || "", fat: at.fatores.filter((fa) => avaliarFator(fa, mz).graduacao === gs[0]).map((fa) => (fa.fator === "__outro" ? fa.outro : fa.fator).toLowerCase()) }; });
    const maior = porAt.map((x) => x.g).filter(Boolean).sort((a, b) => C.ordemNivel(b) - C.ordemNivel(a))[0];
    if (!maior) return "";
    const crit = porAt.filter((x) => x.g && C.ordemNivel(x.g) === C.ordemNivel(maior));
    linhas.push(`A função de ${st.Cargo || "—"} (${st["Posto Trabalho"] || "—"}) apresenta risco ergonômico ${maior.toLowerCase()}, principalmente ${crit.length === 1 ? "na atividade" : "nas atividades"} ${crit.map((x) => `“${x.at.nome}”`).join(", ")}, devido a ${Array.from(new Set(crit.flatMap((x) => x.fat))).join(", ") || "fatores de risco identificados"}.`);
    const outras = porAt.filter((x) => x.g && C.ordemNivel(x.g) < C.ordemNivel(maior));
    if (outras.length) linhas.push(`Nas demais atividades, o risco é ${Array.from(new Set(outras.map((x) => x.g.toLowerCase()))).join(" ou ")}.`);
    return linhas.join(" ");
  }

  // ------------------------------------------------------------------ Gerar AET a partir da AEP
  // Pedido do Alexandre (V 1.40): na aba Avaliacoes, um botao gera uma AET a
  // partir da AEP do posto. O ergonomista escolhe quais fatores do Inventario
  // (Origem AEP) vao para a AET; a AEP NAO e alterada - cria-se uma AET nova
  // (rascunho) com a identificacao do posto e uma atividade com os fatores
  // mapeados (consequencia, segmento, fonte, severidade, probabilidade e grau
  // da AEP). O que faltar (atividade, fotos, ferramentas) e completado no editor.
  function fatoresAEPdoPosto(aep) {
    const C = Calc();
    return (BI.dados.fatorRisco || []).filter((f) =>
      C.origemDe(f) === "AEP" &&
      f.Cliente === aep.Cliente && f.Unidade === aep.Unidade && f.Setor === aep.Setor &&
      f.Cargo === aep.Cargo && f["Posto Trabalho"] === aep["Posto Trabalho"] &&
      f["Existe Fator Risco"] === "Sim" && C.riscoAtivo(f));
  }
  function mapearFatorAEP(fr, mz) {
    const C = Calc();
    const grupos = C.GRUPOS_FATOR_RISCO || [];
    const todos = [].concat(...grupos.map((g0) => C.fatoresDoGrupo(g0) || []));
    const esc = C.escalaDaMatriz(mz) || [];
    const idxExp = fr.Probabilidade != null && fr.Probabilidade !== "" ? esc.indexOf(fr.Probabilidade) : -1;
    const conhecido = todos.includes(fr.Fator);
    return {
      uid: uid(),
      // V 1.41: fator desconhecido vai para o grupo "Outros" (abre o campo de texto no editor agrupado).
      grupo: conhecido ? (grupos.find((g0) => (C.fatoresDoGrupo(g0) || []).includes(fr.Fator)) || fr.Grupo || "Outros") : "Outros",
      fator: conhecido ? fr.Fator : "__outro",
      outro: conhecido ? "" : (fr.Fator || ""),
      consequencia: fr.Consequencia || "",
      segmento: fr["Segmento Corporal"] ? [fr["Segmento Corporal"]] : [],
      fonte: fr["Circunstancia Geradora"] || "",
      ferramentas: [],
      exposicao: idxExp >= 0 ? String(idxExp) : "",
      severidade: fr.Criticidade || "",
      grauImportado: fr["Graduacao Risco"] || "",
    };
  }
  function gerarDaAEP(aep) {
    if (!podeEditar()) { if (BI.avisar) BI.avisar("Sem permissão para criar AET."); return; }
    const C = Calc();
    const fatores = fatoresAEPdoPosto(aep);
    if (!fatores.length) { window.alert("Esta AEP não tem fatores de risco registrados no Inventário (Origem AEP) para gerar a AET. Preencha o Inventário de Riscos deste posto primeiro."); return; }
    const mz = matrizDe(aep.Cliente);
    const posto = [aep.Setor, aep["Posto Trabalho"], aep.Cargo].filter(Boolean).join(" › ") || "posto não definido";

    const fundo = h("div", "reav-fundo"); const caixa = h("div", "reav-caixa"); caixa.setAttribute("role", "dialog"); caixa.setAttribute("aria-label", "Gerar AET a partir da AEP"); fundo.appendChild(caixa);
    caixa.appendChild(h("div", "reav-titulo", "Gerar AET a partir da AEP"));
    caixa.appendChild(h("p", "reav-texto", `Selecione os fatores de risco do Inventário (AEP) de ${posto} que devem ir para a nova AET. A AEP continua como está; os fatores serão copiados para a AET para você aplicar as ferramentas e descrever a atividade.`));
    const lista = h("div", "aet-gerar-lista");
    const marcados = new Set(fatores.map((f) => f._id || f.id));
    fatores.forEach((fr) => {
      const id = fr._id || fr.id;
      const lab = h("label", "aet-gerar-item");
      const cb = h("input"); cb.type = "checkbox"; cb.checked = true;
      cb.addEventListener("change", () => { if (cb.checked) marcados.add(id); else marcados.delete(id); atualizar(); });
      lab.appendChild(cb);
      const info = h("div", "aet-gerar-info");
      info.appendChild(h("strong", null, fr.Fator || "(fator)"));
      const meta = [fr["Segmento Corporal"] ? "Segmento: " + fr["Segmento Corporal"] : "", fr["Graduacao Risco"] ? "Risco: " + fr["Graduacao Risco"] : ""].filter(Boolean).join(" · ");
      if (meta) info.appendChild(h("span", "aet-gerar-meta", meta));
      lab.appendChild(info);
      lista.appendChild(lab);
    });
    caixa.appendChild(lista);

    const acoes = h("div", "reav-acoes");
    const bCancelar = h("button", "btn-cad-secundario", "Cancelar"); bCancelar.type = "button";
    const bGerar = h("button", "btn-cad-primario", "Gerar AET"); bGerar.type = "button";
    const atualizar = () => { bGerar.disabled = marcados.size === 0; bGerar.textContent = marcados.size ? `Gerar AET (${marcados.size} fator${marcados.size > 1 ? "es" : ""})` : "Gerar AET"; };
    acoes.appendChild(bCancelar); acoes.appendChild(bGerar); caixa.appendChild(acoes);
    atualizar();
    const fechar = () => fundo.remove();
    bCancelar.addEventListener("click", fechar);
    fundo.addEventListener("click", (ev) => { if (ev.target === fundo) fechar(); });
    bGerar.addEventListener("click", () => {
      const escolhidos = fatores.filter((f) => marcados.has(f._id || f.id));
      if (!escolhidos.length) return;
      const atividade = Object.assign(novaAtividade(1), { descricao: "", fatores: escolhidos.map((fr) => mapearFatorAEP(fr, mz)) });
      const rascunho = {
        "Tipo Registro": "AET",
        Cliente: aep.Cliente, Unidade: aep.Unidade, Setor: aep.Setor,
        "Posto Trabalho": aep["Posto Trabalho"], Cargo: aep.Cargo,
        "Data Analise": hojeISO(),
        "Gerada De AEP": aep._id || aep.id || "",
        Atividades: [atividade],
      };
      fechar();
      abrirEditor(null, rascunho, { daAEP: true });
    });
    document.body.appendChild(fundo);
  }

  BI.AET = { renderPainel, abrirEditor, avaliarFator, gerarDaAEP, EXPOSICAO, exposicaoDe, aetsNativas, matrizDe, nivelNaMatriz, comExposicao, nivelDaFerramenta, DEMANDAS, ORGANIZACAO, AMBIENTE, dataBR };
})(window);
