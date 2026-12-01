/* ==========================================================================
   S.I.G.E - ElevaLife
   V 2.72 (Alexandre): 1:1 e Feedback.
   - Coordenação › "1:1 e Feedback": o coordenador (Administrador — você, Dani, Felipe)
     vincula os liderados (ergonomistas + os próprios coordenadores) e marca, mês a mês,
     se o 1:1 e o Feedback foram REALIZADOS (dois campos separados).
   - Coordenação › "Dashboard 1:1 e Feedback": previstos x realizados por mês, por
     coordenador e por liderado.
   - Ergonomista › "1:1 e Feedback": o usuário vê o próprio histórico (só leitura).
   Coleções GLOBAIS:
     umUmFeedback : 1 doc por liderado/ano  (id "umum-<email>-<ano>")
     umUmConfig   : doc "vinculos" { liderado(email) -> coordenador(email) }
   ========================================================================== */
(function (g) {
  "use strict";
  const BI = (g.BI = g.BI || {});
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const DB = () => BI.DB;
  const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const MESES_CURTO = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const TIPOS = [["u", "1:1"], ["f", "Feedback"]];

  function ident() { const d = DB(); return (d && d.estado && d.estado.identidade) || null; }
  function meuEmail() { const i = ident(); return String((i && i.email) || "").toLowerCase(); }
  function papel() { const i = ident(); return i ? i.papel : null; }
  const ehAdmin = () => papel() === "Administrador";
  const san = (e) => String(e || "").toLowerCase().replace(/[^a-z0-9]+/g, "_");
  const idDoc = (email, ano) => "umum-" + san(email) + "-" + ano;
  const anoAtual = new Date().getFullYear();
  // V 2.72 (Alexandre): o 1:1 e Feedback só é CONTABILIZADO (notificações, dashboard, e-mail)
  // a partir de janeiro de 2027. Anos anteriores não contam.
  const ANO_INICIO = 2027;
  const contabiliza = (ano) => Number(ano) >= ANO_INICIO;
  const anoBase = Math.max(anoAtual, ANO_INICIO);

  // -------- usuários (lista de pessoas da equipe) --------
  let _usuarios = null;
  async function carregarUsuarios() {
    if (_usuarios) return _usuarios;
    try { const r = await fetch("/api/usuarios", { credentials: "same-origin", cache: "no-store" }); _usuarios = r.ok ? await r.json() : []; }
    catch (e) { _usuarios = []; }
    return _usuarios;
  }
  // nome legível de um e-mail (usuários cadastrados + cadastro de ergonomistas)
  function nomeDe(email) {
    const e = String(email || "").toLowerCase();
    const u = (_usuarios || []).find((x) => String(x.Email || "").toLowerCase() === e);
    if (u && u.Nome) return u.Nome;
    const erg = ((BI.dados && BI.dados.ergonomista) || []).find((x) => String(x.Email || "").toLowerCase() === e);
    if (erg && erg.Nome) return erg.Nome;
    return email || "—";
  }
  // coordenadores = usuários Administrador
  function coordenadores() {
    const set = new Map();
    (_usuarios || []).forEach((u) => { if (u.Papel === "Administrador" && u.Email) set.set(String(u.Email).toLowerCase(), { email: String(u.Email).toLowerCase(), nome: u.Nome || u.Email }); });
    return Array.from(set.values()).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }
  // liderados = toda a equipe interna (Administrador + Consultor): ergonomistas + os coordenadores
  function liderados() {
    const map = new Map();
    (_usuarios || []).forEach((u) => { if ((u.Papel === "Consultor" || u.Papel === "Administrador") && u.Email) { const e = String(u.Email).toLowerCase(); map.set(e, { email: e, nome: u.Nome || u.Email, papel: u.Papel }); } });
    (((BI.dados && BI.dados.ergonomista) || [])).forEach((x) => { const e = String(x.Email || "").toLowerCase(); if (e && !map.has(e)) map.set(e, { email: e, nome: x.Nome || x.Email, papel: "Consultor" }); });
    return Array.from(map.values()).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }

  // -------- dados (vínculos + marcações) --------
  function docsFeedback() { return (BI.dados && BI.dados.umUmFeedback) || []; }
  function docVinculos() { return ((BI.dados && BI.dados.umUmConfig) || []).find((d) => (d._id || d.id) === "vinculos") || null; }
  function vinculos() { const d = docVinculos(); return (d && d.vinculos) || {}; }
  function coordDe(email) { return String(vinculos()[String(email || "").toLowerCase()] || "").toLowerCase(); }
  function docDe(email, ano) { const id = idDoc(email, ano); return docsFeedback().find((d) => (d._id || d.id) === id) || null; }
  function mesesDe(email, ano) { const d = docDe(email, ano); return (d && d.Meses) || {}; }
  function marcado(email, ano, mes, tipo) { const m = mesesDe(email, ano)[mes]; return !!(m && m[tipo]); }
  function anosComDados() { const set = new Set([ANO_INICIO, anoAtual, anoBase]); docsFeedback().forEach((d) => { if (d.Ano) set.add(Number(d.Ano)); }); return Array.from(set).sort((a, b) => a - b); }

  function upsert(colecao, id, doc) { BI.dados = BI.dados || {}; const arr = BI.dados[colecao] = BI.dados[colecao] || []; const rec = Object.assign({}, doc, { _id: id, id: id }); const i = arr.findIndex((d) => (d._id || d.id) === id); if (i >= 0) arr[i] = rec; else arr.push(rec); }

  async function salvarMarcacao(email, ano, mes, tipo, valor) {
    const id = idDoc(email, ano); const ex = docDe(email, ano);
    const meses = Object.assign({}, (ex && ex.Meses) || {});
    meses[mes] = Object.assign({}, meses[mes] || {}); meses[mes][tipo] = !!valor;
    const doc = { EmpresaId: "GLOBAL", Liderado: String(email).toLowerCase(), LideradoNome: nomeDe(email), Coordenador: coordDe(email), Ano: Number(ano), Meses: meses };
    await DB().salvar("umUmFeedback", id, doc, !ex);
    upsert("umUmFeedback", id, doc);
  }
  async function salvarVinculo(email, coordEmail) {
    const ex = docVinculos();
    const v = Object.assign({}, (ex && ex.vinculos) || {});
    if (coordEmail) v[String(email).toLowerCase()] = String(coordEmail).toLowerCase(); else delete v[String(email).toLowerCase()];
    const doc = { EmpresaId: "GLOBAL", vinculos: v };
    await DB().salvar("umUmConfig", "vinculos", doc, !ex);
    upsert("umUmConfig", "vinculos", doc);
  }

  // ================================================================= Coordenação (preencher)
  let anoCoord = anoBase, mesCoord = new Date().getMonth(), filtroCoord = "";
  function renderCoordenacao(area) {
    area.innerHTML = "";
    if (!ehAdmin()) { area.appendChild(vazio("1:1 e Feedback", "Área restrita ao coordenador (Administrador).")); return; }
    if (_usuarios === null) { carregarUsuarios().then(() => { try { renderCoordenacao(area); } catch (e) {} }); area.appendChild(carregando()); return; }
    if (!filtroCoord) filtroCoord = meuEmail();

    const box = h("div", "cartao col-12");
    const cab = h("div", "cadastro-cabecalho"); cab.appendChild(h("div", "cartao-titulo", "1:1 e Feedback"));
    const ctrls = h("div", "kpi-ctrls");
    ctrls.appendChild(rotulo("Ano", selectAnos(anoCoord, (v) => { anoCoord = v; renderCoordenacao(area); })));
    ctrls.appendChild(rotulo("Mês", selectMeses(mesCoord, (v) => { mesCoord = v; renderCoordenacao(area); })));
    const selCo = h("select"); const o0 = h("option", null, "Todos os coordenadores"); o0.value = "__todos"; selCo.appendChild(o0);
    coordenadores().forEach((c) => { const o = h("option", null, c.nome); o.value = c.email; if (c.email === filtroCoord) o.selected = true; selCo.appendChild(o); });
    selCo.addEventListener("change", () => { filtroCoord = selCo.value === "__todos" ? "__todos" : selCo.value; renderCoordenacao(area); });
    ctrls.appendChild(rotulo("Coordenador", selCo));
    cab.appendChild(ctrls); box.appendChild(cab);
    box.appendChild(h("p", "aet-nota", "Marque, para cada liderado, se o 1:1 e o Feedback foram REALIZADOS no mês selecionado — são dois campos separados. As marcações salvam na hora. A tira do ano mostra o histórico (clique num mês para editá-lo). Defina quem coordena quem em “Vínculos”."));
    if (!contabiliza(anoCoord)) box.appendChild(h("p", "umum-aviso", "A contabilização do 1:1 e Feedback (notificações, dashboard e e-mail) começa em janeiro de 2027. " + anoCoord + " não é contabilizado."));

    // ---- vínculos (quem coordena quem) ----
    const det = h("details", "umum-vinc"); const sum = h("summary", null, "Vínculos — quem coordena quem"); det.appendChild(sum);
    const vb = h("div", "umum-vinc-corpo");
    const coords = coordenadores();
    liderados().forEach((p) => {
      const linha = h("div", "umum-vinc-linha");
      linha.appendChild(h("span", "umum-vinc-nome", p.nome + (p.papel === "Administrador" ? " (coordenador)" : "")));
      const sel = h("select"); const z = h("option", null, "— sem coordenador —"); z.value = ""; sel.appendChild(z);
      coords.forEach((c) => { if (c.email === p.email) return; const o = h("option", null, c.nome); o.value = c.email; if (c.email === coordDe(p.email)) o.selected = true; sel.appendChild(o); });
      sel.addEventListener("change", async () => { try { await salvarVinculo(p.email, sel.value); if (BI.avisar) BI.avisar("Vínculo salvo."); renderCoordenacao(area); } catch (e) { if (BI.avisar) BI.avisar("Erro ao salvar vínculo."); } });
      linha.appendChild(sel); vb.appendChild(linha);
    });
    det.appendChild(vb); box.appendChild(det);

    // ---- lista de liderados do coordenador filtrado ----
    const alvos = liderados().filter((p) => {
      const c = coordDe(p.email); if (!c) return filtroCoord === "__todos" ? false : false; // sem coordenador não entra na lista de preenchimento
      return filtroCoord === "__todos" ? true : c === filtroCoord;
    });
    const lista = h("div", "umum-lista");
    if (!alvos.length) { lista.appendChild(h("p", "aet-nota", "Nenhum liderado vinculado a este coordenador. Use “Vínculos” acima para atribuir.")); }
    alvos.forEach((p) => lista.appendChild(cardLiderado(p, area)));
    box.appendChild(lista);
    area.appendChild(box);
  }

  function cardLiderado(p, area) {
    const card = h("div", "umum-card");
    const topo = h("div", "umum-card-topo");
    topo.appendChild(h("div", "umum-card-nome", p.nome));
    topo.appendChild(h("div", "umum-card-sub", "Coordenador: " + (coordDe(p.email) ? nomeDe(coordDe(p.email)) : "—")));
    card.appendChild(topo);
    // checkboxes do mês selecionado
    const linha = h("div", "umum-check-linha");
    TIPOS.forEach(([tp, rot]) => {
      const lb = h("label", "umum-check");
      const cb = h("input"); cb.type = "checkbox"; cb.checked = marcado(p.email, anoCoord, mesCoord, tp);
      cb.addEventListener("change", async () => { cb.disabled = true; try { await salvarMarcacao(p.email, anoCoord, mesCoord, tp, cb.checked); desenharTira(); } catch (e) { cb.checked = !cb.checked; if (BI.avisar) BI.avisar("Erro ao salvar."); } cb.disabled = false; });
      lb.appendChild(cb); lb.appendChild(h("span", null, rot + " realizado")); linha.appendChild(lb);
    });
    linha.appendChild(h("span", "umum-mes-rot", MESES[mesCoord] + " / " + anoCoord)); card.appendChild(linha);
    // tira do ano
    const tira = h("div", "umum-tira"); card.appendChild(tira);
    function desenharTira() {
      tira.innerHTML = "";
      for (let m = 0; m < 12; m++) {
        const cel = h("button", "umum-mes" + (m === mesCoord ? " sel" : "")); cel.type = "button"; cel.title = MESES[m];
        cel.appendChild(h("span", "umum-mes-nome", MESES_CURTO[m]));
        const u = marcado(p.email, anoCoord, m, "u"), f = marcado(p.email, anoCoord, m, "f");
        const dots = h("span", "umum-dots");
        dots.appendChild(ponto(u, "1:1")); dots.appendChild(ponto(f, "Feedback"));
        cel.appendChild(dots);
        cel.addEventListener("click", () => { mesCoord = m; renderCoordenacao(area); });
        tira.appendChild(cel);
      }
    }
    desenharTira();
    return card;
  }
  function ponto(ok, rot) { const s = h("span", "umum-dot " + (ok ? "ok" : "no")); s.title = rot + (ok ? ": realizado" : ": pendente"); return s; }

  // ================================================================= Ergonomista (meu histórico)
  let anoMeu = anoBase;
  function renderMeu(area) {
    area.innerHTML = "";
    const email = meuEmail();
    if (!email) { area.appendChild(vazio("1:1 e Feedback", "Entre com o seu usuário para ver o histórico.")); return; }
    const box = h("div", "cartao col-12");
    const cab = h("div", "cadastro-cabecalho"); cab.appendChild(h("div", "cartao-titulo", "Meu 1:1 e Feedback"));
    const ctrls = h("div", "kpi-ctrls"); ctrls.appendChild(rotulo("Ano", selectAnos(anoMeu, (v) => { anoMeu = v; renderMeu(area); })));
    cab.appendChild(ctrls); box.appendChild(cab);
    const coord = coordDe(email);
    box.appendChild(h("p", "aet-nota", "Acompanhe mês a mês se o seu 1:1 e o seu Feedback foram realizados pelo coordenador. Quem preenche é o coordenador." + (coord ? " Seu coordenador: " + nomeDe(coord) + "." : " Você ainda não tem coordenador vinculado.")));

    const wrap = h("div", "tabela-scroll"); const tb = h("table", "tabela-dados umum-tab");
    const thead = h("thead"); const tr0 = h("tr"); ["Mês", "1:1", "Feedback"].forEach((t) => tr0.appendChild(h("th", null, t))); thead.appendChild(tr0); tb.appendChild(thead);
    const tbody = h("tbody");
    let totU = 0, totF = 0;
    for (let m = 0; m < 12; m++) {
      const u = marcado(email, anoMeu, m, "u"), f = marcado(email, anoMeu, m, "f"); if (u) totU++; if (f) totF++;
      const tr = h("tr");
      tr.appendChild(h("td", null, MESES[m]));
      tr.appendChild(tdStatus(u)); tr.appendChild(tdStatus(f));
      tbody.appendChild(tr);
    }
    tb.appendChild(tbody); wrap.appendChild(tb); box.appendChild(wrap);
    const resumo = h("div", "coord-kpis");
    resumo.appendChild(kpi(totU + " / 12", "1:1 realizados no ano"));
    resumo.appendChild(kpi(totF + " / 12", "Feedbacks realizados no ano"));
    box.appendChild(resumo);
    area.appendChild(box);
  }
  function tdStatus(ok) { const td = h("td"); const s = h("span", "umum-badge " + (ok ? "ok" : "no"), ok ? "Realizado" : "Pendente"); td.appendChild(s); return td; }

  // ================================================================= Dashboard
  let anoDash = anoBase; const graficos = {};
  function renderDashboard(area) {
    area.innerHTML = "";
    if (!ehAdmin()) { area.appendChild(vazio("Dashboard 1:1 e Feedback", "Área restrita ao coordenador (Administrador).")); return; }
    if (_usuarios === null) { carregarUsuarios().then(() => { try { renderDashboard(area); } catch (e) {} }); area.appendChild(carregando()); return; }
    const box = h("div", "cartao col-12");
    const cab = h("div", "cadastro-cabecalho"); cab.appendChild(h("div", "cartao-titulo", "Dashboard 1:1 e Feedback"));
    const ctrls = h("div", "kpi-ctrls"); ctrls.appendChild(rotulo("Ano", selectAnos(anoDash, (v) => { anoDash = v; renderDashboard(area); })));
    cab.appendChild(ctrls); box.appendChild(cab);
    if (!contabiliza(anoDash)) { box.appendChild(h("p", "umum-aviso", "A contabilização do 1:1 e Feedback começa em janeiro de 2027. Selecione 2027 ou um ano posterior para ver os números.")); area.appendChild(box); return; }

    // universo = liderados COM coordenador vinculado
    const alvos = liderados().filter((p) => !!coordDe(p.email));
    const previstoMes = alvos.length; // 1 por liderado por mês (para cada tipo)
    const realU = new Array(12).fill(0), realF = new Array(12).fill(0);
    alvos.forEach((p) => { for (let m = 0; m < 12; m++) { if (marcado(p.email, anoDash, m, "u")) realU[m]++; if (marcado(p.email, anoDash, m, "f")) realF[m]++; } });
    const somaU = realU.reduce((a, b) => a + b, 0), somaF = realF.reduce((a, b) => a + b, 0);
    const prevAno = previstoMes * 12;

    box.appendChild(h("p", "aet-nota", "Previsto = 1 por liderado vinculado, por mês (para 1:1 e para Feedback). " + alvos.length + " liderado(s) vinculado(s) em " + anoDash + "."));
    const cards = h("div", "coord-kpis");
    cards.appendChild(kpi(pctTxt(somaU, prevAno), "1:1 realizados no ano (" + somaU + "/" + prevAno + ")"));
    cards.appendChild(kpi(pctTxt(somaF, prevAno), "Feedbacks realizados no ano (" + somaF + "/" + prevAno + ")"));
    cards.appendChild(kpi(String(previstoMes), "Liderados vinculados (previsto por mês)"));
    box.appendChild(cards);

    // gráfico por mês
    if (typeof Chart !== "undefined") {
      const cvWrap = h("div"); cvWrap.style.cssText = "height:300px;margin:10px 0 4px"; const cv = h("canvas"); cv.id = "umum-graf-mes"; cvWrap.appendChild(cv); box.appendChild(cvWrap);
    } else { box.appendChild(h("p", "aet-nota", "Gráficos indisponíveis (biblioteca não carregou).")); }

    // tabela por mês
    box.appendChild(subtitulo("Por mês"));
    const tbM = tabela(["Mês", "Previsto", "1:1 realizados", "% 1:1", "Feedbacks", "% FB"]);
    for (let m = 0; m < 12; m++) {
      tbM.corpo.appendChild(linhaTab([MESES[m], String(previstoMes), String(realU[m]), pctTxt(realU[m], previstoMes), String(realF[m]), pctTxt(realF[m], previstoMes)]));
    }
    box.appendChild(tbM.wrap);

    // por coordenador
    box.appendChild(subtitulo("Por coordenador (no ano)"));
    const porCoord = {};
    alvos.forEach((p) => { const c = coordDe(p.email); const o = porCoord[c] = porCoord[c] || { n: 0, u: 0, f: 0 }; o.n++; for (let m = 0; m < 12; m++) { if (marcado(p.email, anoDash, m, "u")) o.u++; if (marcado(p.email, anoDash, m, "f")) o.f++; } });
    const tbC = tabela(["Coordenador", "Liderados", "1:1 (real/prev)", "% 1:1", "Feedback (real/prev)", "% FB"]);
    Object.keys(porCoord).sort((a, b) => nomeDe(a).localeCompare(nomeDe(b), "pt-BR")).forEach((c) => { const o = porCoord[c]; const prev = o.n * 12; tbC.corpo.appendChild(linhaTab([nomeDe(c), String(o.n), o.u + " / " + prev, pctTxt(o.u, prev), o.f + " / " + prev, pctTxt(o.f, prev)])); });
    if (!Object.keys(porCoord).length) tbC.corpo.appendChild(linhaTab(["— sem vínculos —", "", "", "", "", ""]));
    box.appendChild(tbC.wrap);

    // por liderado
    box.appendChild(subtitulo("Por liderado (no ano)"));
    const tbL = tabela(["Liderado", "Coordenador", "1:1 / 12", "Feedback / 12"]);
    alvos.forEach((p) => { let u = 0, f = 0; for (let m = 0; m < 12; m++) { if (marcado(p.email, anoDash, m, "u")) u++; if (marcado(p.email, anoDash, m, "f")) f++; } tbL.corpo.appendChild(linhaTab([p.nome, nomeDe(coordDe(p.email)), u + " / 12", f + " / 12"])); });
    box.appendChild(tbL.wrap);

    area.appendChild(box);

    if (typeof Chart !== "undefined") {
      const el = document.getElementById("umum-graf-mes");
      if (graficos.mes) { try { graficos.mes.destroy(); } catch (e) {} }
      try {
        graficos.mes = new Chart(el.getContext("2d"), {
          type: "bar",
          data: { labels: MESES_CURTO, datasets: [
            { label: "Previsto", data: new Array(12).fill(previstoMes), backgroundColor: "#cfd8dc" },
            { label: "1:1 realizados", data: realU, backgroundColor: "#2E7D5B" },
            { label: "Feedbacks realizados", data: realF, backgroundColor: "#1E6B9C" },
          ] },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }, plugins: { legend: { position: "bottom" } } },
        });
      } catch (e) { console.error("umum grafico", e); }
    }
  }

  // -------- helpers de UI --------
  function vazio(tit, txt) { const c = h("div", "cartao col-12"); c.appendChild(h("div", "cartao-titulo", tit)); c.appendChild(h("div", "coord-vazio", txt)); return c; }
  function carregando() { const c = h("div", "cartao col-12"); c.appendChild(h("div", "coord-vazio", "Carregando…")); return c; }
  function rotulo(rot, el) { const l = h("label", "kpi-campo"); l.appendChild(h("span", "aet-rot", rot)); l.appendChild(el); return l; }
  function selectAnos(valor, onCh) { const s = h("select"); anosComDados().forEach((a) => { const o = h("option", null, String(a)); o.value = a; if (a === valor) o.selected = true; s.appendChild(o); }); s.addEventListener("change", () => onCh(Number(s.value))); return s; }
  function selectMeses(valor, onCh) { const s = h("select"); MESES.forEach((m, i) => { const o = h("option", null, m); o.value = i; if (i === valor) o.selected = true; s.appendChild(o); }); s.addEventListener("change", () => onCh(Number(s.value))); return s; }
  function kpi(valor, rot) { const d = h("div", "coord-kpi"); d.appendChild(h("div", "coord-kpi-valor", valor)); d.appendChild(h("div", "coord-kpi-rot", rot)); return d; }
  function subtitulo(t) { return h("div", "aet-subtitulo", t); }
  function pctTxt(real, prev) { if (!prev) return "—"; return Math.round((real / prev) * 100) + "%"; }
  function tabela(cabs) { const wrap = h("div", "tabela-scroll"); const tb = h("table", "tabela-dados umum-tab"); const th = h("thead"); const tr = h("tr"); cabs.forEach((c) => tr.appendChild(h("th", null, c))); th.appendChild(tr); tb.appendChild(th); const corpo = h("tbody"); tb.appendChild(corpo); wrap.appendChild(tb); return { wrap, corpo }; }
  function linhaTab(vals) { const tr = h("tr"); vals.forEach((v, i) => { const td = h("td", null, v); if (i === 0) td.style.fontWeight = "600"; tr.appendChild(td); }); return tr; }

  // V 2.72: pendências de 1:1/feedback de um coordenador num mês (para notificação/e-mail).
  // Usa só os vínculos (umUmConfig) + marcações (umUmFeedback) — não depende de /api/usuarios.
  function pendenciasDoCoordenador(coordEmail, ano, mes) {
    if (!contabiliza(ano)) return [];
    const ce = String(coordEmail || "").toLowerCase(); const v = vinculos(); const out = [];
    Object.keys(v).forEach((lid) => {
      if (String(v[lid] || "").toLowerCase() !== ce) return;
      const u = marcado(lid, ano, mes, "u"), f = marcado(lid, ano, mes, "f");
      if (!u || !f) out.push({ email: lid, nome: nomeDe(lid), falta1a1: !u, faltaFb: !f });
    });
    return out.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }
  // todos os coordenadores com pendência no mês (para o e-mail do dia 15) — [{coord, nome, pendentes:[...] }]
  function pendenciasTodos(ano, mes) {
    const v = vinculos(); const porCoord = {};
    Object.keys(v).forEach((lid) => { const c = String(v[lid] || "").toLowerCase(); if (!c) return; (porCoord[c] = porCoord[c] || []).push(lid); });
    return Object.keys(porCoord).map((c) => ({ coord: c, nome: nomeDe(c), pendentes: pendenciasDoCoordenador(c, ano, mes) })).filter((x) => x.pendentes.length);
  }
  function abrirPreenchimento(coordEmail, ano, mes) {
    if (coordEmail != null) filtroCoord = String(coordEmail).toLowerCase();
    if (ano != null) anoCoord = Number(ano); if (mes != null) mesCoord = Number(mes);
    try { if (BI.Coordenacao && BI.Coordenacao.abrir) BI.Coordenacao.abrir("umum"); } catch (e) {}
  }

  BI.UmUm = { renderCoordenacao, renderDashboard, renderMeu, carregarUsuarios, pendenciasDoCoordenador, pendenciasTodos, abrirPreenchimento, coordDe, nomeDe };
})(typeof window !== "undefined" ? window : this);
