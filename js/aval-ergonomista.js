/* ==========================================================================
   S.I.G.E - ElevaLife
   V 1.94 (Alexandre): Avaliação de Desempenho dos Ergonomistas.
   Sub-aba de Coordenação. Catálogo baseado no "Checklist de Avaliação do
   Ergonomista v1.2" (Bloco A = entregas técnicas 70%, Bloco B = DNA 2.0 30%).
   O Administrador (coordenador) avalia; o ergonomista avaliado vê a própria
   avaliação (somente leitura). Coleção global "avaliacaoErgonomista".
   ========================================================================== */
(function (global) {
  "use strict";
  const BI = (global.BI = global.BI || {});
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // ----------------------------------------------------------------- catálogo
  const VERSAO_CATALOGO = "v1.2";
  // Escala ancorada: o avaliador escolhe o nível, o sistema converte em pontos.
  const ESCALA = [
    { nivel: "Referência", pontos: 100, ancora: "Entrega modelo, sem retrabalho, agrega além do escopo contratado." },
    { nivel: "Acima", pontos: 85, ancora: "Entrega autônoma e completa, sem necessidade de correção." },
    { nivel: "Esperado", pontos: 70, ancora: "Cumpre o padrão técnico da função, com ajustes pontuais." },
    { nivel: "Em desenvolvimento", pontos: 45, ancora: "Precisa de revisão ou suporte recorrente para concluir." },
    { nivel: "Insuficiente", pontos: 20, ancora: "Retrabalho, atraso ou falha metodológica relevante." },
    { nivel: "N/A", pontos: null, ancora: "Não houve atividade deste tipo no período avaliado." },
  ];
  const pontosDoNivel = (nivel) => { const e = ESCALA.find((x) => x.nivel === nivel); return e ? e.pontos : null; };
  const CICLOS = ["Baseline — Out/2026", "2ª aplicação — Jan/2027", "Trimestral", "Semestral", "Anual", "Avulsa"];
  const COBERTURA_MIN = 0.5; // eixo com < 50% dos itens avaliados é descartado
  const BLOCOS = {
    A: { nome: "Entregas técnicas", peso: 0.70 },
    B: { nome: "DNA 2.0 — competências comportamentais", peso: 0.30 },
  };
  // Eixos e itens (um "num" sequencial por item, usado como chave das respostas).
  const EIXOS = [
    { cod: "A1", bloco: "A", nome: "Análises ergonômicas", peso: 0.22, itens: [
      [1, "Aderência metodológica (NR-17, AET/AEP, ferramentas de avaliação de risco)"],
      [2, "Qualidade técnica do diagnóstico e consistência das recomendações"],
      [3, "Cumprimento do prazo de entrega da análise"] ] },
    { cod: "A2", bloco: "A", nome: "Validação das análises ergonômicas", peso: 0.14, itens: [
      [4, "Realiza revisão crítica da análise antes de validar com o gestor"],
      [5, "Realiza a validação da análise ergonômica com o gestor"],
      [6, "Revisa a análise após a validação"],
      [7, "Valida novamente com o gestor"] ] },
    { cod: "A3", bloco: "A", nome: "Comitê de ergonomia", peso: 0.13, itens: [
      [8, "Preparação e qualidade do material apresentado"],
      [9, "Condução / participação técnica e clareza na comunicação"],
      [10, "Ata, encaminhamentos e follow-up das deliberações"] ] },
    { cod: "A4", bloco: "A", nome: "Gestão do plano de ação", peso: 0.18, itens: [
      [11, "Atualização e rastreabilidade do plano de ação"],
      [12, "Cobrança ativa e articulação com as áreas do cliente"],
      [13, "Taxa de conclusão das ações dentro do prazo"] ] },
    { cod: "A5", bloco: "A", nome: "Gestão de restritos", peso: 0.13, itens: [
      [14, "Acompanhamento individual dos casos e atualização dos registros"],
      [15, "Interface com SESMT, RH e serviço médico"],
      [16, "Reavaliações e retorno ao trabalho dentro do prazo"] ] },
    { cod: "A6", bloco: "A", nome: "Demandas específicas do cliente", peso: 0.10, itens: [
      [17, "Prazo de atendimento das demandas"],
      [18, "Aderência ao escopo contratado"],
      [19, "Comunicação e relacionamento com o cliente"] ] },
    { cod: "A7", bloco: "A", nome: "Indicadores e rotina de gestão", peso: 0.10, itens: [
      [20, "Preenchimento dos indicadores"],
      [21, "Participação na reunião semanal com o coordenador"],
      [22, "Apresentação / envio dos indicadores para o cliente"] ] },
    { cod: "B1", bloco: "B", nome: "01 Resultado é compromisso", peso: 0.35, itens: [
      [23, "Comunica desvios e riscos cedo, sem esperar o problema estourar no cliente"],
      [24, "Assume responsabilidade pelo resultado final, mesmo quando parte depende de outras áreas ou do cliente"],
      [25, "Entrega com padrão completo — não dá a demanda por encerrada enquanto o impacto esperado não é atingido"] ] },
    { cod: "B2", bloco: "B", nome: "02 Evoluir é obrigatório", peso: 0.20, itens: [
      [26, "Busca feedback ativamente e age sobre os pontos levantados, com mudança observável"],
      [27, "Trata erro como dado — analisa, extrai aprendizado e registra para não repetir"],
      [28, "Estuda e se atualiza tecnicamente por conta própria e compartilha aprendizados com o time"] ] },
    { cod: "B3", bloco: "B", nome: "03 Respeito é inegociável", peso: 0.20, itens: [
      [29, "Nomeia problemas de clima e comportamento diretamente com quem está envolvido, sem triangular"],
      [30, "Mantém o mesmo padrão de trato independente de hierarquia, pressão ou cliente em jogo"],
      [31, "Discorda com argumento, reconhece contribuição alheia e age com integridade sem depender de plateia"] ] },
    { cod: "B4", bloco: "B", nome: "04 Ritmo é estratégia", peso: 0.15, itens: [
      [32, "Planeja a semana e protege o foco — não opera em urgência permanente por falta de organização"],
      [33, "Comunica sobrecarga antes de quebrar, renegociando prazo em vez de entregar com falha"] ] },
    { cod: "B5", bloco: "B", nome: "05 Processos inteligentes, impacto real", peso: 0.10, itens: [
      [34, "Propõe melhoria chegando com solução ou hipótese, não apenas com o problema"],
      [35, "Documenta o que funciona — o conhecimento fica no processo, não na cabeça de uma pessoa"] ] },
  ];
  const TOTAL_ITENS = EIXOS.reduce((s, e) => s + e.itens.length, 0);
  const EIXO_RESPEITO = "B3";

  // ----------------------------------------------------------------- cálculo
  // itens: { "<num>": { nivel, evidencia } }. Regras do checklist v1.2:
  //  - N/A sai do cálculo; eixo com cobertura < 50% é descartado e seu peso
  //    é redistribuído entre os eixos válidos do MESMO bloco;
  //  - nota do bloco = média ponderada dos eixos válidos; nota final = A*0.7 + B*0.3
  //    (se um bloco ficar sem eixo válido, seu peso vai para o outro bloco).
  function calcular(respostas) {
    respostas = respostas || {};
    const eixos = EIXOS.map((e) => {
      const avaliados = e.itens.filter(([n]) => { const r = respostas[n]; return r && r.nivel && r.nivel !== "N/A" && pontosDoNivel(r.nivel) != null; });
      const cobertura = e.itens.length ? avaliados.length / e.itens.length : 0;
      const media = avaliados.length ? avaliados.reduce((s, [n]) => s + pontosDoNivel(respostas[n].nivel), 0) / avaliados.length : null;
      const valido = cobertura >= COBERTURA_MIN && media != null;
      return { cod: e.cod, bloco: e.bloco, nome: e.nome, peso: e.peso, nItens: e.itens.length, nAvaliados: avaliados.length, cobertura, media, valido };
    });
    const notaBloco = {};
    ["A", "B"].forEach((bl) => {
      const vs = eixos.filter((x) => x.bloco === bl && x.valido);
      const somaPeso = vs.reduce((s, x) => s + x.peso, 0);
      notaBloco[bl] = { valido: vs.length > 0, nota: somaPeso ? vs.reduce((s, x) => s + x.media * (x.peso / somaPeso), 0) : null, nEixosValidos: vs.length };
    });
    // nota final: pondera os blocos com conteúdo válido, renormalizando os pesos
    let somaPesoBloco = 0, acc = 0;
    ["A", "B"].forEach((bl) => { if (notaBloco[bl].valido) { somaPesoBloco += BLOCOS[bl].peso; acc += notaBloco[bl].nota * BLOCOS[bl].peso; } });
    const notaFinal = somaPesoBloco ? acc / somaPesoBloco : null;
    const nAvaliados = eixos.reduce((s, x) => s + x.nAvaliados, 0);
    const respeito = eixos.find((x) => x.cod === EIXO_RESPEITO);
    const travaRespeito = respeito && respeito.valido && respeito.media != null && respeito.media < 60;
    const dimsAbaixo60 = eixos.filter((x) => x.valido && x.media != null && x.media < 60).map((x) => x.cod);
    return { eixos, notaBloco, notaFinal, nAvaliados, totalItens: TOTAL_ITENS, cobertura: TOTAL_ITENS ? nAvaliados / TOTAL_ITENS : 0, travaRespeito, dimsAbaixo60 };
  }

  const num1 = (v) => (v == null ? "—" : (Math.round(v * 10) / 10).toLocaleString("pt-BR"));
  const pct0 = (v) => (v == null ? "—" : Math.round(v * 100) + "%");
  // cor por faixa de nota (0-100): <60 vermelho, 60-69 laranja, 70-84 amarelo-esverdeado, 85+ verde
  function corNota(v) { if (v == null) return "#8a7a78"; if (v < 60) return "#C62828"; if (v < 70) return "#E8731A"; if (v < 85) return "#2E7D5B"; return "#1E6B44"; }

  BI.AvalErgo = { VERSAO_CATALOGO, ESCALA, pontosDoNivel, CICLOS, EIXOS, BLOCOS, TOTAL_ITENS, calcular, corNota, num1, pct0,
    // render é instalado por aval-ergonomista-ui (abaixo, mesmo arquivo)
    render: null };

  // ------------------------------------------------------------------ UI
  const Calc = () => BI.Calc;
  const ehAdmin = () => { const i = BI.DB && BI.DB.estado && BI.DB.estado.identidade; return !!(i && i.papel === "Administrador"); };
  const meuEmail = () => { const i = BI.DB && BI.DB.estado && BI.DB.estado.identidade; return String((i && i.email) || "").toLowerCase(); };

  function avaliacoes() { return (BI.dados && BI.dados.avaliacaoErgonomista) || []; }
  // pessoas avaliáveis: ergonomistas cadastrados (têm e-mail) + usuários Consultor carregados
  function pessoasAvaliaveis(usuarios) {
    const mapa = new Map();
    (BI.dados.ergonomista || []).forEach((e) => { const em = String(e.Email || "").toLowerCase(); if (em) mapa.set(em, { nome: e.Nome || e.Email, email: e.Email }); });
    (usuarios || []).forEach((u) => { if (u.Papel === "Consultor" || u.Papel === "Administrador") { const em = String(u.Email || "").toLowerCase(); if (em && !mapa.has(em)) mapa.set(em, { nome: u.Email, email: u.Email }); } });
    return Array.from(mapa.values()).sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR"));
  }

  let estado = { modo: "lista", editando: null, usuarios: null };

  function render(area) {
    area.innerHTML = "";
    if (estado.modo === "editor") { renderEditor(area); return; }
    renderLista(area);
  }

  function renderLista(area) {
    const admin = ehAdmin();
    const box = h("div", "cartao col-12");
    const cab = h("div", "cadastro-cabecalho");
    cab.appendChild(h("div", "cartao-titulo", admin ? "Avaliação de Ergonomistas" : "Minha avaliação de desempenho"));
    if (admin) { const b = h("button", "btn-novo-registro", "+ Nova avaliação"); b.type = "button"; b.addEventListener("click", () => { estado.editando = null; abrir(area); }); cab.appendChild(b); }
    box.appendChild(cab);
    box.appendChild(h("p", "aet-nota", admin
      ? "Avalie o desempenho de cada ergonomista pelo checklist v1.2 (Bloco A — entregas técnicas 70% · Bloco B — DNA 2.0 30%). O ergonomista vê a própria avaliação ao acessar com o usuário dele."
      : "Estas são as suas avaliações de desempenho, preenchidas pela coordenação. Somente leitura."));
    const lista = admin ? avaliacoes() : avaliacoes().filter((a) => String(a.EmailErgonomista || "").toLowerCase() === meuEmail());
    if (!lista.length) { box.appendChild(h("div", "coord-vazio", admin ? "Nenhuma avaliação cadastrada. Clique em “+ Nova avaliação”." : "Você ainda não tem avaliações registradas.")); area.appendChild(box); return; }
    const wrap = h("div", "tabela-scroll"); const tb = h("table", "tabela-dados");
    const trh = h("tr"); ["Ergonomista", "Ciclo", "Data", "Nota final", "Avaliador", ""].forEach((c) => trh.appendChild(h("th", null, c)));
    const thead = h("thead"); thead.appendChild(trh); tb.appendChild(thead);
    const tbody = h("tbody");
    lista.slice().sort((a, b) => String(b["Data Avaliacao"] || "").localeCompare(String(a["Data Avaliacao"] || ""))).forEach((a) => {
      const tr = h("tr");
      const r = calcular(a.Itens || {});
      [a.Ergonomista || a.EmailErgonomista || "-", a.Ciclo || "-", dataBR(a["Data Avaliacao"]) || "-"].forEach((x) => tr.appendChild(h("td", null, x)));
      const tdN = h("td");
      if (a.NaoAvaliado) { const pil = h("span", "plano-pilula", "Não avaliado"); pil.style.background = "#8a7a78"; pil.style.color = "#fff"; if (a["Motivo Nao Avaliado"]) pil.title = a["Motivo Nao Avaliado"]; tdN.appendChild(pil); }
      else { const pil = h("span", "plano-pilula", r.notaFinal == null ? "—" : num1(r.notaFinal)); pil.style.background = corNota(r.notaFinal); pil.style.color = "#fff"; tdN.appendChild(pil); }
      tr.appendChild(tdN);
      tr.appendChild(h("td", null, a.Avaliador || "-"));
      const tdA = h("td", "aet-acoes-linha");
      const bAbrir = h("button", "btn-cad-secundario", admin ? "Abrir" : "Ver"); bAbrir.type = "button"; bAbrir.addEventListener("click", () => { estado.modo = "editor"; estado.editando = a._id || a.id; abrir(area); }); tdA.appendChild(bAbrir);
      if (admin) { const bX = h("button", "btn-excluir", "Excluir"); bX.type = "button"; bX.addEventListener("click", () => excluir(a, area)); tdA.appendChild(bX); }
      tr.appendChild(tdA); tbody.appendChild(tr);
    });
    tb.appendChild(tbody); wrap.appendChild(tb); box.appendChild(wrap); area.appendChild(box);
  }

  async function excluir(a, area) {
    if (!window.confirm(`Excluir a avaliação de ${a.Ergonomista || a.EmailErgonomista || ""} (${a.Ciclo || ""})?`)) return;
    try { await BI.DB.excluir("avaliacaoErgonomista", a._id || a.id); estado.modo = "lista"; estado.editando = null; await BI.DB.recarregar(["avaliacaoErgonomista"]); if (BI.Coordenacao && BI.Coordenacao.render) BI.Coordenacao.render(); else render(area); }
    catch (e) { window.alert("Não foi possível excluir: " + (e && e.message ? e.message : e)); }
  }

  function dataBR(iso) { try { return BI.Datas && BI.Datas.formatarData ? BI.Datas.formatarData(iso) : (iso ? String(iso).split("-").reverse().join("/") : ""); } catch (e) { return iso || ""; } }
  function hojeISO() { return new Date().toISOString().slice(0, 10); }

  // garante a lista de usuários (para montar as pessoas avaliáveis) - só Administrador
  async function garantirUsuarios() {
    if (estado.usuarios || !ehAdmin()) return;
    try { const r = await fetch("/api/usuarios", { credentials: "same-origin" }); estado.usuarios = r.ok ? await r.json() : []; }
    catch (e) { estado.usuarios = []; }
  }

  async function abrir(area) {
    await garantirUsuarios();
    estado.modo = "editor";
    render(area);
  }

  function renderEditor(area) {
    const admin = ehAdmin();
    const existente = estado.editando ? avaliacoes().find((a) => (a._id || a.id) === estado.editando) : null;
    // modelo de trabalho (cópia)
    const st = existente ? JSON.parse(JSON.stringify(existente)) : { Ciclo: BI.AvalErgo.CICLOS[0], "Data Avaliacao": hojeISO(), Versao: VERSAO_CATALOGO, Itens: {} };
    st.Itens = st.Itens || {};
    st.NaoAvaliado = !!st.NaoAvaliado; // V 2.96: dispensa de avaliação no ciclo
    const secoesEixos = []; // seções de eixos, p/ esconder quando "não avaliar"
    const podeEditar = admin;

    const box = h("div", "cartao col-12");
    const topo = h("div", "cadastro-cabecalho");
    topo.appendChild(h("div", "cartao-titulo", podeEditar ? (existente ? "Editar avaliação" : "Nova avaliação de ergonomista") : "Avaliação de desempenho"));
    const bVoltar = h("button", "btn-cad-secundario", "← Voltar"); bVoltar.type = "button"; bVoltar.addEventListener("click", () => { estado.modo = "lista"; estado.editando = null; render(area); });
    topo.appendChild(bVoltar);
    box.appendChild(topo);

    // ---- cabeçalho (ergonomista, ciclo, data, avaliador)
    const grade = h("div", "aet-grade");
    const pessoas = pessoasAvaliaveis(estado.usuarios);
    if (podeEditar) {
      const campoErg = h("label", "aet-campo aet-campo--largo"); campoErg.appendChild(h("span", "aet-rot", "Ergonomista avaliado *"));
      const sel = h("select"); const o0 = h("option", null, "Selecione o ergonomista…"); o0.value = ""; sel.appendChild(o0);
      pessoas.forEach((p) => { const o = h("option", null, p.nome + (p.email && p.nome !== p.email ? " (" + p.email + ")" : "")); o.value = p.email; sel.appendChild(o); });
      if (st.EmailErgonomista && !pessoas.some((p) => String(p.email).toLowerCase() === String(st.EmailErgonomista).toLowerCase())) { const o = h("option", null, (st.Ergonomista || st.EmailErgonomista)); o.value = st.EmailErgonomista; sel.appendChild(o); }
      sel.value = st.EmailErgonomista || "";
      sel.addEventListener("change", () => { st.EmailErgonomista = sel.value; const p = pessoas.find((x) => x.email === sel.value); st.Ergonomista = p ? p.nome : sel.value; });
      campoErg.appendChild(sel); grade.appendChild(campoErg);
      if (!pessoas.length) grade.appendChild(h("p", "aet-nota", "Cadastre os ergonomistas com e-mail em Cadastro Interno › Ergonomistas (ou crie o usuário deles) para poder avaliá-los."));
    } else {
      grade.appendChild(kvCampo("Ergonomista", st.Ergonomista || st.EmailErgonomista || "-"));
    }
    // ciclo
    const campoCiclo = h("label", "aet-campo"); campoCiclo.appendChild(h("span", "aet-rot", "Ciclo de avaliação *"));
    const selC = h("select"); BI.AvalErgo.CICLOS.forEach((c) => { const o = h("option", null, c); o.value = c; selC.appendChild(o); });
    if (st.Ciclo && !BI.AvalErgo.CICLOS.includes(st.Ciclo)) { const o = h("option", null, st.Ciclo); o.value = st.Ciclo; selC.appendChild(o); }
    selC.value = st.Ciclo || BI.AvalErgo.CICLOS[0]; selC.disabled = !podeEditar; selC.addEventListener("change", () => { st.Ciclo = selC.value; }); campoCiclo.appendChild(selC); grade.appendChild(campoCiclo);
    // data
    const campoData = h("label", "aet-campo"); campoData.appendChild(h("span", "aet-rot", "Data da avaliação *"));
    const inpD = h("input"); inpD.type = "date"; inpD.value = st["Data Avaliacao"] || hojeISO(); inpD.disabled = !podeEditar; inpD.addEventListener("input", () => { st["Data Avaliacao"] = inpD.value; }); campoData.appendChild(inpD); grade.appendChild(campoData);
    box.appendChild(grade);

    // ---- V 2.96 (Alexandre): "Não avaliar este ergonomista neste ciclo" (dispensa).
    // Registra a dispensa com justificativa, satisfaz o ciclo obrigatório (sai das
    // pendências/lembretes do coordenador) e NÃO gera nota.
    const blocoDisp = h("div"); blocoDisp.style.cssText = "margin:10px 0 2px;padding:10px 12px;border:1px dashed var(--linha,#e5d8d8);border-radius:10px";
    const lblChk = h("label"); lblChk.style.cssText = "display:flex;align-items:center;gap:8px;font-weight:600;cursor:" + (podeEditar ? "pointer" : "default");
    const chkDisp = h("input"); chkDisp.type = "checkbox"; chkDisp.checked = st.NaoAvaliado; chkDisp.disabled = !podeEditar;
    lblChk.appendChild(chkDisp); lblChk.appendChild(h("span", null, "Não avaliar este ergonomista neste ciclo"));
    blocoDisp.appendChild(lblChk);
    blocoDisp.appendChild(h("p", "aet-nota", "Marque quando o ergonomista não será avaliado no ciclo (ex.: admitido há pouco, afastamento/férias, sem atividade no período). O ciclo sai das pendências e dos lembretes do coordenador, sem gerar nota."));
    const campoJust = h("label", "aet-campo aet-campo--largo"); campoJust.appendChild(h("span", "aet-rot", "Motivo da não avaliação *"));
    const taJust = h("textarea"); taJust.rows = 2; taJust.value = st["Motivo Nao Avaliado"] || ""; taJust.disabled = !podeEditar; taJust.placeholder = "Explique por que o ergonomista não será avaliado neste ciclo";
    taJust.style.cssText = "width:100%;padding:6px 8px;border:1px solid var(--linha,#e5d8d8);border-radius:6px;font:inherit";
    taJust.addEventListener("input", () => { st["Motivo Nao Avaliado"] = taJust.value; });
    campoJust.appendChild(taJust); blocoDisp.appendChild(campoJust);
    box.appendChild(blocoDisp);

    // ---- painel de nota (atualiza ao preencher)
    const painel = h("div", "aval-erg-resumo"); painel.style.cssText = "margin:12px 0;padding:12px 14px;border:1px solid var(--linha,#e5d8d8);border-radius:10px;background:var(--fundo-suave,#f5efea)";
    box.appendChild(painel);

    // ---- escala (legenda)
    const legenda = h("p", "aet-nota", "Escala: " + ESCALA.filter((e) => e.pontos != null).map((e) => `${e.nivel} = ${e.pontos}`).join(" · ") + " · N/A (fora do cálculo). Item com nota ≤ 45 pede evidência escrita.");
    box.appendChild(legenda);

    // ---- itens por eixo
    const refsEvid = {};
    function atualizarPainel() {
      const r = calcular(st.Itens);
      painel.innerHTML = "";
      const linha = h("div"); linha.style.cssText = "display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center";
      const notaBox = h("div"); notaBox.style.cssText = "display:flex;align-items:baseline;gap:8px";
      const nn = h("strong", null, r.notaFinal == null ? "—" : num1(r.notaFinal)); nn.style.cssText = "font-size:30px;color:" + corNota(r.notaFinal);
      notaBox.appendChild(nn); notaBox.appendChild(h("span", "aet-rot", "Nota final (0–100)")); linha.appendChild(notaBox);
      const addKpi = (rot, val, cor) => { const d = h("div"); d.style.cssText = "display:flex;flex-direction:column"; const v = h("strong", null, val); if (cor) v.style.color = cor; d.appendChild(v); d.appendChild(h("span", "aet-rot", rot)); linha.appendChild(d); };
      addKpi("Bloco A (70%)", r.notaBloco.A.nota == null ? "—" : num1(r.notaBloco.A.nota), corNota(r.notaBloco.A.nota));
      addKpi("Bloco B (30%)", r.notaBloco.B.nota == null ? "—" : num1(r.notaBloco.B.nota), corNota(r.notaBloco.B.nota));
      addKpi("Cobertura", pct0(r.cobertura) + " (" + r.nAvaliados + "/" + r.totalItens + ")");
      painel.appendChild(linha);
      if (r.travaRespeito) painel.appendChild(avisoLinha("⛔ Respeito é inegociável abaixo de 60 — trava promoção (regra DNA 2.0).", "#C62828"));
      if (r.dimsAbaixo60.length) painel.appendChild(avisoLinha("⚠️ Dimensões abaixo de 60 (exigem plano de correção): " + r.dimsAbaixo60.join(", "), "#E8731A"));
    }
    function avisoLinha(txt, cor) { const d = h("div", null, txt); d.style.cssText = "margin-top:8px;font-weight:600;color:" + cor; return d; }

    EIXOS.forEach((e) => {
      const sec = h("div", "aval-erg-eixo"); sec.style.cssText = "margin-top:14px";
      const tit = h("div", "aet-subtitulo", `${e.cod} · ${e.nome}`);
      const pesoTag = h("span", "aet-rot", ` (peso ${Math.round(e.peso * 100)}% do Bloco ${e.bloco})`); pesoTag.style.fontWeight = "400"; tit.appendChild(pesoTag);
      sec.appendChild(tit);
      e.itens.forEach(([num, texto]) => {
        if (!st.Itens[num]) st.Itens[num] = { nivel: "", evidencia: "" };
        const linha = h("div", "aval-erg-item"); linha.style.cssText = "display:grid;grid-template-columns:1fr 210px;gap:8px 12px;align-items:start;padding:8px 0;border-bottom:1px solid var(--linha,#eee)";
        const esq = h("div");
        esq.appendChild(h("div", null, `${num}. ${texto}`));
        const ev = h("textarea"); ev.rows = 1; ev.placeholder = "Evidência / comentário"; ev.value = st.Itens[num].evidencia || ""; ev.disabled = !podeEditar;
        ev.style.cssText = "width:100%;margin-top:6px;padding:6px 8px;border:1px solid var(--linha,#e5d8d8);border-radius:6px;font:inherit;font-size:12.5px;resize:vertical";
        ev.addEventListener("input", () => { st.Itens[num].evidencia = ev.value; });
        esq.appendChild(ev); refsEvid[num] = ev;
        linha.appendChild(esq);
        const dir = h("div");
        const selN = h("select"); selN.style.cssText = "width:100%"; const on = h("option", null, "—"); on.value = ""; selN.appendChild(on);
        ESCALA.forEach((x) => { const o = h("option", null, x.nivel + (x.pontos != null ? " (" + x.pontos + ")" : "")); o.value = x.nivel; selN.appendChild(o); });
        selN.value = st.Itens[num].nivel || ""; selN.disabled = !podeEditar;
        const marcarEvid = () => { const p = pontosDoNivel(st.Itens[num].nivel); ev.style.borderColor = (p != null && p <= 45) ? "#C62828" : "var(--linha,#e5d8d8)"; };
        selN.addEventListener("change", () => { st.Itens[num].nivel = selN.value; marcarEvid(); atualizarPainel(); });
        dir.appendChild(selN); linha.appendChild(dir);
        marcarEvid();
        sec.appendChild(linha);
      });
      box.appendChild(sec); secoesEixos.push(sec);
    });

    // V 2.96: alterna a visibilidade conforme a dispensa ("não avaliar neste ciclo")
    function aplicarDispensa() {
      const on = !!st.NaoAvaliado;
      campoJust.style.display = on ? "" : "none";
      painel.style.display = on ? "none" : "";
      legenda.style.display = on ? "none" : "";
      secoesEixos.forEach((s) => { s.style.display = on ? "none" : ""; });
    }
    chkDisp.addEventListener("change", () => { st.NaoAvaliado = chkDisp.checked; aplicarDispensa(); });
    aplicarDispensa();

    // ---- salvar
    if (podeEditar) {
      const rodape = h("div"); rodape.style.cssText = "margin-top:16px;display:flex;gap:10px;align-items:center";
      const msg = h("span", "aet-nota"); msg.style.margin = "0";
      const bSalvar = h("button", "btn-cad-primario", existente ? "Salvar alterações" : "Salvar avaliação"); bSalvar.type = "button";
      bSalvar.addEventListener("click", async () => {
        if (!st.EmailErgonomista) { msg.textContent = "Escolha o ergonomista avaliado."; msg.style.color = "#C62828"; return; }
        if (st.NaoAvaliado) {
          // dispensa: exige justificativa, dispensa o checklist/evidências
          if (String(st["Motivo Nao Avaliado"] || "").trim().length < 5) { msg.textContent = "Informe o motivo da não avaliação (mínimo 5 caracteres)."; msg.style.color = "#C62828"; taJust.focus(); return; }
        } else {
          // exige evidência nos itens com nota ≤ 45
          const faltaEvid = EIXOS.flatMap((e) => e.itens).find(([num]) => { const it = st.Itens[num]; const p = it && pontosDoNivel(it.nivel); return p != null && p <= 45 && !String(it.evidencia || "").trim(); });
          if (faltaEvid) { msg.textContent = `O item ${faltaEvid[0]} tem nota ≤ 45 e precisa de evidência escrita.`; msg.style.color = "#C62828"; if (refsEvid[faltaEvid[0]]) refsEvid[faltaEvid[0]].focus(); return; }
        }
        bSalvar.disabled = true; msg.textContent = "Salvando…"; msg.style.color = "";
        try {
          const r = st.NaoAvaliado ? null : calcular(st.Itens);
          const ident = BI.DB.estado.identidade;
          const doc = {
            EmpresaId: "GLOBAL", EmailErgonomista: String(st.EmailErgonomista).toLowerCase(), Ergonomista: st.Ergonomista || st.EmailErgonomista,
            Ciclo: st.Ciclo, "Data Avaliacao": st["Data Avaliacao"], Versao: VERSAO_CATALOGO,
            Avaliador: (ident && (ident.nome || ident.email)) || "",
            NaoAvaliado: !!st.NaoAvaliado, "Motivo Nao Avaliado": st.NaoAvaliado ? String(st["Motivo Nao Avaliado"] || "").trim() : null,
            Itens: st.NaoAvaliado ? {} : st.Itens,
            "Nota Final": r ? r.notaFinal : null, "Nota Bloco A": r ? r.notaBloco.A.nota : null, "Nota Bloco B": r ? r.notaBloco.B.nota : null, Cobertura: r ? r.cobertura : null,
          };
          const id = existente ? (existente._id || existente.id) : null;
          await BI.DB.salvar("avaliacaoErgonomista", id, doc, !existente);
          // volta para a lista ANTES de recarregar: o recarregar dispara o
          // callback do banco (renderizarTudo → Coordenacao.render), que remonta
          // a área; com o modo já em "lista" ele reabre a lista, não o editor.
          estado.modo = "lista"; estado.editando = null;
          await BI.DB.recarregar(["avaliacaoErgonomista"]);
          if (BI.Coordenacao && BI.Coordenacao.render) BI.Coordenacao.render(); else render(area);
        } catch (e) { msg.textContent = "Erro ao salvar: " + (e && e.message ? e.message : e); msg.style.color = "#C62828"; bSalvar.disabled = false; }
      });
      rodape.appendChild(bSalvar); rodape.appendChild(msg); box.appendChild(rodape);
    }

    area.appendChild(box);
    atualizarPainel();
  }

  function kvCampo(rot, val) { const d = h("label", "aet-campo"); d.appendChild(h("span", "aet-rot", rot)); const s = h("div"); s.style.cssText = "padding:8px 10px;background:var(--fundo-suave,#f5efea);border-radius:8px;font-size:13.5px"; s.textContent = val; d.appendChild(s); return d; }

  // ------------------------------------------------------------------ Painel (dashboard)
  // V 1.98 (Alexandre): dashboard das avaliações de ergonomistas, dentro da Coordenação.
  // Resumo da avaliação mais recente de cada ergonomista + o catálogo do que é avaliado.
  function latestPorErgo(lista) {
    const mapa = new Map();
    (lista || []).forEach((a) => {
      const k = String(a.EmailErgonomista || "").toLowerCase();
      const d = String(a["Data Avaliacao"] || "");
      const cur = mapa.get(k);
      if (!cur || String(cur["Data Avaliacao"] || "") <= d) mapa.set(k, a);
    });
    return Array.from(mapa.values());
  }
  function kpiTile(valor, rot, cor) {
    const d = h("div", "coord-kpi");
    const v = h("div", "coord-kpi-valor", valor); if (cor) v.style.color = cor; d.appendChild(v);
    d.appendChild(h("div", "coord-kpi-rot", rot)); return d;
  }
  function barraLinha(rotulo, valor, cor, sufixo) {
    const row = h("div"); row.style.cssText = "display:grid;grid-template-columns:minmax(120px,210px) 1fr 52px;gap:10px;align-items:center;margin:5px 0";
    const r = h("span", null, rotulo); r.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px";
    row.appendChild(r);
    const track = h("div"); track.style.cssText = "height:16px;background:var(--fundo-suave,#efe7e2);border-radius:8px;overflow:hidden";
    const fill = h("div"); fill.style.cssText = `height:100%;width:${Math.max(0, Math.min(100, Number(valor) || 0))}%;background:${cor};border-radius:8px;min-width:2px`;
    track.appendChild(fill); row.appendChild(track);
    const v = h("span", null, valor == null ? "—" : (num1(valor) + (sufixo || ""))); v.style.cssText = "text-align:right;font-weight:600;font-size:13px";
    row.appendChild(v); return row;
  }
  function estruturaAvaliada() {
    const wrap = h("div"); wrap.style.marginTop = "16px";
    wrap.appendChild(h("div", "aet-subtitulo", "O que é avaliado — catálogo " + VERSAO_CATALOGO));
    wrap.appendChild(h("p", "aet-nota", "Estrutura usada na avaliação de cada ergonomista: dois blocos e doze eixos, com os respectivos pesos e número de itens."));
    ["A", "B"].forEach((bl) => {
      const tit = h("div", "aet-rot", `Bloco ${bl} — ${BLOCOS[bl].nome} (${Math.round(BLOCOS[bl].peso * 100)}% da nota)`); tit.style.marginTop = "8px"; wrap.appendChild(tit);
      EIXOS.filter((e) => e.bloco === bl).forEach((e) => {
        const li = h("div", null, `${e.cod} · ${e.nome} — peso ${Math.round(e.peso * 100)}% no bloco · ${e.itens.length} iten(s)`);
        li.style.cssText = "font-size:12.5px;padding:2px 0 2px 10px;color:var(--texto-suave,#6b5b58)";
        wrap.appendChild(li);
      });
    });
    return wrap;
  }
  // filtro do painel (persistente entre renders) e gráfico de evolução
  const _pf = { ano: null, gran: "ano", semestre: 1, trimestre: 1, mes: new Date().getMonth() };
  let chartEvol = null;
  const CORES_ERGO = ["#2E7D5B", "#C0392B", "#1f6f8b", "#E8731A", "#7E57C2", "#00897B", "#C2185B", "#5D4037", "#455A64", "#558B2F", "#D84315", "#6A1B9A"];
  function anosDisponiveis(todas) {
    const set = new Set([2026, 2027, new Date().getFullYear()]);
    todas.forEach((a) => { const y = Number(String(a["Data Avaliacao"] || "").slice(0, 4)); if (y) set.add(y); });
    return Array.from(set).sort((a, b) => a - b);
  }
  function janelaPeriodo(pf) {
    const y = pf.ano;
    if (pf.gran === "semestre") { const m0 = pf.semestre === 1 ? 0 : 6; return { ini: isoDia(new Date(y, m0, 1)), fim: isoDia(new Date(y, m0 + 6, 0)) }; }
    if (pf.gran === "trimestre") { const m0 = (pf.trimestre - 1) * 3; return { ini: isoDia(new Date(y, m0, 1)), fim: isoDia(new Date(y, m0 + 3, 0)) }; }
    if (pf.gran === "mes") { return { ini: isoDia(new Date(y, pf.mes, 1)), fim: isoDia(new Date(y, pf.mes + 1, 0)) }; }
    return { ini: isoDia(new Date(y, 0, 1)), fim: isoDia(new Date(y, 12, 0)) };
  }
  function graficoEvolucao(todas) {
    // ciclos obrigatórios de dez/2026 até o ciclo vigente
    const hoje = new Date();
    const vig = cicloVigente(hoje);
    const ciclos = ciclosAte(vig.ano, vig.mes0);
    if (!ciclos.length) return null;
    const labels = ciclos.map((c) => c.rotulo);
    // nota de uma lista no ciclo: média das notas finais das avaliações com data na janela
    const med = (arr) => (arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : null);
    const notasNoCiclo = (lista, c) => lista.filter((a) => { const d = String(a["Data Avaliacao"] || ""); return d >= c.ini && d <= c.fim; }).map((a) => calcular(a.Itens || {}).notaFinal).filter((v) => v != null);
    const geral = ciclos.map((c) => med(notasNoCiclo(todas, c)));
    // por ergonomista (só os que têm ao menos uma nota no período coberto)
    const porErgo = new Map();
    todas.forEach((a) => { const em = String(a.EmailErgonomista || "").toLowerCase(); if (!em) return; if (!porErgo.has(em)) porErgo.set(em, a.Ergonomista || em); });
    // V 2.80 (Alexandre): com 1 ciclo só, destaca o ponto (maior) e mostra o valor; conforme
    // entram mais ciclos, vira linha normal e "se molda".
    const poucos = labels.length <= 2;
    const datasets = [{ label: "Geral", data: geral, borderColor: "#111", backgroundColor: "#111", borderWidth: 3, tension: 0.25, spanGaps: true, pointRadius: poucos ? 7 : 3, pointHoverRadius: poucos ? 9 : 5,
      datalabels: { display: true, align: "top", offset: 6, color: "#111", font: { weight: "bold", size: 12 }, formatter: (v) => (v == null ? "" : num1(v)) } }];
    let ci = 0;
    porErgo.forEach((nome, em) => {
      const serie = ciclos.map((c) => { const v = notasNoCiclo(todas.filter((a) => String(a.EmailErgonomista || "").toLowerCase() === em), c); return v.length ? med(v) : null; });
      if (serie.every((v) => v == null)) return;
      const cor = CORES_ERGO[ci++ % CORES_ERGO.length];
      datasets.push({ label: nome, data: serie, borderColor: cor, backgroundColor: cor, borderWidth: 1.5, tension: 0.25, spanGaps: true, pointRadius: poucos ? 5 : 2, pointHoverRadius: poucos ? 7 : 4,
        datalabels: { display: false } });
    });
    const wrap = h("div"); wrap.style.cssText = "margin-top:16px";
    wrap.appendChild(h("div", "aet-subtitulo", "Evolução das notas por ciclo (obrigatório a cada 3 meses — 1º: dez/2026)"));
    wrap.appendChild(h("p", "aet-nota", "Linha preta = média geral; demais linhas = cada ergonomista. Cada ponto é a média das notas finais das avaliações do ciclo."));
    const cvWrap = h("div"); cvWrap.style.cssText = "position:relative;height:300px";
    const cv = h("canvas"); cv.id = "aval-erg-evol"; cvWrap.appendChild(cv); wrap.appendChild(cvWrap);
    setTimeout(() => {
      if (typeof Chart === "undefined") return;
      try { if (chartEvol) { chartEvol.destroy(); chartEvol = null; } } catch (e) {}
      try {
        chartEvol = new Chart(cv.getContext("2d"), {
          type: "line",
          data: { labels, datasets },
          options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
            layout: { padding: { top: 18, right: 16, left: 4 } },
            plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } }, datalabels: { display: false } },
            scales: { x: { offset: true }, y: { min: 0, max: 100, title: { display: true, text: "Nota (0–100)" } } } },
        });
      } catch (e) { console.error("grafico evolucao", e); }
    }, 30);
    return wrap;
  }

  function renderPainel(area) {
    area.innerHTML = "";
    const admin = ehAdmin();
    const todasBruto = admin ? avaliacoes() : avaliacoes().filter((a) => String(a.EmailErgonomista || "").toLowerCase() === meuEmail());
    const box = h("div", "cartao col-12");
    box.appendChild(h("div", "cartao-titulo", "Painel de avaliações de ergonomistas"));
    box.appendChild(h("p", "aet-nota", "Resumo das avaliações de desempenho (checklist " + VERSAO_CATALOGO + "). Use os filtros para recortar por período; o gráfico mostra a evolução das notas a cada ciclo."));

    // ---- filtros (ano / semestre / trimestre / mês)
    const anos = anosDisponiveis(todasBruto);
    // V 2.80 (Alexandre): abre no ano que REALMENTE tem avaliação (senão o painel abria em 2027 vazio,
    // escondendo o ranking). Usa o ano da avaliação mais recente; se não houver, o ano atual.
    if (_pf.ano == null || anos.indexOf(_pf.ano) === -1) {
      const anosComAval = todasBruto.map((a) => Number(String(a["Data Avaliacao"] || "").slice(0, 4))).filter(Boolean);
      const cur = new Date().getFullYear();
      _pf.ano = anosComAval.length ? Math.max.apply(null, anosComAval) : (anos.indexOf(cur) >= 0 ? cur : anos[anos.length - 1]);
    }
    const barra = h("div", "kpi-ctrls"); barra.style.cssText = "display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;margin:4px 0 12px";
    const campo = (rot, el) => { const w = h("label", "aet-campo"); w.appendChild(h("span", "aet-rot", rot)); w.appendChild(el); return w; };
    const selAno = h("select"); anos.forEach((a) => { const o = h("option", null, String(a)); o.value = a; if (a === _pf.ano) o.selected = true; selAno.appendChild(o); });
    selAno.addEventListener("change", () => { _pf.ano = Number(selAno.value); renderPainel(area); });
    barra.appendChild(campo("Ano", selAno));
    const selG = h("select"); [["ano", "Ano inteiro"], ["semestre", "Semestre"], ["trimestre", "Trimestre"], ["mes", "Mês"]].forEach(([v, r]) => { const o = h("option", null, r); o.value = v; if (v === _pf.gran) o.selected = true; selG.appendChild(o); });
    selG.addEventListener("change", () => { _pf.gran = selG.value; renderPainel(area); });
    barra.appendChild(campo("Período", selG));
    if (_pf.gran === "semestre") { const s = h("select"); [[1, "1º semestre (jan–jun)"], [2, "2º semestre (jul–dez)"]].forEach(([v, r]) => { const o = h("option", null, r); o.value = v; if (v === _pf.semestre) o.selected = true; s.appendChild(o); }); s.addEventListener("change", () => { _pf.semestre = Number(s.value); renderPainel(area); }); barra.appendChild(campo("Qual", s)); }
    if (_pf.gran === "trimestre") { const s = h("select"); [[1, "1º tri (jan–mar)"], [2, "2º tri (abr–jun)"], [3, "3º tri (jul–set)"], [4, "4º tri (out–dez)"]].forEach(([v, r]) => { const o = h("option", null, r); o.value = v; if (v === _pf.trimestre) o.selected = true; s.appendChild(o); }); s.addEventListener("change", () => { _pf.trimestre = Number(s.value); renderPainel(area); }); barra.appendChild(campo("Qual", s)); }
    if (_pf.gran === "mes") { const s = h("select"); for (let m = 0; m < 12; m++) { const o = h("option", null, ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"][m]); o.value = m; if (m === _pf.mes) o.selected = true; s.appendChild(o); } s.addEventListener("change", () => { _pf.mes = Number(s.value); renderPainel(area); }); barra.appendChild(campo("Qual", s)); }
    box.appendChild(barra);

    const win = janelaPeriodo(_pf);
    const todas = todasBruto.filter((a) => { const d = String(a["Data Avaliacao"] || ""); return d >= win.ini && d <= win.fim; });

    const latest = latestPorErgo(todas);
    const resultados = latest.map((a) => ({ a, r: calcular(a.Itens || {}) }));
    const comNota = resultados.filter((x) => x.r.notaFinal != null);
    const med = (arr) => (arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : null);
    const mediaGeral = med(comNota.map((x) => x.r.notaFinal));
    const mediaA = med(comNota.map((x) => x.r.notaBloco.A.nota).filter((v) => v != null));
    const mediaB = med(comNota.map((x) => x.r.notaBloco.B.nota).filter((v) => v != null));
    // KPIs
    const dispensados = latest.filter((a) => a.NaoAvaliado); // V 2.96: dispensas no período
    const kg = h("div", "coord-kpis");
    kg.appendChild(kpiTile(String(todas.length), "Avaliações no período"));
    kg.appendChild(kpiTile(String(comNota.length), "Ergonomistas avaliados"));
    if (dispensados.length) kg.appendChild(kpiTile(String(dispensados.length), "Não avaliados (dispensa)", "#8a7a78"));
    kg.appendChild(kpiTile(mediaGeral == null ? "—" : num1(mediaGeral), "Nota média geral", corNota(mediaGeral)));
    kg.appendChild(kpiTile(mediaA == null ? "—" : num1(mediaA), "Média Bloco A (técnico)", corNota(mediaA)));
    kg.appendChild(kpiTile(mediaB == null ? "—" : num1(mediaB), "Média Bloco B (DNA 2.0)", corNota(mediaB)));
    box.appendChild(kg);

    // ---- RANKING dos ergonomistas (classificação por nota) — em destaque, no topo do painel.
    // V 2.80 (Alexandre): volta o ranking antigo (ordem de classificação), numerado e com medalha.
    if (comNota.length) {
      const sec1 = h("div"); sec1.style.cssText = "margin-top:16px;padding:12px 14px;border:1px solid var(--linha,#e5d8d8);border-radius:10px;background:var(--fundo-suave,#f7f2ee)";
      sec1.appendChild(h("div", "aet-subtitulo", "🏆 Ranking dos ergonomistas — classificação por nota (" + _pf.ano + ")"));
      const ordenado = comNota.slice().sort((a, b) => (b.r.notaFinal || 0) - (a.r.notaFinal || 0));
      ordenado.forEach((x, i) => {
        const pos = i + 1; const medalha = pos === 1 ? "🥇 " : pos === 2 ? "🥈 " : pos === 3 ? "🥉 " : "";
        const nome = (x.a.Ergonomista || x.a.EmailErgonomista || "-") + (x.a.Ciclo ? " · " + x.a.Ciclo : "");
        sec1.appendChild(barraLinha(pos + "º  " + medalha + nome, x.r.notaFinal, corNota(x.r.notaFinal)));
      });
      box.appendChild(sec1);
    }

    // gráfico de evolução (sempre mostra o histórico completo de ciclos, independente do filtro de período)
    const gEvol = graficoEvolucao(todasBruto);
    if (gEvol) box.appendChild(gEvol);

    if (!comNota.length) {
      box.appendChild(h("div", "coord-vazio", "Nenhuma avaliação com nota no período selecionado."));
      box.appendChild(estruturaAvaliada());
      area.appendChild(box); return;
    }
    // Média por eixo (sobre as avaliações mais recentes)
    const sec2 = h("div"); sec2.style.marginTop = "16px";
    sec2.appendChild(h("div", "aet-subtitulo", "Média por eixo (todas as avaliações mais recentes)"));
    EIXOS.forEach((e) => {
      const vals = comNota.map((x) => { const ex = x.r.eixos.find((y) => y.cod === e.cod); return ex && ex.valido ? ex.media : null; }).filter((v) => v != null);
      const m = med(vals);
      sec2.appendChild(barraLinha(`${e.cod} · ${e.nome}`, m, corNota(m)));
    });
    box.appendChild(sec2);
    // Alertas: travas de Respeito e dimensões < 60
    const alertas = comNota.filter((x) => x.r.travaRespeito || x.r.dimsAbaixo60.length);
    if (alertas.length) {
      const sec3 = h("div"); sec3.style.marginTop = "16px";
      sec3.appendChild(h("div", "aet-subtitulo", "Pontos de atenção"));
      alertas.forEach((x) => {
        const partes = [];
        if (x.r.travaRespeito) partes.push("Respeito (B3) < 60 — trava promoção");
        if (x.r.dimsAbaixo60.length) partes.push("dimensões < 60: " + x.r.dimsAbaixo60.join(", "));
        const d = h("div", null, `⚠️ ${x.a.Ergonomista || x.a.EmailErgonomista} — ${partes.join("; ")}`);
        d.style.cssText = "font-size:12.5px;color:#C0392B;padding:2px 0";
        sec3.appendChild(d);
      });
      box.appendChild(sec3);
    }
    box.appendChild(estruturaAvaliada());
    area.appendChild(box);
  }

  // ================================================================= CICLO OBRIGATÓRIO
  // V 2.75 (Alexandre - solicitação 2): a avaliação de ergonomista é obrigatória a cada 3
  // meses. 1º ciclo fecha em DEZ/2026; depois mar, jun, set e dez (de 2027 em diante).
  // O coordenador de cada ergonomista (vínculo do módulo 1:1, umUmConfig) é lembrado
  // faltando 1 mês, 15 dias e no último dia do mês de fechamento.
  const MES_CURTO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const MESES_FECHAMENTO = [2, 5, 8, 11]; // mar, jun, set, dez (0-indexed)
  function ehMesObrigatorio(ano, mes0) {
    if (MESES_FECHAMENTO.indexOf(mes0) === -1) return false;
    return (ano > 2026) || (ano === 2026 && mes0 === 11); // começa em dez/2026
  }
  function isoDia(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  // janela (3 meses) do ciclo que fecha em (ano,mes0): do 1º dia de (mes0-2) ao último de mes0.
  function janelaCiclo(ano, mes0) {
    const ini = new Date(ano, mes0 - 2, 1);
    const fim = new Date(ano, mes0 + 1, 0); // último dia do mês de fechamento
    return { ano, mes0, ini: isoDia(ini), fim: isoDia(fim), rotulo: MES_CURTO[mes0] + "/" + String(ano).slice(2) };
  }
  // ciclos obrigatórios de dez/2026 até (ano,mes0) alvo (inclusive).
  function ciclosAte(ano, mes0) {
    const out = []; let a = 2026, m = 11;
    while (a < ano || (a === ano && m <= mes0)) { out.push(janelaCiclo(a, m)); m += 3; if (m > 11) { m -= 12; a += 1; } }
    return out;
  }
  // ciclo obrigatório vigente para uma data (o próximo fechamento >= mês da data).
  function cicloVigente(d) {
    const ano = d.getFullYear(), m0 = d.getMonth();
    const prox = MESES_FECHAMENTO.filter((mm) => mm >= m0)[0];
    return prox != null ? janelaCiclo(ano, prox) : janelaCiclo(ano + 1, MESES_FECHAMENTO[0]);
  }
  function coordDe(email) { try { return (BI.UmUm && BI.UmUm.coordDe) ? BI.UmUm.coordDe(email) : ""; } catch (e) { return ""; } }
  // email -> nome de todos os ergonomistas conhecidos (cadastro + histórico de avaliações).
  function ergonomistasConhecidos() {
    const mapa = new Map();
    (BI.dados.ergonomista || []).forEach((e) => { const em = String(e.Email || "").toLowerCase(); if (em) mapa.set(em, e.Nome || e.Email); });
    avaliacoes().forEach((a) => { const em = String(a.EmailErgonomista || "").toLowerCase(); if (em && !mapa.has(em)) mapa.set(em, a.Ergonomista || em); });
    return mapa;
  }
  function temAvaliacaoNoCiclo(email, janela) {
    const e = String(email).toLowerCase();
    return avaliacoes().some((a) => String(a.EmailErgonomista || "").toLowerCase() === e && String(a["Data Avaliacao"] || "") >= janela.ini && String(a["Data Avaliacao"] || "") <= janela.fim);
  }
  // Pendências do coordenador no ciclo vigente (ergonomistas vinculados a ele sem avaliação no ciclo).
  function pendenciasAvalDoCoordenador(coordEmail, hoje) {
    hoje = hoje || new Date();
    const ciclo = cicloVigente(hoje);
    const coord = String(coordEmail || "").toLowerCase();
    const itens = [];
    if (ehMesObrigatorio(ciclo.ano, ciclo.mes0)) {
      ergonomistasConhecidos().forEach((nome, email) => {
        if (coordDe(email) !== coord) return;
        if (!temAvaliacaoNoCiclo(email, ciclo)) itens.push({ email, nome });
      });
    }
    return { ciclo, itens };
  }
  BI.AvalErgo.ehMesObrigatorio = ehMesObrigatorio;
  BI.AvalErgo.cicloVigente = cicloVigente;
  BI.AvalErgo.ciclosAte = ciclosAte;
  BI.AvalErgo.janelaCiclo = janelaCiclo;
  BI.AvalErgo.pendenciasAvalDoCoordenador = pendenciasAvalDoCoordenador;
  BI.AvalErgo.coordDe = coordDe;

  BI.AvalErgo.render = render;
  BI.AvalErgo.renderPainel = renderPainel;
  BI.AvalErgo.temAcesso = () => { const i = BI.DB && BI.DB.estado && BI.DB.estado.identidade; return !!(i && (i.papel === "Administrador" || i.papel === "Consultor")); };
})(typeof window !== "undefined" ? window : this);
