/* ==========================================================================
   S.I.G.E - ElevaLife
   V 2.74 (Alexandre): Modo apresentação — anonimização GLOBAL.
   Antes, só elementos marcados com .ap-nome/.ap-dinheiro eram ocultos (muitos
   pontos ficavam de fora). Agora, ao ligar o modo apresentação, o sistema varre
   TODO o conteúdo renderizado e troca por apelidos genéricos:
     - nomes de CLIENTE  -> "Cliente 01", "Cliente 02"...
     - nomes de UNIDADE  -> "Unidade 01"...
     - nomes de PESSOAS (ergonomista/avaliador/responsável/gestor...) -> "Pessoa 01"...
     - e-mails (logins)  -> "usuario01@exemplo.com" (ou "•••@exemplo.com" se desconhecido)
     - valores em R$     -> "R$ •••"
   Pega também telas renderizadas DEPOIS (sub-abas, modais) via MutationObserver,
   e é 100% reversível ao desligar (guarda o texto/valor original em cada nó).
   ========================================================================== */
(function (g) {
  "use strict";
  const BI = (g.BI = g.BI || {});

  const RE_EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  const RE_DINHEIRO = /R\$\s?-?\d[\d. ]*(?:,\d{1,2})?/g;
  // campos que costumam guardar NOME de pessoa (para montar a lista de apelidos)
  const CAMPOS_PESSOA = ["Nome", "Ergonomista", "Ergonomista Responsavel", "Ergonomista Responsável", "Avaliador",
    "LideradoNome", "Responsavel Acao", "Responsável Ação", "Autor", "Emitido Por", "Gestor", "Coordenador",
    "Executor", "Responsavel Tecnico", "Responsável Técnico", "Por", "nomeUsuario"];
  const COLECOES_PESSOA = ["ergonomista", "avaliacaoErgonomista", "umUmFeedback", "agendaErgo", "caseErgo",
    "laudo", "aet", "planoAcao", "tempoTrabalho", "contratoCoord"];
  const CAMPOS_EMAIL = ["Email", "E-mail", "EmailErgonomista", "E-mail Responsavel", "E-mail Responsável",
    "Liderado", "EmailResponsavel"];

  const norm = (s) => String(s == null ? "" : s).trim();
  function pad(n) { return String(n).padStart(2, "0"); }

  let ativo = false, observer = null, mapa = null, reNeedles = null, apelidoEmail = null, seqEmail = 0, pend = null;

  // Monta o dicionário original -> apelido a partir dos dados carregados.
  // V 2.99.32 (Alexandre): o nome do PRÓPRIO PROVEDOR (ElevaLife) nunca é anonimizado. Havia um
  // cliente "ElevaLife" no cadastro que virava "Cliente 02"; como a troca é por substring, o rótulo
  // do indicador "Ações ElevaLife" aparecia como "Ações Cliente 02" no modo apresentação. ElevaLife é
  // quem apresenta, não um cliente a esconder — então fica de fora do mapa de apelidos (em qualquer texto).
  const NAO_ANONIMIZAR = new Set(["elevalife", "eleva life"]);
  function construirMapa() {
    const m = new Map(); // chave minúscula -> apelido (preserva 1ª ocorrência)
    const add = (valor, apelidoFn, contador) => {
      const v = norm(valor); if (v.length < 2) return;
      const k = v.toLowerCase(); if (m.has(k)) return;
      if (NAO_ANONIMIZAR.has(k)) return; // nome do provedor (ElevaLife) — nunca vira "Cliente NN"
      m.set(k, apelidoFn(contador.n++));
    };
    const D = (BI.dados) || {};
    const cCli = { n: 1 }, cUni = { n: 1 }, cPes = { n: 1 };
    (D.cliente || []).forEach((c) => add(c.Cliente, (n) => "Cliente " + pad(n), cCli));
    (D.unidade || []).forEach((u) => add(u.Unidade, (n) => "Unidade " + pad(n), cUni));
    const pes = new Set();
    COLECOES_PESSOA.forEach((col) => (D[col] || []).forEach((d) => CAMPOS_PESSOA.forEach((cp) => { const v = norm(d[cp]); if (v && v.length >= 3 && !/@/.test(v) && !/^\d+$/.test(v)) pes.add(v); })));
    // nome do usuário logado também
    try { const i = BI.DB && BI.DB.estado && BI.DB.estado.identidade; if (i && i.nome) pes.add(norm(i.nome)); } catch (e) {}
    Array.from(pes).forEach((v) => add(v, (n) => "Pessoa " + pad(n), cPes));

    // e-mails: mapa estável
    apelidoEmail = new Map(); seqEmail = 0;
    const addEmail = (e) => { const k = norm(e).toLowerCase(); if (!k || apelidoEmail.has(k)) return; apelidoEmail.set(k, "usuario" + pad(++seqEmail) + "@exemplo.com"); };
    COLECOES_PESSOA.concat(["usuarios", "umUmConfig"]).forEach((col) => (D[col] || []).forEach((d) => CAMPOS_EMAIL.forEach((ce) => { if (/@/.test(norm(d[ce]))) addEmail(d[ce]); })));
    try { const i = BI.DB && BI.DB.estado && BI.DB.estado.identidade; if (i && i.email) addEmail(i.email); } catch (e) {}

    mapa = m;
    // lista de needles (literais) ordenada por tamanho desc, para troca segura
    reNeedles = Array.from(m.keys()).map((k) => ({ k, apelido: m.get(k) }))
      .filter((x) => x.k.length >= 2).sort((a, b) => b.k.length - a.k.length);
  }

  function apelidoDeEmail(e) { const k = norm(e).toLowerCase(); return apelidoEmail.get(k) || "•••@exemplo.com"; }

  // Anonimiza uma string. Retorna a nova string (ou a mesma, se nada mudou).
  function anonimizarStr(s) {
    if (!s) return s;
    let out = s;
    // 1) e-mails (antes dos nomes, para não quebrar o padrão)
    if (out.indexOf("@") !== -1) out = out.replace(RE_EMAIL, (e) => apelidoDeEmail(e));
    // 2) nomes de cliente/unidade/pessoa (match por substring, case-insensitive)
    if (reNeedles && reNeedles.length) {
      const low = out.toLowerCase();
      // só varre needles se houver chance (string com letras)
      for (let i = 0; i < reNeedles.length; i++) {
        const { k, apelido } = reNeedles[i];
        let idx = low.indexOf(k);
        if (idx === -1) continue;
        // substitui todas as ocorrências preservando o resto
        let res = ""; let from = 0; const lowOut = out.toLowerCase();
        idx = lowOut.indexOf(k, 0);
        while (idx !== -1) { res += out.slice(from, idx) + apelido; from = idx + k.length; idx = lowOut.indexOf(k, from); }
        res += out.slice(from);
        out = res;
      }
    }
    // 3) valores em dinheiro
    if (out.indexOf("R$") !== -1) out = out.replace(RE_DINHEIRO, "R$ •••");
    return out;
  }

  function anonimizarNo(root) {
    if (!root) return;
    // text nodes — V 2.80: inclui o texto das OPTIONS (selects/filtros nativos). Trocar o texto da
    // option também troca o valor exibido do <select>, de forma reversível (o value não muda).
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        const p = n.parentNode; if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.nodeName; if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA") return NodeFilter.FILTER_REJECT;
        if (p.closest && p.closest("[data-ap-skip]")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nós = []; let cur; while ((cur = tw.nextNode())) nós.push(cur);
    nós.forEach((n) => {
      if (n.__apOrig != null) return; // já anonimizado
      const novo = anonimizarStr(n.nodeValue);
      if (novo !== n.nodeValue) { n.__apOrig = n.nodeValue; n.nodeValue = novo; }
    });
    // inputs de texto/busca e textareas (valor visível)
    const campos = root.querySelectorAll ? root.querySelectorAll('input[type="text"], input[type="search"], input:not([type]), textarea') : [];
    campos.forEach((el) => {
      if (el.dataset.apOrig != null) return;
      const novo = anonimizarStr(el.value);
      if (novo !== el.value) { el.dataset.apOrig = el.value; el.value = novo; }
    });
    // placeholders que carreguem nomes (ex.: "Buscar em Ultragaz…")
    const ph = root.querySelectorAll ? root.querySelectorAll("input[placeholder], textarea[placeholder]") : [];
    ph.forEach((el) => {
      if (el.dataset.apPh != null) return;
      const novo = anonimizarStr(el.getAttribute("placeholder") || "");
      if (novo !== el.getAttribute("placeholder")) { el.dataset.apPh = el.getAttribute("placeholder"); el.setAttribute("placeholder", novo); }
    });
  }

  function restaurarTudo() {
    // text nodes
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    let cur; const nós = []; while ((cur = tw.nextNode())) nós.push(cur);
    nós.forEach((n) => { if (n.__apOrig != null) { n.nodeValue = n.__apOrig; delete n.__apOrig; } });
    document.querySelectorAll("[data-ap-orig]").forEach((el) => { el.value = el.dataset.apOrig; delete el.dataset.apOrig; });
    document.querySelectorAll("[data-ap-ph]").forEach((el) => { el.setAttribute("placeholder", el.dataset.apPh); delete el.dataset.apPh; });
  }

  // V 2.80 (Alexandre): anonimiza também os GRÁFICOS (Chart.js, canvas) — legenda, rótulos de eixo
  // e tooltip. Hook global nos defaults do Chart; vale para todos os gráficos, presentes e futuros.
  function instalarHookGraficos() {
    const C = g.Chart; if (!C || C.__apHook) return;
    const anon = (x) => anonimizarStr(String(x == null ? "" : x));
    const envolve = (r) => (!ativo ? r : (Array.isArray(r) ? r.map(anon) : anon(r)));
    try {
      const lg = C.defaults && C.defaults.plugins && C.defaults.plugins.legend && C.defaults.plugins.legend.labels;
      if (lg && typeof lg.generateLabels === "function") {
        const base = lg.generateLabels;
        lg.generateLabels = function (chart) { const items = base.call(this, chart) || []; if (ativo) items.forEach((it) => { if (it && it.text != null) it.text = anon(it.text); }); return items; };
      }
      // rótulos de eixo (categorias: nomes de cliente/pessoa no eixo X/Y) — via plugin que
      // reescreve os ticks já calculados, no momento do desenho. Reversível (recalculados ao desligar).
      if (typeof C.register === "function") {
        C.register({
          id: "apAnonEixos",
          afterLayout(chart) {
            if (!ativo) return;
            try {
              const scs = chart.scales || {};
              Object.keys(scs).forEach((k) => { (scs[k].ticks || []).forEach((t) => { if (t && t.label != null) t.label = Array.isArray(t.label) ? t.label.map(anon) : anon(t.label); }); });
            } catch (e) { /* */ }
          },
        });
      }
      const tt = C.defaults && C.defaults.plugins && C.defaults.plugins.tooltip && C.defaults.plugins.tooltip.callbacks;
      if (tt) {
        if (typeof tt.title === "function") { const b = tt.title; tt.title = function (it) { return envolve(b.call(this, it)); }; }
        if (typeof tt.label === "function") { const b = tt.label; tt.label = function (it) { return envolve(b.call(this, it)); }; }
      }
      C.__apHook = true;
    } catch (e) { /* nunca quebra o modo apresentação por causa do gráfico */ }
  }
  function atualizarGraficos() {
    const C = g.Chart; if (!C) return;
    try { const insts = C.instances; if (insts) Object.keys(insts).forEach((k) => { try { insts[k].update(); } catch (e) {} }); } catch (e) {}
  }

  function agendar(root) {
    if (!ativo) return;
    clearTimeout(pend);
    pend = setTimeout(() => { try { anonimizarNo(root || document.body); atualizarGraficos(); } catch (e) { /* */ } }, 120);
  }

  function ligar() {
    if (ativo) return; ativo = true;
    construirMapa();
    instalarHookGraficos();
    anonimizarNo(document.body);
    atualizarGraficos();
    if (!observer) {
      observer = new MutationObserver((muts) => {
        if (!ativo) return;
        for (const mt of muts) { if (mt.addedNodes && mt.addedNodes.length) { agendar(); break; } }
      });
    }
    try { observer.observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  function desligar() {
    if (!ativo) return; ativo = false;
    try { observer && observer.disconnect(); } catch (e) {}
    clearTimeout(pend);
    restaurarTudo();
    atualizarGraficos();
  }

  BI.Apresenta = {
    ligar, desligar,
    ativo: () => ativo,
    // reaplica depois de um render (chamado pelo app ao renderizar)
    reaplicar: () => { if (ativo) { construirMapa(); agendar(); } },
    // apelido de um nome/rótulo (para gráficos/canvas, que o DOM não alcança)
    rotulo: (txt) => (ativo ? anonimizarStr(String(txt == null ? "" : txt)) : txt),
    ativoMapa: () => { if (ativo && !mapa) construirMapa(); return ativo; },
  };
})(typeof window !== "undefined" ? window : this);
