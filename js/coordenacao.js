/* ==========================================================================
   S.I.G.E - ElevaLife · V 1.40
   Aba Coordenacao (so Administrador) - contabilidade de tempo.

   Le a colecao "tempoTrabalho" (gravada por js/tempo.js) e mostra, por login:
     - quanto tempo cada ergonomista levou para cadastrar as entidades
       (empresa, colaboradores, setores, etc.) e nas AEP/AET;
     - o ciclo de vida de cada AEP/AET: do inicio (primeira abertura) ate a
       finalizacao (ultimo salvamento) - relogio de parede - e o tempo ATIVO
       de edicao somado no periodo.

   Cada ergonomista tem (ou tera) o seu proprio login, entao o detalhamento e
   por "Por" (e-mail do login) e por categoria (Cadastro / AEP / AET).
   ========================================================================== */
(function (g) {
  "use strict";
  const BI = (g.BI = g.BI || {});
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // ms -> "1h 05m", "7m 12s", "42s"
  function fmtDur(ms) {
    ms = Math.max(0, Math.round(Number(ms) || 0));
    const s = Math.round(ms / 1000);
    if (s < 60) return s + "s";
    const m = Math.floor(s / 60), rs = s % 60;
    if (m < 60) return m + "m" + (rs ? " " + String(rs).padStart(2, "0") + "s" : "");
    const hh = Math.floor(m / 60), rm = m % 60;
    return hh + "h" + (rm ? " " + String(rm).padStart(2, "0") + "m" : "");
  }
  function fmtData(iso) {
    if (!iso) return "—";
    const d = new Date(iso); if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }
  const ROT_CAT = { Cadastro: "Cadastro", AEP: "AEP", AET: "AET" };
  const ROT_TIPO = {
    cliente: "Empresa (cliente)", unidade: "Unidade", setor: "Setor / GHE", cargo: "Cargo", posto: "Posto de trabalho",
    atividade: "Atividade", colaborador: "Colaborador", ergonomista: "Ergonomista", certificadoCalibracao: "Certificado de calibração",
    diasUteis: "HHT / Dias úteis", mapaRisco: "Mapa de risco", planoAcao: "Plano de ação", absenteismo: "Absenteísmo",
    compativeis: "Restritos / compatíveis", avaliacaoErgonomica: "AEP (inventário)", aet: "AET", modeloLaudo: "Modelo de laudo", laudo: "Laudo",
  };
  const rotTipo = (t) => ROT_TIPO[t] || t || "—";

  // Respeita o filtro global de Cliente (se houver), para o Administrador
  // focar numa empresa. Os demais filtros nao se aplicam a tempo de trabalho.
  function registros() {
    const todos = (BI.dados && BI.dados.tempoTrabalho) || [];
    const f = (BI.filtros && BI.filtros.Cliente) || [];
    if (f.length) return todos.filter((r) => f.indexOf(r.Cliente) !== -1);
    return todos.slice();
  }

  function nomeDe(r) { return r.PorNome || r.Por || "—"; }

  function tabela(colunas, linhas, vazioTxt) {
    const wrap = h("div", "coord-tabela-wrap");
    if (!linhas.length) { wrap.appendChild(h("div", "coord-vazio", vazioTxt || "Sem dados ainda.")); return wrap; }
    const t = h("table", "coord-tabela");
    const thead = h("thead"); const trh = h("tr");
    colunas.forEach((c) => { const th = h("th", c.num ? "num" : null, c.rot); trh.appendChild(th); });
    thead.appendChild(trh); t.appendChild(thead);
    const tb = h("tbody");
    linhas.forEach((ln) => {
      const tr = h("tr");
      colunas.forEach((c) => { const td = h("td", c.num ? "num" : null); const v = c.val(ln); if (v instanceof Node) td.appendChild(v); else td.textContent = v == null ? "" : v; tr.appendChild(td); });
      tb.appendChild(tr);
    });
    t.appendChild(tb); wrap.appendChild(t); return wrap;
  }

  function cartao(titulo, sub, conteudo) {
    const c = h("div", "cartao col-12");
    c.appendChild(h("div", "cartao-titulo", titulo));
    if (sub) c.appendChild(h("div", "coord-sub", sub));
    c.appendChild(conteudo);
    return c;
  }

  function ehAlexandre() {
    const i = BI.DB && BI.DB.estado && BI.DB.estado.identidade;
    return !!(i && String(i.email || "").toLowerCase() === "alexandre.berloffa@elevalife.com.br");
  }

  // V 1.94: a sub-aba "Avaliação de Ergonomistas" (BI.AvalErgo) é montada em
  // separado. "papeis" define quem vê cada sub-aba: a Contabilidade de tempo é
  // só do Administrador; a Avaliação o Administrador avalia e o Consultor vê a
  // própria (somente leitura).
  function renderAvalErgo(area) {
    if (BI.AvalErgo && BI.AvalErgo.render) BI.AvalErgo.render(area);
    else area.appendChild(cartao("Avaliação de Ergonomistas", null, h("div", "coord-vazio", "Módulo de avaliação indisponível.")));
  }
  function renderPainelAvalErgo(area) {
    if (BI.AvalErgo && BI.AvalErgo.renderPainel) BI.AvalErgo.renderPainel(area);
    else area.appendChild(cartao("Painel de avaliações", null, h("div", "coord-vazio", "Módulo de avaliação indisponível.")));
  }
  function renderKpiOp(area) {
    if (BI.KpiOp && BI.KpiOp.renderOperacional) BI.KpiOp.renderOperacional(area);
    else area.appendChild(cartao("KPIs operacionais", null, h("div", "coord-vazio", "Módulo de KPIs indisponível.")));
  }
  // V 2.21 (Alexandre): KPI recorrentes separado em Dashboard (gráficos) e Preenchimento (grade).
  function renderKpiDashboard(area) { if (BI.KpiOp && BI.KpiOp.renderDashboard) BI.KpiOp.renderDashboard(area); else area.appendChild(cartao("Dashboard KPI Recorrentes", null, h("div", "coord-vazio", "Módulo indisponível."))); }
  function renderKpiPreench(area) { if (BI.KpiOp && BI.KpiOp.renderPreenchimento) BI.KpiOp.renderPreenchimento(area); else area.appendChild(cartao("Preenchimento KPI recorrentes", null, h("div", "coord-vazio", "Módulo indisponível."))); }
  function renderKpiInc(area) {
    if (BI.KpiOp && BI.KpiOp.renderInconsistencias) BI.KpiOp.renderInconsistencias(area);
    else area.appendChild(cartao("Inconsistências Sólides", null, h("div", "coord-vazio", "Módulo de KPIs indisponível.")));
  }
  let subAtiva = "tempo";
  const SUBABAS = [
    { chave: "tempo", rotulo: "Contabilidade de tempo", montar: renderContabilidade, papeis: ["Administrador"] },
    { chave: "avaliacao", rotulo: "Avaliação de Ergonomistas", montar: renderAvalErgo, papeis: ["Administrador", "Consultor"] },
    { chave: "painel", rotulo: "Painel de avaliações", montar: renderPainelAvalErgo, papeis: ["Administrador"] },
    { chave: "dashboardkpi", rotulo: "Dashboard KPI Recorrentes", montar: renderKpiDashboard, papeis: ["Administrador"] },
    { chave: "preenchimentokpi", rotulo: "Preenchimento KPI recorrentes", montar: renderKpiPreench, papeis: ["Administrador"] },
    { chave: "inconsistencias", rotulo: "Inconsistências Sólides", montar: renderKpiInc, papeis: ["Administrador"] },
    // V 2.72 (Alexandre): 1:1 e Feedback — preenchimento (por coordenador) e dashboard.
    { chave: "umum", rotulo: "1:1 e Feedback", montar: (area) => { if (BI.UmUm) BI.UmUm.renderCoordenacao(area); }, papeis: ["Administrador"] },
    { chave: "umumdash", rotulo: "Dashboard 1:1 e Feedback", montar: (area) => { if (BI.UmUm) BI.UmUm.renderDashboard(area); }, papeis: ["Administrador"] },
    // V 2.18 (Alexandre): gerar apresentação (PPT) dos KPIs do mês.
    { chave: "apresentacao", rotulo: "Gerar apresentação", montar: (area) => { if (BI.Apresentacao) BI.Apresentacao.render(area); }, papeis: ["Administrador"] },
  ];

  function papelAtual() { const i = BI.DB && BI.DB.estado && BI.DB.estado.identidade; return i ? i.papel : "Administrador"; }
  function subabasVisiveis() { const p = papelAtual(); return SUBABAS.filter((s) => s.papeis.indexOf(p) !== -1); }

  function render() {
    const grade = document.getElementById("grade-coordenacao");
    if (!grade) return;
    grade.innerHTML = "";

    const visiveis = subabasVisiveis();
    if (!visiveis.length) {
      grade.appendChild(cartao("Coordenação", null, h("div", "coord-vazio", "Área restrita à equipe ElevaLife.")));
      return;
    }
    // Garante que a sub-aba ativa é uma das visíveis para o perfil atual.
    if (!visiveis.some((s) => s.chave === subAtiva)) subAtiva = visiveis[0].chave;

    const nav = h("nav", "subnav-cadastro coord-subnav");
    const area = h("div", "coord-area");
    // Com uma só sub-aba visível (ex.: Consultor), não mostra a barra de navegação.
    if (visiveis.length > 1) {
      visiveis.forEach((s) => {
        const b = h("button", "subnav-cadastro-item" + (s.chave === subAtiva ? " ativa" : ""), s.rotulo);
        b.type = "button";
        b.addEventListener("click", () => { subAtiva = s.chave; render(); });
        nav.appendChild(b);
      });
      grade.appendChild(nav);
    }
    grade.appendChild(area);
    (visiveis.find((s) => s.chave === subAtiva) || visiveis[0]).montar(area);
  }

  function renderContabilidade(grade) {
    const regs = registros();

    // ---- KPIs
    // V 1.63: os documentos "Sistema" guardam o ativo/ocioso GERAL por login/dia e
    // NÃO são sessões de trabalho — ficam de fora das contagens de sessões/ativo.
    const regsTrab = regs.filter((r) => r.Categoria !== "Sistema");
    const totalAtivo = regsTrab.reduce((s, r) => s + (Number(r.AtivoMs) || 0), 0);
    const totalOciosoSis = regs.filter((r) => r.Categoria === "Sistema").reduce((s, r) => s + (Number(r.OciosoMs) || 0), 0);
    const porLogin = {}; // Por -> agregado
    regs.forEach((r) => {
      const k = r.Por || "—";
      const a = porLogin[k] || (porLogin[k] = { Por: k, nome: nomeDe(r), ativo: 0, nCad: 0, nAEP: new Set(), nAET: new Set(), ativoCad: 0, ativoAEP: 0, ativoAET: 0, ociosoAEP: 0, ociosoAET: 0, ociosoSis: 0 });
      a.nome = nomeDe(r);
      const ms = Number(r.AtivoMs) || 0, oc = Number(r.OciosoMs) || 0;
      // Sessão geral do sistema: alimenta só o OCIOSO geral (ativo geral não é exibido).
      if (r.Categoria === "Sistema") { a.ociosoSis += oc; return; }
      a.ativo += ms;
      if (r.Categoria === "AEP") { a.ativoAEP += ms; a.ociosoAEP += oc; if (r.RefId) a.nAEP.add(r.RefId); }
      else if (r.Categoria === "AET") { a.ativoAET += ms; a.ociosoAET += oc; if (r.RefId) a.nAET.add(r.RefId); }
      else { a.ativoCad += ms; a.nCad += 1; }
    });
    const logins = Object.values(porLogin).sort((x, y) => y.ativo - x.ativo);

    const kpis = h("div", "cartao col-12");
    const kg = h("div", "coord-kpis");
    const kpi = (valor, rot) => { const d = h("div", "coord-kpi"); d.appendChild(h("div", "coord-kpi-valor", valor)); d.appendChild(h("div", "coord-kpi-rot", rot)); return d; };
    kg.appendChild(kpi(String(regsTrab.length), "Sessões de trabalho registradas"));
    kg.appendChild(kpi(String(logins.length), "Logins (ergonomistas)"));
    kg.appendChild(kpi(fmtDur(totalAtivo), "Tempo ativo total"));
    kg.appendChild(kpi(fmtDur(regsTrab.length ? totalAtivo / regsTrab.length : 0), "Tempo ativo médio por sessão"));
    kg.appendChild(kpi(fmtDur(totalOciosoSis), "Tempo ocioso no sistema (logado sem uso)"));
    const cab = h("div", "coord-cab");
    cab.appendChild(h("div", "cartao-titulo", "Contabilidade de tempo"));
    // "Gerar tempos" - dados de exemplo para apresentação (só para o Alexandre).
    if (ehAlexandre()) {
      const bGerar = h("button", "btn-cad-secundario", "⏱ Gerar tempos (exemplo)");
      bGerar.type = "button";
      bGerar.title = "Cria registros de tempo de exemplo (apresentação). Visível só para você.";
      bGerar.addEventListener("click", () => gerarTemposExemplo(bGerar));
      cab.appendChild(bGerar);
    }
    kpis.appendChild(cab);
    kpis.appendChild(h("div", "coord-sub", "Tempo que cada ergonomista levou para cadastrar e avaliar. “Ativo” conta só enquanto a tela estava em uso (1º plano e com interação); “Ocioso” é o tempo logado sem interagir (sistema em 2º plano ou parado). O ciclo de vida das AEP/AET mede do início (primeira abertura) à finalização (último salvamento)." + ((BI.filtros && BI.filtros.Cliente && BI.filtros.Cliente.length) ? " Filtrado por: " + BI.filtros.Cliente.join(", ") + "." : "")));
    kpis.appendChild(kg);
    grade.appendChild(kpis);

    // ---- Por login
    grade.appendChild(cartao("Por login", "Tempo ativo (em uso) e ocioso (logado sem interagir) de cada ergonomista.", tabela([
      { rot: "Ergonomista", val: (l) => l.nome },
      { rot: "Login", val: (l) => l.Por },
      { rot: "Cadastros", num: true, val: (l) => String(l.nCad) },
      { rot: "AEPs", num: true, val: (l) => String(l.nAEP.size) },
      { rot: "AETs", num: true, val: (l) => String(l.nAET.size) },
      { rot: "Ativo cadastro", num: true, val: (l) => fmtDur(l.ativoCad) },
      { rot: "Ativo AEP", num: true, val: (l) => fmtDur(l.ativoAEP) },
      { rot: "Ativo AET", num: true, val: (l) => fmtDur(l.ativoAET) },
      { rot: "Ativo total", num: true, val: (l) => fmtDur(l.ativo) },
      { rot: "Ocioso AEP", num: true, val: (l) => fmtDur(l.ociosoAEP) },
      { rot: "Ocioso AET", num: true, val: (l) => fmtDur(l.ociosoAET) },
      { rot: "Ocioso sistema", num: true, val: (l) => fmtDur(l.ociosoSis) },
    ], logins, "Nenhum tempo registrado ainda. Assim que a equipe cadastrar ou avaliar com o sistema, o tempo aparece aqui.")));

    // ---- Por tipo de cadastro
    const porTipo = {};
    regs.filter((r) => r.Categoria === "Cadastro").forEach((r) => {
      const k = r.Tipo || "—"; const a = porTipo[k] || (porTipo[k] = { tipo: k, n: 0, ativo: 0 });
      a.n += 1; a.ativo += Number(r.AtivoMs) || 0;
    });
    const tipos = Object.values(porTipo).sort((x, y) => y.ativo - x.ativo);
    grade.appendChild(cartao("Por tipo de cadastro", "Quanto tempo cada tipo de entidade levou para ser cadastrado.", tabela([
      { rot: "Tipo", val: (t) => rotTipo(t.tipo) },
      { rot: "Qtd.", num: true, val: (t) => String(t.n) },
      { rot: "Ativo total", num: true, val: (t) => fmtDur(t.ativo) },
      { rot: "Ativo médio", num: true, val: (t) => fmtDur(t.n ? t.ativo / t.n : 0) },
    ], tipos, "Nenhum cadastro cronometrado ainda.")));

    // ---- Ciclo de vida AEP / AET (inicio -> finalizacao)
    const ciclos = {}; // Categoria|RefId -> agregado
    regs.filter((r) => (r.Categoria === "AEP" || r.Categoria === "AET") && r.RefId).forEach((r) => {
      const k = r.Categoria + "|" + r.RefId;
      const c = ciclos[k] || (ciclos[k] = { cat: r.Categoria, refId: r.RefId, nome: "", ab: null, sv: null, ativo: 0, ocioso: 0, nSess: 0, logins: new Set(), cliente: r.Cliente || "" });
      if (r.RefNome) c.nome = r.RefNome;
      if (!c.cliente && r.Cliente) c.cliente = r.Cliente;
      if (r.AberturaEm && (!c.ab || r.AberturaEm < c.ab)) c.ab = r.AberturaEm;
      if (r.SalvoEm && (!c.sv || r.SalvoEm > c.sv)) c.sv = r.SalvoEm;
      c.ativo += Number(r.AtivoMs) || 0; c.ocioso += Number(r.OciosoMs) || 0; c.nSess += 1;
      if (r.Por) c.logins.add(r.PorNome || r.Por);
    });
    const listaCiclos = Object.values(ciclos).map((c) => {
      const wall = (c.ab && c.sv) ? (new Date(c.sv).getTime() - new Date(c.ab).getTime()) : 0;
      return Object.assign(c, { wall: Math.max(0, wall) });
    }).sort((x, y) => (y.sv || "").localeCompare(x.sv || ""));

    grade.appendChild(cartao("Ciclo de vida das AEP / AET", "Do início (primeira abertura) à finalização (último salvamento). “Ativo” = tempo em uso; “Ocioso” = aberta mas sem interação.", tabela([
      { rot: "Tipo", val: (c) => ROT_CAT[c.cat] || c.cat },
      { rot: "Posto / referência", val: (c) => c.nome || c.refId },
      { rot: "Empresa", val: (c) => c.cliente || "—" },
      { rot: "Quem", val: (c) => Array.from(c.logins).join(", ") || "—" },
      { rot: "Início", val: (c) => fmtData(c.ab) },
      { rot: "Finalização", val: (c) => fmtData(c.sv) },
      { rot: "Duração total", num: true, val: (c) => fmtDur(c.wall) },
      { rot: "Tempo ativo", num: true, val: (c) => fmtDur(c.ativo) },
      { rot: "Tempo ocioso", num: true, val: (c) => fmtDur(c.ocioso) },
      { rot: "Sessões", num: true, val: (c) => String(c.nSess) },
    ], listaCiclos, "Nenhuma AEP/AET cronometrada ainda.")));

    // ---- V 1.54 (Alexandre): Ciclo de vida por FUNÇÃO DO SISTEMA (AEP, AET, Plano
    // de Ação, Psicossocial, Absenteísmo, Restritos, Laudos, Cadastro). Agrega o
    // tempo de todos os registros por módulo. Ordenado do mais rápido (mínima) ao
    // mais demorado (mais complexa), pelo tempo ativo total.
    const FUNCOES_SIGE = [
      { chave: "aep", nome: "AEP (avaliação + inventário de riscos)", tipos: ["avaliacaoErgonomica", "fatorRisco", "mapaRisco"], cats: ["AEP"] },
      { chave: "aet", nome: "AET", tipos: ["aet"], cats: ["AET"] },
      { chave: "plano", nome: "Plano de Ação", tipos: ["planoAcao"] },
      { chave: "psico", nome: "Psicossocial", tipos: ["psicossocial"], cats: ["Psicossocial"] },
      { chave: "absenteismo", nome: "Absenteísmo", tipos: ["absenteismo"] },
      { chave: "restritos", nome: "Restritos / compatíveis", tipos: ["compativeis"] },
      { chave: "laudo", nome: "Laudos", tipos: ["laudo", "modeloLaudo"] },
      { chave: "cadastro", nome: "Cadastro (empresa e estrutura)", tipos: ["cliente", "unidade", "setor", "cargo", "posto", "colaborador", "atividade"] },
    ];
    function funcaoDe(r) {
      for (const f of FUNCOES_SIGE) {
        if ((f.cats && f.cats.indexOf(r.Categoria) !== -1) || (f.tipos && f.tipos.indexOf(r.Tipo) !== -1)) return f.chave;
      }
      return null;
    }
    const aggF = {};
    FUNCOES_SIGE.forEach((f) => { aggF[f.chave] = { nome: f.nome, ativo: 0, nSess: 0, refs: new Set(), ab: null, sv: null, logins: new Set() }; });
    regs.forEach((r) => {
      const fc = funcaoDe(r); if (!fc) return;
      const a = aggF[fc];
      a.ativo += Number(r.AtivoMs) || 0; a.nSess += 1;
      if (r.RefId) a.refs.add(r.RefId);
      if (r.AberturaEm && (!a.ab || r.AberturaEm < a.ab)) a.ab = r.AberturaEm;
      if (r.SalvoEm && (!a.sv || r.SalvoEm > a.sv)) a.sv = r.SalvoEm;
      if (r.Por) a.logins.add(r.PorNome || r.Por);
    });
    const listaFuncoes = FUNCOES_SIGE.map((f) => {
      const a = aggF[f.chave];
      return Object.assign(a, { itens: a.refs.size, medio: a.refs.size ? a.ativo / a.refs.size : 0 });
    }).sort((x, y) => x.ativo - y.ativo);
    grade.appendChild(cartao("Ciclo de vida por função do sistema", "Tempo ativo acumulado em cada função do SIGE (AEP, AET, Plano de Ação, Psicossocial, Absenteísmo, Restritos, Laudos, Cadastro), da mais rápida à mais demorada. “Itens” conta registros distintos trabalhados.", tabela([
      { rot: "Função", val: (f) => f.nome },
      { rot: "Itens", num: true, val: (f) => String(f.itens) },
      { rot: "Sessões", num: true, val: (f) => String(f.nSess) },
      { rot: "Tempo ativo total", num: true, val: (f) => fmtDur(f.ativo) },
      { rot: "Tempo médio por item", num: true, val: (f) => f.itens ? fmtDur(f.medio) : "—" },
      { rot: "Última atividade", val: (f) => fmtData(f.sv) },
      { rot: "Quem", val: (f) => Array.from(f.logins).join(", ") || "—" },
    ], listaFuncoes, "Nenhuma atividade cronometrada ainda.")));
  }

  // ------------------------------------------------------------------ Gerar tempos de exemplo (apresentação)
  // Só para alexandre.berloffa@elevalife.com.br. Cria registros em tempoTrabalho
  // para uma empresa (a filtrada, ou a primeira cadastrada), com vários logins.
  async function gerarTemposExemplo(botao) {
    if (!ehAlexandre()) return;
    const DB = BI.DB;
    if (!DB || !DB.estado || !DB.estado.disponivel || DB.estado.somenteLeitura || !DB.estado.modoApi) {
      window.alert("Banco indisponível nesta visualização — não dá para gerar tempos de exemplo agora.");
      return;
    }
    const filtro = (BI.filtros && BI.filtros.Cliente) || [];
    const clientes = BI.dados.cliente || [];
    const alvo = (filtro.length && clientes.find((c) => c.Cliente === filtro[0])) || clientes[0];
    if (!alvo) { window.alert("Cadastre (ou gere) uma empresa antes de gerar tempos de exemplo."); return; }
    const EmpresaId = alvo.id || alvo._id;
    const cliente = alvo.Cliente;
    if (!window.confirm(`Gerar registros de tempo de EXEMPLO para a empresa “${cliente}”? (para apresentação)`)) return;

    const ergs = (BI.dados.ergonomista || []).filter((e) => e.Email);
    const logins = ergs.length ? ergs.slice(0, 3).map((e) => ({ email: e.Email, nome: e.Nome })) : [
      { email: "felipe.alves@elevalife.com.br", nome: "Felipe Alves da Silva" },
      { email: "alexandre.berloffa@elevalife.com.br", nome: "Alexandre Berloffa" },
      { email: "mariana.costa@elevalife.com.br", nome: "Mariana Costa" },
    ];
    const rnd = (a, b) => a + Math.random() * (b - a);
    const min = 60000, hora = 3600000, dia = 86400000;
    const agora = Date.now();
    const setores = ["Produção", "Expedição", "Administrativo", "Manutenção", "Montagem"];
    const cargos = ["Operador", "Auxiliar", "Analista", "Montador", "Técnico"];
    const tiposCad = [["cliente", "Empresa (cliente)"], ["unidade", "Unidade"], ["setor", "Setor / GHE"], ["colaborador", "Colaborador"], ["cargo", "Cargo"]];
    const docs = [];
    const novoDoc = (o) => {
      const login = o.login;
      docs.push(Object.assign({
        Categoria: "Cadastro", Tipo: "", RefId: "", RefNome: "", Acao: "criar",
        Por: login.email, PorNome: login.nome, AtivoMs: 0, OciosoMs: 0, AberturaEm: "", SalvoEm: "",
        Cliente: cliente, Unidade: "", Setor: "", "Posto Trabalho": "", Cargo: "", EmpresaId,
      }, o.d));
    };
    // cadastros
    for (let i = 0; i < 8; i++) {
      const login = logins[i % logins.length];
      const [tipo, nome] = tiposCad[i % tiposCad.length];
      const ativo = Math.round(rnd(1.5, 9) * min);
      const ab = agora - Math.round(rnd(3, 25) * dia) - ativo - Math.round(rnd(0, 20) * min);
      novoDoc({ login, d: { Tipo: tipo, RefId: "exemplo-" + tipo + "-" + i, RefNome: nome + " " + (i + 1), AtivoMs: ativo, OciosoMs: Math.round(rnd(0.2, 3) * min), AberturaEm: new Date(ab).toISOString(), SalvoEm: new Date(ab + ativo + Math.round(rnd(0, 20) * min)).toISOString() } });
    }
    // AEP: 3 postos, 2 sessões cada (ciclo de vida de dias)
    for (let p = 0; p < 3; p++) {
      const login = logins[p % logins.length];
      const setor = setores[p % setores.length], cargo = cargos[p % cargos.length];
      const refId = "exemplo-aep-" + p, refNome = `${setor} › Posto ${p + 1} › ${cargo}`;
      let ab = agora - Math.round(rnd(10, 30) * dia);
      for (let s = 0; s < 2; s++) {
        const ativo = Math.round(rnd(12, 40) * min);
        docs.push({ Categoria: "AEP", Tipo: "avaliacaoErgonomica", RefId: refId, RefNome: refNome, Acao: s === 0 ? "criar" : "editar", Por: login.email, PorNome: login.nome, AtivoMs: ativo, OciosoMs: Math.round(rnd(5, 25) * min), AberturaEm: new Date(ab).toISOString(), SalvoEm: new Date(ab + ativo + Math.round(rnd(0, 30) * min)).toISOString(), Cliente: cliente, Unidade: "Unidade 1", Setor: setor, "Posto Trabalho": "Posto " + (p + 1), Cargo: cargo, EmpresaId });
        ab += Math.round(rnd(2, 6) * dia);
      }
    }
    // AET: 2 postos, 3 sessões cada (ciclo de vida mais longo, tempo ativo em horas)
    for (let p = 0; p < 2; p++) {
      const login = logins[(p + 1) % logins.length];
      const setor = setores[(p + 2) % setores.length], cargo = cargos[(p + 1) % cargos.length];
      const refId = "exemplo-aet-" + p, refNome = `${setor} › Posto ${p + 1} › ${cargo}`;
      let ab = agora - Math.round(rnd(20, 45) * dia);
      for (let s = 0; s < 3; s++) {
        const ativo = Math.round(rnd(25, 70) * min);
        docs.push({ Categoria: "AET", Tipo: "aet", RefId: refId, RefNome: refNome, Acao: s === 0 ? "criar" : "editar", Por: login.email, PorNome: login.nome, AtivoMs: ativo, OciosoMs: Math.round(rnd(10, 40) * min), AberturaEm: new Date(ab).toISOString(), SalvoEm: new Date(ab + ativo + Math.round(rnd(0, 45) * min)).toISOString(), Cliente: cliente, Unidade: "Unidade 1", Setor: setor, "Posto Trabalho": "Posto " + (p + 1), Cargo: cargo, EmpresaId });
        ab += Math.round(rnd(3, 9) * dia);
      }
    }
    // V 1.63: sessões "Sistema" de exemplo (ativo/ocioso GERAL por login, hoje) — alimenta a coluna "Ocioso sistema".
    const ymdHoje = (() => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();
    logins.forEach((login) => {
      const ativoSis = Math.round(rnd(2, 6) * hora), ocioSis = Math.round(rnd(1, 4) * hora);
      const abSis = agora - ativoSis - ocioSis - Math.round(rnd(0, 2) * hora);
      docs.push({ Categoria: "Sistema", Tipo: "", RefId: ymdHoje, RefNome: "Sessão do sistema " + ymdHoje, Acao: "sessao", Por: login.email, PorNome: login.nome, AtivoMs: ativoSis, OciosoMs: ocioSis, AberturaEm: new Date(abSis).toISOString(), SalvoEm: new Date(agora).toISOString(), Cliente: cliente, Unidade: "", Setor: "", "Posto Trabalho": "", Cargo: "", EmpresaId });
    });

    if (botao) { botao.disabled = true; botao.textContent = "Gerando…"; }
    let n = 0;
    try {
      for (const d of docs) {
        const id = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : "tmp" + Date.now() + Math.random().toString(36).slice(2, 8);
        await DB.salvar("tempoTrabalho", id, d, true);
        n++;
      }
      if (DB.recarregar) await DB.recarregar(["tempoTrabalho"]);
      BI.dados.tempoTrabalho = DB.estado.colecoes.tempoTrabalho;
      if (BI.avisar) BI.avisar(`${n} registros de tempo de exemplo gerados para ${cliente}.`);
    } catch (e) {
      console.error("gerarTempos", e); window.alert("Não foi possível gerar todos os tempos: " + (e && e.message ? e.message : e));
    }
    render();
  }

  // V 1.98 (Alexandre): expõe as sub-abas (já filtradas pelo perfil) e um atalho para
  // abrir uma delas — usado pelo menu suspenso da Coordenação no sidebar (app.js).
  BI.Coordenacao = {
    render,
    subabas: () => subabasVisiveis().map((s) => ({ chave: s.chave, rotulo: s.rotulo })),
    subAtiva: () => subAtiva,
    abrir: (chave) => { const vis = subabasVisiveis(); if (vis.some((s) => s.chave === chave)) subAtiva = chave; render(); },
  };
})(window);
