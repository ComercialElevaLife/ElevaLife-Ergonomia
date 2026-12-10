/* ==========================================================================
   S.I.G.E - ElevaLife · V 1.40
   Contabilidade de tempo (BI.Tempo) - alimenta a aba Coordenacao.

   Pedido do Alexandre (V 1.40): saber quanto tempo o usuario levou para
   cadastrar cada entidade (empresa, colaboradores, etc.) e quanto tempo levou
   do inicio ao fim de uma AEP/AET. Medimos OS DOIS:
     - tempo ATIVO de edicao (so conta enquanto a aba esta visivel, com foco e
       com interacao recente - nao conta janela aberta e esquecida);
     - marco de ABERTURA e de SALVAMENTO (relogio de parede) de cada sessao -
       a aba Coordenacao usa a primeira abertura e o ultimo salvamento de um
       mesmo registro como "inicio -> finalizacao".

   Cada SESSAO de trabalho salva gera UM documento na colecao "tempoTrabalho"
   (por EmpresaId). A agregacao por login/categoria e por ciclo de vida fica em
   js/coordenacao.js. Se o registro de tempo falhar, o trabalho do usuario NAO
   e afetado (gravacao best-effort, em segundo plano).
   ========================================================================== */
(function (g) {
  "use strict";
  const BI = (g.BI = g.BI || {});

  const IDLE_MS = 60 * 1000; // sem interacao por 60s = ocioso (nao conta como ativo)
  const sessoes = new Map(); // chaveSessao -> { aberturaEm, ativoMs, ociosoMs, meta }
  let relogio = null;        // instante do ultimo "tick" enquanto ATIVO (ou null)
  let relogioOcioso = null;  // V 1.63: instante do ultimo "tick" enquanto OCIOSO (logado sem interagir)
  let ultimaInteracao = Date.now();

  const agoraIso = () => new Date().toISOString();
  const temFoco = () => (typeof document.hasFocus === "function" ? document.hasFocus() : true);
  const estaAtivo = () => document.visibilityState !== "hidden" && temFoco() && (Date.now() - ultimaInteracao) < IDLE_MS;

  // Distribui o tempo decorrido (desde o ultimo tick) para todas as sessoes
  // abertas, se estava ativo; depois religa/desliga o relogio conforme o estado.
  function tick() {
    const now = Date.now();
    if (relogio != null) {
      const dt = now - relogio;
      if (dt > 0 && sessoes.size) sessoes.forEach((s) => { s.ativoMs += dt; });
    }
    // V 1.63 (Alexandre): o tempo em que esta logado mas NAO interage (aba em
    // segundo plano, sem foco, ou parado ha mais de 60s) conta como OCIOSO em
    // cada sessao aberta - inclusive na sessao "Sistema" (ocioso geral).
    if (relogioOcioso != null) {
      const dt = now - relogioOcioso;
      if (dt > 0 && sessoes.size) sessoes.forEach((s) => { s.ociosoMs += dt; });
    }
    const ativo = estaAtivo() && sessoes.size;
    relogio = ativo ? now : null;
    relogioOcioso = (!ativo && sessoes.size) ? now : null;
  }

  function marcarInteracao() {
    const reativando = (Date.now() - ultimaInteracao) >= IDLE_MS;
    ultimaInteracao = Date.now();
    // Reclassifica o intervalo que passou (fecha o trecho ocioso e religa o
    // relogio ativo). Só precisa ticar quando estava ocioso/parado.
    if (reativando || relogio == null) tick();
  }

  let ligado = false;
  function ligarOuvintes() {
    if (ligado) return; ligado = true;
    document.addEventListener("visibilitychange", tick, { passive: true });
    g.addEventListener("blur", tick, { passive: true });
    g.addEventListener("focus", () => { marcarInteracao(); }, { passive: true });
    ["pointerdown", "keydown", "input", "wheel", "touchstart"].forEach((ev) =>
      document.addEventListener(ev, marcarInteracao, { passive: true, capture: true }));
    // Tick periodico: captura a transicao para ocioso mesmo sem novos eventos.
    setInterval(tick, 5000);
  }

  function identidade() {
    const i = BI.DB && BI.DB.estado && BI.DB.estado.identidade;
    const email = (i && i.email) || "";
    let nome = email;
    const erg = (BI.dados && BI.dados.ergonomista || []).find((e) => e.Email && email && e.Email.toLowerCase() === email.toLowerCase());
    if (erg && erg.Nome) nome = erg.Nome;
    return { email, nome };
  }

  // Inicia (ou reinicia) uma sessao. chave identifica a sessao aberta (ex.:
  // "cad:colaborador", "aet:editor"); meta traz Categoria/Tipo/Ref/posto.
  function iniciar(chave, meta) {
    ligarOuvintes();
    tick();
    sessoes.set(chave, { aberturaEm: agoraIso(), ativoMs: 0, ociosoMs: 0, meta: meta || {} });
    if (relogio == null && estaAtivo()) relogio = Date.now();
  }

  // Atualiza os metadados de uma sessao ja aberta (ex.: ao salvar pela 1a vez
  // descobrimos o RefId definitivo). Mantem o tempo ja acumulado.
  function anotar(chave, meta) {
    const s = sessoes.get(chave);
    if (s) s.meta = Object.assign({}, s.meta, meta || {});
  }

  function temSessao(chave) { return sessoes.has(chave); }

  // Finaliza uma sessao e grava o documento de tempo (best-effort). `extra`
  // sobrescreve/completa os metadados. Nao lanca erro para o chamador.
  function salvar(chave, extra) {
    tick();
    const s = sessoes.get(chave);
    sessoes.delete(chave);
    if (relogio != null && !sessoes.size) relogio = null;
    if (!s) return;
    const meta = Object.assign({}, s.meta, extra || {});
    const quem = identidade();
    const doc = {
      Categoria: meta.Categoria || "Cadastro",
      Tipo: meta.Tipo || "",
      RefId: meta.RefId != null ? String(meta.RefId) : "",
      RefNome: meta.RefNome || "",
      Acao: meta.Acao || "editar",
      Por: quem.email,
      PorNome: quem.nome,
      AtivoMs: Math.max(0, Math.round(s.ativoMs)),
      OciosoMs: Math.max(0, Math.round(s.ociosoMs || 0)),
      AberturaEm: s.aberturaEm,
      SalvoEm: agoraIso(),
      Cliente: meta.Cliente || "",
      Unidade: meta.Unidade || "",
      Setor: meta.Setor || "",
      "Posto Trabalho": meta["Posto Trabalho"] || "",
      Cargo: meta.Cargo || "",
      EmpresaId: meta.EmpresaId || "",
    };
    try {
      const DB = BI.DB;
      if (!DB || !DB.estado || !DB.estado.disponivel || DB.estado.somenteLeitura || !DB.estado.modoApi) return;
      if (!doc.Por) return; // sem login identificado nao ha o que contabilizar
      if (!doc.EmpresaId) { // tenta resolver pela empresa-cliente
        const emp = (BI.dados.cliente || []).find((c) => c.Cliente === doc.Cliente);
        doc.EmpresaId = emp ? (emp.id || emp._id) : "";
      }
      if (!doc.EmpresaId) return; // tempoTrabalho e por EmpresaId - sem ela, nao grava
      const id = (g.crypto && g.crypto.randomUUID) ? g.crypto.randomUUID() : "tmp" + Date.now() + Math.random().toString(36).slice(2, 8);
      Promise.resolve(DB.salvar("tempoTrabalho", id, doc, true)).catch((e) => console.warn("tempoTrabalho", e && e.message));
    } catch (e) { console.warn("tempoTrabalho", e && e.message); }
  }

  function descartar(chave) {
    tick();
    sessoes.delete(chave);
    if (relogio != null && !sessoes.size) relogio = null;
  }

  // ------------------------------------------------------------------
  // V 1.63 (Alexandre): sessao "Sistema" - tempo ATIVO e OCIOSO GERAIS do
  // ergonomista, do login ate sair, independente de ter uma AEP/AET aberta.
  // "Ocioso" = logado mas sem interagir (segundo plano / parado). Quando ele
  // esta mexendo em qualquer tela (analise, plano de acao, cadastro...), aquele
  // tempo conta como ATIVO aqui tambem (nao e' ocioso).
  //
  // Para nao criar um documento a cada flush, usamos UM documento por login/dia
  // (id deterministico) e gravamos sempre o ACUMULADO do dia (o PUT da API faz
  // merge). Ao abrir, semeia do documento do dia ja carregado, para nao perder o
  // acumulado quando a pagina e' recarregada no meio do dia.
  const CHAVE_SISTEMA = "__sistema__";
  const FLUSH_MS = 5 * 60 * 1000;      // grava o acumulado do dia a cada 5 min
  const FLUSH_MIN_MS = 60 * 1000;      // nao grava mais de 1x/min (ao esconder a aba)
  let sistemaDia = null, sistemaDocId = null, flushTimer = null, ouvintesSistema = false, ultimoFlush = 0;

  function hojeYmd() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function empresaSistema() {
    const cli = (BI.dados && BI.dados.cliente) || [];
    const sel = BI.filtros && BI.filtros.Cliente && BI.filtros.Cliente[0];
    let emp = sel ? cli.find((c) => c.Cliente === sel) : null;
    if (!emp) emp = cli[0];
    return emp ? { id: emp.id || emp._id, nome: emp.Cliente } : { id: "", nome: "" };
  }

  function iniciarSistema() {
    if (sessoes.has(CHAVE_SISTEMA)) return;
    const quem = identidade();
    if (!quem.email) return; // sem login identificado nao ha o que contabilizar
    ligarOuvintes();
    tick();
    const dia = hojeYmd();
    sistemaDia = dia;
    sistemaDocId = "sistema|" + quem.email.toLowerCase() + "|" + dia;
    // Semeia do documento do dia (se ja carregado) para somar por cima.
    let ativo0 = 0, ocioso0 = 0;
    try {
      const docs = (BI.dados && BI.dados.tempoTrabalho) || [];
      const ex = docs.find((d) => d.Categoria === "Sistema" && String(d.RefId) === dia && d.Por && d.Por.toLowerCase() === quem.email.toLowerCase());
      if (ex) { ativo0 = Number(ex.AtivoMs) || 0; ocioso0 = Number(ex.OciosoMs) || 0; }
    } catch (e) { /* ignora */ }
    sessoes.set(CHAVE_SISTEMA, { aberturaEm: agoraIso(), ativoMs: ativo0, ociosoMs: ocioso0, meta: { Categoria: "Sistema" } });
    if (relogio == null && estaAtivo()) relogio = Date.now();
    if (!flushTimer) flushTimer = setInterval(flushSistema, FLUSH_MS);
    if (!ouvintesSistema) {
      ouvintesSistema = true;
      // Ao esconder/minimizar: grava o acumulado (no maximo 1x/min para nao
      // escrever demais quando alterna muito de aba). Ao sair: grava sempre.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden" && Date.now() - ultimoFlush >= FLUSH_MIN_MS) flushSistema();
      }, { passive: true });
      g.addEventListener("pagehide", flushSistema, { passive: true });
    }
  }

  function flushSistema() {
    const s = sessoes.get(CHAVE_SISTEMA);
    if (!s) return;
    tick();
    ultimoFlush = Date.now();
    const quem = identidade();
    try {
      const DB = BI.DB;
      if (!DB || !DB.estado || !DB.estado.disponivel || DB.estado.somenteLeitura || !DB.estado.modoApi) return;
      if (!quem.email) return;
      const emp = empresaSistema();
      if (!emp.id) return; // tempoTrabalho e por EmpresaId - sem empresa cadastrada, nada a gravar
      const doc = {
        Categoria: "Sistema", Tipo: "", RefId: sistemaDia, RefNome: "Sessão do sistema " + sistemaDia, Acao: "sessao",
        Por: quem.email, PorNome: quem.nome,
        AtivoMs: Math.max(0, Math.round(s.ativoMs)),
        OciosoMs: Math.max(0, Math.round(s.ociosoMs)),
        AberturaEm: s.aberturaEm, SalvoEm: agoraIso(),
        Cliente: emp.nome, Unidade: "", Setor: "", "Posto Trabalho": "", Cargo: "", EmpresaId: emp.id,
      };
      Promise.resolve(DB.salvar("tempoTrabalho", sistemaDocId, doc, true)).catch((e) => console.warn("tempoTrabalho/sistema", e && e.message));
    } catch (e) { console.warn("tempoTrabalho/sistema", e && e.message); }
    // Virou o dia? zera o acumulador e passa a gravar no documento do novo dia.
    const dia = hojeYmd();
    if (dia !== sistemaDia) {
      sistemaDia = dia;
      sistemaDocId = "sistema|" + (quem.email || "").toLowerCase() + "|" + dia;
      s.aberturaEm = agoraIso(); s.ativoMs = 0; s.ociosoMs = 0;
    }
  }

  BI.Tempo = { iniciar, anotar, salvar, descartar, temSessao, iniciarSistema };
})(window);
