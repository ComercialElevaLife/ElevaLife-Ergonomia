/* ==========================================================================
   S.I.G.E - ElevaLife
   V 2.17 (Alexandre): CASES — o ergonomista reporta cases (antes/depois), com
   foto OU vídeo (upload), risco antigo/atual e o impacto. Vincula a um cliente.
   O case precisa da APROVAÇÃO do coordenador (lista de aprovadores; padrão: o
   Administrador) antes de contar. Case aprovado abastece a coluna "Cases
   reportados" do KPI (mês a mês, pela data do case, respeitando cliente+unidade).
   Gera também um PPT de 1 slide padrão Eleva (antes/depois, risco e impacto).
   Coleções: caseErgo (1 doc por case, EmpresaId = cliente) e caseConfig
   (GLOBAL, doc "aprovadores").
   ========================================================================== */
(function (g) {
  "use strict";
  const BI = (g.BI = g.BI || {});
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const n0 = (v) => { const x = Number(v); return isFinite(x) ? x : 0; };
  const DB = () => BI.DB;
  const APROV_PADRAO = ["alexandre.berloffa@elevalife.com.br"];
  const IMPACTOS = ["Redução no tempo de execução", "Melhora na produtividade"];
  const RISCOS = ["Altíssimo", "Alto", "Moderado", "Baixo", "Trivial"];

  function ident() { const d = DB(); return (d && d.estado && d.estado.identidade) || null; }
  function papel() { const i = ident(); return i ? i.papel : null; }
  const ehAdmin = () => papel() === "Administrador";
  const ehEquipe = () => papel() === "Administrador" || papel() === "Consultor";
  function emailAtual() { const i = ident(); return i ? String(i.email || "").toLowerCase() : ""; }
  function podeGravar() { const e = DB() && DB().estado; return !!(e && e.disponivel && !e.somenteLeitura && e.modoApi); }
  function norm(s) { return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function mesDe(v) { return String(v == null ? "" : v).slice(0, 7); }
  function dataBR(iso) { if (!iso) return "—"; const [a, m, d] = String(iso).split("-"); return d + "/" + m + "/" + a; }

  function clientes() { return ((BI.dados && BI.dados.cliente) || []).map((c) => ({ id: c.id || c._id, nome: c.Cliente })).filter((c) => c.nome).sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR")); }
  function idDoCliente(nome) { const nc = norm(nome); const c = clientes().find((x) => norm(x.nome) === nc); return c ? c.id : ""; }
  function unidadesDoCliente(nome) {
    const id = idDoCliente(nome); if (!id) return [];
    const eidDe = (u) => u.EmpresaId || (BI.DB && BI.DB.idCliente ? BI.DB.idCliente(u) : "");
    return ((BI.dados && BI.dados.unidade) || []).filter((u) => eidDe(u) === id).map((u) => u.Unidade).filter(Boolean).sort((a, b) => String(a).localeCompare(String(b), "pt-BR"));
  }

  // V 2.71 (Alexandre): o case é vinculado à AÇÃO CONCLUÍDA do Plano de Ação que ele representa.
  function acaoConcl(a) { return !!(a && (a["Dt Conclusao"] || a["Status Execucao"] === "Concluida")); }
  function labelAcao(a) {
    const nr = (a["Nr Acao"] != null && a["Nr Acao"] !== "") ? "A-" + String(a["Nr Acao"]).padStart(2, "0") : "";
    const onde = [a.Setor, a["Posto Trabalho"]].filter(Boolean).join(" / ");
    const txt = String(a["Acao Recomendada"] || a["Fator Risco Nome"] || "Ação").trim();
    const dt = a["Dt Conclusao"] ? " (concl. " + dataBR(a["Dt Conclusao"]) + ")" : "";
    return [nr, onde].filter(Boolean).join(" · ") + (nr || onde ? " · " : "") + txt + dt;
  }
  function acoesConcluidas(cliente, unidade) {
    const cid = idDoCliente(cliente); const nu = norm(unidade);
    const arr = (BI.dados && BI.dados.planoAcao) || [];
    return arr.filter((a) => {
      if (!acaoConcl(a)) return false;
      const aid = a.EmpresaId || (BI.DB && BI.DB.idCliente ? BI.DB.idCliente(a) : "");
      const okCli = cid ? (aid === cid || norm(a.Cliente) === norm(cliente)) : true;
      const okUni = nu ? (norm(a.Unidade) === nu || !String(a.Unidade || "").trim()) : true;
      return okCli && okUni;
    }).map((a) => ({ id: a._id || a.id, label: labelAcao(a) })).sort((x, y) => x.label.localeCompare(y.label, "pt-BR"));
  }

  function docs() { return (BI.dados && BI.dados.caseErgo) || []; }
  function configAprov() { const d = (BI.dados && BI.dados.caseConfig || []).find((x) => (x._id || x.id) === "aprovadores"); const arr = d && Array.isArray(d.usuarios) && d.usuarios.length ? d.usuarios : APROV_PADRAO; return arr.map((e) => String(e).toLowerCase()); }
  function podeAprovar() { return ehAdmin() || configAprov().indexOf(emailAtual()) !== -1; }

  // cases que o usuário pode ver: equipe vê todos; (cliente não entra nesta aba)
  function casesVisiveis() { return docs().slice().sort((a, b) => String(b.DataCase || "").localeCompare(String(a.DataCase || ""))); }

  let filtroStatus = "todos";
  let filtroMes = "todos"; // V 2.99.25 (Alexandre): filtro por mês do case (YYYY-MM da DataCase)
  let editId = null;
  // V 2.99.1 (Alexandre): cópia de TRABALHO do formulário de case, persistente entre re-renders.
  // Antes, o form era reconstruído do zero a cada render() (inclusive em re-render de SEGUNDO PLANO —
  // sincronização ao voltar para a aba, atualização de outra coleção), recriando o objeto a partir do
  // registro salvo e PERDENDO os campos ainda não salvos (posto, descrições, risco atual, vínculo).
  // Caso relatado: ergonomistas preenchiam tudo e o case salvava incompleto. Agora o form reusa esta
  // cópia enquanto está aberto, e só zera quando o usuário salva, cancela ou abre outro.
  let formTrab = null, formTrabId = null;
  function resetFormTrab() { formTrab = null; formTrabId = null; }
  // V 2.58 (Alexandre): visualização em LINHAS; clicar na linha expande a mídia/ações.
  let expandedId = null;
  const MESES_EXT = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  function mesAnoDe(iso) { const m = /^(\d{4})-(\d{2})/.exec(String(iso || "")); return m ? MESES_EXT[Number(m[2]) - 1] + " " + m[1] : "—"; }

  function render() {
    const grade = document.getElementById("grade-cases");
    if (!grade) return;
    // V 2.99.1: não reconstruir o formulário enquanto o usuário digita nele (um re-render de segundo
    // plano apagaria o que ele está preenchendo). Se o foco está num campo do form aberto, adia.
    if (editId) {
      const a = document.activeElement;
      if (a && grade.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    }
    grade.innerHTML = "";
    if (!ehEquipe()) { grade.appendChild(cartao("Cases", h("div", "coord-vazio", "Área restrita à equipe ElevaLife."))); return; }

    // Cabeçalho + ações
    const box = h("div", "cartao col-12");
    const cab = h("div", "cadastro-cabecalho"); cab.appendChild(h("div", "cartao-titulo", "Cases"));
    const acoes = h("div", "kpi-ctrls");
    const bNovo = h("button", "btn-cad-primario", editId === "novo" ? "Fechar" : "+ Novo case"); bNovo.type = "button";
    bNovo.addEventListener("click", () => { editId = (editId === "novo" ? null : "novo"); resetFormTrab(); render(); });
    acoes.appendChild(bNovo);
    if (podeAprovar()) { const bAp = h("button", "btn-cad-secundario", "Aprovadores"); bAp.type = "button"; bAp.addEventListener("click", () => abrirAprovadores()); acoes.appendChild(bAp); }
    cab.appendChild(acoes); box.appendChild(cab);
    box.appendChild(h("div", "coord-sub", "O ergonomista reporta o case (antes/depois, risco e impacto) e vincula a um cliente. Depois da aprovação do coordenador, o case entra na coluna “Cases reportados” do KPI (pela data do case)."));
    grade.appendChild(box);

    // V 2.58 (Alexandre): o form do topo é só para NOVO case; a edição de um case existente
    // aparece inline no detalhe expandido da linha (ver detalheCase).
    if (editId === "novo") grade.appendChild(formCase("novo"));

    // Filtro de status
    const fbox = h("div", "cartao col-12");
    const fb = h("div", "contratos-filtros");
    const lab = h("label", "contratos-filtro"); lab.appendChild(h("span", "contratos-filtro-rot", "Status"));
    const sel = h("select", "kpi-inp"); [["todos", "Todos"], ["Pendente", "Pendentes"], ["Aprovado", "Aprovados"], ["Reprovado", "Reprovados"]].forEach(([v, r]) => { const o = h("option", null, r); o.value = v; if (v === filtroStatus) o.selected = true; sel.appendChild(o); });
    sel.addEventListener("change", () => { filtroStatus = sel.value; render(); });
    lab.appendChild(sel); fb.appendChild(lab);

    // V 2.99.25 (Alexandre): filtro por MÊS do case (meses existentes nos cases, do mais recente ao
    // mais antigo). O valor é o YYYY-MM da DataCase; o rótulo é "Mês Ano" (ex.: Dezembro 2026).
    const mesesCase = Array.from(new Set(casesVisiveis().map((c) => mesDe(c.DataCase)).filter(Boolean))).sort().reverse();
    if (filtroMes !== "todos" && mesesCase.indexOf(filtroMes) === -1) filtroMes = "todos"; // mês sumiu da base
    const labM = h("label", "contratos-filtro"); labM.appendChild(h("span", "contratos-filtro-rot", "Mês"));
    const selM = h("select", "kpi-inp");
    { const o = h("option", null, "Todos"); o.value = "todos"; if (filtroMes === "todos") o.selected = true; selM.appendChild(o); }
    mesesCase.forEach((ym) => { const o = h("option", null, mesAnoDe(ym + "-01")); o.value = ym; if (ym === filtroMes) o.selected = true; selM.appendChild(o); });
    selM.addEventListener("change", () => { filtroMes = selM.value; render(); });
    labM.appendChild(selM); fb.appendChild(labM);

    fbox.appendChild(fb);

    const lista = casesVisiveis().filter((c) => (filtroStatus === "todos" || (c.Status || "Pendente") === filtroStatus)
      && (filtroMes === "todos" || mesDe(c.DataCase) === filtroMes));
    if (!lista.length) { fbox.appendChild(h("div", "coord-vazio", "Nenhum case.")); grade.appendChild(fbox); return; }
    // V 2.58 (Alexandre): tabela em linhas (Cliente · Unidade · Mês · Risco antes→depois · Impacto ·
    // Ergonomista · Status). Clicar na linha expande a mídia (antes/depois) e as ações.
    const wrap = h("div", "tabela-scroll"); const tb = h("table", "tabela-dados case-tabela");
    const thead = h("thead"); const tr0 = h("tr");
    ["Cliente", "Unidade", "Mês", "Risco (antes → depois)", "Impacto", "Ergonomista", "Status", ""].forEach((t) => tr0.appendChild(h("th", null, t)));
    thead.appendChild(tr0); tb.appendChild(thead);
    const tbody = h("tbody");
    lista.forEach((c) => {
      const id = c._id || c.id; const st = c.Status || "Pendente"; const aberto = expandedId === id;
      const tr = h("tr", "linha-clicavel");
      tr.appendChild(h("td", null, c.Cliente || "—"));
      tr.appendChild(h("td", null, c.Unidade || "—"));
      tr.appendChild(h("td", null, mesAnoDe(c.DataCase)));
      tr.appendChild(h("td", null, (c.RiscoAntigo || "—") + "  →  " + (c.RiscoAtual || "—")));
      tr.appendChild(h("td", null, (c.ImpactoTipo || "—") + (c.ImpactoDesc ? " — " + c.ImpactoDesc : "")));
      tr.appendChild(h("td", null, c.EmailErgonomista || "—"));
      const tdSt = h("td"); tdSt.appendChild(h("span", "case-badge case-" + st.toLowerCase(), st)); tr.appendChild(tdSt);
      tr.appendChild(h("td", "case-exp-ind", aberto ? "▲" : "▼"));
      tr.addEventListener("click", () => { expandedId = aberto ? null : id; if (!aberto && editId && editId !== id) { editId = null; resetFormTrab(); } render(); });
      tbody.appendChild(tr);
      if (aberto) { const trD = h("tr", "case-detalhe-row"); const td = h("td"); td.colSpan = 8; td.appendChild(detalheCase(c)); trD.appendChild(td); tbody.appendChild(trD); }
    });
    tb.appendChild(tbody); wrap.appendChild(tb); fbox.appendChild(wrap);
    grade.appendChild(fbox);
  }

  // ---- card de um case
  function cardCase(c) {
    const st = c.Status || "Pendente";
    const card = h("div", "case-card");
    const top = h("div", "case-top");
    const tit = h("div", "case-tit"); tit.appendChild(h("span", "ap-nome", c.Cliente || "—")); if (c.Unidade) tit.appendChild(h("span", "case-uni", " · " + c.Unidade)); if (c.PostoTrabalho) tit.appendChild(h("span", "case-uni", " · " + c.PostoTrabalho)); tit.appendChild(h("span", "case-data", " · " + dataBR(c.DataCase)));
    const badge = h("span", "case-badge case-" + st.toLowerCase(), st);
    top.appendChild(tit); top.appendChild(badge); card.appendChild(top);

    const mid = h("div", "case-midias");
    mid.appendChild(midiaBox("Antes", c.MidiaAntesChave, c.MidiaAntesTipo, c.DescricaoAntes));
    mid.appendChild(midiaBox("Depois", c.MidiaDepoisChave, c.MidiaDepoisTipo, c.DescricaoDepois));
    card.appendChild(mid);

    const info = h("div", "case-info");
    info.appendChild(linhaInfo("Risco", (c.RiscoAntigo || "—") + "  →  " + (c.RiscoAtual || "—")));
    info.appendChild(linhaInfo("Impacto", (c.ImpactoTipo || "—") + (c.ImpactoDesc ? " — " + c.ImpactoDesc : "")));
    if (st === "Aprovado" && c.AprovadoPor) info.appendChild(linhaInfo("Aprovado por", c.AprovadoPor + (c.AprovadoEm ? " em " + dataBR(c.AprovadoEm) : "")));
    card.appendChild(info);

    const rod = h("div", "case-acoes");
    const bPpt = h("button", "btn-cad-secundario", "⬇ Gerar PPT"); bPpt.type = "button"; bPpt.addEventListener("click", () => gerarPPT(c, bPpt)); rod.appendChild(bPpt);
    if (podeAprovar() && st !== "Aprovado") { const b = h("button", "btn-cad-primario", "Aprovar"); b.type = "button"; b.addEventListener("click", () => mudarStatus(c, "Aprovado")); rod.appendChild(b); }
    if (podeAprovar() && st !== "Reprovado") { const b = h("button", "btn-cad-secundario", "Reprovar"); b.type = "button"; b.addEventListener("click", () => mudarStatus(c, "Reprovado")); rod.appendChild(b); }
    // editar/excluir: autor ou admin
    if (ehAdmin() || norm(c.EmailErgonomista) === norm(emailAtual())) {
      const be = h("button", "btn-acao-linha btn-acao-editar", "Editar"); be.type = "button"; be.addEventListener("click", () => { editId = (c._id || c.id); render(); }); rod.appendChild(be);
      const bx = h("button", "btn-acao-linha", "Excluir"); bx.type = "button"; bx.addEventListener("click", () => excluir(c)); rod.appendChild(bx);
    }
    card.appendChild(rod);
    if (editId === (c._id || c.id)) card.appendChild(formCase(c._id || c.id));
    return card;
  }
  // V 2.58 (Alexandre): detalhe expandido de um case na tabela — mídia (antes/depois) + ações.
  // O cabeçalho (cliente, unidade, mês, risco, impacto, ergonomista, status) já está na linha.
  function detalheCase(c) {
    const st = c.Status || "Pendente"; const id = c._id || c.id;
    const box = h("div", "case-detalhe");
    const mid = h("div", "case-midias");
    mid.appendChild(midiaBox("Antes", c.MidiaAntesChave, c.MidiaAntesTipo, c.DescricaoAntes));
    mid.appendChild(midiaBox("Depois", c.MidiaDepoisChave, c.MidiaDepoisTipo, c.DescricaoDepois));
    box.appendChild(mid);
    if (c.PostoTrabalho) { const info = h("div", "case-info"); info.appendChild(linhaInfo("Posto de trabalho", c.PostoTrabalho)); box.appendChild(info); }
    if (c.AcaoVinculadaLabel) { const info = h("div", "case-info"); info.appendChild(linhaInfo("Ação concluída vinculada", c.AcaoVinculadaLabel)); box.appendChild(info); }
    if (c.ImpactoDesc) { const info = h("div", "case-info"); info.appendChild(linhaInfo("Descrição do impacto", c.ImpactoDesc)); box.appendChild(info); }
    if (st === "Aprovado" && c.AprovadoPor) { const info = h("div", "case-info"); info.appendChild(linhaInfo("Aprovado por", c.AprovadoPor + (c.AprovadoEm ? " em " + dataBR(c.AprovadoEm) : ""))); box.appendChild(info); }
    const rod = h("div", "case-acoes");
    const bPpt = h("button", "btn-cad-secundario", "⬇ Gerar PPT"); bPpt.type = "button"; bPpt.addEventListener("click", () => gerarPPT(c, bPpt)); rod.appendChild(bPpt);
    if (podeAprovar() && st !== "Aprovado") { const b = h("button", "btn-cad-primario", "Aprovar"); b.type = "button"; b.addEventListener("click", () => mudarStatus(c, "Aprovado")); rod.appendChild(b); }
    if (podeAprovar() && st !== "Reprovado") { const b = h("button", "btn-cad-secundario", "Reprovar"); b.type = "button"; b.addEventListener("click", () => mudarStatus(c, "Reprovado")); rod.appendChild(b); }
    if (ehAdmin() || norm(c.EmailErgonomista) === norm(emailAtual())) {
      const be = h("button", "btn-acao-linha btn-acao-editar", "Editar"); be.type = "button"; be.addEventListener("click", () => { editId = id; resetFormTrab(); render(); }); rod.appendChild(be);
      const bx = h("button", "btn-acao-linha", "Excluir"); bx.type = "button"; bx.addEventListener("click", () => excluir(c)); rod.appendChild(bx);
    }
    box.appendChild(rod);
    if (editId === id) box.appendChild(formCase(id));
    return box;
  }
  function linhaInfo(rot, val) { const d = h("div", "case-linha"); d.appendChild(h("span", "case-rot", rot + ": ")); d.appendChild(h("span", null, val)); return d; }
  function midiaBox(rot, chave, tipo, desc) {
    const box = h("div", "case-midia");
    box.appendChild(h("div", "case-midia-rot", rot));
    if (!chave) { box.appendChild(h("div", "case-midia-vazia", desc ? "— sem mídia (descrito abaixo) —" : "— sem mídia —")); }
    else {
      const url = DB().urlArquivo ? DB().urlArquivo(chave) : "";
      if (String(tipo || "").indexOf("video") === 0) { const v = h("video"); v.src = url; v.controls = true; v.className = "case-midia-el"; box.appendChild(v); }
      else { const img = h("img"); img.src = url; img.loading = "lazy"; img.className = "case-midia-el"; box.appendChild(img); }
    }
    // V 2.77 (Alexandre): descrição digitada do antes/depois (abaixo da mídia, se houver).
    if (desc) { const d = h("div", "case-midia-desc"); d.style.cssText = "margin-top:6px;font-size:12.5px;color:var(--texto-suave,#5b4b48);white-space:pre-wrap"; d.textContent = desc; box.appendChild(d); }
    return box;
  }

  // ---- formulário de case
  function formCase(id) {
    const novo = id === "novo";
    // V 2.99.1: reusa a cópia de trabalho se já houver uma aberta para este case (sobrevive a
    // re-renders de segundo plano). Só cria do zero (a partir do registro salvo) na primeira abertura.
    let l;
    if (formTrab && formTrabId === id) {
      l = formTrab;
    } else {
      const base = novo ? { Cliente: "", Unidade: "", PostoTrabalho: "", AcaoVinculadaId: "", AcaoVinculadaLabel: "", DataCase: hojeISO(), RiscoAntigo: "", RiscoAtual: "", ImpactoTipo: IMPACTOS[0], ImpactoDesc: "", MidiaAntesChave: "", MidiaAntesTipo: "", MidiaDepoisChave: "", MidiaDepoisTipo: "", DescricaoAntes: "", DescricaoDepois: "", Status: "Pendente" } : Object.assign({}, docs().find((d) => (d._id || d.id) === id));
      l = Object.assign({}, base);
      formTrab = l; formTrabId = id;
    }
    const box = h("div", "cartao col-12");
    box.appendChild(h("div", "cartao-titulo", novo ? "Novo case" : "Editar case"));
    const grid = h("div", "case-form");

    // Cliente (datalist) + Unidade (datalist)
    const dlC = h("datalist"); dlC.id = "case-cli-dl"; clientes().forEach((c) => { const o = h("option"); o.value = c.nome; dlC.appendChild(o); }); box.appendChild(dlC);
    const iCli = campo(grid, "Cliente *", "text", l.Cliente, (v) => { l.Cliente = v; encherUni(); encherAcoes(); }); iCli.setAttribute("list", "case-cli-dl");
    const dlU = h("datalist"); dlU.id = "case-uni-dl"; box.appendChild(dlU);
    const iUni = campo(grid, "Unidade", "text", l.Unidade, (v) => { l.Unidade = v; encherAcoes(); }); iUni.setAttribute("list", "case-uni-dl");
    function encherUni() { dlU.innerHTML = ""; unidadesDoCliente(l.Cliente).forEach((u) => { const o = h("option"); o.value = u; dlU.appendChild(o); }); }
    encherUni();
    // V 2.66 (Alexandre): posto de trabalho do case, preenchido pelo ergonomista.
    const iPosto = campo(grid, "Posto de trabalho", "text", l.PostoTrabalho, (v) => { l.PostoTrabalho = v; }); iPosto.placeholder = "Ex.: Expedição — separação de pedidos";
    // V 2.71 (Alexandre): vincula a AÇÃO CONCLUÍDA do Plano de Ação que este case representa.
    const wrapAcao = h("label", "case-campo"); wrapAcao.appendChild(h("span", "aet-rot", "Ação concluída vinculada"));
    const selAcao = h("select", "kpi-inp"); wrapAcao.appendChild(selAcao); grid.appendChild(wrapAcao);
    function encherAcoes() {
      const atual = l.AcaoVinculadaId || "";
      selAcao.innerHTML = "";
      const o0 = h("option", null, "— selecione a ação concluída —"); o0.value = ""; selAcao.appendChild(o0);
      const lista = acoesConcluidas(l.Cliente, l.Unidade);
      lista.forEach((a) => { const o = h("option", null, a.label); o.value = a.id; if (a.id === atual) o.selected = true; selAcao.appendChild(o); });
      // mantém a ação já vinculada mesmo se não estiver mais na lista (ex.: outra unidade/filtro)
      if (atual && !lista.some((a) => a.id === atual)) { const o = h("option", null, (l.AcaoVinculadaLabel || "Ação vinculada") + " (fora do filtro atual)"); o.value = atual; o.selected = true; selAcao.appendChild(o); }
      if (!lista.length && !atual) { o0.textContent = "— nenhuma ação concluída para este cliente/unidade —"; }
    }
    selAcao.addEventListener("change", () => { l.AcaoVinculadaId = selAcao.value; l.AcaoVinculadaLabel = selAcao.value ? selAcao.options[selAcao.selectedIndex].textContent : ""; });
    encherAcoes();
    campo(grid, "Data do case *", "date", l.DataCase, (v) => { l.DataCase = v; });
    campoSelect(grid, "Risco antigo", RISCOS, l.RiscoAntigo, (v) => { l.RiscoAntigo = v; });
    campoSelect(grid, "Risco atual", RISCOS, l.RiscoAtual, (v) => { l.RiscoAtual = v; });
    // Impacto
    // V 2.23 (Alexandre): a descrição do impacto é SEMPRE pedida (não só no "Outro").
    const impSel = campoSelect(grid, "Impacto", IMPACTOS.concat(["Outro"]), (IMPACTOS.indexOf(l.ImpactoTipo) === -1 && l.ImpactoTipo ? "Outro" : l.ImpactoTipo), (v) => { l.ImpactoTipo = v; });
    const descWrap = h("div", "case-campo");
    descWrap.appendChild(h("span", "aet-rot", "Descreva o impacto *")); const iDesc = h("input", "kpi-inp kpi-inp-txt"); iDesc.placeholder = "Ex.: redução de 85% no tempo de execução"; iDesc.value = (IMPACTOS.indexOf(l.ImpactoTipo) === -1 ? l.ImpactoTipo : "") || l.ImpactoDesc || ""; iDesc.addEventListener("input", () => { l.ImpactoDesc = iDesc.value; }); descWrap.appendChild(iDesc); grid.appendChild(descWrap);

    box.appendChild(grid);

    // Mídias (antes/depois) — foto ou vídeo por upload
    const mids = h("div", "case-form-midias");
    mids.appendChild(uploadMidia("Mídia ANTES (foto ou vídeo)", l, "MidiaAntes"));
    mids.appendChild(uploadMidia("Mídia DEPOIS (foto ou vídeo)", l, "MidiaDepois"));
    box.appendChild(mids);

    // V 2.77 (Alexandre - solicitação 7): além da foto/vídeo, o ergonomista pode DIGITAR o
    // antes/depois (útil quando não há mídia, ou para complementar).
    const descs = h("div", "case-form-midias");
    const campoDesc = (rot, campo, ph) => {
      const w = h("div", "case-up"); w.appendChild(h("div", "aet-rot", rot));
      const ta = h("textarea"); ta.rows = 3; ta.placeholder = ph; ta.value = l[campo] || "";
      ta.style.cssText = "width:100%;padding:6px 8px;border:1px solid var(--linha,#e5d8d8);border-radius:6px;font:inherit;font-size:12.5px;resize:vertical";
      ta.addEventListener("input", () => { l[campo] = ta.value; });
      w.appendChild(ta); return w;
    };
    descs.appendChild(campoDesc("Descrição do ANTES (texto)", "DescricaoAntes", "Como era a situação antes da ação (posto, risco, queixa)…"));
    descs.appendChild(campoDesc("Descrição do DEPOIS (texto)", "DescricaoDepois", "O que mudou depois da ação (melhoria, resultado)…"));
    box.appendChild(descs);

    const rod = h("div", "case-acoes"); const msg = h("span", "aet-nota"); msg.style.margin = "0";
    const bSalvar = h("button", "btn-cad-primario", "Salvar case"); bSalvar.type = "button";
    bSalvar.addEventListener("click", async () => {
      if (!String(l.Cliente || "").trim()) { msg.textContent = "Informe o cliente."; msg.style.color = "#C62828"; return; }
      if (!String(l.DataCase || "").trim()) { msg.textContent = "Informe a data do case."; msg.style.color = "#C62828"; return; }
      if (!podeGravar()) { msg.textContent = "Banco indisponível nesta visualização."; msg.style.color = "#C62828"; return; }
      bSalvar.disabled = true; msg.style.color = "#1E6B44"; msg.textContent = "Salvando…";
      try {
        const cid = idDoCliente(l.Cliente);
        // V 2.57 (Alexandre): o case PRECISA de um cliente cadastrado (senão era salvo com
        // EmpresaId "GLOBAL" e sumia da listagem — inclusive para o ADM). Bloqueia o salvamento.
        if (!cid) { msg.textContent = "Selecione um cliente CADASTRADO (escolha na lista). O nome digitado não corresponde a nenhum cliente."; msg.style.color = "#C62828"; bSalvar.disabled = false; return; }
        const doc = {
          EmpresaId: cid, Cliente: String(l.Cliente).trim(), Unidade: l.Unidade || "", PostoTrabalho: String(l.PostoTrabalho || "").trim(),
          AcaoVinculadaId: l.AcaoVinculadaId || "", AcaoVinculadaLabel: String(l.AcaoVinculadaLabel || "").trim(), DataCase: l.DataCase,
          RiscoAntigo: l.RiscoAntigo || "", RiscoAtual: l.RiscoAtual || "", ImpactoTipo: l.ImpactoTipo || "", ImpactoDesc: iDesc.value || l.ImpactoDesc || "",
          MidiaAntesChave: l.MidiaAntesChave || "", MidiaAntesTipo: l.MidiaAntesTipo || "", MidiaDepoisChave: l.MidiaDepoisChave || "", MidiaDepoisTipo: l.MidiaDepoisTipo || "",
          DescricaoAntes: String(l.DescricaoAntes || "").trim(), DescricaoDepois: String(l.DescricaoDepois || "").trim(),
          Status: novo ? "Pendente" : (l.Status || "Pendente"), EmailErgonomista: novo ? emailAtual() : (l.EmailErgonomista || emailAtual()),
        };
        if (!novo) { doc.AprovadoPor = l.AprovadoPor || ""; doc.AprovadoEm = l.AprovadoEm || ""; }
        await DB().salvar("caseErgo", novo ? null : id, doc, novo);
        await DB().recarregar(["caseErgo"]);
        editId = null; resetFormTrab(); if (BI.avisar) BI.avisar("Case salvo."); render();
      } catch (e) { console.error("case salvar", e); msg.textContent = "Erro ao salvar: " + (e && e.message ? e.message : e); msg.style.color = "#C62828"; bSalvar.disabled = false; }
    });
    const bCanc = h("button", "btn-cad-secundario", "Cancelar"); bCanc.type = "button"; bCanc.addEventListener("click", () => { editId = null; resetFormTrab(); render(); });
    rod.appendChild(bSalvar); rod.appendChild(bCanc); rod.appendChild(msg); box.appendChild(rod);
    return box;
  }

  function uploadMidia(rot, l, prefixo) {
    const box = h("div", "case-up");
    box.appendChild(h("div", "aet-rot", rot));
    const prev = h("div", "case-up-prev");
    const atualizarPrev = () => { prev.innerHTML = ""; const ch = l[prefixo + "Chave"], tp = l[prefixo + "Tipo"]; if (!ch) { prev.appendChild(h("div", "case-midia-vazia", "— sem mídia —")); return; } const url = DB().urlArquivo(ch); if (String(tp || "").indexOf("video") === 0) { const v = h("video"); v.src = url; v.controls = true; v.className = "case-midia-el"; prev.appendChild(v); } else { const img = h("img"); img.src = url; img.className = "case-midia-el"; prev.appendChild(img); } };
    atualizarPrev();
    const inp = h("input"); inp.type = "file"; inp.accept = "image/*,video/*";
    const st = h("span", "aet-nota"); st.style.margin = "0";
    inp.addEventListener("change", async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      const cid = idDoCliente(l.Cliente);
      if (!cid) { st.textContent = "Selecione o cliente (cadastrado) antes de anexar."; st.style.color = "#C62828"; inp.value = ""; return; }
      st.style.color = "#1E6B44"; st.textContent = "Enviando…";
      try {
        const r = await DB().enviarArquivo("caseErgo", cid, f);
        const chave = (r && r.chave) ? r.chave : r;
        l[prefixo + "Chave"] = chave; l[prefixo + "Tipo"] = f.type || ""; atualizarPrev(); st.textContent = "Enviado.";
      } catch (e) { console.error("upload case", e); st.textContent = "Falha no envio: " + (e && e.message ? e.message : e); st.style.color = "#C62828"; }
    });
    box.appendChild(prev); box.appendChild(inp); box.appendChild(st);
    return box;
  }

  async function mudarStatus(c, status) {
    if (!podeAprovar()) return;
    if (!podeGravar()) { window.alert("Banco indisponível nesta visualização."); return; }
    const doc = Object.assign({}, c, { Status: status, AprovadoPor: status === "Aprovado" ? emailAtual() : (c.AprovadoPor || ""), AprovadoEm: status === "Aprovado" ? hojeISO() : (c.AprovadoEm || "") });
    delete doc._origem;
    try { await DB().salvar("caseErgo", c._id || c.id, doc, false); await DB().recarregar(["caseErgo"]); if (BI.avisar) BI.avisar("Case " + (status === "Aprovado" ? "aprovado" : "reprovado") + "."); render(); }
    catch (e) { window.alert("Erro: " + (e && e.message ? e.message : e)); }
  }
  async function excluir(c) {
    if (!window.confirm("Excluir este case?")) return;
    try { await DB().excluir("caseErgo", c._id || c.id); await DB().recarregar(["caseErgo"]); render(); }
    catch (e) { window.alert("Erro ao excluir: " + (e && e.message ? e.message : e)); }
  }

  // ---- aprovadores (allowlist)
  function abrirAprovadores() {
    const atual = configAprov();
    const txt = window.prompt("E-mails que podem aprovar cases (separados por vírgula):", atual.join(", "));
    if (txt == null) return;
    const usuarios = txt.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    DB().salvar("caseConfig", "aprovadores", { EmpresaId: "GLOBAL", usuarios }, !(BI.dados.caseConfig || []).some((x) => (x._id || x.id) === "aprovadores"))
      .then(() => DB().recarregar(["caseConfig"])).then(() => { if (BI.avisar) BI.avisar("Aprovadores atualizados."); render(); })
      .catch((e) => window.alert("Erro: " + (e && e.message ? e.message : e)));
  }

  // ---- PPT de 1 slide (padrão Eleva)
  async function gerarPPT(c, botao) {
    if (typeof g.PptxGenJS === "undefined") { window.alert("Biblioteca de PPT não carregou. Tente novamente em instantes."); return; }
    if (botao) { botao.disabled = true; botao.textContent = "Gerando…"; }
    try {
      const pptx = new g.PptxGenJS(); pptx.defineLayout({ name: "W", width: 13.33, height: 7.5 }); pptx.layout = "W";
      const VINHO = "6B2F37", CINZA = "5A5A5A";
      const s = pptx.addSlide(); s.background = { color: "FFFFFF" };
      s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.9, fill: { color: VINHO } });
      s.addText("CASE ERGONÔMICO — ElevaLife", { x: 0.4, y: 0.12, w: 12.5, h: 0.66, color: "FFFFFF", fontSize: 24, bold: true, valign: "middle" });
      s.addText((c.Cliente || "—") + (c.Unidade ? " · " + c.Unidade : "") + (c.PostoTrabalho ? " · " + c.PostoTrabalho : "") + "   |   " + dataBR(c.DataCase), { x: 0.4, y: 1.0, w: 12.5, h: 0.4, color: CINZA, fontSize: 14, bold: true });
      // imagens antes/depois
      const antes = await midiaParaPpt(c.MidiaAntesChave, c.MidiaAntesTipo);
      const depois = await midiaParaPpt(c.MidiaDepoisChave, c.MidiaDepoisTipo);
      s.addText("ANTES", { x: 0.6, y: 1.5, w: 5.8, h: 0.35, color: VINHO, bold: true, fontSize: 14, align: "center" });
      s.addText("DEPOIS", { x: 6.9, y: 1.5, w: 5.8, h: 0.35, color: VINHO, bold: true, fontSize: 14, align: "center" });
      colocarMidia(s, antes, 0.6, 1.9, c.DescricaoAntes);
      colocarMidia(s, depois, 6.9, 1.9, c.DescricaoDepois);
      // risco e impacto
      s.addText([
        { text: "Risco: ", options: { bold: true, color: VINHO } },
        { text: (c.RiscoAntigo || "—") + "  →  " + (c.RiscoAtual || "—"), options: { color: CINZA } },
      ], { x: 0.6, y: 6.2, w: 12.1, h: 0.4, fontSize: 15 });
      s.addText([
        { text: "Impacto: ", options: { bold: true, color: VINHO } },
        { text: (c.ImpactoTipo || "—") + (c.ImpactoDesc ? " — " + c.ImpactoDesc : ""), options: { color: CINZA } },
      ], { x: 0.6, y: 6.7, w: 12.1, h: 0.5, fontSize: 15 });
      await pptx.writeFile({ fileName: "Case - " + (c.Cliente || "cliente") + " - " + (c.DataCase || "") + ".pptx" });
    } catch (e) { console.error("ppt case", e); window.alert("Erro ao gerar PPT: " + (e && e.message ? e.message : e)); }
    finally { if (botao) { botao.disabled = false; botao.textContent = "⬇ Gerar PPT"; } }
  }
  function colocarMidia(s, m, x, y, desc) {
    const W = 5.8, H = 4.0;
    if (m && m.img) { s.addImage({ data: m.img, x, y, w: W, h: H, sizing: { type: "contain", w: W, h: H } }); }
    else {
      s.addShape(g.PptxGenJS ? "rect" : "rect", { x, y, w: W, h: H, fill: { color: "F0ECEC" }, line: { color: "CCCCCC" } });
      // V 2.77 (Alexandre): sem mídia, mostra a descrição digitada do antes/depois.
      const txt = desc ? String(desc) : (m && m.video ? "🎬 Vídeo — ver no sistema" : "— sem mídia —");
      s.addText(txt, { x: x + 0.3, y: y + 0.3, w: W - 0.6, h: H - 0.6, align: desc ? "left" : "center", valign: desc ? "top" : "middle", color: desc ? "5A5A5A" : "888888", fontSize: desc ? 12 : 13 });
    }
  }
  async function midiaParaPpt(chave, tipo) {
    if (!chave) return null;
    if (String(tipo || "").indexOf("video") === 0) return { video: true };
    try { const url = DB().urlArquivo(chave); const resp = await fetch(url, { credentials: "same-origin" }); const blob = await resp.blob(); const data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); }); return { img: data }; }
    catch (e) { console.error("midia ppt", e); return null; }
  }

  // ================================================================= API p/ KPI
  // Cases APROVADOS por cliente+unidade no mês (pela DataCase). Só conta quem tem cliente E unidade.
  function reportadosDoMes(ano, mes) {
    const alvo = ano + "-" + String(mes + 1).padStart(2, "0"); const mapa = {};
    docs().forEach((c) => {
      if ((c.Status || "") !== "Aprovado") return;
      if (mesDe(c.DataCase) !== alvo) return;
      const cc = norm(c.Cliente), u = norm(c.Unidade); if (!cc || !u) return;
      const k = cc + "||" + u; mapa[k] = (mapa[k] || 0) + 1;
    });
    return mapa;
  }

  function cartao(tit, cont) { const c = h("div", "cartao col-12"); if (tit) c.appendChild(h("div", "cartao-titulo", tit)); if (cont) c.appendChild(cont); return c; }
  function hojeISO() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function campo(grid, rot, tipo, val, onIn) { const w = h("label", "case-campo"); w.appendChild(h("span", "aet-rot", rot)); const i = h("input", "kpi-inp kpi-inp-txt"); i.type = tipo || "text"; i.value = val || ""; i.addEventListener("input", () => onIn(i.value)); w.appendChild(i); grid.appendChild(w); return i; }
  function campoSelect(grid, rot, opcoes, val, onCh) { const w = h("label", "case-campo"); w.appendChild(h("span", "aet-rot", rot)); const s = h("select", "kpi-inp"); const o0 = h("option", null, "—"); o0.value = ""; s.appendChild(o0); opcoes.forEach((v) => { const o = h("option", null, v); o.value = v; if (v === val) o.selected = true; s.appendChild(o); }); s.addEventListener("change", () => onCh(s.value)); w.appendChild(s); grid.appendChild(w); return s; }

  // V 2.56 (Alexandre): cases pendentes de aprovação do usuário atual (para a notificação do ADM/aprovador).
  function pendentesAprovacao() { if (!podeAprovar()) return []; return casesVisiveis().filter((c) => (c.Status || "Pendente") === "Pendente"); }
  BI.Cases = { render, reportadosDoMes, podeAprovar, pendentesAprovacao };
})(window);
