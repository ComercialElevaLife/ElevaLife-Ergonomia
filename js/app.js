/* ==========================================================================
   BI Ergonomia - ElevaLife
   CAMADA DE APRESENTACAO (filtros, graficos, tooltips, cadastros reais).
   Le window.BI.dados (mock estatico + colecoes do banco via js/db.js) e usa
   as funcoes puras de window.BI.Calc (js/calc.js) - nunca acessa o mock
   diretamente dentro das funcoes de calculo.
   ========================================================================== */

(function () {
  "use strict";

  // Texto de EXIBICAO com acentuacao correta (ver js/rotulos.js). Nunca usar
  // em chave de dado (nome de campo/valor gravado) - so no que vai pra tela.
  const T = (s) => (window.BI && window.BI.Rotulos ? window.BI.Rotulos.texto(s) : s);

  // V 1.29: filtro unico para todas as abas, com a Origem (AEP, AET ou Psicossocial).
  const ORDEM_FILTROS = ["Ano", "Mes", "Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo", "Atividade", "Origem"];
  const LABELS_FILTRO = {
    "Ano": "Ano", "Mes": "Mês", "Cliente": "Cliente", "Unidade": "Unidade", "Setor": "Setor / GHE",
    "Posto Trabalho": "Posto de Trabalho", "Cargo": "Cargo", "Atividade": "Atividade", "Origem": "Origem",
  };
  // V 1.46 (Alexandre): limite "quase infinito" para laudos (AEP/AET) e arquivos da AET -
  // alguns laudos passam de 15MB. O app não impõe mais um teto prático; o único limite
  // real é o da plataforma (tamanho de requisição do Azure Static Web Apps), fora do nosso código.
  const LIMITE_ARQUIVO_GRANDE = 1024 * 1024 * 1024; // 1 GB
  // Colecoes que tem origem (AEP/AET/Psicossocial): recebem _origem (so em memoria) para o filtro.
  const COLECOES_COM_ORIGEM = { fatorRisco: null, planoAcao: null, avaliacaoErgonomica: "AEP", laudo: null, aet: "AET" };
  function carimbarOrigens() {
    const d = window.BI.dados || {};
    Object.keys(COLECOES_COM_ORIGEM).forEach((c) => {
      const fixo = COLECOES_COM_ORIGEM[c];
      (d[c] || []).forEach((l) => { if (l && typeof l === "object") l._origem = fixo || window.BI.Calc.origemDe(l); });
    });
  }

  const registroGraficos = {};
  // V 2.99.9 (Alexandre): gráficos cujo canvas estava escondido no render (painel do cockpit não ativo).
  // Ficam aqui como {id: config} e são desenhados por desenharPendentes() quando o painel aparece.
  const graficosPendentes = {};
  function desenharPendentes() {
    Object.keys(graficosPendentes).forEach((id) => {
      const canvas = document.getElementById(id);
      if (!canvas || !canvas.getContext || canvas.offsetParent === null) return;
      const config = graficosPendentes[id]; delete graficosPendentes[id];
      if (registroGraficos[id]) { try { registroGraficos[id].destroy(); } catch (e) {} }
      try { registroGraficos[id] = new Chart(canvas.getContext("2d"), config); } catch (e) { console.error("SIGE: falha ao desenhar gráfico pendente " + id, e); }
    });
  }

  // ------------------------------------------------------------------
  // Listas fixas / enums (mesmo pool usado na geracao dos dados ficticios,
  // mantido aqui so para as telas de cadastro - nao e regra de calculo)
  // ------------------------------------------------------------------
  const SETORES_POOL = ["Producao", "Manutencao", "Logistica/Expedicao", "Qualidade", "Almoxarifado", "Administrativo"];
  const SIM_NAO = ["Sim", "Nao"];
  const TURNOS_POOL = ["1o Turno", "2o Turno", "3o Turno"];
  const STATUS_RESTRICAO_POOL = ["Ativa", "Em Avaliacao", "Encerrada"];
  const CATEGORIAS_ACAO_POOL = ["Administrativa", "Engenharia", "Treinamento", "EPI"];
  const GESTAO_ACAO_POOL = ["ElevaLife", "Cliente"];
  const STATUS_EXECUCAO_POOL = [
    { valor: "Nao iniciada", label: "Não iniciada" },
    { valor: "Em andamento", label: "Em andamento" },
    { valor: "Concluida", label: "Concluída" },
    // V 2.92 (Alexandre): preserva "Cancelada" ao abrir a ação no formulário (o cancelamento em si é
    // feito pelo botão "Cancelar" na lista, que exige a justificativa escrita).
    { valor: "Cancelada", label: "Cancelada" },
  ];
  const GENEROS_POOL = ["Masculino", "Feminino"];
  // UFs do Brasil (cadastro ampliado de empresa - ver camposCadastroCliente)
  // e os 4 graus de risco da NR-4 (Quadro I), usado tambem pra dimensionar
  // CIPA/PPRA no sistema de gestao atual da ElevaLife.
  const ESTADOS_BR = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
  // V 1.27 - servicos que a empresa contrata (cada um e uma aba do menu). Aba de
// servico nao contratado continua visivel, mas mostra o aviso para procurar o
// time de especialistas da ElevaLife (ver aplicarServicosContratados).
// V 1.35: um servico por aba do menu. Clientes antigos com "ergo" (Gestao de Risco) contam como tendo
// AEP, AET e Plano de Acao (ver empresaTemServico).
const SERVICOS_SIGE = [
  { valor: "aep", label: "AEP" },
  { valor: "aet", label: "AET" },
  { valor: "psicossocial", label: "Psicossocial" },
  { valor: "ergo", label: "Gestão de Riscos" },
  { valor: "registro", label: "Gestão do Plano de Ação" },
  { valor: "medocup", label: "Gestão de Absenteísmo" },
  { valor: "compativeis", label: "Gestão de Restritos" },
];
const TIPOS_SETOR = ["Setor", "GHE"];
const GRAUS_RISCO_NR4 = ["1", "2", "3", "4"];
  // Pools do pacote "Sistema de Gestao Integrada" (Avaliacao Ergonomica,
  // Inventario de Riscos, Laudos - ver docs/bi-ergonomia-manual.md). Status
  // e Tipo de Laudo seguem o vocabulario visto no sistema legado.
  const STATUS_FATOR_RISCO_POOL = ["A validar", "Em andamento", "Concluido", "Cancelado"];
  const SLA_POOL = ["24 horas", "48 horas", "7 dias", "15 dias", "30 dias", "60 dias", "90 dias"];
  const TIPOS_LAUDO_POOL = ["Laudo", "Certificado de Calibracao"];
  const ACOES_CATEGORIA_MAP = {
    "Rodizio de atividades entre colaboradores": "Administrativa",
    "Pausa ergonomica programada": "Administrativa",
    "Ajuste de altura de bancada/posto": "Engenharia",
    "Treinamento em postura e manuseio de cargas": "Treinamento",
    "Fornecimento de apoio ergonomico (EPI/acessorio)": "EPI",
    "Redesenho de layout do posto de trabalho": "Engenharia",
    "Aquisicao de equipamento auxiliar de movimentacao": "Engenharia",
    "Revisao de metas de producao/ritmo de trabalho": "Administrativa",
  };

  // Tabelas de referencia (estaticas, so consulta) - so Lista CID (Dias
  // Uteis/HHT virou colecao de Registro normal em 28/09/2026 - ver
  // CADASTROS_CONFIG.diasUteis abaixo - porque uma tabela de referencia
  // fixa so cobria as empresas ficticias originais).
  const TABELAS_REFERENCIA = [
    { chave: "listaCID", titulo: "Lista CID", camposData: [] },
  ];
  const estadoTabelasRef = {};

  function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-"); }

  function hojeMeiaNoite() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  // Comparador usado na ordenacao das tabelas de Registro (clicar no
  // cabecalho da coluna) - datas em formato ISO (yyyy-mm-dd) comparam
  // certinho so com < / > (texto), numeros comparam como numero, e o
  // resto cai pro alfabetico (pt-BR, sem diferenciar maiusc./minusc.).
  function compararValoresTabela(a, b, ehData) {
    if (ehData) {
      const av = a || "", bv = b || "";
      return av < bv ? -1 : av > bv ? 1 : 0;
    }
    const an = Number(a), bn = Number(b);
    const ambosNumericos = a !== "" && a !== null && a !== undefined && b !== "" && b !== null && b !== undefined && !Number.isNaN(an) && !Number.isNaN(bn);
    if (ambosNumericos) return an - bn;
    return String(a === null || a === undefined ? "" : a).localeCompare(String(b === null || b === undefined ? "" : b), "pt-BR", { sensitivity: "base" });
  }

  function formatarDataBR(iso) {
    if (!iso) return "-";
    return BI.Datas ? BI.Datas.isoParaBR(iso) : String(iso);
  }

  function hexParaRgba(hex, alpha) {
    if (!hex) return `rgba(150,150,150,${alpha})`;
    const h = hex.replace("#", "");
    const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
    const n = parseInt(full, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function corSurfaceCard() { return window.BI.Calc.resolverCorCSS("var(--card)"); }
  function corGrid() { return window.BI.Calc.resolverCorCSS("var(--grid)"); }
  function corTextoSecundario() { return window.BI.Calc.resolverCorCSS("var(--texto-secundario)"); }

  // ------------------------------------------------------------------
  // Tooltip customizado (unico, reaproveitado por todos os graficos)
  // ------------------------------------------------------------------
  function tooltipExterno(context) {
    const { chart, tooltip } = context;
    const el = document.getElementById("tooltip-flutuante");
    if (tooltip.opacity === 0) { el.style.display = "none"; return; }

    el.innerHTML = "";
    if (tooltip.title && tooltip.title.length) {
      const t = document.createElement("div");
      t.className = "tt-titulo";
      t.textContent = T(tooltip.title.join(" "));
      el.appendChild(t);
    }
    const dataPoints = tooltip.dataPoints || [];
    // Detalhamento maior no hover: numa pizza/rosca (um unico valor por
    // fatia), mostra % do total da rosca; num grafico com varias series na
    // mesma categoria (barra empilhada, por ex.), soma e mostra o Total.
    const ehFatiaUnica = dataPoints.length === 1 && ["pie", "doughnut"].includes(dataPoints[0].chart.config.type);
    // V 1.75: quando a rosca usa tamanho mínimo de fatia (_reais), o tooltip mostra o número real.
    const reaisDe = (ds) => (ds && Array.isArray(ds._reais)) ? ds._reais : (ds && ds.data) || [];
    const totalFatias = ehFatiaUnica
      ? reaisDe(dataPoints[0].dataset).reduce((soma, v) => soma + (Number(v) || 0), 0)
      : 0;
    const totalSerie = dataPoints.reduce((soma, dp) => soma + (Number(dp.raw) || 0), 0);

    dataPoints.forEach((dp) => {
      const linha = document.createElement("div");
      linha.className = "tt-linha";

      const chave = document.createElement("span");
      chave.className = "tt-chave";
      const bg = dp.dataset ? dp.dataset.backgroundColor : null;
      const corChave = Array.isArray(bg) ? bg[dp.dataIndex] : (bg || (dp.dataset && dp.dataset.borderColor) || "#999");
      chave.style.background = corChave;

      const nomeSerie = dp.dataset && dp.dataset.label ? dp.dataset.label : (dp.label || "");
      const rotulo = document.createElement("span");
      rotulo.textContent = T(nomeSerie);

      const valor = document.createElement("span");
      valor.className = "tt-valor";
      const valReal = (dp.dataset && Array.isArray(dp.dataset._reais)) ? dp.dataset._reais[dp.dataIndex] : Number(dp.raw);
      valor.textContent = ehFatiaUnica ? String(valReal) : dp.formattedValue;
      if (ehFatiaUnica && totalFatias > 0) {
        valor.textContent += ` (${((Number(valReal) / totalFatias) * 100).toFixed(1)}%)`;
      }

      linha.appendChild(chave);
      linha.appendChild(rotulo);
      linha.appendChild(valor);
      el.appendChild(linha);
    });

    if (dataPoints.length > 1) {
      const linhaTotal = document.createElement("div");
      linhaTotal.className = "tt-linha tt-linha-total";
      const rotuloTotal = document.createElement("span");
      rotuloTotal.textContent = "Total";
      const valorTotal = document.createElement("span");
      valorTotal.className = "tt-valor";
      valorTotal.textContent = totalSerie.toLocaleString("pt-BR");
      linhaTotal.appendChild(rotuloTotal);
      linhaTotal.appendChild(valorTotal);
      el.appendChild(linhaTotal);
    }

    const rect = chart.canvas.getBoundingClientRect();
    el.style.display = "block";
    let left = rect.left + window.scrollX + tooltip.caretX;
    left = Math.min(Math.max(left, 120), window.innerWidth - 120);
    el.style.left = left + "px";
    el.style.top = rect.top + window.scrollY + tooltip.caretY + "px";
  }

  function configurarChartDefaults() {
    // V 1.43.1: se o Chart.js não carregou, não derruba o sistema - a tela de
    // login e os cadastros continuam funcionando; só os gráficos ficam de fora.
    if (typeof Chart === "undefined") return;
    Chart.defaults.font.family = "'Montserrat', system-ui, -apple-system, sans-serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.color = corTextoSecundario();
    Chart.defaults.responsive = true;
    Chart.defaults.maintainAspectRatio = false;
    Chart.defaults.plugins.legend.display = false;
    Chart.defaults.plugins.tooltip.enabled = false;
    Chart.defaults.plugins.tooltip.external = tooltipExterno;
    Chart.defaults.interaction.mode = "index";
    Chart.defaults.interaction.intersect = false;
    // Rotulos dos eixos com acentuacao (so exibicao; os dados continuam
    // com as chaves originais, usadas no clique/drill-down).
    if (Chart.defaults.scales && Chart.defaults.scales.category) {
      Chart.defaults.scales.category.ticks = Chart.defaults.scales.category.ticks || {};
      Chart.defaults.scales.category.ticks.callback = function (valor) {
        const rotulo = this.getLabelForValue(valor);
        return Array.isArray(rotulo) ? rotulo.map(T) : T(rotulo);
      };
    }

    // Rotulos de dados sempre visiveis nos graficos (pedido do Leo: nao so
    // no hover). Registrado globalmente e ligado por padrao so em barra e
    // pizza/rosca - grafico de linha (serie temporal com muitos pontos)
    // continua so no hover pelo tooltip customizado, senao vira poluicao
    // visual (numero em cima de numero).
    if (window.ChartDataLabels) {
      Chart.register(window.ChartDataLabels);
      Chart.defaults.plugins.datalabels = { display: false };

      // Chart.overrides["bar"]/["doughnut"]/etc so ganham a chave "plugins"
      // se algum plugin/config ja tiver mexido nelas antes - por padrao nao
      // existe, entao criamos aqui pra nao quebrar com "Cannot set
      // properties of undefined (setting 'datalabels')".
      ["bar", "doughnut", "pie", "line"].forEach((tipo) => {
        if (!Chart.overrides[tipo]) Chart.overrides[tipo] = {};
        if (!Chart.overrides[tipo].plugins) Chart.overrides[tipo].plugins = {};
      });

      Chart.overrides.bar.plugins.datalabels = {
        display: true,
        clip: false,
        font: { size: 11, weight: "600" },
        // Barra simples (1 serie): rotulo fora, no fim da barra.
        // Barra empilhada (stack definido): rotulo dentro de cada segmento.
        anchor: (ctx) => (ctx.dataset.stack ? "center" : "end"),
        align: (ctx) => (ctx.dataset.stack ? "center" : "end"),
        color: (ctx) => (ctx.dataset.stack ? "#fff" : corTextoSecundario()),
        formatter: (valor, ctx) => {
          const n = Number(valor);
          if (!n) return "";
          if (ctx.dataset.stack) {
            // Esconde rotulo de segmento minusculo (nao caberia legivel de
            // qualquer forma e so poluiria a barra empilhada).
            const total = (ctx.chart.data.datasets || []).reduce((soma, ds) => soma + (Number(ds.data[ctx.dataIndex]) || 0), 0);
            if (total > 0 && n / total < 0.08) return "";
          }
          return n.toLocaleString("pt-BR");
        },
      };

      // V 2.32 (Alexandre): os rótulos das fatias (número + %) NÃO ficam mais dentro do donut — são
      // desenhados FORA, em todas as fatias, com linha-guia e sem sobreposição, pelo plugin
      // "rotulosFora" (ver abaixo). Aqui o datalabels embutido fica desligado para não duplicar.
      Chart.overrides.doughnut.plugins.datalabels = { display: false };
      Chart.overrides.pie.plugins.datalabels = { display: false };
      Chart.overrides.line.plugins.datalabels = { display: false };
    }
  }

  function criarOuAtualizarGrafico(id, config) {
    // V 1.43.1: sem Chart.js, mostra um aviso no lugar do gráfico em vez de
    // derrubar a renderização inteira (login e cadastros seguem funcionando).
    if (typeof Chart === "undefined") {
      const c = document.getElementById(id);
      if (c && c.parentElement && !c.parentElement.querySelector(".grafico-indisponivel")) {
        const av = document.createElement("div"); av.className = "grafico-indisponivel"; av.textContent = "Gráfico indisponível (biblioteca não carregou)."; c.parentElement.appendChild(av); c.style.display = "none";
      }
      return;
    }
    const canvas = document.getElementById(id);
    // V 1.34: sem o <canvas> (index.html de outra versao em cache, ou grafico retirado) o grafico e ignorado,
    // em vez de derrubar o carregamento do S.I.G.E.
    if (!canvas || !canvas.getContext) { if (registroGraficos[id]) { try { registroGraficos[id].destroy(); } catch (e) {} } delete registroGraficos[id]; console.warn("SIGE: grafico sem canvas no index.html:", id); return; }
    // V 2.99.9 (Alexandre - travamento no boot): o cockpit tem ~5 painéis de serviço com dezenas de
    // gráficos, mas só UM painel fica visível por vez. Renderizar os gráficos dos painéis ESCONDIDOS no
    // boot bloqueava o main thread por ~2-3s (e muito mais em notebook fraco → "Página sem resposta").
    // Agora pulamos o gráfico cujo canvas está escondido (offsetParent nulo = ancestral display:none);
    // ele é criado quando o painel aparece, porque mostrarDash() e os re-renders chamam renderizarTudo
    // com o painel já visível. Guardamos o config pendente para desenhar na hora em que aparecer.
    if (canvas.offsetParent === null) { graficosPendentes[id] = config; return; }
    delete graficosPendentes[id];
    if (registroGraficos[id]) { try { registroGraficos[id].destroy(); } catch (e) {} }
    registroGraficos[id] = new Chart(canvas.getContext("2d"), config);
  }

  function opcoesBarraHorizontalEmpilhada() {
    return {
      indexAxis: "y",
      scales: {
        x: { stacked: true, beginAtZero: true, grid: { color: corGrid(), drawTicks: false }, border: { display: false }, ticks: { precision: 0 } },
        y: { stacked: true, grid: { display: false }, border: { display: false } },
      },
    };
  }

  // ------------------------------------------------------------------
  // Drill-down: clicar em qualquer grafico (fatia, barra, ponto) abre um
  // painel com o detalhamento das linhas brutas por tras daquele numero -
  // reaproveita as MESMAS colunas ja definidas em CADASTROS_CONFIG (chave
  // "mapaRisco"/"planoAcao"/"absenteismo"/"compativeis") para nao duplicar
  // a forma de exibir cada tabela. Pedido do Leo: em vez do popover pequeno
  // que abria colado no clique, um painel maior deslizando da direita pra
  // esquerda (mesmo padrao visual/interacao do painel de Filtros - overlay
  // escurecido atras, ESC ou clique fora fecha).
  // ------------------------------------------------------------------
  let elDrillDown = null;
  let elOverlayDrillDown = null;

  function obterPainelDrillDown() {
    if (elDrillDown) return elDrillDown;

    const overlay = document.createElement("div");
    overlay.className = "overlay-drilldown";
    overlay.id = "overlay-drilldown";
    overlay.hidden = true;
    document.body.appendChild(overlay);
    elOverlayDrillDown = overlay;

    const painel = document.createElement("aside");
    painel.className = "drilldown-painel";
    painel.id = "drilldown-painel";
    painel.setAttribute("aria-hidden", "true");
    const cab = document.createElement("div");
    cab.className = "drilldown-cabecalho";
    const titulos = document.createElement("div");
    titulos.className = "drilldown-titulos";
    const titulo = document.createElement("div");
    titulo.className = "titulo";
    titulo.id = "drilldown-titulo";
    const sub = document.createElement("div");
    sub.className = "sub";
    sub.id = "drilldown-sub";
    titulos.appendChild(titulo);
    titulos.appendChild(sub);
    // Botao "tela cheia" (pedido do Leo 28/09/2026: a area de visualizacao
    // do drill-down fica ruim, cheia de scroll - alterna so a largura do
    // painel entre 640px e 100vw, pra tabelas/graficos largos precisarem
    // de bem menos scroll horizontal).
    const btnExpandir = document.createElement("button");
    btnExpandir.type = "button";
    btnExpandir.className = "drilldown-expandir";
    btnExpandir.setAttribute("aria-label", "Expandir para tela cheia");
    btnExpandir.title = "Tela cheia";
    btnExpandir.textContent = "⛶";
    btnExpandir.addEventListener("click", () => {
      const cheia = painel.classList.toggle("tela-cheia");
      btnExpandir.setAttribute("aria-label", cheia ? "Sair da tela cheia" : "Expandir para tela cheia");
      btnExpandir.title = cheia ? "Sair da tela cheia" : "Tela cheia";
      btnExpandir.textContent = cheia ? "⤡" : "⛶";
    });
    const btnFechar = document.createElement("button");
    btnFechar.type = "button";
    btnFechar.className = "drilldown-fechar";
    btnFechar.setAttribute("aria-label", "Fechar detalhamento");
    btnFechar.textContent = "×";
    btnFechar.addEventListener("click", fecharDrillDown);
    const acoes = document.createElement("div");
    acoes.className = "drilldown-acoes";
    acoes.appendChild(btnExpandir);
    acoes.appendChild(btnFechar);
    cab.appendChild(titulos);
    cab.appendChild(acoes);
    const corpo = document.createElement("div");
    corpo.className = "drilldown-corpo";
    corpo.id = "drilldown-corpo";
    painel.appendChild(cab);
    painel.appendChild(corpo);
    document.body.appendChild(painel);
    elDrillDown = painel;
    return painel;
  }

  function drillDownAberto() {
    return !!elDrillDown && elDrillDown.classList.contains("aberto");
  }

  function fecharDrillDown() {
    if (elDrillDown) { elDrillDown.classList.remove("aberto"); elDrillDown.setAttribute("aria-hidden", "true"); }
    if (elOverlayDrillDown) elOverlayDrillDown.hidden = true;
  }

  document.addEventListener("click", (ev) => {
    if (!drillDownAberto()) return;
    if (ev.target.closest(".drilldown-painel") || ev.target.closest("canvas") || ev.target.closest(".figura-diagrama")) return;
    fecharDrillDown();
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") fecharDrillDown(); });

  // colunas de exibicao por tabela de origem (mesma forma das listas de
  // Cadastros - ver CADASTROS_CONFIG mais abaixo neste arquivo)
  function colunasDrillDown(chave) {
    // V 1.29: risco dos postos calculado pelo Inventario (maior graduacao dos fatores).
    if (chave === "riscoPosto") return { colunas: ["Origem", "Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo", "Risco Global", "Fator Mais Grave", "Fatores", "Dt Avaliacao"], colunasData: ["Dt Avaliacao"], cfg: null };
    const cfg = CADASTROS_CONFIG[chave];
    const extra = chave === "planoAcao" ? ["Status Acao"] : [];
    // V 2.50 (Alexandre - solicitação 6): no drill-down dos gráficos de Avaliações mostra
    // também quem criou (ergonomista) e quando. A AEP já tem essas colunas no cadastro; a AET
    // ganha-as só aqui (ver colunasVirtuais da coleção aet).
    const autor = (chave === "aet" || chave === "avaliacaoErgonomica") ? ["Cadastrado Em", "Cadastrado Por"] : [];
    const colunas = cfg.colunasTabela.concat(extra, autor.filter((c) => cfg.colunasTabela.indexOf(c) === -1));
    return { colunas, colunasData: cfg.colunasData || [], cfg };
  }

  function celulaFormatada(col, linha, colunasData) {
    let v = col === "Origem" ? window.BI.Calc.origemDe(linha) : linha[col];
    if (colunasData.includes(col)) v = formatarDataBR(v);
    else if ((col === "Risco Global" || col === "Graduacao Risco") && v) v = window.BI.Calc.rotuloNivel(v);
    return v === null || v === undefined || v === "" ? "-" : T(String(v));
  }

  // Mesma celula de cima, mas devolvendo um NO pronto pra por na tabela: se o
  // valor bruto da coluna tem cor definida em Calc.COR_STATUS (Risco Global,
  // Graduacao Risco, Status do Inventario de Riscos, Status Restricao etc.),
  // desenha uma "pill" com pontinho colorido - a MESMA cor usada nos graficos
  // do dashboard, pra classificacao ficar visualmente conectada em qualquer
  // tela (pedido do Leo). Sem lista de nomes de coluna aqui: quem decide e
  // Calc.temCorStatus, olhando o valor bruto.
  function noCelula(col, linha, colunasData) {
    const bruto = linha[col];
    const texto = celulaFormatada(col, linha, colunasData);
    if (texto !== "-" && bruto && window.BI.Calc.temCorStatus(bruto)) {
      const span = document.createElement("span");
      span.className = "celula-status";
      const ponto = document.createElement("span");
      ponto.className = "ponto";
      ponto.style.background = window.BI.Calc.corStatus(bruto);
      span.appendChild(ponto);
      span.appendChild(document.createTextNode(texto));
      return span;
    }
    return document.createTextNode(texto);
  }

  // Idem, mas pro valor de "Status Acao" (Plano de Acao) - calculado em
  // runtime, nao existe direto na linha (por isso nao passa por noCelula).
  function noCelulaStatusAcao(statusCalculado) {
    const span = document.createElement("span");
    span.className = "celula-status";
    const ponto = document.createElement("span");
    ponto.className = "ponto";
    ponto.style.background = window.BI.Calc.corStatus(statusCalculado);
    span.appendChild(ponto);
    span.appendChild(document.createTextNode(T(statusCalculado)));
    return span;
  }

  const LIMITE_LINHAS_DRILLDOWN = 50;

  function abrirDrillDown(campoOuTitulo, subtitulo, chave, linhas) {
    const painel = obterPainelDrillDown();
    document.getElementById("drilldown-titulo").textContent = T(campoOuTitulo);
    document.getElementById("drilldown-sub").textContent = subtitulo;

    const corpo = document.getElementById("drilldown-corpo");
    corpo.innerHTML = "";

    if (!linhas.length) {
      const vazio = document.createElement("div");
      vazio.className = "drilldown-vazio";
      vazio.textContent = "Nenhum registro para esta seleção.";
      corpo.appendChild(vazio);
    } else {
      const { colunas, colunasData, cfg: cfgDrill } = colunasDrillDown(chave);
      const hoje = hojeMeiaNoite();
      const scroll = document.createElement("div");
      scroll.className = "tabela-scroll";
      const tabela = document.createElement("table");
      tabela.className = "tabela-dados";
      const thead = document.createElement("thead");
      const trHead = document.createElement("tr");
      colunas.forEach((c) => { const th = document.createElement("th"); th.textContent = T(c); trHead.appendChild(th); });
      thead.appendChild(trHead);
      const tbody = document.createElement("tbody");
      linhas.slice(0, LIMITE_LINHAS_DRILLDOWN).forEach((linha) => {
        const tr = document.createElement("tr");
        colunas.forEach((c) => {
          const td = document.createElement("td");
          if (c === "Status Acao") td.appendChild(noCelulaStatusAcao(window.BI.Calc.statusDaLinhaAcao(linha, hoje)));
          else if (cfgDrill && cfgDrill.colunasVirtuais && cfgDrill.colunasVirtuais[c]) {
            // V 2.50: aplica as colunas virtuais (ex.: "Cadastrado Por" = ergonomista) também
            // no drill-down dos gráficos - antes lia o campo cru e saía sempre "-".
            const v = valorColuna(cfgDrill, c, linha);
            td.textContent = /^\d{4}-\d{2}-\d{2}/.test(String(v || "")) ? formatarDataBR(String(v).slice(0, 10)) : (v == null || v === "" ? "-" : T(String(v)));
          } else td.appendChild(noCelula(c, linha, colunasData));
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      tabela.appendChild(thead);
      tabela.appendChild(tbody);
      scroll.appendChild(tabela);
      corpo.appendChild(scroll);
      if (linhas.length > LIMITE_LINHAS_DRILLDOWN) {
        const nota = document.createElement("div");
        nota.className = "drilldown-nota";
        nota.textContent = `Mostrando ${LIMITE_LINHAS_DRILLDOWN} de ${linhas.length} registros.`;
        corpo.appendChild(nota);
      }
    }

    painel.classList.add("aberto");
    painel.setAttribute("aria-hidden", "false");
    if (elOverlayDrillDown) elOverlayDrillDown.hidden = false;
    corpo.scrollTop = 0;
  }

  // Resolve o elemento REALMENTE sob o cursor (independente do modo de
  // interacao do tooltip, que usa "index"/intersect:false) - clique deve
  // sempre mirar o segmento/barra visualmente clicado.
  function elementoClicado(chart, evt) {
    const els = chart.getElementsAtEventForMode(evt, "nearest", { intersect: true }, false);
    return els && els.length ? els[0] : null;
  }

  // Diagramas corporais (SVG) tambem sao clicaveis: cada rotulo de regiao
  // (js/diagramas.js) recebe um data-regiao - aqui so ligamos o clique
  // apos cada renderizacao (o SVG e recriado via innerHTML a cada vez).
  function ligarCliqueDiagrama(containerId, linhasFonte, campoRegiao, chave, semLado) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.querySelectorAll("[data-regiao]").forEach((g) => {
      const regiao = g.getAttribute("data-regiao");
      const abrir = (ev) => {
        abrirDrillDown(
          `Região corporal - ${regiao}`, "Registros desta região", chave,
          linhasFonte.filter((l) => (semLado ? window.BI.Calc.regiaoSemLado(l[campoRegiao]) : l[campoRegiao]) === regiao), ev
        );
      };
      g.addEventListener("click", abrir);
      g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); abrir(ev); } });
    });
  }

  // Anexa onClick + onHover (cursor) a um objeto de opcoes do Chart.js.
  // `resolver(el, chart)` recebe o elemento clicado e devolve
  // {titulo, subtitulo, chave, linhas} (ou null/undefined para ignorar).
  function comCliqueDrillDown(opcoes, resolver) {
    return Object.assign({}, opcoes, {
      onHover(evt, elements) { evt.native.target.style.cursor = elements.length ? "pointer" : "default"; },
      onClick(evt, elements, chart) {
        const el = (elements && elements[0]) || elementoClicado(chart, evt);
        if (!el) return;
        const res = resolver(el, chart);
        if (!res) return;
        if (res.abrir) { res.abrir(); return; } // V 1.35: drill-down com secoes proprias
        abrirDrillDown(res.titulo, res.subtitulo, res.chave, res.linhas, evt.native || evt);
      },
    });
  }

  // ------------------------------------------------------------------
  // Legendas customizadas (HTML) - substituem a legenda nativa do Chart.js
  // ------------------------------------------------------------------
  function renderizarLegenda(containerId, itens) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = "";
    itens.forEach((it) => {
      const item = document.createElement("div");
      item.className = "item";
      const marca = document.createElement("span");
      marca.className = it.tipo === "linha" ? "marca-linha" : "marca-cor";
      marca.style.background = it.cor;
      const texto = document.createElement("span");
      texto.textContent = T(it.label);
      item.appendChild(marca);
      item.appendChild(texto);
      el.appendChild(item);
    });
  }

  // ------------------------------------------------------------------
  // Componente generico: dropdown multi-selecao com caixas de selecao
  // embutidas (usado na barra de filtros globais e nos filtros de pagina).
  // Cada campo guarda um ARRAY de valores selecionados em `estado[campo]`
  // (array vazio = "Todos") - varios valores marcados no mesmo campo
  // trazem a UNIAO das variacoes (OR); campos diferentes se combinam em E.
  // ------------------------------------------------------------------
  const paineisMultiSelectAbertos = new Set();

  function fecharPaineisMultiSelect(exceto) {
    paineisMultiSelectAbertos.forEach((campoId) => {
      if (campoId === exceto) return;
      const painel = document.getElementById("painel-" + campoId);
      const botao = document.getElementById("botao-" + campoId);
      if (painel) painel.hidden = true;
      if (botao) botao.setAttribute("aria-expanded", "false");
      paineisMultiSelectAbertos.delete(campoId);
    });
  }
  document.addEventListener("click", (ev) => {
    if (ev.target.closest(".multi-select")) return;
    fecharPaineisMultiSelect(null);
  });

  // Cria (uma unica vez) a estrutura DOM de um filtro multi-selecao.
  // `aoMudar` e chamado apos qualquer alteracao no array `estado[campo]`.
  function criarMultiSelect(campoId, rotuloCampo, estado, campo, aoMudar) {
    const div = document.createElement("div");
    div.className = "campo-filtro campo-filtro-multi";

    const label = document.createElement("label");
    label.textContent = T(rotuloCampo);
    label.setAttribute("for", "botao-" + campoId);
    div.appendChild(label);

    const wrap = document.createElement("div");
    wrap.className = "multi-select";
    wrap.dataset.campo = campoId;

    const botao = document.createElement("button");
    botao.type = "button";
    botao.id = "botao-" + campoId;
    botao.className = "multi-select-botao";
    botao.setAttribute("aria-haspopup", "listbox");
    botao.setAttribute("aria-expanded", "false");
    const textoBotao = document.createElement("span");
    textoBotao.className = "multi-select-texto";
    textoBotao.textContent = "Todos";
    const seta = document.createElement("span");
    seta.className = "multi-select-seta";
    seta.setAttribute("aria-hidden", "true");
    seta.textContent = "▾";
    botao.appendChild(textoBotao);
    botao.appendChild(seta);
    botao.addEventListener("click", () => {
      const estaAberto = !painel.hidden;
      fecharPaineisMultiSelect(estaAberto ? null : campoId);
      painel.hidden = estaAberto;
      botao.setAttribute("aria-expanded", String(!estaAberto));
      if (!estaAberto) paineisMultiSelectAbertos.add(campoId); else paineisMultiSelectAbertos.delete(campoId);
    });

    const painel = document.createElement("div");
    painel.id = "painel-" + campoId;
    painel.className = "multi-select-painel";
    painel.hidden = true;
    painel.setAttribute("role", "listbox");

    const topo = document.createElement("div");
    topo.className = "multi-select-topo";
    const btnTodos = document.createElement("button");
    btnTodos.type = "button";
    btnTodos.textContent = "Marcar todos";
    btnTodos.addEventListener("click", () => {
      const cbs = painel.querySelectorAll('input[type="checkbox"]');
      estado[campo] = Array.from(cbs).map((cb) => cb.value);
      cbs.forEach((cb) => { cb.checked = true; });
      aoMudar();
    });
    const btnNenhum = document.createElement("button");
    btnNenhum.type = "button";
    btnNenhum.textContent = "Limpar";
    btnNenhum.addEventListener("click", () => {
      estado[campo] = [];
      painel.querySelectorAll('input[type="checkbox"]').forEach((cb) => { cb.checked = false; });
      aoMudar();
    });
    topo.appendChild(btnTodos);
    topo.appendChild(btnNenhum);

    const lista = document.createElement("div");
    lista.className = "multi-select-lista";

    painel.appendChild(topo);
    painel.appendChild(lista);
    wrap.appendChild(botao);
    wrap.appendChild(painel);
    div.appendChild(wrap);

    div._refs = { botao, textoBotao, painel, lista };
    return div;
  }

  // Reconcilia as opcoes disponiveis (cascata) e o texto do botao de um
  // multi-select ja criado, SEM recriar a estrutura - preserva o painel
  // aberto/fechado enquanto o usuario marca varias caixas em sequencia.
  function atualizarMultiSelect(div, estado, campo, opcoesValor, formatarOpcao) {
    const { textoBotao, lista } = div._refs;
    const selecionadosValidos = (estado[campo] || []).filter((v) => opcoesValor.includes(v));
    estado[campo] = selecionadosValidos;

    lista.innerHTML = "";
    opcoesValor.forEach((v) => {
      const item = document.createElement("label");
      item.className = "multi-select-item";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.value = v;
      cb.checked = selecionadosValidos.includes(v);
      cb.addEventListener("change", () => {
        const arr = estado[campo].slice();
        if (cb.checked) { if (!arr.includes(v)) arr.push(v); }
        else { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); }
        estado[campo] = arr;
        div._aoMudar();
      });
      const texto = document.createElement("span");
      texto.textContent = T(formatarOpcao ? formatarOpcao(v) : v);
      item.appendChild(cb);
      item.appendChild(texto);
      lista.appendChild(item);
    });

    if (!selecionadosValidos.length) textoBotao.textContent = "Todos";
    else if (selecionadosValidos.length === 1) textoBotao.textContent = T(formatarOpcao ? formatarOpcao(selecionadosValidos[0]) : selecionadosValidos[0]);
    else textoBotao.textContent = `${selecionadosValidos.length} selecionados`;
  }

  // ------------------------------------------------------------------
  // Filtros globais (UI) - valem para TODAS as telas (Ergo/Med Ocup/
  // Compativeis leem o mesmo window.BI.filtros a cada renderizacao).
  // ------------------------------------------------------------------
  const multiSelectsGlobais = {};

  function montarBarraFiltros() {
    const container = document.getElementById("barra-filtros");
    container.innerHTML = "";
    ORDEM_FILTROS.forEach((campo) => {
      const campoId = "filtro-" + slug(campo);
      const div = criarMultiSelect(campoId, LABELS_FILTRO[campo], window.BI.filtros, campo, () => {
        atualizarOpcoesFiltros();
        renderizarTudo();
      });
      div._aoMudar = () => { atualizarOpcoesFiltros(); renderizarTudo(); };
      multiSelectsGlobais[campo] = div;
      container.appendChild(div);
    });

    const btnLimpar = document.createElement("button");
    btnLimpar.type = "button";
    btnLimpar.className = "btn-limpar-filtros";
    btnLimpar.textContent = "Limpar filtros";
    btnLimpar.addEventListener("click", limparFiltros);
    container.appendChild(btnLimpar);

    const chip = document.createElement("div");
    chip.className = "chip-contagem";
    chip.id = "chip-contagem-postos";
    container.appendChild(chip);
  }

  // Tabela do cadastro-mestre que alimenta cada dimensao do filtro (ver
  // opcoesDeFiltro em js/calc.js) - cada nivel aparece no filtro assim que e
  // cadastrado, mesmo sem nenhum registro operacional (Mapa de Risco/
  // Avaliacao) lancado ainda. Bug critico relatado pelo Leo 02/10/2026.
  // V 1.28: o filtro mostra so as empresas vinculadas ao usuario (Usuarios › Empresas vinculadas).
  // Administrador sem nenhuma empresa marcada continua vendo todas.
  function empresasDoFiltro() {
    const i = window.BI.DB && window.BI.DB.estado.identidade;
    const v = i && Array.isArray(i.empresasVinculadas) ? i.empresasVinculadas.filter(Boolean) : [];
    return v.length ? new Set(v) : null;
  }
  function dadosCadastroPorNivelFiltro() {
    const ids = empresasDoFiltro();
    const so = (lista, ehCliente) => (!ids ? lista : (lista || []).filter((l) => ids.has(ehCliente ? (l.id || l._id || l.EmpresaId) : l.EmpresaId)));
    return {
      Cliente: so(window.BI.dados.cliente, true),
      Unidade: so(window.BI.dados.unidade),
      Setor: so(window.BI.dados.setor),
      "Posto Trabalho": so(window.BI.dados.posto),
      Cargo: so(window.BI.dados.cargo),
      Atividade: so(window.BI.dados.atividade),
    };
  }

  // Campos de data que alimentam o filtro Ano/Mes, por colecao.
  const DATAS_FILTRO = {
    mapaRisco: ["Dt Avaliacao"], planoAcao: ["Dt Programada", "Dt Conclusao"], absenteismo: ["Dt Afastamento"],
    diasUteis: ["Ano/Mes Uteis"], compativeis: ["Inicio Restricao"], avaliacaoErgonomica: ["Data Avaliacao"],
    fatorRisco: ["Dt Identificacao"], laudo: ["Emitido Em"], aet: ["Data Analise"],
  };
  function mesesComDados() {
    const set = new Set();
    Object.keys(DATAS_FILTRO).forEach((colecao) => {
      (window.BI.dados[colecao] || []).forEach((linha) => {
        DATAS_FILTRO[colecao].forEach((campo) => {
          const v = linha[campo];
          if (v && /^\d{4}-\d{2}/.test(String(v))) set.add(String(v).slice(0, 7));
        });
      });
    });
    return Array.from(set).sort();
  }

  function atualizarOpcoesFiltros() {
    const opcoes = window.BI.Calc.opcoesDeFiltro(dadosCadastroPorNivelFiltro(), window.BI.filtros);
    // V 1.1: Ano/Mes vem das datas realmente lancadas nos registros (nunca
    // mais de uma lista fixa). Meses: so os dos anos selecionados.
    const todosMeses = mesesComDados();
    const anos = window.BI.Calc.anosDisponiveis(todosMeses);
    const anosSel = window.BI.filtros["Ano"] || [];
    const meses = window.BI.Calc.mesesDisponiveis(anosSel.length ? todosMeses.filter((m) => anosSel.includes(m.slice(0, 4))) : todosMeses);
    ORDEM_FILTROS.forEach((campo) => {
      const div = multiSelectsGlobais[campo];
      if (!div) return;
      if (campo === "Ano") {
        atualizarMultiSelect(div, window.BI.filtros, campo, anos);
      } else if (campo === "Mes") {
        atualizarMultiSelect(div, window.BI.filtros, campo, meses, (mm) => window.BI.Calc.rotuloMes(mm));
      } else if (campo === "Origem") {
        atualizarMultiSelect(div, window.BI.filtros, campo, window.BI.Calc.ORIGENS);
      } else {
        atualizarMultiSelect(div, window.BI.filtros, campo, opcoes[campo]);
      }
    });
    atualizarBadgeFiltros();
    // Protegido com try/catch: tema por Cliente e cosmetico (logo + cor da
    // borda) - um erro inesperado aqui (ex.: formato de Logotipo que ainda
    // nao previ) NUNCA pode impedir o resto dos filtros de funcionar.
    // Bug critico relatado pelo Leo 02/10/2026: selecionar um Cliente
    // "travava" o filtro - causa raiz ainda em investigacao, mas esse
    // try/catch garante que o filtro em si nunca quebra de novo por causa
    // desta funcao, mesmo que a causa raiz nao tenha sido 100% replicada.
    try {
      atualizarTemaCliente();
    } catch (e) {
      console.error("Tema por cliente falhou (filtros continuam funcionando normalmente):", e);
    }
  }

  // ------------------------------------------------------------------
  // Tema visual por Cliente filtrado: quando o usuario filtra exatamente 1
  // Cliente (ver filtro "Cliente" em ORDEM_FILTROS) e esse cliente tem
  // Logotipo cadastrado (camposCadastroCliente/Logotipo), mostra o
  // logotipo na barra superior e tematiza a borda dos cartoes (var CSS
  // --cor-cliente-ativa) com a cor dominante lida do proprio logotipo -
  // pedido do Leo 02/10/2026. Com 0 ou 2+ clientes filtrados, volta ao
  // tema padrao (--linha / sem logo).
  // ------------------------------------------------------------------
  function corDominanteDeImagem(img) {
    try {
      const w = 48, h = 48; // reduz a imagem antes de ler - mais rapido e
      // suaviza ruido de anti-aliasing nas bordas do desenho.
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const { data } = ctx.getImageData(0, 0, w, h);
      // Quantiza cada pixel em um "balde" (passos de 24 por canal) e acha o
      // balde mais frequente - mais robusto que uma media simples, que
      // tende a enlamear logotipos com mais de uma cor. Ignora pixels quase
      // transparentes (fundo do PNG) e quase branco/quase preto (fundo
      // solido ou contorno, raramente a cor "de marca" do cliente).
      const passo = 24;
      const baldes = new Map();
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 40) continue;
        if (r > 240 && g > 240 && b > 240) continue;
        if (r < 15 && g < 15 && b < 15) continue;
        const chave = (r / passo | 0) + "," + (g / passo | 0) + "," + (b / passo | 0);
        const atual = baldes.get(chave);
        if (atual) { atual.r += r; atual.g += g; atual.b += b; atual.n += 1; }
        else baldes.set(chave, { r, g, b, n: 1 });
      }
      let melhor = null;
      baldes.forEach((v) => { if (!melhor || v.n > melhor.n) melhor = v; });
      if (!melhor) return null;
      return "rgb(" + Math.round(melhor.r / melhor.n) + ", " + Math.round(melhor.g / melhor.n) + ", " + Math.round(melhor.b / melhor.n) + ")";
    } catch (e) {
      // Nao deveria acontecer (arquivo servido pela nossa propria API,
      // mesma origem - canvas nunca fica "tainted"), mas protege mesmo
      // assim: sem cor lida, so nao tematiza, nao quebra a tela.
      console.warn("Não foi possível ler a cor do logotipo do cliente:", e);
      return null;
    }
  }

  function aplicarTemaCliente(cor) {
    if (cor) document.documentElement.style.setProperty("--cor-cliente-ativa", cor);
    else document.documentElement.style.removeProperty("--cor-cliente-ativa");
  }

  function atualizarTemaCliente() {
    const badge = document.getElementById("logo-cliente-ativo");
    const img = document.getElementById("logo-cliente-ativo-img");
    if (!badge || !img) return;

    const selecionados = window.BI.filtros.Cliente || [];
    if (selecionados.length !== 1) {
      badge.hidden = true;
      img.removeAttribute("src");
      delete img.dataset.chaveAtual;
      aplicarTemaCliente(null);
      return;
    }

    const doc = (window.BI.dados.cliente || []).find((c) => c.Cliente === selecionados[0]);
    const logo = doc && doc.Logotipo;
    if (!logo || !logo.chave) {
      badge.hidden = true;
      img.removeAttribute("src");
      delete img.dataset.chaveAtual;
      aplicarTemaCliente(null);
      return;
    }

    badge.hidden = false;
    badge.title = "Cliente filtrado: " + selecionados[0];
    img.alt = "Logo de " + selecionados[0];
    if (img.dataset.chaveAtual !== logo.chave) {
      img.dataset.chaveAtual = logo.chave;
      img.onload = () => aplicarTemaCliente(corDominanteDeImagem(img));
      img.onerror = () => aplicarTemaCliente(null);
      img.src = window.BI.DB.urlArquivo(logo.chave);
    }
  }

  function limparFiltros() {
    ORDEM_FILTROS.forEach((c) => { window.BI.filtros[c] = []; });
    atualizarOpcoesFiltros();
    renderizarTudo();
  }

  // ------------------------------------------------------------------
  // Renderizadores - Dashboard "Ergo"
  // ------------------------------------------------------------------

  // ------------------------------------------------------------------
  // V 1.35: filtro de origem por aba (Gestao de Riscos e Plano de Acao), aplicado DEPOIS do filtro geral.
  // ------------------------------------------------------------------
  const estadoOrigemAba = { ergo: "", registro: "" };
  const ORIGENS_ABA = [["", "Todas"], ["AEP", "Riscos AEP"], ["AET", "Riscos AET"], ["Psicossocial", "Psicossocial"]];
  function montarBarrasOrigem() {
    document.querySelectorAll(".barra-origem-aba").forEach((barra) => {
      const aba = barra.dataset.abaOrigem; barra.innerHTML = "";
      const rot = document.createElement("span"); rot.className = "barra-origem-rotulo"; rot.textContent = "Origem:"; barra.appendChild(rot);
      ORIGENS_ABA.forEach(([v, t]) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "chip-origem" + (estadoOrigemAba[aba] === v ? " ativa" : ""); b.textContent = aba === "registro" && v ? t.replace("Riscos ", "Ações ") : t;
        b.addEventListener("click", () => { estadoOrigemAba[aba] = v; montarBarrasOrigem(); renderizarTudo(); });
        barra.appendChild(b);
      });
      const nota = document.createElement("span"); nota.className = "barra-origem-nota"; nota.textContent = "vale depois do filtro geral"; barra.appendChild(nota);
    });
  }
  function porOrigemAba(lista, aba) {
    const sel = estadoOrigemAba[aba]; if (!sel) return lista;
    return (lista || []).filter((l) => window.BI.Calc.origemDe(l) === sel);
  }

  // Rosca por nivel de risco com o total no centro (V 1.35: Risco Global e Inventario).
  const pluginTotalCentro = {
    id: "totalCentro",
    afterDraw(chart, _a, opts) {
      const meta = chart.getDatasetMeta(0); if (!meta || !meta.data || !meta.data.length) return;
      const ds0 = chart.data.datasets[0] || {};
      const { x, y } = meta.data[0]; const ctx = chart.ctx;
      // V 1.75: usa o total real passado em opts.total (quando a rosca usa tamanho mínimo de fatia).
      const total = (opts && typeof opts.total === "number") ? opts.total : (Array.isArray(ds0._reais) ? ds0._reais : (ds0.data || [])).reduce((a, b) => a + (Number(b) || 0), 0);
      ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = window.BI.Calc.resolverCorCSS("var(--texto)") || "#3a2b2b"; ctx.font = "700 26px Montserrat, sans-serif"; ctx.fillText(String(total), x, y - 7);
      ctx.fillStyle = window.BI.Calc.resolverCorCSS("var(--texto-secundario)") || "#8a7a78"; ctx.font = "600 10.5px Montserrat, sans-serif"; ctx.fillText((opts && opts.rotulo) || "total", x, y + 14);
      ctx.restore();
    },
  };
  // V 2.32 (Alexandre): rótulos FORA do donut (número + %), em TODAS as fatias, com linha-guia e
  // anti-sobreposição (empurra os rótulos de cada lado para não colar um no outro). Letra preta e
  // pequena, mas legível. Usa os valores REAIS (_reais) para número e % — batem com a legenda.
  const pluginRotulosFora = {
    id: "rotulosFora",
    afterDatasetsDraw(chart) {
      const meta = chart.getDatasetMeta(0); if (!meta || !meta.data || !meta.data.length) return;
      const ds = chart.data.datasets[0] || {};
      const reais = Array.isArray(ds._reais) ? ds._reais : (ds.data || []);
      const total = reais.reduce((a, b) => a + (Number(b) || 0), 0); if (!total) return;
      const ctx = chart.ctx;
      const el0 = meta.data[0]; const cx = el0.x, cy = el0.y; const rOuter = el0.outerRadius;
      const GAP = 8, LINHA = 15;
      const esq = [], dir = [];
      meta.data.forEach((arc, i) => {
        const real = Number(reais[i]) || 0; if (real <= 0) return;
        const ang = (arc.startAngle + arc.endAngle) / 2; const cos = Math.cos(ang), sin = Math.sin(ang);
        const pct = Math.round((real / total) * 100);
        const cor = Array.isArray(ds.backgroundColor) ? ds.backgroundColor[i] : ds.backgroundColor;
        const item = { cos, sin, texto: real.toLocaleString("pt-BR") + " · " + pct + "%", cor: cor || "#999", x0: cx + cos * rOuter, y0: cy + sin * rOuter, yAlvo: cy + sin * (rOuter + GAP) };
        (cos >= 0 ? dir : esq).push(item);
      });
      ctx.save();
      ctx.font = "600 10px Montserrat, system-ui, sans-serif";
      const topo = (chart.chartArea ? chart.chartArea.top : 0) + 2;
      const base = (chart.chartArea ? chart.chartArea.bottom : chart.height) - 2;
      const lado = (arr, sinal) => {
        if (!arr.length) return;
        arr.sort((a, b) => a.yAlvo - b.yAlvo);
        let y = topo;
        arr.forEach((it) => { it.y = Math.max(it.yAlvo, y); y = it.y + LINHA; });
        const over = arr[arr.length - 1].y - base; if (over > 0) arr.forEach((it) => (it.y -= over));
        if (arr[0].y < topo) { const d = topo - arr[0].y; arr.forEach((it) => (it.y += d)); }
        const xCotovelo = cx + sinal * (rOuter + GAP + 10);
        const xTexto = cx + sinal * (rOuter + GAP + 15);
        ctx.textBaseline = "middle"; ctx.textAlign = sinal >= 0 ? "left" : "right";
        arr.forEach((it) => {
          ctx.beginPath(); ctx.moveTo(it.x0, it.y0); ctx.lineTo(xCotovelo, it.y); ctx.lineTo(xTexto - sinal * 3, it.y);
          ctx.strokeStyle = it.cor; ctx.lineWidth = 1; ctx.globalAlpha = 0.75; ctx.stroke(); ctx.globalAlpha = 1;
          ctx.fillStyle = "#222"; ctx.fillText(it.texto, xTexto, it.y);
        });
      };
      lado(dir, 1); lado(esq, -1);
      ctx.restore();
    },
  };

  function renderDonutNiveis(canvasId, legendaId, niveis, rotuloCentro, unidade, aoClicar, matriz) {
    const C = window.BI.Calc;
    // V 1.72: fatia "Sem risco" (postos avaliados/cadastrados sem fator) em cinza.
    // V 2.99.8: com "matriz" (ex.: Gerdau, quando a tela está num único cliente dessa matriz), a cor vem
    // da matriz (Alto laranja, Intolerável vermelho); sem matriz, segue a paleta geral (corStatus).
    const corDoNivel = (n) => { if (n.semRisco || n.nivel === C.SEM_RISCO) return "#B8ADA9"; const hx = matriz && C.corRiscoHex ? C.corRiscoHex(n.nivel, matriz) : null; return hx ? "#" + hx : C.corStatus(n.nivel); };
    const itens = niveis.filter((n) => n.qtd > 0);
    const labels = itens.map((n) => C.rotuloNivel(n.nivel)); const valores = itens.map((n) => n.qtd); const cores = itens.map((n) => corDoNivel(n));
    const total = valores.reduce((a, b) => a + b, 0);
    // V 1.75: fatias pequenas (ex.: 3 fatores "Alto" em 991 ≈ 0,3%) ficavam invisíveis. Para risco,
    // toda fatia não-nula recebe um tamanho MÍNIMO visível no desenho; os números reais seguem em
    // _reais (usado no tooltip, na legenda e no total do centro).
    const MIN = total * 0.03;
    const valoresVis = valores.map((v) => v > 0 ? Math.max(v, MIN) : 0);
    criarOuAtualizarGrafico(canvasId, {
      type: "doughnut",
      data: { labels, datasets: [{ data: valoresVis, _reais: valores, backgroundColor: cores, borderColor: corSurfaceCard(), borderWidth: 2 }] },
      plugins: [pluginTotalCentro, pluginRotulosFora],
      options: comCliqueDrillDown({ cutout: "64%", layout: { padding: { left: 84, right: 84, top: 12, bottom: 12 } }, interaction: { mode: "nearest", intersect: true }, plugins: { totalCentro: { rotulo: rotuloCentro, total: total }, tooltip: { enabled: false, external: tooltipExterno } } },
        (el) => aoClicar(itens[el.index])),
    });
    renderizarLegenda(legendaId, niveis.map((n) => ({ label: `${C.rotuloNivel(n.nivel)}: ${n.qtd.toLocaleString("pt-BR")} ${unidade}${total ? " (" + ((n.qtd / total) * 100).toFixed(0) + "%)" : ""}`, cor: corDoNivel(n) })));
  }

  // Drill-down em secoes (V 1.35: composicao de um mes da evolucao dos riscos).
  function abrirDrillDownSecoes(titulo, subtitulo, secoes) {
    const painel = obterPainelDrillDown();
    document.getElementById("drilldown-titulo").textContent = titulo;
    document.getElementById("drilldown-sub").textContent = subtitulo;
    const corpo = document.getElementById("drilldown-corpo"); corpo.innerHTML = "";
    const vazias = secoes.every((s) => !s.linhas.length);
    if (vazias) { const v = document.createElement("div"); v.className = "drilldown-vazio"; v.textContent = "Nenhum registro para esta seleção."; corpo.appendChild(v); }
    secoes.filter((s) => s.linhas.length).forEach((sec) => {
      const h = document.createElement("div"); h.className = "drilldown-secao"; if (sec.cor) h.style.borderLeftColor = sec.cor; h.textContent = `${sec.titulo} (${sec.linhas.length})`; corpo.appendChild(h);
      const scroll = document.createElement("div"); scroll.className = "tabela-scroll"; const tb = document.createElement("table"); tb.className = "tabela-dados tabela-secao";
      const th = document.createElement("thead"); const tr0 = document.createElement("tr"); sec.colunas.forEach(([r]) => { const c = document.createElement("th"); c.textContent = r; tr0.appendChild(c); }); th.appendChild(tr0); tb.appendChild(th);
      const tbody = document.createElement("tbody");
      sec.linhas.slice(0, LIMITE_LINHAS_DRILLDOWN).forEach((l) => { const tr = document.createElement("tr"); sec.colunas.forEach(([, fn]) => { const td = document.createElement("td"); const v = fn(l); if (v instanceof Node) td.appendChild(v); else td.textContent = v == null || v === "" ? "-" : String(v); tr.appendChild(td); }); tbody.appendChild(tr); });
      tb.appendChild(tbody); scroll.appendChild(tb); corpo.appendChild(scroll);
    });
    painel.classList.add("aberto"); painel.setAttribute("aria-hidden", "false");
    if (elOverlayDrillDown) elOverlayDrillDown.hidden = false; corpo.scrollTop = 0;
  }
  function pilulaNivelGestao(g, matriz) {
    const C = window.BI.Calc; const sp = document.createElement("span"); sp.className = "plano-pilula"; sp.textContent = g === "Eliminado" ? "Eliminado" : C.rotuloNivel(g);
    // V 2.99.6: cor pela matriz do próprio fator (ex.: Gerdau — Alto laranja, Intolerável vermelho);
    // sem matriz, cai na resolução por nome (demais clientes inalterados).
    const hx = g && g !== "Eliminado" ? C.corRiscoHex(g, matriz) : "3E7B7E"; if (hx) { sp.style.background = "#" + hx; sp.style.color = "#" + C.textoSobreHex(hx); } return sp;
  }
  const localFator = (l) => [l.Setor, l["Posto Trabalho"], window.BI.Calc.rotuloCargos(l)].filter(Boolean).join(" › ");
  function abrirComposicaoMes(s, matriz) {
    const C = window.BI.Calc;
    const [aa, mm] = s.mes.split("-").map(Number); const dia = `${s.mes}-${String(new Date(aa, mm, 0).getDate()).padStart(2, "0")}`;
    const base = [["Origem", (l) => C.origemDe(l)], ["Setor › posto › cargo", localFator], ["Fator de risco", (l) => l.Fator || "-"]];
    const dispN = escalaDisplay(matriz);
    const idxN = (n) => C.NIVEIS_RISCO.indexOf(n);
    const rotN = (n) => { const i = idxN(n); return dispN && i >= 0 ? dispN[i] : C.rotuloNivel(n); };
    const corSecao = (n) => { if (dispN) { const i = idxN(n); const hx = i >= 0 ? C.corRiscoHex(dispN[i], matriz) : null; if (hx) return "#" + hx; } return C.corStatus(n); };
    const secoes = C.NIVEIS_RISCO.slice().reverse().map((n) => ({ titulo: "Risco " + rotN(n), cor: corSecao(n), linhas: s.linhas[n] || [], colunas: base.concat([["Graduação no mês", (l) => pilulaNivelGestao(C.graduacaoNaData(l, dia), l.Matriz)]]) }));
    secoes.push({ titulo: "Reduzidos (de → para)", cor: "#2F6F9F", linhas: s.linhas.Reduzidos || [], colunas: base.concat([["De", (l) => pilulaNivelGestao(C.graduacaoInicial(l), l.Matriz)], ["Para", (l) => pilulaNivelGestao(C.graduacaoNaData(l, dia), l.Matriz)]]) });
    secoes.push({ titulo: "Eliminados (acumulado)", cor: "#3E7B7E", linhas: s.linhas.Eliminado || [], colunas: base.concat([["Era", (l) => pilulaNivelGestao(C.graduacaoInicial(l), l.Matriz)], ["Eliminado em", (l) => formatarDataBR(l["Eliminado Em"]) || "-"]]) });
    const total = C.NIVEIS_RISCO.reduce((a, n) => a + (s.porNivel[n] || 0), 0);
    abrirDrillDownSecoes(`Evolução dos riscos - ${C.formatarMesLabel(s.mes)}`, `${total} fator(es) vigente(s) no fim do mês · ${s.reduzidos} reduzido(s) · ${s.eliminados} eliminado(s)`, secoes);
  }

  // V 1.76 (Alexandre): clicar num risco do Inventário abre a análise completa, o histórico
  // (graduação inicial, reavaliações, ações do plano) e as fotos do fator/posto.
  function abrirDetalheRisco(l) {
    const Calc = window.BI.Calc;
    const atual = (window.BI.dados.fatorRisco || []).find((f) => (f._id || f.id) === (l._id || l.id)) || l;
    if (!(window.BI.Historico && window.BI.Historico.abrirPainel)) {
      abrirDrillDown(atual.Fator || "Fator de risco", `${Calc.origemDe(atual)} · ${localFator(atual)}`, "fatorRisco", [atual]); return;
    }
    window.BI.Historico.abrirPainel(`${atual.Fator || "Fator de risco"}`, (corpo, h) => {
      const { el } = h;
      const secao = (titulo) => { const d = el("div", "aep-det-secao"); d.appendChild(el("div", "aep-det-secao-titulo", titulo)); corpo.appendChild(d); return d; };
      const grade = (pai, pares) => {
        const g = el("div", "aep-det-grade");
        pares.forEach(([rot, val, largo]) => {
          if (val == null || val === "") return;
          const c = el("div", "aep-det-item" + (largo ? " aep-det-largo" : ""));
          c.appendChild(el("div", "aep-det-rot", rot));
          const v = el("div", "aep-det-val"); if (val instanceof Node) v.appendChild(val); else v.textContent = String(val); c.appendChild(v);
          g.appendChild(c);
        });
        if (!g.children.length) g.appendChild(el("div", "aep-det-vazio", "Não informado."));
        pai.appendChild(g);
      };
      grade(secao("Análise do risco"), [
        ["Origem", Calc.origemDe(atual)], ["Cliente", atual.Cliente], ["Unidade", atual.Unidade], ["Setor", atual.Setor],
        ["Posto de trabalho", atual["Posto Trabalho"]], ["Cargo", atual.Cargo],
        ["Fator de risco", atual.Fator, true], ["Consequência / fonte geradora", atual.Consequencia, true], ["Segmento acometido", atual["Segmento Corporal"]],
        ["Metodologia", atual["Metodologia AET"]], ["Criticidade (severidade)", atual.Criticidade], ["Probabilidade", atual.Probabilidade], ["Pontuação", atual["Pontuacao Risco"]],
        ["Risco atual", pilulaNivelGestao(atual["Risco Eliminado"] === "Sim" ? "Eliminado" : atual["Graduacao Risco"], atual.Matriz)],
        ["Medidas de controle existentes", atual["Medidas Controle"] || atual["Medida Controle Existente"], true],
      ]);
      const sHist = secao("Histórico do risco");
      grade(sHist, [["Graduação inicial", pilulaNivelGestao(Calc.graduacaoInicial(atual), atual.Matriz)], ["Evolução", Calc.textoEvolucaoRisco(atual) || "sem reavaliações", true]]);
      const hist = Array.isArray(atual["Historico Risco"]) ? atual["Historico Risco"] : [];
      if (hist.length) {
        const tl = el("div"); tl.style.cssText = "display:flex;flex-direction:column;gap:6px;margin-top:4px";
        hist.forEach((ev) => {
          const li = el("div"); li.style.cssText = "display:flex;gap:10px;align-items:baseline;font-size:13px;border-left:3px solid #A34E56;padding:2px 0 2px 10px";
          li.appendChild(Object.assign(el("span", null, ev.data ? formatarDataBR(ev.data) : "-"), { style: "color:#8a7a78;min-width:84px" }));
          li.appendChild(el("span", null, `${Calc.rotuloNivel(ev.de) || ev.de || "?"} → ${Calc.rotuloNivel(ev.para) || ev.para || "?"}${ev.motivo ? " · " + ev.motivo : ""}`));
          tl.appendChild(li);
        });
        sHist.appendChild(tl);
      }
      // V 2.83 (Alexandre): editor MANUAL do histórico, aqui no detalhe do fator (onde o usuário olha
      // o risco). Colapsável; só para quem edita. Salva "Historico Risco" + "Graduacao Inicial".
      if (!ehUsuarioCliente() && !(window.BI.DB.estado && window.BI.DB.estado.somenteLeitura)) {
        const det = document.createElement("details"); det.style.marginTop = "8px";
        const sum = document.createElement("summary"); sum.textContent = "✏️ Editar / trazer histórico antigo (manual)"; sum.style.cssText = "cursor:pointer;font-weight:600;color:#A34E56;margin:4px 0";
        det.appendChild(sum);
        const ed = construirEditorHistoricoRisco(atual);
        det.appendChild(ed.el);
        const barra = document.createElement("div"); barra.style.cssText = "display:flex;gap:10px;align-items:center;margin-top:8px;flex-wrap:wrap";
        const bSalvar = document.createElement("button"); bSalvar.type = "button"; bSalvar.className = "btn-cad-primario"; bSalvar.textContent = "Salvar histórico";
        const msg = document.createElement("span"); msg.className = "aet-nota"; msg.style.margin = "0";
        bSalvar.addEventListener("click", async () => {
          bSalvar.disabled = true; msg.style.color = ""; msg.textContent = "Salvando…";
          try {
            const hr = ed.ler();
            const doc = Object.assign({}, semInternos(atual), { "Historico Risco": hr.eventos, "Graduacao Inicial": hr.inicial });
            await window.BI.DB.salvar("fatorRisco", atual._id || atual.id, doc);
            await window.BI.DB.recarregar(["fatorRisco"]);
            msg.style.color = "#1E6B44"; msg.textContent = "Histórico salvo. Reabra o fator para ver a evolução atualizada.";
            try { renderizarTudo(); } catch (e) { /* */ }
          } catch (e) { msg.style.color = "#C62828"; msg.textContent = "Erro ao salvar: " + ((e && e.message) || e); bSalvar.disabled = false; }
        });
        barra.appendChild(bSalvar); barra.appendChild(msg); det.appendChild(barra);
        sHist.appendChild(det);
      }
      const acoes = (window.BI.dados.planoAcao || []).filter((a) => a["Fator Risco Id"] === (atual._id || atual.id));
      if (acoes.length) {
        const sA = secao("Ações do plano (" + acoes.length + ")"); const hoje = hojeMeiaNoite();
        acoes.forEach((a) => { const c = el("div", "aep-det-item aep-det-largo"); c.appendChild(el("div", "aep-det-rot", `A-${String(a["Nr Acao"] != null ? a["Nr Acao"] : "").padStart ? String(a["Nr Acao"]).padStart(2, "0") : a["Nr Acao"]} · ${Calc.statusDaLinhaAcao(a, hoje)}`)); c.appendChild(el("div", "aep-det-val", a["Acao Recomendada"] || "-")); sA.appendChild(c); });
      }
      const sF = secao("Fotos");
      const fotosFator = [].concat(atual["Foto Fator"] || []);
      const avalDoPosto = (window.BI.dados.avaliacaoErgonomica || []).find((av) => mesmoPostoAEP(atual, av));
      const fotosPosto = avalDoPosto ? (avalDoPosto.Fotos || []) : [];
      const todasFotos = fotosFator.concat(fotosPosto).filter((x) => x && x.chave);
      if (todasFotos.length) {
        const gal = el("div"); gal.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin-top:4px";
        todasFotos.forEach((ft) => {
          const a = document.createElement("a"); a.href = window.BI.DB.urlArquivo(ft.chave); a.target = "_blank"; a.rel = "noopener";
          const img = document.createElement("img"); img.loading = "lazy"; img.src = window.BI.DB.urlArquivo(ft.chave); img.alt = "Foto"; img.style.cssText = "width:130px;height:130px;object-fit:contain;background:#f3eeec;border-radius:8px;border:1px solid #e0d6d6"; // V 2.65: contain p/ não recortar o desfoque de fotos em pé
          a.appendChild(img); gal.appendChild(a);
        });
        sF.appendChild(gal);
      } else sF.appendChild(el("div", "aep-det-vazio", "Sem fotos anexadas a este fator/posto."));
    });
  }

  // Tabela do Inventario de Riscos na Gestao de Riscos (V 1.35 - a sub-aba da AEP saiu).
  let inventarioLinhasAtuais = [];
  function renderTabelaInventario(fatores) {
    inventarioLinhasAtuais = fatores || [];
    const tb = document.getElementById("tabela-inventario"); if (!tb) return;
    const busca = document.getElementById("busca-inventario");
    if (busca && !busca._ligado) { busca._ligado = true; busca.addEventListener("input", () => renderTabelaInventario(inventarioLinhasAtuais)); }
    // V 2.99.4 (Alexandre): botão "+ Novo risco (manual)" (equipe; cliente não vê).
    const btnNovo = document.getElementById("btn-novo-risco-manual");
    if (btnNovo) {
      const podeCriar = !ehUsuarioCliente() && !(window.BI.DB.estado && window.BI.DB.estado.somenteLeitura);
      btnNovo.hidden = !podeCriar;
      if (podeCriar && !btnNovo._ligado) { btnNovo._ligado = true; btnNovo.addEventListener("click", () => abrirNovoRiscoManual()); }
    }
    const C = window.BI.Calc; const termo = busca ? busca.value.trim().toLowerCase() : "";
    const ordem = (l) => C.ordemNivel(l["Graduacao Risco"]);
    let linhas = inventarioLinhasAtuais.slice().sort((a, b) => ordem(b) - ordem(a) || String(a.Setor || "").localeCompare(String(b.Setor || ""), "pt-BR"));
    if (termo) linhas = linhas.filter((l) => [C.origemDe(l), l.Cliente, l.Unidade, l.Setor, l["Posto Trabalho"], l.Cargo, l.Atividade, l.Fator, l["Segmento Corporal"], l["Graduacao Risco"]].join(" ").toLowerCase().includes(termo));
    const cont = document.getElementById("contagem-inventario"); if (cont) cont.textContent = ` (${linhas.length})`;
    const thead = tb.querySelector("thead"); const tbody = tb.querySelector("tbody"); thead.innerHTML = ""; tbody.innerHTML = "";
    const cols = [["Origem", (l) => C.origemDe(l)], ["Setor › posto › cargo", localFator], ["Fator de risco", (l) => l.Fator || "-"], ["Segmento", (l) => l["Segmento Corporal"] || "-"], ["Risco atual", (l) => pilulaNivelGestao(l["Graduacao Risco"], l.Matriz)], ["Evolução", (l) => C.textoEvolucaoRisco(l) || "-"]];
    // V 2.99.4 (Alexandre): ações de Editar/Excluir SÓ para riscos incluídos à mão (os de AEP/AET/Psico
    // são editados na própria análise). Só para a equipe (cliente não vê).
    if (!ehUsuarioCliente() && !(window.BI.DB.estado && window.BI.DB.estado.somenteLeitura)) {
      cols.push(["Ações", (l) => {
        if (!l["Inclusao Manual"]) return document.createTextNode("");
        const wrap = document.createElement("div"); wrap.className = "aet-acoes-linha";
        const bE = document.createElement("button"); bE.type = "button"; bE.className = "btn-cad-secundario plano-btn"; bE.textContent = "Editar";
        bE.addEventListener("click", (ev) => { ev.stopPropagation(); abrirEditarRiscoManual(l._id); });
        const bX = document.createElement("button"); bX.type = "button"; bX.className = "btn-excluir plano-btn"; bX.textContent = "Excluir";
        bX.addEventListener("click", (ev) => { ev.stopPropagation(); excluirRiscoManual(l); });
        wrap.appendChild(bE); wrap.appendChild(bX); return wrap;
      }]);
    }
    const tr0 = document.createElement("tr"); cols.forEach(([r]) => { const th = document.createElement("th"); th.textContent = r; tr0.appendChild(th); }); thead.appendChild(tr0);
    if (!linhas.length) { const tr = document.createElement("tr"); const td = document.createElement("td"); td.colSpan = cols.length; td.className = "plano-vazio"; td.textContent = "Nenhum fator de risco para os filtros atuais."; tr.appendChild(td); tbody.appendChild(tr); return; }
    // V 2.99.18 (Alexandre): corte menor (era 500) + aviso quando corta, para aliviar o DOM em máquina
    // fraca ("Optimize DOM size") sem esconder dado silenciosamente. Há busca/filtros para refinar.
    const CAP_INV = 250;
    linhas.slice(0, CAP_INV).forEach((l) => {
      const tr = document.createElement("tr"); tr.className = "linha-clicavel";
      cols.forEach(([, fn]) => { const td = document.createElement("td"); const v = fn(l); if (v instanceof Node) td.appendChild(v); else td.textContent = v; tr.appendChild(td); });
      tr.addEventListener("click", () => { try { abrirDetalheRisco(l); } catch (e) { console.error("detalhe do risco", e); abrirDrillDown(`${l.Fator || "Fator de risco"}`, `${C.origemDe(l)} · ${localFator(l)}`, "fatorRisco", [l]); } });
      tbody.appendChild(tr);
    });
    if (linhas.length > CAP_INV) {
      const tr = document.createElement("tr"); const td = document.createElement("td"); td.colSpan = cols.length; td.className = "plano-vazio";
      td.textContent = `Mostrando ${CAP_INV} de ${linhas.length} fatores — use a busca e os filtros (cliente, unidade, setor) para refinar.`;
      tr.appendChild(td); tbody.appendChild(tr);
    }
  }

  function renderTopSetores(lista, mapaRiscoF) {
    const mapaCores = window.BI.Calc.construirMapaCores((window.BI.riscoPostos || []).map((l) => l.Setor));
    const labels = lista.map((s) => s.setor);
    const valores = lista.map((s) => Number(s.pct.toFixed(1)));
    criarOuAtualizarGrafico("chart-top-setores", {
      type: "bar",
      data: {
        labels,
        datasets: [{
          data: valores,
          backgroundColor: labels.map((l) => mapaCores[l]),
          maxBarThickness: 26, borderRadius: 4, borderSkipped: false,
        }],
      },
      options: comCliqueDrillDown({
        indexAxis: "y",
        scales: {
          x: { beginAtZero: true, max: 100, grid: { color: corGrid() }, border: { display: false }, ticks: { callback: (v) => v + "%" } },
          y: { grid: { display: false }, border: { display: false } },
        },
      }, (el) => {
        const setor = labels[el.index];
        return { titulo: `Top Setores críticos - ${setor}`, subtitulo: "Postos deste setor", chave: "riscoPosto", linhas: mapaRiscoF.filter((l) => l.Setor === setor) };
      }),
    });
  }

  function renderDonutStatus(canvasId, legendaId, dadosStatus, linhasFonte, hoje) {
    const labels = dadosStatus.map((d) => d.status);
    const valores = dadosStatus.map((d) => d.qtd);
    const cores = labels.map((s) => window.BI.Calc.corStatus(s));
    criarOuAtualizarGrafico(canvasId, {
      type: "doughnut",
      data: { labels, datasets: [{ data: valores, backgroundColor: cores, borderColor: corSurfaceCard(), borderWidth: 2 }] },
      plugins: [pluginRotulosFora],
      options: comCliqueDrillDown({
        cutout: "62%",
        layout: { padding: { left: 84, right: 84, top: 12, bottom: 12 } },
        interaction: { mode: "nearest", intersect: true },
        plugins: { tooltip: { enabled: false, external: tooltipExterno } },
      }, (el) => {
        const status = labels[el.index];
        return {
          titulo: `Plano de Ação - ${status}`, subtitulo: `${valores[el.index]} ${valores[el.index] === 1 ? "ação" : "ações"}`, chave: "planoAcao",
          linhas: linhasFonte.filter((l) => window.BI.Calc.statusDaLinhaAcao(l, hoje) === status),
        };
      }),
    });
    const total = valores.reduce((a, b) => a + b, 0);
    renderizarLegenda(legendaId, labels.map((l, i) => ({ label: `${l} (${valores[i]}${total ? ", " + ((valores[i] / total) * 100).toFixed(0) + "%" : ""})`, cor: cores[i] })));
  }

  // V 2.50 (Alexandre - solicitação 6): filtro multi-seleção de meses nos gráficos de
  // Avaliações. A seleção (por canvas) é guardada aqui para sobreviver aos re-renders do
  // dashboard (filtros globais). Vazio = mostra todos os meses.
  const estadoFiltroMeses = {};
  function montarFiltroMeses(canvasId, serie, aoMudar) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !canvas.parentNode) return;
    const host = canvas.parentNode;
    const sel = estadoFiltroMeses[canvasId] || (estadoFiltroMeses[canvasId] = new Set());
    const meses = serie.map((s) => s.mes);
    // tira da seleção meses que não existem mais (ex.: trocou de cliente no filtro geral)
    Array.from(sel).forEach((m) => { if (meses.indexOf(m) === -1) sel.delete(m); });
    let wrap = Array.from(host.children).find((c) => c.classList && c.classList.contains("filtro-meses") && c.dataset.para === canvasId);
    if (!wrap) {
      wrap = document.createElement("details");
      wrap.className = "filtro-meses"; wrap.dataset.para = canvasId;
      wrap.appendChild(document.createElement("summary"));
      const lista = document.createElement("div"); lista.className = "filtro-meses-lista"; wrap.appendChild(lista);
      host.insertBefore(wrap, canvas);
    }
    const sum = wrap.querySelector("summary");
    const lista = wrap.querySelector(".filtro-meses-lista");
    sum.textContent = "📅 Meses: " + (sel.size ? sel.size + " selecionado(s)" : "todos");
    lista.innerHTML = "";
    const btnTodos = document.createElement("button");
    btnTodos.type = "button"; btnTodos.className = "filtro-meses-todos";
    btnTodos.textContent = sel.size ? "Limpar (ver todos)" : "Todos os meses";
    btnTodos.disabled = !sel.size;
    btnTodos.addEventListener("click", (ev) => { ev.preventDefault(); sel.clear(); aoMudar(); });
    lista.appendChild(btnTodos);
    meses.slice().reverse().forEach((m) => {
      const lab = document.createElement("label"); lab.className = "filtro-meses-item";
      const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = sel.size > 0 && sel.has(m);
      cb.addEventListener("change", () => { if (cb.checked) sel.add(m); else sel.delete(m); aoMudar(); });
      lab.appendChild(cb); lab.appendChild(document.createTextNode(" " + window.BI.Calc.formatarMesLabel(m)));
      lista.appendChild(lab);
    });
  }

  function renderLinhaMensal(canvasId, serie, nomeSerie, cor, linhasFonte, campoData, chaveDrill, comFiltroMeses) {
    // V 2.50: filtro multi-mês (opt-in). serieVis = só os meses marcados (vazio = todos).
    if (comFiltroMeses) montarFiltroMeses(canvasId, serie, () => renderLinhaMensal(canvasId, serie, nomeSerie, cor, linhasFonte, campoData, chaveDrill, comFiltroMeses));
    const sel = comFiltroMeses ? estadoFiltroMeses[canvasId] : null;
    const serieVis = (sel && sel.size) ? serie.filter((s) => sel.has(s.mes)) : serie;
    const labels = serieVis.map((s) => window.BI.Calc.formatarMesLabel(s.mes));
    const valores = serieVis.map((s) => s.qtd);
    criarOuAtualizarGrafico(canvasId, {
      type: "line",
      data: {
        labels,
        datasets: [{
          label: nomeSerie, data: valores,
          borderColor: cor, backgroundColor: hexParaRgba(cor, 0.12), fill: true,
          borderWidth: 2, tension: 0.25,
          pointRadius: 3, pointHoverRadius: 5,
          pointBackgroundColor: cor, pointBorderColor: corSurfaceCard(), pointBorderWidth: 2,
        }],
      },
      options: comCliqueDrillDown({
        scales: {
          x: { grid: { display: false }, border: { display: false } },
          y: { beginAtZero: true, grid: { color: corGrid() }, border: { display: false }, ticks: { precision: 0 } },
        },
      }, (el) => {
        const mes = serieVis[el.index].mes;
        return {
          titulo: `${nomeSerie} - ${window.BI.Calc.formatarMesLabel(mes)}`, subtitulo: `${valores[el.index]} registro(s)`, chave: chaveDrill || "planoAcao",
          linhas: linhasFonte.filter((l) => l[campoData] && String(l[campoData]).slice(0, 7) === mes),
        };
      }),
    });
  }

  function renderPorResponsavel(linhas, planoAcaoF, hoje) {
    const labels = linhas.map((l) => l.responsavel);
    const datasets = window.BI.Calc.STATUS_ACAO_ORDEM.map((status) => ({
      label: status,
      data: linhas.map((l) => l[status] || null),
      backgroundColor: window.BI.Calc.corStatus(status),
      borderColor: corSurfaceCard(), borderWidth: 1,
      maxBarThickness: 20, borderRadius: 3, borderSkipped: false, minBarLength: 6,
      stack: "st",
    }));
    criarOuAtualizarGrafico("chart-por-responsavel", {
      type: "bar", data: { labels, datasets },
      options: comCliqueDrillDown(opcoesBarraHorizontalEmpilhada(), (el) => {
        const responsavel = labels[el.index];
        const status = window.BI.Calc.STATUS_ACAO_ORDEM[el.datasetIndex];
        return {
          titulo: `${responsavel} - ${status}`, subtitulo: "Ações do Plano de Ação", chave: "planoAcao",
          linhas: planoAcaoF.filter((l) => l["Responsavel Acao"] === responsavel && window.BI.Calc.statusDaLinhaAcao(l, hoje) === status),
        };
      }),
    });
    renderizarLegenda("legenda-por-responsavel", window.BI.Calc.STATUS_ACAO_ORDEM.map((s) => ({ label: s, cor: window.BI.Calc.corStatus(s) })));
  }

  function renderStatusPorSetor(linhas, planoAcaoF, hoje) {
    const labels = linhas.map((l) => l.setor);
    const datasets = window.BI.Calc.STATUS_ACAO_ORDEM.map((status) => ({
      label: status,
      data: linhas.map((l) => l[status] || null),
      backgroundColor: window.BI.Calc.corStatus(status),
      borderColor: corSurfaceCard(), borderWidth: 1,
      maxBarThickness: 20, borderRadius: 3, borderSkipped: false, minBarLength: 6,
      stack: "st",
    }));
    criarOuAtualizarGrafico("chart-status-por-setor", {
      type: "bar", data: { labels, datasets },
      options: comCliqueDrillDown(opcoesBarraHorizontalEmpilhada(), (el) => {
        const setor = labels[el.index];
        const status = window.BI.Calc.STATUS_ACAO_ORDEM[el.datasetIndex];
        return {
          titulo: `${setor} - ${status}`, subtitulo: "Ações do Plano de Ação", chave: "planoAcao",
          linhas: planoAcaoF.filter((l) => l.Setor === setor && window.BI.Calc.statusDaLinhaAcao(l, hoje) === status),
        };
      }),
    });
    renderizarLegenda("legenda-status-por-setor", window.BI.Calc.STATUS_ACAO_ORDEM.map((s) => ({ label: s, cor: window.BI.Calc.corStatus(s) })));
  }

  // V 2.99.8: escala de EXIBIÇÃO para os gráficos empilhados. Como o de-para é 1:1 por ordem
  // (Baixo↔Tolerável, Médio↔Moderado, Alto↔Alto, Muito Alto↔Intolerável), num único cliente de matriz
  // própria (ex.: Gerdau) só renomeamos+recolorimos por POSIÇÃO — a agregação canônica continua igual.
  // Retorna os nomes próprios alinhados a NIVEIS_RISCO, ou null (usa a escala geral).
  function escalaDisplay(matriz) {
    const C = window.BI.Calc;
    if (matriz && C.matrizEscalaPropria && C.matrizEscalaPropria(matriz)) {
      const nm = C.niveisDaMatriz(matriz);
      if (nm.length === C.NIVEIS_RISCO.length) return nm;
    }
    return null;
  }
  function renderRiscoPorSetor(linhas, mapaRiscoF, matriz) {
    const C = window.BI.Calc;
    const dispN = escalaDisplay(matriz);
    const rotuloN = (i) => dispN ? dispN[i] : C.rotuloNivel(C.NIVEIS_RISCO[i]);
    const corN = (i) => { if (dispN) { const hx = C.corRiscoHex(dispN[i], matriz); if (hx) return "#" + hx; } return C.corStatus(C.NIVEIS_RISCO[i]); };
    // V 2.26 (Alexandre): mostra só os TOP 10 setores (por total de postos) — setores com
    // muitos postos primeiro; o resto não polui o gráfico. Antes vinham todos os setores.
    const totalSetor = (l) => C.NIVEIS_RISCO.reduce((s, n) => s + (Number(l[n]) || 0), 0);
    linhas = (linhas || []).slice().sort((a, b) => totalSetor(b) - totalSetor(a)).slice(0, 10);
    const labels = linhas.map((l) => l.setor);
    const datasets = C.NIVEIS_RISCO.map((nivel, i) => ({
      label: rotuloN(i),
      // V 1.82 (Alexandre): 0 vira null (sem barra fantasma) e minBarLength garante que
      // segmentos pequenos (ex.: poucos "Alto"/"Muito Alto" diante de muitos "Baixo", ou
      // um setor com muito mais postos que os demais) fiquem VISÍVEIS, não viram um sliver.
      data: linhas.map((l) => l[nivel] || null),
      backgroundColor: corN(i),
      borderColor: corSurfaceCard(), borderWidth: 1,
      maxBarThickness: 22, borderRadius: 3, borderSkipped: false, minBarLength: 6,
      stack: "st",
    }));
    criarOuAtualizarGrafico("chart-risco-por-setor", {
      type: "bar", data: { labels, datasets },
      options: comCliqueDrillDown(opcoesBarraHorizontalEmpilhada(), (el) => {
        const setor = labels[el.index];
        const nivel = C.NIVEIS_RISCO[el.datasetIndex];
        return {
          titulo: `${setor} - Risco ${rotuloN(el.datasetIndex)}`, subtitulo: "Postos de trabalho", chave: "riscoPosto",
          linhas: mapaRiscoF.filter((l) => l.Setor === setor && l["Risco Global"] === nivel),
        };
      }),
    });
    renderizarLegenda("legenda-risco-por-setor", C.NIVEIS_RISCO.map((n, i) => ({ label: rotuloN(i), cor: corN(i) })));
  }

  // V 1.31: evolucao mes a mes dos riscos (quantos em cada nivel, quantos reduzidos e eliminados).
  function renderEvolucaoRiscos(serie, matriz) {
    const C = window.BI.Calc;
    const dispN = escalaDisplay(matriz);
    const rotuloN = (i) => dispN ? dispN[i] : C.rotuloNivel(C.NIVEIS_RISCO[i]);
    const corN = (i) => { if (dispN) { const hx = C.corRiscoHex(dispN[i], matriz); if (hx) return "#" + hx; } return C.corStatus(C.NIVEIS_RISCO[i]); };
    const labels = serie.map((s) => C.formatarMesLabel(s.mes));
    const corElim = "#3E7B7E"; const corRed = "#2F6F9F";
    const datasets = C.NIVEIS_RISCO.map((nivel, i) => ({
      // V 1.82 (Alexandre): 0 vira null (sem barra fantasma) e minBarLength deixa VISÍVEIS os
      // segmentos pequenos (ex.: Alto/Muito Alto com poucos casos diante de muitos Baixo/Moderado).
      type: "bar", label: rotuloN(i), data: serie.map((s) => s.porNivel[nivel] || null),
      backgroundColor: corN(i), borderColor: corSurfaceCard(), borderWidth: 1, maxBarThickness: 34, borderRadius: 3, borderSkipped: false, minBarLength: 5, stack: "st", order: 2,
    })).concat([
      { type: "line", label: "Eliminados (acumulado)", data: serie.map((s) => s.eliminados), borderColor: corElim, backgroundColor: corElim, borderWidth: 2.5, tension: 0.25, pointRadius: 3, order: 1 },
      { type: "line", label: "Reduzidos (abaixo do nível inicial)", data: serie.map((s) => s.reduzidos), borderColor: corRed, backgroundColor: corRed, borderDash: [6, 4], borderWidth: 2, tension: 0.25, pointRadius: 3, order: 1 },
    ]);
    // V 1.35: total do mes em cima da barra; o clique abre a composicao do mes (niveis, reduzidos de/para, eliminados)
    const nBarras = C.NIVEIS_RISCO.length;
    const pluginTotalMes = {
      id: "totalMes",
      afterDatasetsDraw(chart) {
        const ctx = chart.ctx; const y = chart.scales.y; ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "bottom";
        ctx.font = "700 11px Montserrat, sans-serif"; ctx.fillStyle = C.resolverCorCSS("var(--texto)") || "#3a2b2b";
        serie.forEach((s, i) => {
          let total = 0; let x = null;
          for (let d = 0; d < nBarras; d++) { if (!chart.isDatasetVisible(d)) continue; total += Number(chart.data.datasets[d].data[i]) || 0; const el = chart.getDatasetMeta(d).data[i]; if (el) x = el.x; }
          if (x == null || !total) return; ctx.fillText(String(total), x, y.getPixelForValue(total) - 4);
        });
        ctx.restore();
      },
    };
    const maxTotal = Math.max(1, ...serie.map((s) => C.NIVEIS_RISCO.reduce((a, n) => a + (s.porNivel[n] || 0), 0)));
    criarOuAtualizarGrafico("chart-evolucao-riscos", {
      type: "bar", data: { labels, datasets }, plugins: [pluginTotalMes],
      options: comCliqueDrillDown({
        layout: { padding: { top: 16 } },
        scales: { x: { stacked: true, grid: { display: false }, border: { display: false } }, y: { stacked: true, beginAtZero: true, suggestedMax: Math.ceil(maxTotal * 1.12), grid: { color: corGrid() }, border: { display: false }, ticks: { precision: 0 } } },
      }, (el) => ({ abrir: () => abrirComposicaoMes(serie[el.index], matriz) })),
    });
    renderizarLegenda("legenda-evolucao-riscos", C.NIVEIS_RISCO.map((n) => ({ label: C.rotuloNivel(n), cor: C.corStatus(n) })).concat([{ label: "Eliminados (acumulado)", cor: corElim, tipo: "linha" }, { label: "Reduzidos", cor: corRed, tipo: "linha" }]));
  }

  // ------------------------------------------------------------------
  // Renderizadores - Inventario de Riscos / Avaliacao Ergonomica / Laudos
  // (pacote "Sistema de Gestao Integrada") - mesmos filtros globais e mesmo
  // padrao visual/de drill-down do Mapa de Risco acima.
  // ------------------------------------------------------------------

  function renderDonutFatorRiscoStatus(dadosStatus, fatorRiscoF) {
    const labels = dadosStatus.map((d) => d.status);
    const valores = dadosStatus.map((d) => d.qtd);
    const cores = labels.map((s) => window.BI.Calc.corStatus(s));
    criarOuAtualizarGrafico("chart-fatorrisco-status", {
      type: "doughnut",
      data: { labels, datasets: [{ data: valores, backgroundColor: cores, borderColor: corSurfaceCard(), borderWidth: 2 }] },
      plugins: [pluginRotulosFora],
      options: comCliqueDrillDown({
        cutout: "62%",
        layout: { padding: { left: 84, right: 84, top: 12, bottom: 12 } },
        interaction: { mode: "nearest", intersect: true },
        plugins: { tooltip: { enabled: false, external: tooltipExterno } },
      }, (el) => {
        const status = labels[el.index];
        return {
          titulo: `Inventário de Riscos - ${status}`, subtitulo: `${valores[el.index]} fator(es)`, chave: "fatorRisco",
          linhas: fatorRiscoF.filter((l) => l.Status === status),
        };
      }),
    });
    const total = valores.reduce((a, b) => a + b, 0);
    renderizarLegenda("legenda-fatorrisco-status", labels.map((l, i) => ({ label: `${l} (${valores[i]}${total ? ", " + ((valores[i] / total) * 100).toFixed(0) + "%" : ""})`, cor: cores[i] })));
  }

  function renderTopSetoresFatorRisco(lista, fatorRiscoF) {
    const mapaCores = window.BI.Calc.construirMapaCores(fatorRiscoF.map((l) => l.Setor));
    const labels = lista.map((s) => s.setor);
    const valores = lista.map((s) => Number(s.pct.toFixed(1)));
    criarOuAtualizarGrafico("chart-fatorrisco-top-setores", {
      type: "bar",
      data: {
        labels,
        datasets: [{
          data: valores,
          backgroundColor: labels.map((l) => mapaCores[l]),
          maxBarThickness: 26, borderRadius: 4, borderSkipped: false,
        }],
      },
      options: comCliqueDrillDown({
        indexAxis: "y",
        scales: {
          x: { beginAtZero: true, max: 100, grid: { color: corGrid() }, border: { display: false }, ticks: { callback: (v) => v + "%" } },
          y: { grid: { display: false }, border: { display: false } },
        },
      }, (el) => {
        const setor = labels[el.index];
        return {
          titulo: `Riscos em Aberto - ${setor}`, subtitulo: "Fatores de risco deste setor", chave: "fatorRisco",
          linhas: fatorRiscoF.filter((l) => l.Setor === setor && ["A validar", "Em andamento"].includes(l.Status)),
        };
      }),
    });
  }

  // V 1.39: cobertura no topo da Gestao de Riscos - postos (ou GHEs, no Psicossocial) cadastrados x avaliados.
  function renderCoberturaPostos(origem, filtros) {
    const Calc = window.BI.Calc;
    const dados = {
      setor: Calc.filtrar(window.BI.dados.setor || [], filtros, []),
      cargo: Calc.filtrar(window.BI.dados.cargo || [], filtros, []),
      avaliacaoErgonomica: Calc.filtrar(window.BI.dados.avaliacaoErgonomica || [], filtros, []),
      aet: Calc.filtrar(window.BI.dados.aet || [], filtros, []),
      fatorRisco: Calc.filtrar(window.BI.dados.fatorRisco || [], filtros, []),
    };
    const cob = Calc.coberturaPorOrigem(origem || "", dados);
    const pendentes = Math.max(0, cob.cadastrados - cob.avaliados);
    const tit = document.getElementById("cobertura-titulo");
    const sub = document.getElementById("cobertura-sub");
    if (tit) tit.textContent = `Cobertura das avaliações${origem ? " · " + origem : ""}`;
    if (sub) sub.textContent = origem === "Psicossocial"
      ? "GHEs cadastrados e quantos já têm avaliação psicossocial"
      : "Postos de trabalho cadastrados e quantos já foram avaliados";
    // V 1.82/2.26 (Alexandre): listas para o drill-down da cobertura (postos/GHEs avaliados × pendentes).
    // Calculadas ANTES dos tiles para que "Já avaliados" e "Pendentes" sejam clicáveis (abrem a lista).
    const ehPsico = origem === "Psicossocial";
    const chaveP = (l) => (ehPsico ? ["Cliente", "Unidade", "Setor"] : ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"]).map((d) => l[d] || "").join("||");
    const comAEP = new Set((dados.avaliacaoErgonomica || []).map(chaveP));
    const comAET = new Set((dados.aet || []).filter((a) => a["Tipo Registro"] === "AET").map(chaveP));
    let avalSet;
    if (ehPsico) avalSet = new Set((dados.fatorRisco || []).filter((f) => Calc.origemDe(f) === "Psicossocial" && Calc.riscoAtivo(f)).map(chaveP));
    else if (origem === "AEP") avalSet = comAEP;
    else if (origem === "AET") avalSet = comAET;
    else { avalSet = new Set(comAEP); comAET.forEach((k) => avalSet.add(k)); }
    const universoLinhas = ehPsico ? (dados.setor || []).filter((s) => s["Tipo Setor"] === "GHE") : (dados.cargo || []);
    const avaliadosLinhas = universoLinhas.filter((c) => avalSet.has(chaveP(c)));
    const pendentesLinhas = universoLinhas.filter((c) => !avalSet.has(chaveP(c)));
    const chaveDrillCob = ehPsico ? "setor" : "cargo";

    const cont = document.getElementById("cobertura-numeros");
    if (cont) {
      cont.innerHTML = "";
      const tiles = [
        { rotulo: cob.rotulo + " cadastrados", valor: cob.cadastrados },
        { rotulo: "Já avaliados", valor: cob.avaliados, linhas: avaliadosLinhas, titulo: cob.rotulo + " avaliados" },
        { rotulo: "Pendentes", valor: pendentes, linhas: pendentesLinhas, titulo: cob.rotulo + " pendentes de avaliação" },
        { rotulo: "Cobertura", valor: cob.pct.toFixed(1) + "%" },
      ];
      tiles.forEach((it) => {
        const tile = document.createElement("div"); tile.className = "tile-total" + (it.linhas ? " tile-clicavel" : "");
        const r = document.createElement("div"); r.className = "rotulo"; r.textContent = it.rotulo;
        const v = document.createElement("div"); v.className = "valor"; v.textContent = String(it.valor);
        tile.appendChild(r); tile.appendChild(v);
        if (it.linhas) {
          tile.setAttribute("role", "button"); tile.tabIndex = 0; tile.title = "Clique para ver a lista";
          const abrir = () => abrirDrillDown(it.titulo, `${it.linhas.length} ${cob.unidadeRotulo || "registro(s)"}`, chaveDrillCob, it.linhas);
          tile.addEventListener("click", abrir);
          tile.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); } });
        }
        cont.appendChild(tile);
      });
    }
    const corAval = Calc.resolverCorCSS("var(--teal)");
    const corPend = Calc.resolverCorCSS("var(--vinho-suave-2)");
    criarOuAtualizarGrafico("chart-cobertura", {
      type: "bar",
      data: { labels: [cob.rotulo], datasets: [
        { label: "Avaliados", data: [cob.avaliados], backgroundColor: corAval, borderRadius: 6, barThickness: 34 },
        { label: "Pendentes", data: [pendentes], backgroundColor: corPend, borderRadius: 6, barThickness: 34 },
      ] },
      options: comCliqueDrillDown({
        indexAxis: "y", responsive: true, maintainAspectRatio: false,
        scales: { x: { stacked: true, beginAtZero: true, ticks: { precision: 0 }, grid: { color: Calc.resolverCorCSS("var(--grid)") } }, y: { stacked: true, grid: { display: false } } },
        plugins: { legend: { display: true, position: "bottom" }, tooltip: { enabled: true, external: null } },
      }, (el) => {
        const ehPend = el.datasetIndex === 1;
        const linhas = ehPend ? pendentesLinhas : avaliadosLinhas;
        return { titulo: ehPend ? (cob.rotulo + " pendentes de avaliação") : (cob.rotulo + " avaliados"), subtitulo: `${linhas.length} ${cob.unidadeRotulo || "registro(s)"}`, chave: chaveDrillCob, linhas };
      }),
    });
  }

  function renderTilesAvaliacaoCobertura(cob) {
    const cont = document.getElementById("tiles-avaliacao-cobertura");
    if (!cont) return;
    cont.innerHTML = "";
    const itens = [
      { rotulo: "Avaliações registradas", valor: cob.total, sub: "Total de registros" },
      { rotulo: "Postos cobertos", valor: cob.postosCobertos, sub: `de ${cob.universoPostos} postos/cargos cadastrados` },
      { rotulo: "Cobertura", valor: cob.pct.toFixed(1) + "%", sub: "dos postos avaliados" },
    ];
    itens.forEach((it) => {
      const tile = document.createElement("div");
      tile.className = "tile-total";
      const rotulo = document.createElement("div");
      rotulo.className = "rotulo"; rotulo.textContent = it.rotulo;
      const valor = document.createElement("div");
      valor.className = "valor"; valor.textContent = String(it.valor);
      const sub = document.createElement("div");
      sub.className = "sub"; sub.textContent = it.sub;
      tile.appendChild(rotulo); tile.appendChild(valor); tile.appendChild(sub);
      cont.appendChild(tile);
    });
  }

  function renderDonutLaudosTipo(laudoF) {
    const tipos = TIPOS_LAUDO_POOL;
    const mapaCores = window.BI.Calc.construirMapaCores(tipos);
    const contagem = {};
    tipos.forEach((t) => (contagem[t] = 0));
    laudoF.forEach((l) => { if (l.Tipo in contagem) contagem[l.Tipo] += 1; });
    const labels = tipos;
    const valores = tipos.map((t) => contagem[t]);
    const cores = tipos.map((t) => mapaCores[t]);
    criarOuAtualizarGrafico("chart-laudos-tipo", {
      type: "doughnut",
      data: { labels, datasets: [{ data: valores, backgroundColor: cores, borderColor: corSurfaceCard(), borderWidth: 2 }] },
      options: comCliqueDrillDown({
        cutout: "62%",
        interaction: { mode: "nearest", intersect: true },
        plugins: { tooltip: { enabled: false, external: tooltipExterno } },
      }, (el) => {
        const tipo = labels[el.index];
        return {
          titulo: `Laudos - ${tipo}`, subtitulo: `${valores[el.index]} emitido(s)`, chave: "laudo",
          linhas: laudoF.filter((l) => l.Tipo === tipo),
        };
      }),
    });
    const total = valores.reduce((a, b) => a + b, 0);
    renderizarLegenda("legenda-laudos-tipo", labels.map((l, i) => ({ label: `${l} (${valores[i]}${total ? ", " + ((valores[i] / total) * 100).toFixed(0) + "%" : ""})`, cor: cores[i] })));
  }

  // Indicador da trilha AET (pedido do Leo 28/09/2026: "gestao visual" pra
  // nao confundir o que e AEP com o que e AET no dashboard - ate aqui a AET
  // nao tinha NENHUM indicador, so a tela de cadastro). Mostra o total de
  // arquivos anexados (um registro AET pode ter varios) e a distribuicao por
  // classificacao de conteudo (ver js/calc.js/distribuicaoClassificacaoAET).
  // ------------------------------------------------------------------
  // Renderizadores - Dashboard "Med Ocup"
  // ------------------------------------------------------------------

  function renderTotaisMedOcup(totais) {
    const cont = document.getElementById("tiles-totais-medocup");
    if (!cont) return;
    cont.innerHTML = "";
    const itens = [
      { rotulo: "Qtd Colaboradores", valor: String(totais.qtdColaboradores), sub: "média do período filtrado" },
      { rotulo: "Qtd Dias Perdidos", valor: String(totais.qtdDiasPerdidos), sub: "soma de dias de afastamento" },
      { rotulo: "Taxa de Frequência", valor: totais.taxaFrequencia.toFixed(2), sub: "casos por milhão de HHT (NBR 14280)" },
    ];
    itens.forEach((it) => {
      const tile = document.createElement("div");
      tile.className = "tile-total";
      const rotulo = document.createElement("div");
      rotulo.className = "rotulo";
      rotulo.textContent = it.rotulo;
      const valor = document.createElement("div");
      valor.className = "valor";
      valor.textContent = it.valor;
      const sub = document.createElement("div");
      sub.className = "sub";
      sub.textContent = it.sub;
      tile.appendChild(rotulo);
      tile.appendChild(valor);
      tile.appendChild(sub);
      cont.appendChild(tile);
    });
  }

  // Linha "Taxa de Frequencia" visivel + 2 series auxiliares invisiveis
  // (eixo proprio, sem exibicao) so para aparecerem no tooltip ao passar o
  // mouse, conforme pedido no RD ("tooltip mostrando Evolucao de Atestados e
  // Evolucao de Dias Perdidos").
  function renderEvolucaoTaxa(serie, absenteismoF) {
    const labels = serie.map((s) => window.BI.Calc.formatarMesLabel(s.mes));
    const corTaxa = window.BI.Calc.resolverCorCSS("var(--teal)");
    const corAtestados = window.BI.Calc.resolverCorCSS("var(--cat-2)");
    const corDiasPerdidos = window.BI.Calc.resolverCorCSS("var(--cat-1)");
    criarOuAtualizarGrafico("chart-evolucao-taxa", {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Taxa de Frequência", data: serie.map((s) => Number(s.taxaFrequencia.toFixed(2))),
            yAxisID: "y", borderColor: corTaxa, backgroundColor: hexParaRgba(corTaxa, 0.12),
            fill: true, borderWidth: 2, tension: 0.25,
            pointRadius: 3, pointHoverRadius: 5, pointBackgroundColor: corTaxa, pointBorderColor: corSurfaceCard(), pointBorderWidth: 2,
          },
          {
            label: "Evolução de Atestados", data: serie.map((s) => s.qtdAtestados),
            yAxisID: "y1", borderColor: corAtestados, backgroundColor: corAtestados,
            borderWidth: 0, pointRadius: 0, pointHoverRadius: 0, fill: false,
          },
          {
            label: "Evolução de Dias Perdidos", data: serie.map((s) => s.qtdDiasPerdidos),
            yAxisID: "y1", borderColor: corDiasPerdidos, backgroundColor: corDiasPerdidos,
            borderWidth: 0, pointRadius: 0, pointHoverRadius: 0, fill: false,
          },
        ],
      },
      options: comCliqueDrillDown({
        scales: {
          x: { grid: { display: false }, border: { display: false } },
          y: { beginAtZero: true, grid: { color: corGrid() }, border: { display: false } },
          y1: { display: false, beginAtZero: true },
        },
      }, (el) => {
        const mes = serie[el.index].mes;
        return {
          titulo: `Absenteísmo - ${window.BI.Calc.formatarMesLabel(mes)}`, subtitulo: "Registros de afastamento no mês", chave: "absenteismo",
          linhas: absenteismoF.filter((l) => l["Dt Afastamento"] && String(l["Dt Afastamento"]).slice(0, 7) === mes),
        };
      }),
    });
  }

  // ============================================================
  // V 1.42 (Alexandre): Gestão de Absenteísmo - gráfico mês a mês (atestados e
  // dias perdidos), plano de ação PRÓPRIO do absenteísmo (coleção acaoAbsenteismo,
  // separada do Plano geral) e botão de análise crítica.
  // ============================================================
  function renderAbsenteismoMensal(serie, absenteismoF) {
    const labels = serie.map((s) => window.BI.Calc.formatarMesLabel(s.mes));
    const corAt = window.BI.Calc.resolverCorCSS("var(--cat-2)");
    const corDias = window.BI.Calc.resolverCorCSS("var(--cat-1)");
    criarOuAtualizarGrafico("chart-absenteismo-mensal", {
      type: "bar",
      data: { labels, datasets: [
        { label: "Atestados", data: serie.map((s) => s.qtdAtestados), backgroundColor: corAt, borderRadius: 4 },
        { label: "Dias perdidos", data: serie.map((s) => s.qtdDiasPerdidos), backgroundColor: corDias, borderRadius: 4 },
      ] },
      // V 1.82 (Alexandre): clicar numa barra do mês abre os atestados daquele mês.
      options: comCliqueDrillDown({ plugins: { legend: { display: true, position: "bottom" } }, scales: { x: { grid: { display: false }, border: { display: false } }, y: { beginAtZero: true, grid: { color: corGrid() }, border: { display: false } } } }, (el) => {
        const mes = serie[el.index] && serie[el.index].mes;
        return { titulo: `Absenteísmo - ${window.BI.Calc.formatarMesLabel(mes)}`, subtitulo: "Atestados do mês", chave: "absenteismo",
          linhas: (absenteismoF || []).filter((l) => l["Dt Afastamento"] && String(l["Dt Afastamento"]).slice(0, 7) === mes) };
      }),
    });
  }

  const estadoAcaoAbs = { formAberto: false, editId: null, valores: null };
  const STATUS_ACAO_ABS = ["Nao iniciada", "Em andamento", "Concluida"];
  function acoesAbsFiltradas() {
    return window.BI.Calc.filtrar(window.BI.dados.acaoAbsenteismo || [], window.BI.filtros, ["Dt Programada", "Dt Conclusao"]);
  }
  function renderAcaoAbsenteismoChart(lista) {
    const C = window.BI.Calc;
    const meses = new Set();
    lista.forEach((a) => { const mp = (a["Dt Programada"] || a["Mes Referencia"] || "").slice(0, 7); if (mp) meses.add(mp); if (a["Dt Conclusao"]) meses.add(String(a["Dt Conclusao"]).slice(0, 7)); });
    const labelsM = Array.from(meses).sort();
    const prop = labelsM.map((m) => lista.filter((a) => (a["Dt Programada"] || a["Mes Referencia"] || "").slice(0, 7) === m).length);
    const concl = labelsM.map((m) => lista.filter((a) => String(a["Dt Conclusao"] || "").slice(0, 7) === m).length);
    criarOuAtualizarGrafico("chart-acao-absenteismo", {
      type: "line",
      data: { labels: labelsM.map((m) => C.formatarMesLabel(m)), datasets: [
        { label: "Propostas", data: prop, borderColor: C.resolverCorCSS("var(--teal)"), backgroundColor: hexParaRgba(C.resolverCorCSS("var(--teal)"), 0.12), fill: true, tension: 0.25, borderWidth: 2, pointRadius: 3 },
        { label: "Concluídas", data: concl, borderColor: C.resolverCorCSS("var(--vinho-medio)"), backgroundColor: "transparent", fill: false, tension: 0.25, borderWidth: 2, pointRadius: 3 },
      ] },
      // V 1.82 (Alexandre): clicar num ponto abre as ações de absenteísmo daquele mês (propostas ou concluídas).
      options: comCliqueDrillDown({ plugins: { legend: { display: true, position: "bottom" } }, scales: { x: { grid: { display: false }, border: { display: false } }, y: { beginAtZero: true, grid: { color: corGrid() }, border: { display: false } } } }, (el) => {
        const m = labelsM[el.index]; const ehConcl = el.datasetIndex === 1;
        const linhas = ehConcl ? lista.filter((a) => String(a["Dt Conclusao"] || "").slice(0, 7) === m) : lista.filter((a) => (a["Dt Programada"] || a["Mes Referencia"] || "").slice(0, 7) === m);
        return { abrir: () => abrirDrillDownSecoes(`Ações de absenteísmo - ${C.formatarMesLabel(m)}`, `${linhas.length} ação(ões) ${ehConcl ? "concluída(s)" : "proposta(s)"}`, [{
          titulo: ehConcl ? "Concluídas" : "Propostas", linhas, colunas: [
            ["Mês ref.", (a) => a["Mes Referencia"] ? C.formatarMesLabel(a["Mes Referencia"]) : "—"],
            ["Setor", (a) => a.Setor || "—"], ["Ação", (a) => a["Acao Recomendada"] || "—"], ["Responsável", (a) => a.Responsavel || "—"],
            ["Status", (a) => a.Status || "—"], ["Prazo", (a) => formatarDataBR(a["Dt Programada"]) || "—"], ["Conclusão", (a) => formatarDataBR(a["Dt Conclusao"]) || "—"],
          ],
        }]) };
      }),
    });
  }
  function renderPlanoAbsenteismo() {
    const cont = document.getElementById("lista-acao-absenteismo");
    const formEl = document.getElementById("form-acao-absenteismo");
    const btnNova = document.getElementById("btn-nova-acao-absenteismo");
    if (!cont || !formEl) return;
    const podeEditar = window.BI.DB.estado.disponivel && !ehUsuarioCliente();
    if (btnNova) btnNova.hidden = !podeEditar;
    const lista = acoesAbsFiltradas();
    renderAcaoAbsenteismoChart(lista);
    // formulário (inline)
    formEl.innerHTML = "";
    if (estadoAcaoAbs.formAberto && podeEditar) formEl.appendChild(montarFormAcaoAbs());
    // tabela
    cont.innerHTML = "";
    if (!lista.length) { cont.appendChild(h2("div", "coord-vazio", "Nenhuma ação de absenteísmo cadastrada para o filtro atual.")); return; }
    const hoje = hojeMeiaNoite();
    const t = h2("table", "tabela-dados"); const thead = h2("thead"); const trh = h2("tr");
    ["Mês ref.", "Setor", "Ação", "Responsável", "Status", "Prazo", "Conclusão", ""].forEach((c) => trh.appendChild(h2("th", null, c)));
    thead.appendChild(trh); t.appendChild(thead); const tb = h2("tbody");
    lista.slice().sort((a, b) => String(b["Mes Referencia"] || b["Dt Programada"] || "").localeCompare(String(a["Mes Referencia"] || a["Dt Programada"] || ""))).forEach((a) => {
      const tr = h2("tr");
      const cols = [
        a["Mes Referencia"] ? window.BI.Calc.formatarMesLabel(a["Mes Referencia"]) : "—",
        a.Setor || "—",
        a["Acao Recomendada"] || "—",
        a.Responsavel || "—",
        a["Status Execucao"] || "Nao iniciada",
        a["Dt Programada"] ? formatarDataBR(a["Dt Programada"]) : "—",
        a["Dt Conclusao"] ? formatarDataBR(a["Dt Conclusao"]) : "—",
      ];
      cols.forEach((v) => tr.appendChild(h2("td", null, v)));
      const tdA = h2("td");
      if (podeEditar) {
        const bE = h2("button", "btn-acao-linha btn-acao-editar", "Editar"); bE.type = "button"; bE.addEventListener("click", () => { estadoAcaoAbs.formAberto = true; estadoAcaoAbs.editId = a._id; estadoAcaoAbs.valores = Object.assign({}, a); renderPlanoAbsenteismo(); if (formEl.scrollIntoView) formEl.scrollIntoView({ behavior: "smooth", block: "center" }); });
        const bX = h2("button", "btn-acao-linha excluir btn-acao-excluir", "Excluir"); bX.type = "button"; bX.addEventListener("click", () => excluirAcaoAbs(a._id));
        tdA.appendChild(bE); tdA.appendChild(bX);
      }
      tr.appendChild(tdA); tb.appendChild(tr);
    });
    t.appendChild(tb); cont.appendChild(t);
  }
  function h2(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function montarFormAcaoAbs() {
    const v = estadoAcaoAbs.valores || {};
    const f = (BI.filtros || {}); const um = (d) => (f[d] && f[d].length === 1 ? f[d][0] : "");
    if (!estadoAcaoAbs.editId) { if (!v.Cliente) v.Cliente = um("Cliente"); if (!v.Unidade) v.Unidade = um("Unidade"); if (!v.Setor) v.Setor = um("Setor"); }
    const wrap = h2("div", "cartao"); const g = h2("div", "aet-grade");
    const campo = (chave, rot, tipo, opcoes) => {
      const l = h2("label", "aet-campo" + (tipo === "textarea" ? " aet-campo--largo" : "")); l.appendChild(h2("span", "aet-rot", rot));
      let el;
      if (tipo === "select") { el = h2("select"); const o0 = h2("option", null, "-"); o0.value = ""; el.appendChild(o0); (opcoes || []).forEach((o) => { const op = h2("option", null, o); op.value = o; el.appendChild(op); }); }
      else { el = h2(tipo === "textarea" ? "textarea" : "input"); if (tipo === "data") el.type = "date"; if (tipo === "mes") el.type = "month"; }
      el.value = v[chave] != null ? v[chave] : "";
      el.addEventListener("input", () => { v[chave] = el.value; });
      el.addEventListener("change", () => { v[chave] = el.value; });
      l.appendChild(el); return l;
    };
    const dimOpcoes = (d, filtroSuperior) => Array.from(new Set((window.BI.dados.cargo || []).filter((c) => (!v.Cliente || c.Cliente === v.Cliente) && (!filtroSuperior || c[filtroSuperior.campo] === v[filtroSuperior.campo])).map((c) => c[d]).filter(Boolean))).sort();
    const clientes = Array.from(new Set((window.BI.dados.cliente || []).map((c) => c.Cliente))).sort();
    g.appendChild(campo("Cliente", "Cliente *", "select", clientes));
    g.appendChild(campo("Unidade", "Unidade", "select", dimOpcoes("Unidade")));
    g.appendChild(campo("Setor", "Setor", "select", dimOpcoes("Setor", { campo: "Unidade" })));
    g.appendChild(campo("Mes Referencia", "Mês de referência *", "mes"));
    g.appendChild(campo("Acao Recomendada", "Ação *", "textarea"));
    g.appendChild(campo("Responsavel", "Responsável", "texto"));
    g.appendChild(campo("Status Execucao", "Status *", "select", STATUS_ACAO_ABS));
    g.appendChild(campo("Dt Programada", "Prazo (previsão)", "data"));
    g.appendChild(campo("Dt Conclusao", "Conclusão", "data"));
    wrap.appendChild(g);
    const barra = h2("div", "reav-barra");
    const bSalvar = h2("button", "btn-cad-primario", estadoAcaoAbs.editId ? "Salvar ação" : "Adicionar ação"); bSalvar.type = "button"; bSalvar.addEventListener("click", () => salvarAcaoAbs(v));
    const bCanc = h2("button", "btn-cad-secundario", "Cancelar"); bCanc.type = "button"; bCanc.addEventListener("click", () => { estadoAcaoAbs.formAberto = false; estadoAcaoAbs.editId = null; estadoAcaoAbs.valores = null; renderPlanoAbsenteismo(); });
    barra.appendChild(bCanc); barra.appendChild(bSalvar); wrap.appendChild(barra);
    const erro = h2("div", "form-cadastro-erro"); erro.id = "erro-acao-abs"; erro.hidden = true; wrap.appendChild(erro);
    return wrap;
  }
  async function salvarAcaoAbs(v) {
    const erro = document.getElementById("erro-acao-abs");
    const mostrar = (m) => { if (erro) { erro.hidden = false; erro.textContent = m; } };
    if (!v.Cliente) return mostrar("Escolha o Cliente.");
    if (!v["Mes Referencia"]) return mostrar("Informe o mês de referência.");
    if (!String(v["Acao Recomendada"] || "").trim()) return mostrar("Descreva a ação.");
    if (!v["Status Execucao"]) v["Status Execucao"] = "Nao iniciada";
    const emp = (window.BI.dados.cliente || []).find((c) => c.Cliente === v.Cliente);
    if (!emp) return mostrar("Empresa não encontrada.");
    const doc = Object.assign({}, v, { EmpresaId: emp.id || emp._id });
    delete doc._id;
    try {
      const id = estadoAcaoAbs.editId || (window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : "aca" + Date.now());
      await window.BI.DB.salvar("acaoAbsenteismo", id, doc, !estadoAcaoAbs.editId);
      if (window.BI.recarregar) await window.BI.recarregar(["acaoAbsenteismo"]);
      window.BI.dados.acaoAbsenteismo = window.BI.DB.estado.colecoes.acaoAbsenteismo;
      estadoAcaoAbs.formAberto = false; estadoAcaoAbs.editId = null; estadoAcaoAbs.valores = null;
      renderPlanoAbsenteismo();
      if (window.BI.avisar) window.BI.avisar("Ação do absenteísmo salva.");
    } catch (e) { mostrar("Erro ao salvar: " + (e && e.message ? e.message : e)); }
  }
  async function excluirAcaoAbs(id) {
    if (!window.confirm("Excluir esta ação do absenteísmo?")) return;
    try {
      await window.BI.DB.excluir("acaoAbsenteismo", id);
      if (window.BI.recarregar) await window.BI.recarregar(["acaoAbsenteismo"]);
      window.BI.dados.acaoAbsenteismo = window.BI.DB.estado.colecoes.acaoAbsenteismo;
      renderPlanoAbsenteismo();
    } catch (e) { window.alert("Erro ao excluir: " + (e && e.message ? e.message : e)); }
  }
  let _absConfigurado = false;
  function configurarAbsenteismo() {
    if (_absConfigurado) return; _absConfigurado = true;
    const bNova = document.getElementById("btn-nova-acao-absenteismo");
    if (bNova) bNova.addEventListener("click", () => { estadoAcaoAbs.formAberto = true; estadoAcaoAbs.editId = null; estadoAcaoAbs.valores = {}; renderPlanoAbsenteismo(); });
    const bAna = document.getElementById("btn-analise-critica-absenteismo");
    if (bAna) bAna.addEventListener("click", () => gerarAnaliseCriticaAbsenteismo(bAna));
  }
  async function gerarAnaliseCriticaAbsenteismo(botao) {
    if (!window.BI.AnaliseAbsenteismo || !window.BI.AnaliseAbsenteismo.gerar) { mostrarErro("O gerador de análise crítica não carregou. Atualize a página (Ctrl+F5)."); return; }
    const filtroCli = (window.BI.filtros.Cliente) || [];
    if (filtroCli.length !== 1) { window.alert("Para gerar a análise crítica do absenteísmo, filtre por UMA empresa no topo da tela."); return; }
    const txt = botao ? botao.textContent : "";
    if (botao) { botao.disabled = true; botao.textContent = "Gerando…"; }
    try { await window.BI.AnaliseAbsenteismo.gerar(window.BI.filtros); }
    catch (e) { console.error("analise critica", e); mostrarErro("Erro ao gerar a análise crítica: " + (e && e.message ? e.message : e)); }
    if (botao) { botao.disabled = false; botao.textContent = txt || "📑 Gerar análise crítica"; }
  }

  function renderTaxaPorSetor(lista, absenteismoF) {
    const mapaCores = window.BI.Calc.construirMapaCores(lista.map((s) => s.setor));
    const labels = lista.map((s) => s.setor);
    const valores = lista.map((s) => Number(s.taxaFrequencia.toFixed(2)));
    criarOuAtualizarGrafico("chart-taxa-por-setor", {
      type: "bar",
      data: {
        labels,
        datasets: [{ data: valores, backgroundColor: labels.map((l) => mapaCores[l]), maxBarThickness: 26, borderRadius: 4, borderSkipped: false }],
      },
      options: comCliqueDrillDown({
        scales: {
          x: { grid: { display: false }, border: { display: false } },
          y: { beginAtZero: true, grid: { color: corGrid() }, border: { display: false } },
        },
      }, (el) => {
        const setor = labels[el.index];
        return { titulo: `Absenteísmo - ${setor}`, subtitulo: "Registros de afastamento", chave: "absenteismo", linhas: absenteismoF.filter((l) => l.Setor === setor) };
      }),
    });
  }

  function renderDiagramasMedOcup(absenteismoF) {
    const meta = window.BI.dados._meta;
    window.BI.Diagramas.renderizar(
      "diagrama-medocup-frente", "frente",
      window.BI.Calc.somaDiasPorRegiao(absenteismoF, meta.regioes_frente, true),
      { semLado: true, extras: window.BI.Calc.SEGMENTOS_GERAIS, formatarValor: (v) => `${v} dia${v === 1 ? "" : "s"}`, titulo: "Dias perdidos por segmento - vista frontal" }
    );
    window.BI.Diagramas.renderizar(
      "diagrama-medocup-costas", "costas",
      window.BI.Calc.somaDiasPorRegiao(absenteismoF, meta.regioes_tras, true),
      { semLado: true, formatarValor: (v) => `${v} dia${v === 1 ? "" : "s"}`, titulo: "Dias perdidos por segmento - vista posterior" }
    );
    ligarCliqueDiagrama("diagrama-medocup-frente", absenteismoF, "Regiao Corporal", "absenteismo", true);
    ligarCliqueDiagrama("diagrama-medocup-costas", absenteismoF, "Regiao Corporal", "absenteismo", true);
  }

  // ------------------------------------------------------------------
  // Filtros de pagina (so na aba "Compativeis") - Status Restricao e
  // Turno Trabalho, conforme RD. Independentes dos filtros globais do
  // topo; aplicados so aos 8 indicadores desta aba.
  // ------------------------------------------------------------------
  const multiSelectsPagina = {};

  function montarFiltrosPagina() {
    const container = document.getElementById("barra-filtros-compativeis");
    if (!container) return;
    container.innerHTML = "";
    const campos = [
      { campo: "Status Restricao", opcoes: STATUS_RESTRICAO_POOL },
      { campo: "Turno Trabalho", opcoes: TURNOS_POOL },
    ];
    campos.forEach((cfg) => {
      const campoId = "filtro-pagina-" + slug(cfg.campo);
      const div = criarMultiSelect(campoId, cfg.campo, window.BI.filtrosPagina, cfg.campo, () => renderizarTudo());
      div._aoMudar = () => renderizarTudo();
      multiSelectsPagina[cfg.campo] = div;
      atualizarMultiSelect(div, window.BI.filtrosPagina, cfg.campo, cfg.opcoes);
      container.appendChild(div);
    });

    const btnLimpar = document.createElement("button");
    btnLimpar.type = "button";
    btnLimpar.className = "btn-limpar-filtros";
    btnLimpar.textContent = "Limpar filtros da página";
    btnLimpar.addEventListener("click", limparFiltrosPagina);
    container.appendChild(btnLimpar);
  }

  function limparFiltrosPagina() {
    window.BI.filtrosPagina["Status Restricao"] = [];
    window.BI.filtrosPagina["Turno Trabalho"] = [];
    Object.keys(multiSelectsPagina).forEach((campo) => {
      atualizarMultiSelect(multiSelectsPagina[campo], window.BI.filtrosPagina, campo,
        campo === "Status Restricao" ? STATUS_RESTRICAO_POOL : TURNOS_POOL);
    });
    renderizarTudo();
  }

  function aplicarFiltrosPagina(linhas) {
    const fp = window.BI.filtrosPagina;
    const statusOk = (l) => !fp["Status Restricao"].length || fp["Status Restricao"].includes(l["Status Restricao"]);
    const turnoOk = (l) => !fp["Turno Trabalho"].length || fp["Turno Trabalho"].includes(l["Turno Trabalho"]);
    return linhas.filter((l) => statusOk(l) && turnoOk(l));
  }

  // Converte um mapa {chave: qtd} (saida de Calc.contagemPorCampo) numa lista
  // ordenada - usa a ordem preferida (enum fixo) quando informada, senao
  // ordem alfabetica; chaves novas fora do enum aparecem no final.
  function contagemOrdenada(mapa, ordemPreferida) {
    const chaves = ordemPreferida
      ? ordemPreferida.filter((k) => k in mapa).concat(Object.keys(mapa).filter((k) => !ordemPreferida.includes(k)))
      : Object.keys(mapa).sort((a, b) => a.localeCompare(b, "pt-BR"));
    return chaves.map((k) => ({ chave: k, qtd: mapa[k] }));
  }

  // ------------------------------------------------------------------
  // Renderizadores - Dashboard "Compativeis"
  // ------------------------------------------------------------------
  function renderDonutGenerico(canvasId, legendaId, labels, valores, cores, aoClicar) {
    criarOuAtualizarGrafico(canvasId, {
      type: "doughnut",
      data: { labels, datasets: [{ data: valores, backgroundColor: cores, borderColor: corSurfaceCard(), borderWidth: 2 }] },
      options: comCliqueDrillDown({
        cutout: "62%",
        interaction: { mode: "nearest", intersect: true },
        plugins: { tooltip: { enabled: false, external: tooltipExterno } },
      }, aoClicar ? (el) => aoClicar(labels[el.index], valores[el.index]) : () => null),
    });
    const total = valores.reduce((a, b) => a + b, 0);
    renderizarLegenda(legendaId, labels.map((l, i) => ({ label: `${l} (${valores[i]}${total ? ", " + ((valores[i] / total) * 100).toFixed(0) + "%" : ""})`, cor: cores[i] })));
  }

  function renderCompatGenero(compativeisF) {
    const itens = contagemOrdenada(window.BI.Calc.contagemPorCampo(compativeisF, "Genero"), GENEROS_POOL);
    const labels = itens.map((i) => i.chave);
    const valores = itens.map((i) => i.qtd);
    const mapaCores = window.BI.Calc.construirMapaCores(labels);
    renderDonutGenerico("chart-compat-genero", "legenda-compat-genero", labels, valores, labels.map((l) => mapaCores[l]), (genero) => ({
      titulo: `Gênero - ${genero}`, subtitulo: "Colaboradores em restrição/acompanhamento", chave: "compativeis",
      linhas: compativeisF.filter((l) => l.Genero === genero),
    }));
  }

  function renderCompatIdade(distribuicao, compativeisF) {
    const labels = distribuicao.map((d) => d.label);
    const valores = distribuicao.map((d) => d.qtd);
    const faixas = window.BI.Calc.FAIXAS_IDADE;
    criarOuAtualizarGrafico("chart-compat-idade", {
      type: "bar",
      data: { labels, datasets: [{ data: valores, backgroundColor: window.BI.Calc.resolverCorCSS("var(--teal)"), maxBarThickness: 40, borderRadius: 4, borderSkipped: false }] },
      options: comCliqueDrillDown({
        scales: {
          x: { grid: { display: false }, border: { display: false } },
          y: { beginAtZero: true, grid: { color: corGrid() }, border: { display: false }, ticks: { precision: 0 } },
        },
      }, (el) => {
        const faixa = faixas[el.index];
        return {
          titulo: `Idade - ${faixa.label}`, subtitulo: "Colaboradores nesta faixa etária", chave: "compativeis",
          linhas: compativeisF.filter((l) => { const idade = Number(l.Idade) || 0; return idade >= faixa.min && idade <= faixa.max; }),
        };
      }),
    });
  }

  function renderCompatAtividade(compativeisF) {
    const itens = contagemOrdenada(window.BI.Calc.contagemPorCampo(compativeisF, "Atividade Compativel"), SIM_NAO);
    const labels = itens.map((i) => i.chave);
    const valores = itens.map((i) => i.qtd);
    const cores = labels.map((l) => window.BI.Calc.resolverCorCSS(l === "Sim" ? "var(--status-good)" : "var(--status-critical)"));
    renderDonutGenerico("chart-compat-atividade", "legenda-compat-atividade", labels, valores, cores, (valor) => ({
      titulo: `Em Atividade Compatível - ${valor}`, subtitulo: "Colaboradores em restrição/acompanhamento", chave: "compativeis",
      linhas: compativeisF.filter((l) => l["Atividade Compativel"] === valor),
    }));
  }

  function renderCompatStatusPorSetor(linhas, compativeisF) {
    const labels = linhas.map((l) => l.setor);
    const datasets = window.BI.Calc.STATUS_RESTRICAO_ORDEM.map((status) => ({
      label: status,
      data: linhas.map((l) => l[status] || null),
      backgroundColor: window.BI.Calc.corStatus(status),
      borderColor: corSurfaceCard(), borderWidth: 1,
      maxBarThickness: 20, borderRadius: 3, borderSkipped: false, minBarLength: 6,
      stack: "st",
    }));
    criarOuAtualizarGrafico("chart-compat-status-setor", {
      type: "bar", data: { labels, datasets },
      options: comCliqueDrillDown(opcoesBarraHorizontalEmpilhada(), (el) => {
        const setor = labels[el.index];
        const status = window.BI.Calc.STATUS_RESTRICAO_ORDEM[el.datasetIndex];
        return {
          titulo: `${setor} - ${status}`, subtitulo: "Restrições médicas", chave: "compativeis",
          linhas: compativeisF.filter((l) => l.Setor === setor && l["Status Restricao"] === status),
        };
      }),
    });
    renderizarLegenda("legenda-compat-status-setor", window.BI.Calc.STATUS_RESTRICAO_ORDEM.map((s) => ({ label: s, cor: window.BI.Calc.corStatus(s) })));
  }

  function renderCompatRestricaoPorTurno(linhas, compativeisF) {
    const labels = linhas.map((l) => l.turno);
    const datasets = window.BI.Calc.STATUS_RESTRICAO_ORDEM.map((status) => ({
      label: status,
      data: linhas.map((l) => l[status] || null),
      backgroundColor: window.BI.Calc.corStatus(status),
      borderColor: corSurfaceCard(), borderWidth: 1,
      maxBarThickness: 20, borderRadius: 3, borderSkipped: false, minBarLength: 6,
      stack: "st",
    }));
    criarOuAtualizarGrafico("chart-compat-restricao-turno", {
      type: "bar", data: { labels, datasets },
      options: comCliqueDrillDown(opcoesBarraHorizontalEmpilhada(), (el) => {
        const turno = labels[el.index];
        const status = window.BI.Calc.STATUS_RESTRICAO_ORDEM[el.datasetIndex];
        return {
          titulo: `${turno} - ${status}`, subtitulo: "Restrições médicas", chave: "compativeis",
          linhas: compativeisF.filter((l) => l["Turno Trabalho"] === turno && l["Status Restricao"] === status),
        };
      }),
    });
    renderizarLegenda("legenda-compat-restricao-turno", window.BI.Calc.STATUS_RESTRICAO_ORDEM.map((s) => ({ label: s, cor: window.BI.Calc.corStatus(s) })));
  }

  function renderCompatCompativelPorSetor(lista, compativeisF) {
    const mapaCores = window.BI.Calc.construirMapaCores(lista.map((s) => s.setor));
    const labels = lista.map((s) => s.setor);
    const valores = lista.map((s) => s.qtd);
    criarOuAtualizarGrafico("chart-compat-compativel-setor", {
      type: "bar",
      data: { labels, datasets: [{ data: valores, backgroundColor: labels.map((l) => mapaCores[l]), maxBarThickness: 26, borderRadius: 4, borderSkipped: false }] },
      options: comCliqueDrillDown({
        indexAxis: "y",
        scales: {
          x: { beginAtZero: true, grid: { color: corGrid() }, border: { display: false }, ticks: { precision: 0 } },
          y: { grid: { display: false }, border: { display: false } },
        },
      }, (el) => {
        const setor = labels[el.index];
        return {
          titulo: `Compatível por Setor - ${setor}`, subtitulo: 'Atividade Compatível = "Sim"', chave: "compativeis",
          linhas: compativeisF.filter((l) => l.Setor === setor && l["Atividade Compativel"] === "Sim"),
        };
      }),
    });
  }

  function renderDiagramasCompativeis(compativeisF) {
    const C = window.BI.Calc, meta = window.BI.dados._meta;
    // V 2.50: colapsa a lateralidade (semLado) igual ao diagrama de absenteismo,
    // para contar restritos cadastrados sem lado ("Ombro", "Punho"...).
    const frente = C.contagemPorRegiao(compativeisF, meta.regioes_frente, true);
    const costas = C.contagemPorRegiao(compativeisF, meta.regioes_tras, true);
    // V 2.50: segmentos que nao caem em NENHUMA regiao anatomica do corpo nem em
    // Psicossocial (ex.: "Coluna", "Membros Superiores", valores livres antigos)
    // vao para "Nao identificado", para nunca sumirem silenciosamente do grafico.
    const regioesTodas = new Set(C.regioesSemLado([].concat(meta.regioes_frente || [], meta.regioes_tras || [])));
    let naoId = 0;
    (compativeisF || []).forEach((l) => {
      const r = C.regiaoSemLado(l["Segmento Corporal"]);
      if (!regioesTodas.has(r) && r !== "Psicossocial" && r !== "Não identificado") naoId += 1;
    });
    frente["Não identificado"] = (frente["Não identificado"] || 0) + naoId;
    window.BI.Diagramas.renderizar(
      "diagrama-compat-frente", "frente",
      frente,
      { semLado: true, extras: window.BI.Calc.SEGMENTOS_GERAIS, formatarValor: (v) => `${v} restr.`, titulo: "Restrições por região - vista frontal" }
    );
    window.BI.Diagramas.renderizar(
      "diagrama-compat-costas", "costas",
      costas,
      { semLado: true, formatarValor: (v) => `${v} restr.`, titulo: "Restrições por região - vista posterior" }
    );
    ligarCliqueDiagrama("diagrama-compat-frente", compativeisF, "Segmento Corporal", "compativeis", true);
    ligarCliqueDiagrama("diagrama-compat-costas", compativeisF, "Segmento Corporal", "compativeis", true);
  }

  // ------------------------------------------------------------------
  // Aba "Referencia" - Lista CID + Dias Uteis (estaticas, so consulta,
  // escondidas atras do link no rodape - nunca um botao de navegacao)
  // ------------------------------------------------------------------
  function montarAbaReferencia() {
    const grade = document.getElementById("grade-referencia");
    grade.innerHTML = "";
    TABELAS_REFERENCIA.forEach((cfg) => {
      estadoTabelasRef[cfg.chave] = estadoTabelasRef[cfg.chave] || { busca: "", ordCampo: null, ordDir: 1, pagina: 1 };

      const cartao = document.createElement("div");
      cartao.className = "cartao col-12 bloco-tabela";

      const titulo = document.createElement("div");
      titulo.className = "cartao-titulo";
      titulo.appendChild(document.createTextNode(cfg.titulo + " "));
      const contagem = document.createElement("span");
      contagem.className = "contagem-tabela";
      contagem.id = "contagem-ref-" + cfg.chave;
      titulo.appendChild(contagem);

      const controles = document.createElement("div");
      controles.className = "tabela-controles";
      const busca = document.createElement("input");
      busca.type = "search";
      busca.placeholder = "Buscar em " + cfg.titulo + "...";
      busca.addEventListener("input", (ev) => {
        estadoTabelasRef[cfg.chave].busca = ev.target.value;
        estadoTabelasRef[cfg.chave].pagina = 1;
        renderizarTabelaReferencia(cfg);
      });
      controles.appendChild(busca);

      const scroll = document.createElement("div");
      scroll.className = "tabela-scroll";
      const tabela = document.createElement("table");
      tabela.className = "tabela-dados";
      tabela.id = "tabela-ref-" + cfg.chave;
      tabela.appendChild(document.createElement("thead"));
      tabela.appendChild(document.createElement("tbody"));
      scroll.appendChild(tabela);

      const paginacao = document.createElement("div");
      paginacao.className = "tabela-paginacao";
      paginacao.id = "paginacao-ref-" + cfg.chave;

      cartao.appendChild(titulo);
      cartao.appendChild(controles);
      cartao.appendChild(scroll);
      cartao.appendChild(paginacao);
      grade.appendChild(cartao);
    });
  }

  function renderizarTabelaReferencia(cfg) {
    const Calc = window.BI.Calc;
    const estado = estadoTabelasRef[cfg.chave];
    const linhasBrutas = window.BI.dados[cfg.chave] || [];

    let linhas = Calc.filtrar(linhasBrutas, window.BI.filtros, cfg.camposData);
    const totalFiltrado = linhas.length;

    if (estado.busca) {
      const termo = estado.busca.toLowerCase();
      linhas = linhas.filter((l) => Object.values(l).some((v) => v !== null && v !== undefined && String(v).toLowerCase().includes(termo)));
    }

    const colunas = linhasBrutas.length ? Object.keys(linhasBrutas[0]) : [];

    if (estado.ordCampo) {
      const campo = estado.ordCampo, dir = estado.ordDir;
      linhas = linhas.slice().sort((a, b) => {
        const va = a[campo], vb = b[campo];
        if (va == null && vb == null) return 0;
        if (va == null) return 1;
        if (vb == null) return -1;
        if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
        return String(va).localeCompare(String(vb), "pt-BR") * dir;
      });
    }

    const porPagina = 12;
    const totalPaginas = Math.max(1, Math.ceil(linhas.length / porPagina));
    if (estado.pagina > totalPaginas) estado.pagina = totalPaginas;
    const inicio = (estado.pagina - 1) * porPagina;
    const paginaAtual = linhas.slice(inicio, inicio + porPagina);

    const tabela = document.getElementById("tabela-ref-" + cfg.chave);
    if (!tabela) return;

    const thead = tabela.querySelector("thead");
    thead.innerHTML = "";
    const trHead = document.createElement("tr");
    colunas.forEach((col) => {
      const th = document.createElement("th");
      th.appendChild(document.createTextNode(T(col)));
      if (estado.ordCampo === col) {
        const seta = document.createElement("span");
        seta.className = "seta";
        seta.textContent = estado.ordDir === 1 ? "▲" : "▼";
        th.appendChild(seta);
      }
      th.addEventListener("click", () => {
        if (estado.ordCampo === col) estado.ordDir *= -1;
        else { estado.ordCampo = col; estado.ordDir = 1; }
        renderizarTabelaReferencia(cfg);
      });
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);

    const tbody = tabela.querySelector("tbody");
    tbody.innerHTML = "";
    if (!paginaAtual.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = colunas.length || 1;
      td.className = "sem-dados";
      td.textContent = "Nenhuma linha para os filtros/busca atuais.";
      tr.appendChild(td);
      tbody.appendChild(tr);
    } else {
      paginaAtual.forEach((linha) => {
        const tr = document.createElement("tr");
        colunas.forEach((col) => {
          const td = document.createElement("td");
          const v = linha[col];
          td.textContent = v === null || v === undefined || v === "" ? "-" : String(v);
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    }

    const contagemEl = document.getElementById("contagem-ref-" + cfg.chave);
    if (contagemEl) {
      const sufixoFiltro = totalFiltrado !== linhasBrutas.length ? ` (filtros: ${totalFiltrado} de ${linhasBrutas.length})` : ` (${linhasBrutas.length})`;
      contagemEl.textContent = sufixoFiltro;
    }

    const pagCont = document.getElementById("paginacao-ref-" + cfg.chave);
    pagCont.innerHTML = "";
    const info = document.createElement("span");
    info.textContent = linhas.length ? `Mostrando ${inicio + 1}-${Math.min(inicio + porPagina, linhas.length)} de ${linhas.length}` : "Sem resultados";
    const btnAnt = document.createElement("button");
    btnAnt.type = "button"; btnAnt.textContent = "< Anterior"; btnAnt.disabled = estado.pagina <= 1;
    btnAnt.addEventListener("click", () => { estado.pagina -= 1; renderizarTabelaReferencia(cfg); });
    const btnProx = document.createElement("button");
    btnProx.type = "button"; btnProx.textContent = "Próxima >"; btnProx.disabled = estado.pagina >= totalPaginas;
    btnProx.addEventListener("click", () => { estado.pagina += 1; renderizarTabelaReferencia(cfg); });
    pagCont.appendChild(info);
    pagCont.appendChild(btnAnt);
    pagCont.appendChild(btnProx);
  }

  function renderizarAbaReferencia() {
    TABELAS_REFERENCIA.forEach(renderizarTabelaReferencia);
  }

  // ------------------------------------------------------------------
  // Abas "Cadastro" (setup) e "Registro" (input) - CRUD real (grava no
  // banco do artifact via js/db.js)
  // ------------------------------------------------------------------
  // Campos-chave (hierarquia Cliente > Unidade > Setor > Cargo > Posto de
  // Trabalho > Atividade) usados nos 4 registros operacionais. Sao SEMPRE
  // selects em cascata (tipo "cascata"), validados contra as 6 tabelas do
  // cadastro-mestre (aba Cadastro) - nunca texto livre. Ver
  // ligarCascataHierarquia() mais abaixo.
  // V 1.28: a AEP (avaliacao, inventario e laudo) nao usa mais Atividade - so ate o Cargo.
  function camposChaveAEP() {
    return camposChave().filter((c) => c.campo !== "Atividade");
  }
  // V 1.28: Atividade opcional no Plano de Acao (as acoes que nascem da AEP nao tem atividade).
  function camposChaveAtividadeOpcional() {
    return camposChave().map((c) => (c.campo === "Atividade" ? Object.assign({}, c, { obrigatorio: false }) : c));
  }
  function camposChave() {
    return [
      { campo: "Cliente", rotulo: "Cliente", tipo: "cascata", obrigatorio: true },
      { campo: "Unidade", rotulo: "Unidade", tipo: "cascata", obrigatorio: true },
      { campo: "Setor", rotulo: "Setor", tipo: "cascata", obrigatorio: true },
      { campo: "Posto Trabalho", rotulo: "Posto de Trabalho", tipo: "cascata", obrigatorio: true },
      { campo: "Cargo", rotulo: "Cargo", tipo: "cascata", obrigatorio: true },
      { campo: "Atividade", rotulo: "Atividade", tipo: "cascata", obrigatorio: true },
    ];
  }

  // Campos proprios de cada tela do cadastro-mestre (fonte unica de
  // verdade): aqui sim se cadastra um valor NOVO para aquele nivel - o
  // proprio nivel e sempre texto livre (ou o pool fixo, no caso de Setor);
  // os niveis ANCESTRAIS sao sempre selects em cascata (tipo "cascata"),
  // apontando para um registro ja cadastrado na tela do nivel anterior -
  // nunca texto livre, para nao criar uma Unidade "orfa" sem Cliente, etc.
  function camposCadastroCliente() {
    const Calc = window.BI.Calc;
    return [
      ...comSecao([
        { campo: "Cliente", rotulo: "Nome do Cliente (Empresa)", tipo: "texto", obrigatorio: true },
        // Matriz de Risco (NR-01) usada no Inventario de Riscos (fatorRisco)
        // desse cliente - ver ligarCascataFatorRisco/Calc.matrizDoCliente.
        // Cada cliente pode ter uma matriz de tamanho diferente (3x3/4x4/5x5
        // ou uma variante propria), reproduzindo o campo "Matriz para
        // Avaliacao" do sistema de gestao atual da ElevaLife.
        { campo: "Matriz Risco", rotulo: "Matriz de Risco (NR-01) · vale para o Inventário de Riscos e os Riscos Psicossociais", tipo: "select", obrigatorio: true, opcoes: Calc ? Calc.NOMES_MATRIZ_RISCO : [] },
        // V 1.27: servicos contratados (abas do menu).
        { campo: "Servicos", rotulo: "Serviços contratados", tipo: "checklist", colunas: true, opcoes: SERVICOS_SIGE,
          nota: "Os serviços não marcados continuam aparecendo no menu, com o aviso de que a empresa não possui o serviço." },
        // V 1.85 (Alexandre): modelo de laudo da AET por cliente. "Unimed" usa o
        // padrão Unimed (SOU - Saúde Ocupacional Unimed): só ferramenta OCRA, com
        // upload do print do resultado e risco escolhido pelo ergonomista (sem matriz).
        { campo: "Modelo Laudo AET", rotulo: "Modelo do laudo da AET", tipo: "select", opcoes: ["Padrão (ElevaLife)", "Unimed"],
          nota: "No modelo Unimed, a AET usa somente a ferramenta OCRA (o ergonomista anexa o print do resultado e escolhe o grau de risco)." },
      ], "Identificação"),
      // V 1.63 (Alexandre): o cadastro do CLIENTE tem só nome, matriz, serviços e
      // logotipo. Todos os dados cadastrais (CNPJ, Inscrição Estadual, CNAE, Grau de
      // Risco NR-4, telefone e endereço) foram para o cadastro de UNIDADE
      // (camposCadastroUnidade) - a empresa pode ter várias unidades, cada uma com o
      // seu CNPJ e endereço. Os dados antigos no nível do cliente seguem guardados e
      // são migrados para a unidade (ver migrarCadastralParaUnidade) e usados como
      // reserva no laudo.
      // Logotipo: mesmo padrao de upload das demais telas (construirCampoArquivo/
      // anexarArquivos), so que "auto-referenciado" - o EmpresaId de destino e
      // o proprio Cliente sendo cadastrado/editado neste form, resolvido pelo
      // nome digitado mesmo antes de salvar (ver resolverEmpresaIdDoForm, que
      // cai no calculo deterministico window.BI.DB.idCliente quando ainda nao
      // existe um registro salvo com esse nome).
      ...comSecao([
        { campo: "Logotipo", rotulo: "Logotipo (JPG/PNG, até 2MB)", tipo: "arquivo", multiplo: false, colecaoArquivo: "cliente", aceitaTipos: "image/jpeg,image/png" },
      ], "Logotipo"),
    ];
  }
  function camposCadastroUnidade() {
    // V 1.63 (Alexandre): os dados cadastrais (CNPJ, Inscrição Estadual, CNAE, Grau de
    // Risco NR-4, telefone e endereço) ficam na UNIDADE - cada unidade tem o seu. No laudo
    // por unidade saem os dados daquela unidade; no laudo da empresa toda saem os dados de
    // todas as unidades. Tudo opcional (não quebra unidades já cadastradas).
    return [
      ...comSecao([
        { campo: "Cliente", rotulo: "Cliente", tipo: "cascata", obrigatorio: true },
        { campo: "Unidade", rotulo: "Nome da Unidade", tipo: "texto", obrigatorio: true },
      ], "Identificação"),
      ...comSecao([
        { campo: "CNPJ", rotulo: "CNPJ da unidade", tipo: "texto", mascara: "cnpj" },
        { campo: "Inscricao Estadual", rotulo: "Inscrição Estadual", tipo: "texto" },
        { campo: "CNAE", rotulo: "CNAE (atividade principal)", tipo: "texto" },
        { campo: "Grau Risco NR4", rotulo: "Grau de Risco (NR-4)", tipo: "select", opcoes: GRAUS_RISCO_NR4 },
      ], "Dados Fiscais"),
      ...comSecao([
        { campo: "Telefone", rotulo: "Telefone", tipo: "texto", mascara: "telefone" },
        { campo: "CEP", rotulo: "CEP", tipo: "texto", mascara: "cep" },
        { campo: "Logradouro", rotulo: "Endereço (logradouro)", tipo: "texto" },
        { campo: "Numero", rotulo: "Número", tipo: "texto" },
        { campo: "Complemento", rotulo: "Complemento", tipo: "texto" },
        { campo: "Bairro", rotulo: "Bairro", tipo: "texto" },
        { campo: "Cidade", rotulo: "Cidade", tipo: "texto" },
        { campo: "Estado", rotulo: "Estado (UF)", tipo: "select", opcoes: ESTADOS_BR },
      ], "Contato e Endereço"),
    ];
  }
  // V 1.63 (Alexandre): dados cadastrais que agora vivem na UNIDADE (migrados do cliente).
  const CAMPOS_CADASTRAIS = ["CNPJ", "Inscricao Estadual", "CNAE", "Grau Risco NR4", "Telefone", "CEP", "Logradouro", "Numero", "Complemento", "Bairro", "Cidade", "Estado"];
  // Migração automática (só Administrador): se um cliente tem exatamente UMA unidade e essa
  // unidade ainda não tem os dados cadastrais, copia-os do cliente para a unidade. Idempotente
  // (só preenche campo vazio) e roda uma vez por sessão. Clientes com várias unidades ficam
  // manuais (não dá para saber de qual unidade é o dado antigo). Fire-and-forget, não trava a tela.
  let _migracaoCadastralFeita = false;
  async function migrarCadastralParaUnidade() {
    if (_migracaoCadastralFeita) return; _migracaoCadastralFeita = true;
    try {
      if (!ehAdministradorAtual() || !window.BI.DB.estado.modoApi) return;
      const clientes = window.BI.dados.cliente || [];
      const unidades = window.BI.dados.unidade || [];
      for (const cli of clientes) {
        const temCadastral = CAMPOS_CADASTRAIS.some((k) => String(cli[k] || "").trim());
        if (!temCadastral) continue;
        const nome = cli.Cliente;
        const us = unidades.filter((u) => u.Cliente === nome);
        if (us.length !== 1) continue; // só migra quando há exatamente 1 unidade
        const u = us[0]; const faltando = CAMPOS_CADASTRAIS.filter((k) => !String(u[k] || "").trim() && String(cli[k] || "").trim());
        if (!faltando.length) continue;
        const dados = {}; Object.keys(u).forEach((k) => { if (k[0] !== "_" && k !== "id") dados[k] = u[k]; });
        faltando.forEach((k) => { dados[k] = cli[k]; });
        try { await window.BI.DB.salvar("unidade", u.id || u._id, dados, false); } catch (e) { console.warn("migração cadastral da unidade", nome, e); }
      }
    } catch (e) { console.warn("migrarCadastralParaUnidade", e); }
  }
  // Setor/Posto de Trabalho/Cargo/Atividade: o proprio nivel sendo
  // cadastrado e sempre texto (nunca mais um <select> fixo/desabilitado) -
  // com "sugestoesDinamicas: true" pra oferecer, via <datalist>, tanto um
  // valor ja existente (dentre o que ja foi cadastrado para os ancestrais
  // escolhidos) quanto digitar um nome novo (pedido do Leo 02/10/2026: "ele
  // tem que me dar a opção ou de selecionar um já existente ou incluir
  // novo" - ver ligarSugestoesNivelProprio, ligado via aoConstruir em
  // CADASTROS_CONFIG).
  function camposCadastroSetor() {
    return [
      { campo: "Cliente", rotulo: "Cliente", tipo: "cascata", obrigatorio: true },
      { campo: "Unidade", rotulo: "Unidade", tipo: "cascata", obrigatorio: true },
      { campo: "Setor", rotulo: "Nome do Setor / GHE", tipo: "texto", obrigatorio: true, sugestoesLista: SETORES_POOL, sugestoesDinamicas: true },
      // V 1.27: o mesmo cadastro serve para Setor ou GHE (grupo homogeneo de
      // exposicao, usado nos Riscos Psicossociais).
      { campo: "Tipo Setor", rotulo: "É setor ou GHE?", tipo: "select", opcoes: TIPOS_SETOR },
    ];
  }
  // V 1.27: colaboradores (antes so existiam dentro do modulo psicossocial) -
  // a matricula identifica a pessoa no questionario HSE-IT (QR code).
  function camposCadastroColaborador() {
    return [
      { campo: "Cliente", rotulo: "Cliente", tipo: "cascata", obrigatorio: true },
      { campo: "Unidade", rotulo: "Unidade", tipo: "cascata", obrigatorio: true },
      { campo: "Setor", rotulo: "Setor / GHE", tipo: "cascata", obrigatorio: true },
      { campo: "Matricula", rotulo: "Matrícula", tipo: "texto", obrigatorio: true },
      { campo: "Nome", rotulo: "Nome do colaborador", tipo: "texto", obrigatorio: true },
      { campo: "Cargo Colaborador", rotulo: "Cargo (opcional)", tipo: "texto" },
    ];
  }
  function camposCadastroPosto() {
    return [
      { campo: "Cliente", rotulo: "Cliente", tipo: "cascata", obrigatorio: true },
      { campo: "Unidade", rotulo: "Unidade", tipo: "cascata", obrigatorio: true },
      { campo: "Setor", rotulo: "Setor", tipo: "cascata", obrigatorio: true },
      { campo: "Posto Trabalho", rotulo: "Nome do Posto de Trabalho", tipo: "texto", obrigatorio: true, sugestoesDinamicas: true },
    ];
  }
  function camposCadastroCargo() {
    return [
      { campo: "Cliente", rotulo: "Cliente", tipo: "cascata", obrigatorio: true },
      { campo: "Unidade", rotulo: "Unidade", tipo: "cascata", obrigatorio: true },
      { campo: "Setor", rotulo: "Setor", tipo: "cascata", obrigatorio: true },
      { campo: "Posto Trabalho", rotulo: "Posto de Trabalho", tipo: "cascata", obrigatorio: true },
      { campo: "Cargo", rotulo: "Nome do Cargo", tipo: "texto", obrigatorio: true, sugestoesDinamicas: true },
    ];
  }
  function camposCadastroAtividade() {
    return [
      { campo: "Cliente", rotulo: "Cliente", tipo: "cascata", obrigatorio: true },
      { campo: "Unidade", rotulo: "Unidade", tipo: "cascata", obrigatorio: true },
      { campo: "Setor", rotulo: "Setor", tipo: "cascata", obrigatorio: true },
      { campo: "Posto Trabalho", rotulo: "Posto de Trabalho", tipo: "cascata", obrigatorio: true },
      { campo: "Cargo", rotulo: "Cargo", tipo: "cascata", obrigatorio: true },
      { campo: "Atividade", rotulo: "Nome da Atividade", tipo: "texto", obrigatorio: true, sugestoesDinamicas: true },
    ];
  }

  // Campos das 3 telas novas do pacote "Sistema de Gestao Integrada"
  // (Avaliacao Ergonomica, Inventario de Riscos/Fatores de Risco e Laudos -
  // ver docs/bi-ergonomia-manual.md, secao "Reproducao do Sistema de Gestao
  // Integrada"). Avaliacao Ergonomica e Fatores de Risco usam a mesma chave
  // composta (camposChave) dos demais registros operacionais - cada um
  // descreve uma Atividade especifica do cadastro-mestre. Laudo e mais
  // simples: so precisa saber de qual Cliente (empresa) e o laudo.
  // Marca um grupo de campos com uma "secao" (icone + titulo) pro
  // montarFormulario() organizar o formulario em blocos, em vez de uma unica
  // grade longa - so usado nos 3 cadastros do pacote "Sistema de Gestao
  // Integrada" abaixo (pedido do Leo: telas mais modernas/organizadas). Os
  // outros cadastros (Cliente/Unidade/.../Mapa de Risco/Plano de Acao/...)
  // nao usam "secao" e continuam exatamente como antes.
  function comSecao(campos, secao) {
    return campos.map((c) => Object.assign({}, c, { secao }));
  }

  // V 1.93 (Alexandre): cargos cadastrados para um posto (Cliente › Unidade › Setor › Posto).
  function cargosDoPosto(cli, uni, setor, posto) {
    const rows = (window.BI.dados.cargo || []).filter((c) =>
      (!cli || c.Cliente === cli) && (!uni || c.Unidade === uni) && (!setor || c.Setor === setor) && (!posto || c["Posto Trabalho"] === posto));
    return Array.from(new Set(rows.map((c) => c.Cargo).filter(Boolean))).sort((a, b) => String(a).localeCompare(String(b), "pt-BR"));
  }
  // V 1.93: seletor de CARGOS ADICIONAIS da AEP (além do cargo principal da cascata). Uma AEP pode
  // cobrir vários cargos; os extras ficam em "Cargos" (array). Reage ao posto/cargo principal.
  function construirSeletorCargosAEP(form, valores, fake) {
    const getVal = (k) => (form._campos[k] && typeof form._campos[k].value === "string") ? form._campos[k].value : "";
    const principal = () => getVal("Cargo");
    const opcoesFn = () => cargosDoPosto(getVal("Cliente"), getVal("Unidade"), getVal("Setor"), getVal("Posto Trabalho")).filter((c) => c && c !== principal());
    const iniciais = (Array.isArray(valores.Cargos) ? valores.Cargos : []).filter((c) => c && c !== valores.Cargo);
    const w = window.BI.Acoes.criarSeletorMulti(opcoesFn, iniciais, (vals) => { fake.value = vals.slice(); }, { placeholder: "Nenhum (só o cargo principal)", plural: "cargos adicionais", vazio: "Escolha o posto e o cargo principal (acima) primeiro." });
    fake.value = iniciais.slice();
    ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"].forEach((k) => {
      const el = form._campos[k];
      if (el && el.addEventListener) el.addEventListener("change", () => { const m = principal(); const cur = w.valores().filter((c) => c !== m); if (cur.length !== w.valores().length) { w.definir(cur); } fake.value = cur; w.recarregar(); });
    });
    return w;
  }
  function camposAvaliacaoErgonomica() {
    return comSecao(camposChaveAEP().concat([
      // V 1.93 (Alexandre): a AEP pode cobrir mais de um cargo. O "Cargo" acima é o principal
      // (hierarquia); aqui escolhe-se os cargos adicionais. A lista completa sai em todo lugar.
      { campo: "Cargos", rotulo: "Outros cargos desta avaliação (além do principal)", tipo: "personalizado", construir: construirSeletorCargosAEP },
      { campo: "Data Avaliacao", rotulo: "Data da avaliação", tipo: "data", obrigatorio: true, padraoHoje: true },
      // V 1.48 (Alexandre): número da avaliação - atribuído automaticamente por
      // empresa ao cadastrar e fixo depois, mas editável manualmente. Define a
      // ORDEM em que a avaliação sai no laudo. Em branco = numeração automática.
      { campo: "Nr Avaliacao", rotulo: "Nº da avaliação (em branco = automático · define a ordem no laudo)", tipo: "numero", min: 1 },
      // V 2.02 (Alexandre): status da AEP para o indicador/KPI. "A validar" é o estado
      // inicial; "Concluída" (já validada) exige a data de conclusão (define o mês no KPI).
      { campo: "Status Avaliacao", rotulo: "Status *", tipo: "select", obrigatorio: true, padraoValor: "A validar", opcoes: [{ valor: "A validar", label: "A validar" }, { valor: "Concluída", label: "Concluída" }] },
      { campo: "Dt Conclusao Avaliacao", rotulo: "Data de conclusão (quando concluída/validada)", tipo: "data" },
      // V 2.03 (Alexandre): o "Cliente no KPI" NÃO fica mais fixo aqui — é confirmado num
      // painel na própria página ao FINALIZAR (Salvar) a AEP (ver aoConfirmarAntes abaixo).
    ]), "🧭 Identificação do Posto").concat(
      comSecao([
        { campo: "Jornada de Trabalho", rotulo: "Jornada de Trabalho", tipo: "textarea", obrigatorio: true },
        { campo: "Pausas", rotulo: "Pausas", tipo: "textarea", obrigatorio: true },
        { campo: "Rodizio", rotulo: "Rodízio", tipo: "textarea", obrigatorio: true },
      ], "🗓️ Rotina de Trabalho"),
      comSecao([
        { campo: "Descricao Setor", rotulo: "Descrição do Setor", tipo: "textarea" },
        { campo: "Descricao Atividade Observada", rotulo: "Descrição da Atividade (Tarefa Real Observada)", tipo: "textarea" },
        { campo: "Caracteristicas Trabalhadores", rotulo: "Características dos Trabalhadores", tipo: "textarea" },
        { campo: "Historico Acidentes", rotulo: "Histórico de Acidentes", tipo: "textarea" },
        {
          campo: "Fotos", rotulo: "Fotos (JPG/PNG, quantas forem necessárias · rostos anonimizados no envio)", tipo: "arquivo", multiplo: true,
          colecaoArquivo: "avaliacaoErgonomica", aceitaTipos: "image/jpeg,image/png",
          tamanhoMaximoBytes: 5 * 1024 * 1024, anonimizarRostos: true,
        },
      ], "📝 Observações da Avaliação")
    );
  }

  function camposFatorRisco() {
    const Calc = window.BI.Calc;
    return comSecao(camposChaveAEP(), "🧭 Identificação do Posto").concat(
      comSecao([
        // V 2.99.4 (Alexandre): risco lançado À MÃO (análise que não é da Eleva). A ORIGEM é escolhida
        // aqui (AEP, AET ou Psicossocial) para o risco entrar nos gráficos/filtros pela origem certa.
        { campo: "Origem", rotulo: "Origem da análise", tipo: "select", obrigatorio: true, opcoes: ["AEP", "AET", "Psicossocial"] },
        // Grupo/Fator vem de uma checklist fixa (ISO TS-20646, mesma
        // referencia do sistema de gestao atual da ElevaLife) - nunca mais
        // texto livre. "Fator" e uma cascata: as opcoes dependem do Grupo
        // escolhido (ver ligarCascataFatorRisco).
        { campo: "Grupo", rotulo: "Grupo", tipo: "select", obrigatorio: true, opcoes: Calc ? Calc.GRUPOS_FATOR_RISCO : [] },
        { campo: "Fator", rotulo: "Fator de Risco", tipo: "select", obrigatorio: true, opcoes: [] },
        { campo: "Existe Fator Risco", rotulo: "Existe Fator de Risco?", tipo: "select", obrigatorio: true, opcoes: SIM_NAO },
        { campo: "Circunstancia Geradora", rotulo: "Fonte Geradora", tipo: "textarea" },
        { campo: "Consequencia", rotulo: "Consequência", tipo: "textarea" },
        // V 2.99.24 (Alexandre): risco manual (AEP/AET) também precisa do SEGMENTO CORPORAL acometido —
        // antes não havia o campo no formulário, mas a notificação "Fatores sem segmento corporal"
        // (ver atualizarSinoNotificacoes) cobrava o preenchimento, sem como atender. Opcional aqui porque
        // risco manual Psicossocial não tem segmento (e a notificação já ignora psicossocial).
        { campo: "Segmento Corporal", rotulo: "Segmento Corporal Acometido", tipo: "select", opcoes: () => (window.BI.Acoes && window.BI.Acoes.segmentosDisponiveis ? window.BI.Acoes.segmentosDisponiveis() : []) },
        { campo: "Medida Controle Existente", rotulo: "Medidas de Controle Existentes", tipo: "textarea" },
      ], "⚠️ Descrição do Risco"),
      // Criticidade/Probabilidade/Pontuacao/Graduacao seguem a Matriz de
      // Risco configurada para a empresa (Cadastro de Cliente > "Matriz
      // Risco") - a escala de opcoes e o calculo de Pontuacao/Graduacao
      // sao montados em runtime por ligarCascataFatorRisco, de acordo com
      // a matriz da empresa escolhida acima em "Identificação do Posto".
      comSecao([
        { campo: "Criticidade", rotulo: "Severidade (Criticidade)", tipo: "select", obrigatorio: true, opcoes: [] },
        { campo: "Probabilidade", rotulo: "Probabilidade", tipo: "select", obrigatorio: true, opcoes: [] },
        { campo: "Pontuacao Risco", rotulo: "Pontuação de Risco (calculada)", tipo: "calculado" },
        { campo: "Graduacao Risco", rotulo: "Graduação do Risco (calculada)", tipo: "calculado" },
        { campo: "Matriz", rotulo: "Matriz de Risco em uso", tipo: "calculado" },
        // V 1.48 (Alexandre): foto do fator (opcional). Quando enviada, sai no
        // laudo junto do fator, além da(s) foto(s) gerais do posto. Se ficar em
        // branco, nada aparece para este fator (não é obrigatório).
        {
          campo: "Foto Fator", rotulo: "Foto do fator (JPG/PNG · opcional · sai no laudo · rostos anonimizados no envio)", tipo: "arquivo", multiplo: true,
          colecaoArquivo: "avaliacaoErgonomica", aceitaTipos: "image/jpeg,image/png",
          tamanhoMaximoBytes: 5 * 1024 * 1024, anonimizarRostos: true,
        },
      ], "🎯 Classificação do Risco"),
      // V 1.2: no lugar de "Ação para Eliminação"/"Ação Organizacional" (texto
      // aberto) e do risco "após a melhoria" digitado, o fator tem uma LISTA de
      // ações (registros do Plano de Acao ligados ao fator) e o risco residual
      // e CALCULADO a partir delas (ver js/acoes.js). Registros antigos
      // mantem os textos e podem ser convertidos em ação com um clique.
      comSecao([
        {
          campo: "__acoes", rotulo: "Ações para reduzir o risco", tipo: "personalizado",
          construir: (form, iniciais) => construirEditorAcoesDoFator(form, iniciais),
        },
      ], "🛠️ Ações para reduzir o risco"),
      comSecao([
        { campo: "Dt Identificacao", rotulo: "Data da identificação", tipo: "data", obrigatorio: true, padraoHoje: true },
        { campo: "Status", rotulo: "Status", tipo: "select", obrigatorio: true, opcoes: STATUS_FATOR_RISCO_POOL },
        { campo: "SLA", rotulo: "SLA (prazo para tratar)", tipo: "select", opcoes: SLA_POOL },
        { campo: "Observacao", rotulo: "Observação", tipo: "textarea" },
        { campo: "Valido Ate", rotulo: "Válido até", tipo: "data" },
      ], "📌 Status e Acompanhamento"),
      // V 2.83 (Alexandre): o ergonomista pode trazer o HISTÓRICO ANTIGO do risco (anterior ao
      // sistema) — graduação inicial e mudanças ao longo do tempo. Alimenta a evolução dos riscos.
      comSecao([
        { campo: "Historico Risco", rotulo: "", tipo: "personalizado", construir: (form, iniciais) => { const ed = construirEditorHistoricoRisco(iniciais); form._editorHistorico = { ler: ed.ler }; return ed.el; } },
      ], "📈 Histórico de risco (trazer histórico antigo)")
    );
  }

  // V 2.83 (Alexandre): editor manual do histórico de risco de um fator (AEP ou AET — ambos são
  // fatorRisco). Guarda em "Historico Risco" [{data, de, para, motivo, manual}] e "Graduacao Inicial".
  // O risco ATUAL continua sendo "Graduacao Risco" (calculado). Devolve { el, ler } — usado tanto no
  // formulário completo do fator quanto no DETALHE do risco (abrirDetalheRisco).
  function construirEditorHistoricoRisco(ini) {
    const C = window.BI.Calc;
    const h = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    const rot = (n) => (C && C.rotuloNivel ? C.rotuloNivel(n) : n);
    const niveis = (C && C.TODOS_NIVEIS) ? C.TODOS_NIVEIS.slice() : ["Baixo", "Medio", "Alto", "Muito Alto"];
    ini = ini || {};
    const wrap = h("div");
    wrap.appendChild(h("p", "aet-nota", "Opcional. Use para registrar o histórico ANTIGO do risco (anterior ao sistema): a graduação inicial e as mudanças ao longo do tempo, com data. Isso alimenta a “Evolução dos riscos”. O risco ATUAL continua sendo a graduação calculada acima. Os eventos gerados pela conclusão de ações (Plano de Ação) aparecem aqui marcados e não devem ser apagados."));
    let inicial = ini["Graduacao Inicial"] || (C && C.graduacaoInicial ? C.graduacaoInicial(ini) : "") || "";
    const eventos = Array.isArray(ini["Historico Risco"]) ? JSON.parse(JSON.stringify(ini["Historico Risco"])) : [];

    const campoIni = h("label", "aet-campo"); campoIni.appendChild(h("span", "aet-rot", "Graduação inicial (começo do histórico)"));
    const selIni = document.createElement("select"); const o0 = h("option", null, "— usar a atual —"); o0.value = ""; selIni.appendChild(o0);
    niveis.forEach((n) => { const o = h("option", null, rot(n)); o.value = n; selIni.appendChild(o); });
    selIni.value = niveis.indexOf(inicial) >= 0 ? inicial : ""; selIni.addEventListener("change", () => { inicial = selIni.value; });
    campoIni.appendChild(selIni); wrap.appendChild(campoIni);

    const lista = h("div"); lista.style.marginTop = "8px"; wrap.appendChild(lista);
    function desenhar() {
      lista.innerHTML = "";
      if (!eventos.length) { lista.appendChild(h("p", "aet-nota", "Nenhuma mudança registrada. Use “+ Mudança de graduação” para lançar uma graduação em uma data.")); return; }
      eventos.slice().sort((a, b) => String(a.data || "").localeCompare(String(b.data || ""))).forEach((ev) => {
        const row = h("div"); row.style.cssText = "display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:5px 0;border-bottom:1px solid var(--linha,#eee)";
        if (ev.acaoId || ev.nrAcao) { const tag = h("span", "aet-rot", "⛓ do Plano"); tag.title = "Evento gerado pela conclusão de uma ação — evite apagar."; row.appendChild(tag); }
        const dt = document.createElement("input"); dt.type = "date"; dt.value = String(ev.data || "").slice(0, 10); dt.addEventListener("input", () => { ev.data = dt.value; });
        const sg = document.createElement("select"); [["", "— graduação —"]].concat(niveis.map((n) => [n, rot(n)])).concat([["Eliminado", "Risco eliminado"]]).forEach(([v, t]) => { const o = h("option", null, t); o.value = v; sg.appendChild(o); }); sg.value = ev.para || ""; sg.addEventListener("change", () => { ev.para = sg.value; });
        const mo = document.createElement("input"); mo.type = "text"; mo.placeholder = "motivo (ex.: histórico antigo)"; mo.value = ev.motivo || ""; mo.style.cssText = "flex:1;min-width:150px"; mo.addEventListener("input", () => { ev.motivo = mo.value; });
        const bx = h("button", "btn-excluir", "×"); bx.type = "button"; bx.title = "Remover"; bx.addEventListener("click", () => { const i = eventos.indexOf(ev); if (i >= 0) eventos.splice(i, 1); desenhar(); });
        row.appendChild(dt); row.appendChild(sg); row.appendChild(mo); row.appendChild(bx); lista.appendChild(row);
      });
    }
    desenhar();
    const bAdd = h("button", "btn-cad-secundario", "+ Mudança de graduação"); bAdd.type = "button"; bAdd.style.marginTop = "8px";
    bAdd.addEventListener("click", () => { eventos.push({ data: "", para: "", motivo: "", manual: true }); desenhar(); });
    wrap.appendChild(bAdd);

    const ler = () => {
      const evs = eventos.filter((e) => e.data && e.para).slice().sort((a, b) => String(a.data).localeCompare(String(b.data)));
      let prev = inicial || "";
      evs.forEach((e) => { e.de = prev; prev = e.para; });
      return { eventos: evs, inicial: inicial || "" };
    };
    return { el: wrap, ler };
  }

  // V 1.4: formulario enxuto. Campos que o sistema preenche sozinho (Texto, Emitido Por,
  // impressao digital e registros profissionais) continuam gravados no registro, mas ficam
  // ocultos (ver ligarGeracaoLaudo). O botao "Gerar Laudo" fica no rodape do formulario.
  const ABRANGENCIAS_LAUDO = ["Empresa toda", "Unidade", "Setor", "Cargo", "Posto de trabalho"];
  // Campos do recorte visiveis (e obrigatorios) em cada abrangencia.
  const CAMPOS_ABRANGENCIA = {
    "Empresa toda": { visiveis: [], obrigatorios: [] },
    "Unidade": { visiveis: ["Unidade"], obrigatorios: ["Unidade"] },
    "Setor": { visiveis: ["Unidade", "Setor"], obrigatorios: ["Setor"] },
    "Cargo": { visiveis: ["Unidade", "Setor", "Cargo"], obrigatorios: ["Cargo"] },
    "Posto de trabalho": { visiveis: ["Unidade", "Setor", "Posto Trabalho"], obrigatorios: ["Posto Trabalho"] },
  };
  function descreverAbrangencia(l) {
    const ab = l.Abrangencia || (l["Posto Trabalho"] ? "Posto de trabalho" : (l.Setor ? "Setor" : "Empresa toda"));
    if (l["Abrangencia Descricao"]) return l["Abrangencia Descricao"];
    const partes = ["Unidade", "Setor", "Posto Trabalho", "Cargo"].map((c) => l[c]).filter(Boolean);
    return ab === "Empresa toda" || !partes.length ? "Empresa toda" : `${ab}: ${partes.join(" › ")}`;
  }

  function camposLaudo() {
    return comSecao([
      { campo: "Cliente", rotulo: "Cliente", tipo: "cascata", obrigatorio: true },
      { campo: "Tipo", rotulo: "Tipo", tipo: "select", obrigatorio: true, opcoes: TIPOS_LAUDO_POOL },
      // V 1.28: abrangencia do laudo - empresa toda, ou um recorte por
      // unidade / setor / cargo / posto. Os campos do recorte aparecem
      // conforme a abrangencia escolhida (ver ligarGeracaoLaudo).
      { campo: "Abrangencia", rotulo: "Abrangência do laudo", tipo: "select", obrigatorio: true, opcoes: ABRANGENCIAS_LAUDO },
      // V 1.35: o recorte e escolhido em cascata - sem unidade, a empresa toda; so a unidade, a unidade toda;
      // unidade e setor, o setor todo; e assim por diante (cargo, posto).
      { campo: "Unidade", rotulo: "Unidade", tipo: "cascata" },
      { campo: "Setor", rotulo: "Setor / GHE", tipo: "cascata" },
      { campo: "Cargo", rotulo: "Cargo", tipo: "cascata" },
      { campo: "Posto Trabalho", rotulo: "Posto de Trabalho", tipo: "cascata" },
      { campo: "Abrangencia Descricao", rotulo: "Recorte", tipo: "texto" },
    ], "🏢 Identificação").concat(
      comSecao([
        { campo: "Responsavel Tecnico", rotulo: "Responsável técnico", tipo: "select", opcoes: () => (window.BI.dados.ergonomista || []).map((e) => e.Nome) },
        { campo: "Ergonomista Executor", rotulo: "Ergonomista executor (opcional)", tipo: "select", opcoes: () => (window.BI.dados.ergonomista || []).map((e) => e.Nome) },
        { campo: "Emitido Em", rotulo: "Emitido em", tipo: "data", padraoHoje: true },
        { campo: "Revisao", rotulo: "Revisão", tipo: "texto" },
      ], "✍️ Emissão"),
      comSecao([
        { campo: "Apenas Paginas Avaliacao", rotulo: "Somente as páginas de avaliação (sem capa e metodologia)", tipo: "select", opcoes: SIM_NAO },
        // V 1.38: o laudo da AEP nao leva certificados de calibracao (so o laudo da AET)
      ], "⚙️ Opções do documento"),
      comSecao([
        { campo: "Codigo Verificacao", rotulo: "Código de verificação", tipo: "calculado" },
        {
          campo: "Arquivo Url", rotulo: "Arquivo do Laudo (PDF, gerado automaticamente)", tipo: "arquivo", multiplo: false,
          colecaoArquivo: "laudo", aceitaTipos: "application/pdf,image/jpeg,image/png",
          tamanhoMaximoBytes: LIMITE_ARQUIVO_GRANDE, ocultarSeletor: true,
        },
        {
          campo: "Arquivo Word", rotulo: "Laudo em Word (.docx, gerado automaticamente)", tipo: "arquivo", multiplo: false,
          colecaoArquivo: "laudo", aceitaTipos: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          tamanhoMaximoBytes: LIMITE_ARQUIVO_GRANDE, ocultarSeletor: true,
        },
        // Ocultos: preenchidos pelo gerador.
        { campo: "Texto", rotulo: "Texto do Laudo", tipo: "textarea" },
        { campo: "Emitido Por", rotulo: "Emitido por", tipo: "texto", sugestoesFn: () => Array.from(new Set((window.BI.dados.laudo || []).map((l) => l["Emitido Por"]).filter(Boolean))).sort() },
        { campo: "Hash Documento", rotulo: "Impressão digital SHA-256 do arquivo", tipo: "calculado" },
        { campo: "Registro Responsavel", rotulo: "Registro do responsável", tipo: "calculado" },
        { campo: "Registro Executor", rotulo: "Registro do executor", tipo: "calculado" },
      ], "📄 Documento gerado")
    );
  }

  // Biblioteca GLOBAL de Certificados de Calibracao dos instrumentos usados
  // nas medicoes (ex.: decibelimetro, luximetro, termohigrometro) -
  // compartilhada por todas as empresas-cliente, nao presa a uma delas (ver
  // COLECOES_GLOBAIS no backend e resolverEmpresaIdDoForm acima). Um laudo
  // pode anexar o certificado de um instrumento (campo "Certificado
  // Calibracao" em camposLaudo).
  function camposCertificadoCalibracao() {
    return [
      { campo: "Nome", rotulo: "Nome do Instrumento", tipo: "texto", obrigatorio: true },
      // V 1.35: validade obrigatoria - 30 dias antes de vencer, os Administradores recebem um e-mail (job diario).
      { campo: "Validade", rotulo: "Validade da Calibração (os Administradores recebem um e-mail 30 dias antes de vencer)", tipo: "data", obrigatorio: true },
      {
        campo: "Arquivo Imagem", rotulo: "Certificado (PDF, JPG ou PNG, até 10MB) · sai no final dos laudos que o usarem", tipo: "arquivo", multiplo: false,
        colecaoArquivo: "certificadoCalibracao", aceitaTipos: "application/pdf,image/jpeg,image/png",
        tamanhoMaximoBytes: 10 * 1024 * 1024,
      },
    ];
  }

  // "Editor de Texto" do Laudo (tela "Emissor" do sistema legado) - o texto
  // padrao (Apresentacao/Metodologia/Recomendacoes/Conclusao) reaproveitado
  // em TODO laudo gerado, tambem GLOBAL (1 unico modelo da ElevaLife, nao um
  // por empresa-cliente - ver comentario acima em camposCertificadoCalibracao).
  // Nunca inclui nome/registro profissional de um ergonomista especifico -
  // isso vem do campo "Emitido Por" de cada Laudo (ver camposLaudo).
  // V 1.3: cada trecho de texto do laudo (AEP) pode ser editado pela area
  // tecnica; campo vazio = usa o texto padrao ElevaLife (js/laudo-textos.js).
  // Paragrafos separados por linha em branco, **negrito** com asteriscos duplos.
  // Marcadores: {cliente} {unidade} {setores} {nPostos} {nFatores} {nAcoes} {resumoNiveis}.
  function camposModeloLaudo() {
    const T = window.BI.LaudoTextos;
    return [{ campo: "Nome", rotulo: "Nome do Modelo", tipo: "texto", obrigatorio: true }].concat(
      // V 1.35: este e o Editor de Texto da AEP; os textos da AET tem editor proprio (aba AET).
      (T ? T.CAMPOS_EDITAVEIS : []).filter(([campo]) => !/^AET /.test(campo)).map(([campo, rotulo]) => ({ campo, rotulo, tipo: "textarea" }))
    );
  }

  // V 1.32: o Editor de Texto mostra sempre exatamente o texto que sai no laudo (o salvo ou, se vazio, o
  // padrao ElevaLife atual), com a marca "alterado" e o botao "Restaurar padrão" em cada campo. Ao salvar,
  // o campo igual ao padrao e gravado vazio, para acompanhar as atualizacoes do texto padrao.
  function ligarTextoPadraoModelo(form, ini) {
    const T = window.BI.LaudoTextos;
    if (!T) return;
    ini = ini || {};
    T.CAMPOS_EDITAVEIS.forEach(([campo]) => {
      const el = form._campos[campo]; if (!el) return;
      el.value = T.textoEfetivo(ini, campo);
      el.rows = Math.min(18, Math.max(3, Math.ceil(el.value.length / 110) + el.value.split("\n").length));
      const rot = el.closest(".campo-form") && el.closest(".campo-form").querySelector("label");
      const tag = document.createElement("span"); tag.className = "editor-texto-alterado"; tag.textContent = "alterado";
      const bt = document.createElement("button"); bt.type = "button"; bt.className = "btn-cad-secundario editor-texto-restaurar"; bt.textContent = "Restaurar padrão";
      const pintar = () => { const alterado = el.value.trim() !== String(T.PADRAO[campo] || "").trim(); tag.hidden = !alterado; bt.hidden = !alterado || el.disabled || el.readOnly; };
      bt.addEventListener("click", () => { el.value = T.PADRAO[campo] || ""; pintar(); });
      el.addEventListener("input", pintar);
      if (rot) { rot.appendChild(tag); rot.appendChild(bt); }
      pintar();
    });
  }
  function prepararTextoModelo(form, dados) {
    const T = window.BI.LaudoTextos;
    if (!T) return;
    T.CAMPOS_EDITAVEIS.forEach(([campo]) => { if (campo in dados && String(dados[campo] || "").trim() === String(T.PADRAO[campo] || "").trim()) dados[campo] = ""; });
    // V 1.35: os textos da AET (editados na aba AET) nao fazem parte deste formulario - mantem os gravados.
    const atual = (window.BI.dados.modeloLaudo || [])[0] || {};
    T.CAMPOS_EDITAVEIS.forEach(([campo]) => { if (/^AET /.test(campo) && !(campo in dados) && atual[campo] != null) dados[campo] = atual[campo]; });
  }

  // V 1.3: cadastro GLOBAL de ergonomistas (responsavel tecnico e executor do laudo).
  function camposErgonomista() {
    return [
      { campo: "Nome", rotulo: "Nome completo", tipo: "texto", obrigatorio: true },
      { campo: "Titulo", rotulo: "Formação e certificações (ex.: Fisioterapeuta · Ergonomista certificado ABERGO)", tipo: "texto" },
      { campo: "Registro", rotulo: "Registro profissional (ex.: CREFITO-3 000000-F)", tipo: "texto" },
      // V 1.28: e-mail de acesso ao SIGE - liga o usuario ao ergonomista (nome nas AEPs: quem cadastrou/atualizou)
      { campo: "Email", rotulo: "E-mail de acesso ao SIGE (para mostrar o nome em quem cadastrou/atualizou a AEP)", tipo: "texto", inputType: "email" },
      {
        campo: "Assinatura", rotulo: "Imagem da assinatura (PNG com fundo transparente ou JPG, até 2MB)", tipo: "arquivo", multiplo: false,
        colecaoArquivo: "ergonomista", aceitaTipos: "image/jpeg,image/png", tamanhoMaximoBytes: 2 * 1024 * 1024,
      },
    ];
  }

  // ------------------------------------------------------------------
  // AET (Analise Ergonomica do Trabalho) - upload de Excel e/ou PDF com
  // classificacao automatica por CONTEUDO (nunca por extensao/nome de
  // arquivo - pedido explicito do Leo: o sistema precisa ler o Excel e o
  // PDF e, com base na leitura, entender o que e cada um). As duas funcoes
  // abaixo so leem os BYTES do arquivo pra conseguir extrair o texto (isso
  // e inevitavel - um .xlsx e um .pdf sao formatos binarios diferentes);
  // qual das 5 classificacoes fixas (ver js/calc.js/NOMES_CLASSIFICACAO_AET)
  // o conteudo representa e decidido so depois, por classificarTextoAET,
  // olhando o texto extraido - nao o formato do arquivo.
  // ------------------------------------------------------------------
  async function extrairTextoExcel(arquivo) {
    const buffer = await arquivo.arrayBuffer();
    const workbook = window.XLSX.read(buffer, { type: "array" });
    const partes = [];
    workbook.SheetNames.forEach((nomeAba) => {
      partes.push("Aba: " + nomeAba);
      const folha = workbook.Sheets[nomeAba];
      partes.push(window.XLSX.utils.sheet_to_csv(folha, { blankrows: false }));
    });
    // Limite generoso (~40 mil caracteres) so pra nao travar em planilhas
    // gigantes - o inicio de cada aba (titulos/cabecalhos) ja e suficiente
    // pra classificar o conteudo.
    return partes.join("\n").slice(0, 40000);
  }

  async function extrairTextoPDF(arquivo) {
    const buffer = await arquivo.arrayBuffer();
    // isEvalSupported:false - V 1.7: pdf.js 3.11.174 tem a falha CVE-2024-4367 (PDF malicioso executa JS); aqui so lemos texto.
    const pdf = await window.pdfjsLib.getDocument({ data: buffer, isEvalSupported: false }).promise;
    const partes = [];
    // Poucas paginas (inicio do documento) ja bastam pra identificar o
    // conteudo (titulo, introducao, cabecalhos de tabela) sem demorar em
    // PDFs longos.
    const maxPaginas = Math.min(pdf.numPages, 8);
    for (let i = 1; i <= maxPaginas; i++) {
      const pagina = await pdf.getPage(i);
      const conteudo = await pagina.getTextContent();
      partes.push(conteudo.items.map((it) => it.str).join(" "));
    }
    return partes.join("\n").slice(0, 40000);
  }

  // Unico ponto de entrada usado pelo campo de upload da AET (ver
  // camposAET abaixo) - decide so COMO ler os bytes (Excel x PDF), nunca o
  // QUE o conteudo significa (isso e sempre classificarTextoAET).
  async function extrairTextoParaClassificacaoAET(arquivo) {
    const nome = (arquivo.name || "").toLowerCase();
    const tipo = arquivo.type || "";
    const ehExcel = /spreadsheet|ms-excel/.test(tipo) || /\.(xlsx|xls)$/.test(nome);
    return ehExcel ? extrairTextoExcel(arquivo) : extrairTextoPDF(arquivo);
  }

  function camposAET() {
    return comSecao(camposChave(), "🧭 Identificação do Posto").concat(
      comSecao([
        { campo: "Data Analise", rotulo: "Data da Análise", tipo: "data", obrigatorio: true },
        { campo: "Ergonomista Responsavel", rotulo: "Ergonomista Responsável", tipo: "texto", obrigatorio: true, sugestoesDe: "Ergonomista Responsavel" },
        { campo: "Observacoes", rotulo: "Observações Gerais", tipo: "textarea" },
      ], "🧑‍⚕️ Responsável e Data"),
      comSecao([
        {
          campo: "Arquivos AET",
          rotulo: "Arquivos da AET (Excel e/ou PDF, arquivos grandes aceitos) - o sistema lê o conteúdo de cada arquivo e sugere a classificação automaticamente",
          tipo: "arquivo", multiplo: true,
          colecaoArquivo: "aet",
          aceitaTipos: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/pdf",
          tamanhoMaximoBytes: LIMITE_ARQUIVO_GRANDE,
          extrairTextoParaClassificacao: extrairTextoParaClassificacaoAET,
        },
      ], "📎 Documentos da AET")
    );
  }

  // ------------------------------------------------------------------
  // Geracao do Laudo em PDF (replica as sub-telas "Emissor"/"Editor de
  // Texto"/"Certificado de Calibracao" do sistema legado - ver
  // docs/bi-ergonomia-manual.md, secao Laudos). Estrutura preservada
  // (capa, sumario, apresentacao/demanda, metodologia, taxonomia de fatores
  // de risco, matriz de severidade/probabilidade/risco, recomendacoes, um
  // bloco por Posto de Trabalho com um sub-bloco por fator de risco
  // identificado, conclusao com NR-17/Portaria MTB 3.214/MTP 4.219 e
  // assinatura) - so o LAYOUT e novo (paginas em branco, boa hierarquia
  // tipografica, badges coloridos de nivel de risco, tabelas de verdade em
  // vez de imagem estatica). O "Emitido Por" de cada Laudo e quem assina -
  // NUNCA um nome/registro profissional fixo no template (o layout e
  // generico, reaproveitado por qualquer ergonomista da ElevaLife).
  //
  // Renderiza em 2 passadas com o MESMO conteudo (documento "seco" primeiro,
  // so pra descobrir em que pagina cada secao comeca) porque o Sumario
  // precisa citar o numero de pagina de secoes que so existem MAIS ADIANTE
  // no PDF - jsPDF nao permite "voltar" e reescrever uma pagina ja
  // finalizada. As 2 passadas produzem o mesmo numero de paginas porque
  // usam exatamente o mesmo conteudo/entradas.
  async function gerarLaudoPDF(opcoes) {
    // V 1.3: o laudo (AEP) e gerado por js/laudo.js; o codigo abaixo e o
    // gerador anterior (V 1.2), mantido so como reserva.
    if (window.BI.Laudo && window.BI.Laudo.gerar) return window.BI.Laudo.gerar(opcoes);
    const jsPDFCtor = window.jspdf && window.jspdf.jsPDF;
    if (!jsPDFCtor) {
      throw new Error("A biblioteca de geração de PDF não carregou (script externo bloqueado ou indisponível).");
    }
    const Calc = window.BI.Calc;
    const dados = window.BI.dados;
    const modelo = (dados.modeloLaudo || [])[0] || {};
    const nomeMatriz = Calc.matrizDoCliente(dados.cliente, opcoes.nomeCliente);
    const escala = Calc.escalaDaMatriz(nomeMatriz);
    const docCliente = (dados.cliente || []).find((c) => c.Cliente === opcoes.nomeCliente) || {};

    const avaliacoes = (dados.avaliacaoErgonomica || []).filter((a) => {
      if (a.Cliente !== opcoes.nomeCliente) return false;
      if (opcoes.setor && a.Setor !== opcoes.setor) return false;
      if (opcoes.postoTrabalho && a["Posto Trabalho"] !== opcoes.postoTrabalho) return false;
      return true;
    });
    if (!avaliacoes.length) {
      throw new Error("Nenhuma Avaliação Ergonômica cadastrada para esse Cliente/Setor/Posto - cadastre a Avaliação Ergonômica antes de gerar o laudo.");
    }

    function fatoresDoPosto(av) {
      return (dados.fatorRisco || []).filter((f) =>
        f.Cliente === av.Cliente && f.Unidade === av.Unidade && f.Setor === av.Setor &&
        f.Cargo === av.Cargo && f["Posto Trabalho"] === av["Posto Trabalho"] && f.Atividade === av.Atividade &&
        f["Existe Fator Risco"] === "Sim"
      );
    }
    const certificado = opcoes.incluirCertificado && opcoes.nomeCertificado
      ? (dados.certificadoCalibracao || []).find((c) => c.Nome === opcoes.nomeCertificado)
      : null;

    // Pedido do Leo (28/09/2026): o Laudo em PDF estava "generico", com cores
    // e fonte sem nenhuma relacao com os 15 anos da ElevaLife - o proprio
    // site (css/style.css) ja segue a paleta oficial (vinho + creme +
    // Montserrat); o PDF (jsPDF, sem acesso a CSS) tinha ficado com a fonte
    // padrao (helvetica) e um teal generico. Usa exatamente os mesmos tons
    // (RGB) das variaveis --vinho-escuro/--vinho/--vinho-medio/--creme/
    // --texto/--cinza-quente/--teal do CSS, pra ficar visualmente o MESMO
    // sistema, nunca uma versao a parte.
    const PALETA = {
      vinhoEscuro: [94, 42, 48], vinho: [139, 58, 66], vinhoMedio: [163, 78, 86],
      vinhoSuave: [216, 183, 187], vinhoSuave2: [201, 154, 160],
      creme: [245, 239, 234], texto: [61, 46, 48], cinzaQuente: [138, 122, 120],
      teal: [62, 123, 126], tealEscuro: [46, 95, 98],
      branco: [255, 255, 255],
    };
    // Mesmas 4 cores da Graduacao do Risco usadas no dashboard (Mapa de
    // Risco: Baixo verde, Moderado amarelo, Alto vermelho, Muito Alto roxo -
    // ver --risco-* em css/style.css) - o Laudo tinha uma paleta de risco
    // PROPRIA e diferente da do dashboard; agora e a mesma em qualquer lugar
    // que o usuario ve uma Graduacao de Risco.
    // V 1.30: cores padrao ElevaLife (as mesmas do laudo e da tela).
    function corDoNivel(nivel, matriz) { return window.BI.LaudoPadrao ? window.BI.LaudoPadrao.corNivel(nivel, matriz) : [138, 122, 120]; }
    function rotuloSimNao(v) { return v === "Nao" ? "Não" : v === "Sim" ? "Sim" : v || "-"; }

    // Baixa (uma unica vez, antes das 2 passadas de construirDocumento) o
    // conteudo de cada foto da Avaliacao Ergonomica e converte pra data URL -
    // jsPDF.addImage precisa dos bytes da imagem, nao so da URL. Feito UMA
    // vez fora do loop de paginacao (nao a cada passada) pra nao baixar cada
    // foto 2x; getImageProperties (usado depois pra medir altura) e sincrono
    // uma vez que a data URL ja esta em memoria.
    async function coletarFotosDataUrl(avals) {
      const mapa = {};
      for (const av of avals) {
        for (const item of av.Fotos || []) {
          if (!item || !item.chave || mapa[item.chave] !== undefined) continue;
          try {
            const resp = await fetch(window.BI.DB.urlArquivo(item.chave), { credentials: "same-origin" });
            if (!resp.ok) { mapa[item.chave] = null; continue; }
            const blob = await resp.blob();
            mapa[item.chave] = await new Promise((resolve) => {
              const leitor = new FileReader();
              leitor.onload = () => resolve(String(leitor.result || "") || null);
              leitor.onerror = () => resolve(null);
              leitor.readAsDataURL(blob);
            });
          } catch (e) {
            mapa[item.chave] = null;
          }
        }
      }
      return mapa;
    }
    const mapaFotos = await coletarFotosDataUrl(avaliacoes);

    // Constroi o documento inteiro (capa -> sumario -> corpo -> conclusao).
    // gravando=true: so mede, registrando em mapaPaginas em que pagina cada
    // secao top-level comecou (nao produz o PDF final). gravando=false: usa
    // o mapaPaginas ja preenchido pra escrever os numeros certos no Sumario.
    function construirDocumento(doc, mapaPaginas, gravando) {
      const margem = 42;
      const larguraPagina = doc.internal.pageSize.getWidth();
      const alturaPagina = doc.internal.pageSize.getHeight();
      const larguraUtil = larguraPagina - margem * 2;
      let y = margem;
      let pagina = 1;

      function novaPagina() { doc.addPage(); pagina++; y = margem; }
      function garantirEspaco(altura) { if (y + altura > alturaPagina - margem) novaPagina(); }
      function registrar(chaveSecao) { if (gravando) mapaPaginas[chaveSecao] = pagina; }

      function tituloSecao(texto) {
        garantirEspaco(38);
        doc.setFont("MontserratAlternates", "bold");
        doc.setFontSize(14);
        doc.setTextColor.apply(doc, PALETA.vinho);
        doc.text(texto, margem, y);
        y += 8;
        doc.setDrawColor.apply(doc, PALETA.vinho);
        doc.setLineWidth(1.2);
        doc.line(margem, y, margem + larguraUtil, y);
        doc.setLineWidth(0.5);
        y += 18;
      }
      function subtitulo(texto) {
        garantirEspaco(20);
        doc.setFont("Montserrat", "bold");
        doc.setFontSize(11);
        doc.setTextColor.apply(doc, PALETA.vinhoMedio);
        doc.text(texto, margem, y);
        y += 16;
      }
      function paragrafo(texto, opts) {
        opts = opts || {};
        doc.setFont("Montserrat", opts.negrito ? "bold" : "normal");
        doc.setFontSize(opts.tamanho || 10);
        doc.setTextColor.apply(doc, opts.cor || PALETA.texto);
        const linhas = doc.splitTextToSize(String(texto || "-"), larguraUtil - (opts.recuo || 0));
        garantirEspaco(linhas.length * (opts.altura || 13) + 4);
        doc.text(linhas, margem + (opts.recuo || 0), y);
        y += linhas.length * (opts.altura || 13) + (opts.espacoDepois != null ? opts.espacoDepois : 8);
      }
      function campoValor(rotulo, valor) {
        doc.setFont("Montserrat", "bold");
        doc.setFontSize(9.5);
        const larguraRotulo = doc.getTextWidth(rotulo + ":  ");
        const linhas = doc.splitTextToSize(String(valor == null || valor === "" ? "-" : valor), larguraUtil - larguraRotulo);
        garantirEspaco(linhas.length * 12 + 4);
        doc.setTextColor.apply(doc, PALETA.cinzaQuente);
        doc.text(rotulo + ":", margem, y);
        doc.setFont("Montserrat", "normal");
        doc.setTextColor.apply(doc, PALETA.texto);
        doc.text(linhas, margem + larguraRotulo, y);
        y += Math.max(linhas.length, 1) * 12 + 3;
      }
      function badge(texto, cor) {
        doc.setFont("Montserrat", "bold");
        doc.setFontSize(9);
        const largura = doc.getTextWidth(texto) + 14;
        garantirEspaco(18);
        doc.setFillColor.apply(doc, cor);
        doc.roundedRect(margem, y - 10, largura, 15, 3, 3, "F");
        doc.setTextColor.apply(doc, PALETA.branco);
        doc.text(texto, margem + 7, y);
        doc.setTextColor.apply(doc, PALETA.texto);
        y += 20;
      }
      // Tabela generica (cabecalho colorido + linhas zebradas). Cada celula
      // de "linhas" e um texto simples OU { texto, cor: [r,g,b] } pra pintar
      // o fundo da celula (usado na Matriz de Risco e nas graduacoes).
      function tabela(cabecalhos, linhas, larguras) {
        const altura = 18;
        garantirEspaco(altura * (linhas.length + 1) + 6);
        let x = margem;
        doc.setFillColor.apply(doc, PALETA.vinho);
        doc.rect(margem, y, larguraUtil, altura, "F");
        doc.setFont("Montserrat", "bold");
        doc.setFontSize(9);
        doc.setTextColor.apply(doc, PALETA.branco);
        cabecalhos.forEach((c, i) => { doc.text(String(c), x + 5, y + altura - 6); x += larguras[i]; });
        y += altura;
        doc.setFont("Montserrat", "normal");
        doc.setFontSize(9);
        linhas.forEach((linha, idx) => {
          garantirEspaco(altura);
          if (idx % 2 === 1) { doc.setFillColor(249, 245, 242); doc.rect(margem, y, larguraUtil, altura, "F"); }
          x = margem;
          linha.forEach((celula, i) => {
            if (celula && typeof celula === "object") {
              doc.setFillColor.apply(doc, celula.cor);
              doc.rect(x + 1, y + 1, larguras[i] - 2, altura - 2, "F");
              doc.setTextColor.apply(doc, PALETA.branco);
              doc.text(String(celula.texto), x + 5, y + altura - 6);
              doc.setTextColor.apply(doc, PALETA.texto);
            } else {
              doc.setTextColor.apply(doc, PALETA.texto);
              doc.text(String(celula == null ? "-" : celula), x + 5, y + altura - 6);
            }
            x += larguras[i];
          });
          y += altura;
        });
        doc.setDrawColor.apply(doc, PALETA.vinhoSuave);
        doc.rect(margem, y - altura * (linhas.length + 1), larguraUtil, altura * (linhas.length + 1));
        y += 12;
      }

      const apenasAvaliacao = opcoes.apenasPaginasAvaliacao === "Sim";

      // ---------------- Capa ----------------
      if (!apenasAvaliacao) {
        registrar("capa");
        // Faixa vinho em gradiente (aprox. #5E2A30 -> #8B3A42), igual a
        // identidade dos 15 anos da ElevaLife usada no site (css/style.css).
        const alturaFaixa = 130;
        const passos = 40;
        for (let p = 0; p < passos; p++) {
          const t = p / (passos - 1);
          const r = Math.round(PALETA.vinhoEscuro[0] + (PALETA.vinho[0] - PALETA.vinhoEscuro[0]) * t);
          const g = Math.round(PALETA.vinhoEscuro[1] + (PALETA.vinho[1] - PALETA.vinhoEscuro[1]) * t);
          const b = Math.round(PALETA.vinhoEscuro[2] + (PALETA.vinho[2] - PALETA.vinhoEscuro[2]) * t);
          doc.setFillColor(r, g, b);
          doc.rect((larguraPagina / passos) * p, 0, larguraPagina / passos + 1, alturaFaixa, "F");
        }
        doc.setFont("MontserratAlternates", "bold");
        doc.setFontSize(24);
        doc.setTextColor.apply(doc, PALETA.branco);
        doc.text("ElevaLife", margem, 55);
        doc.setFontSize(10.5);
        doc.setFont("Montserrat", "normal");
        doc.setTextColor(232, 214, 216);
        doc.text("15 anos elevando pessoas e resultados", margem, 73);
        doc.setFontSize(11.5);
        doc.setFont("Montserrat", "bold");
        doc.setTextColor.apply(doc, PALETA.branco);
        doc.text("S.I.G.E - Sistema Integrado de Gestão ElevaLife", margem, 98);
        y = 190;
        doc.setFont("MontserratAlternates", "bold");
        doc.setFontSize(24);
        doc.setTextColor.apply(doc, PALETA.vinhoEscuro);
        const linhasTitulo = doc.splitTextToSize("Laudo de Análise Ergonômica do Trabalho", larguraUtil);
        doc.text(linhasTitulo, margem, y);
        y += linhasTitulo.length * 28 + 20;
        doc.setDrawColor.apply(doc, PALETA.vinho);
        doc.setLineWidth(1.5);
        doc.line(margem, y, margem + larguraUtil, y);
        doc.setLineWidth(0.5);
        y += 30;
        campoValor("Cliente", opcoes.nomeCliente);
        campoValor("Tipo", opcoes.tipo || "Laudo");
        if (opcoes.setor) campoValor("Setor", opcoes.setor);
        if (opcoes.postoTrabalho) campoValor("Posto de Trabalho", opcoes.postoTrabalho);
        campoValor("Data de Emissão", opcoes.emitidoEm ? new Date(opcoes.emitidoEm + "T00:00:00").toLocaleDateString("pt-BR") : new Date().toLocaleDateString("pt-BR"));
        campoValor("Emitido por", opcoes.emitidoPor || "Responsável Técnico ElevaLife");
        campoValor("Norma de Referência", "NR-17 (Ergonomia) - Ministério do Trabalho e Emprego");

        // ---------------- Sumario ----------------
        novaPagina();
        registrar("sumario");
        tituloSecao("Sumário");
        const itensSumario = [
          ["1. Apresentação e Demanda do Trabalho", "apresentacao"],
          ["2. Métodos e Metodologia Utilizada", "metodologia"],
          ["3. Fatores de Risco Avaliados (ISO TS-20646)", "taxonomia"],
          ["4. Matriz de Severidade, Probabilidade e Risco", "matrizes"],
          ["5. Recomendações e Sugestões", "recomendacoes"],
        ];
        avaliacoes.forEach((av, i) => {
          itensSumario.push([`6.${i + 1} ${av.Setor} - ${av["Posto Trabalho"]}`, "posto-" + i]);
        });
        itensSumario.push(["7. Conclusão", "conclusao"]);
        doc.setFontSize(10);
        itensSumario.forEach(([rotulo, chaveSecao]) => {
          garantirEspaco(18);
          const numeroPag = mapaPaginas[chaveSecao] != null ? String(mapaPaginas[chaveSecao]) : "-";
          doc.setFont("Montserrat", chaveSecao.indexOf("posto-") === 0 ? "normal" : "bold");
          doc.setFontSize(chaveSecao.indexOf("posto-") === 0 ? 9.5 : 10.5);
          doc.setTextColor.apply(doc, PALETA.texto);
          const larguraNumero = doc.getTextWidth(numeroPag);
          const larguraTitulo = doc.getTextWidth(rotulo);
          doc.text(rotulo, margem, y);
          const larguraPontos = larguraUtil - larguraTitulo - larguraNumero - 10;
          if (larguraPontos > 0) {
            const larguraPonto = doc.getTextWidth(".");
            const qtdPontos = Math.max(0, Math.floor(larguraPontos / larguraPonto));
            doc.setTextColor.apply(doc, PALETA.vinhoSuave2);
            doc.text(".".repeat(qtdPontos), margem + larguraTitulo + 4, y);
          }
          doc.setTextColor.apply(doc, PALETA.texto);
          doc.text(numeroPag, margem + larguraUtil - larguraNumero, y);
          // Sumario clicavel (pedido do Leo 28/09/2026: "clicou la na
          // linha, ja e, desprende para a pagina") - link interno do PDF
          // pra pagina da secao (funciona no Adobe Reader e no viewer do
          // Chrome/Edge; so na passada final, ja com mapaPaginas completo -
          // na passada "seca" o documento inteiro e descartado mesmo).
          if (!gravando && mapaPaginas[chaveSecao] != null) {
            doc.link(margem, y - 12, larguraUtil, 16, { pageNumber: mapaPaginas[chaveSecao] });
          }
          y += 18;
        });

        // ---------------- Apresentacao / Demanda ----------------
        novaPagina();
        registrar("apresentacao");
        tituloSecao("1. Apresentação e Demanda do Trabalho");
        paragrafo(
          modelo.Apresentacao ||
            `A ElevaLife foi contratada pela empresa ${opcoes.nomeCliente} para realizar a Análise Ergonômica do Trabalho (AET), em atendimento à Norma Regulamentadora NR-17 (Ergonomia), com o objetivo de identificar, avaliar e propor medidas de controle para os fatores de risco ergonômico presentes nos postos de trabalho analisados.`
        );

        // ---------------- Metodologia ----------------
        novaPagina();
        registrar("metodologia");
        tituloSecao("2. Métodos e Metodologia Utilizada");
        paragrafo(
          modelo.Metodologia ||
            "A avaliação seguiu método observacional e entrevistas com os trabalhadores, com base na ISO TS-20646 (Ergonomics - Ergonomics checkpoints for the design of good workstations) e na NR-17, contemplando: entrevista com trabalhadores e lideranças, observação e registro fotográfico das atividades, e identificação sistemática de fatores de risco por posto de trabalho conforme checklist padronizado."
        );

        // ---------------- Taxonomia dos fatores de risco ----------------
        novaPagina();
        registrar("taxonomia");
        tituloSecao("3. Fatores de Risco Avaliados (ISO TS-20646)");
        paragrafo("Cada Posto de Trabalho foi avaliado quanto à presença dos seguintes grupos de fatores de risco ergonômico, conforme referência ISO TS-20646 e NR-01:", { espacoDepois: 10 });
        (Calc.GRUPOS_FATOR_RISCO || []).forEach((grupo) => {
          garantirEspaco(16);
          doc.setFont("Montserrat", "bold");
          doc.setFontSize(10);
          doc.setTextColor.apply(doc, PALETA.tealEscuro);
          doc.text("• " + grupo, margem, y);
          y += 14;
          (Calc.fatoresDoGrupo ? Calc.fatoresDoGrupo(grupo) : []).forEach((item) => {
            paragrafo(item, { recuo: 14, tamanho: 9, cor: PALETA.cinzaQuente, altura: 11, espacoDepois: 3 });
          });
          y += 4;
        });

        // ---------------- Matrizes ----------------
        novaPagina();
        registrar("matrizes");
        tituloSecao("4. Matriz de Severidade, Probabilidade e Risco");
        paragrafo(`Matriz de Risco em uso para ${opcoes.nomeCliente}: ${nomeMatriz} (conforme NR-01 - Gerenciamento de Riscos Ocupacionais).`, { espacoDepois: 10 });
        subtitulo("Matriz de Risco (Probabilidade × Severidade)");
        const larguraColMatriz = larguraUtil / (escala.length + 1);
        const cabecalhoMatriz = ["Prob. \\ Severidade"].concat(escala);
        const linhasMatriz = escala.map((probabilidade) => {
          const linha = [probabilidade];
          escala.forEach((gravidade) => {
            const nivel = Calc.nivelDaMatriz(nomeMatriz, probabilidade, gravidade);
            const pontos = Calc.pontuacaoDaMatriz(nomeMatriz, probabilidade, gravidade);
            linha.push({ texto: `${pontos} - ${nivel}`, cor: corDoNivel(nivel, nomeMatriz) });
          });
          return linha;
        });
        tabela(cabecalhoMatriz, linhasMatriz, [larguraColMatriz].concat(escala.map(() => larguraColMatriz)));

        // ---------------- Recomendacoes (intro) ----------------
        novaPagina();
        registrar("recomendacoes");
        tituloSecao("5. Recomendações e Sugestões");
        paragrafo(
          modelo.Recomendacoes ||
            "As medidas de controle e ações recomendadas a seguir devem ser priorizadas conforme a graduação de risco identificada em cada Posto de Trabalho, buscando eliminar ou reduzir a exposição aos fatores de risco ergonômico apontados nesta análise."
        );
        if (certificado) {
          novaPagina();
          subtitulo("Certificado de Calibração do Instrumento Utilizado");
          campoValor("Instrumento", certificado.Nome);
          if (certificado.Validade) campoValor("Validade da Calibração", new Date(certificado.Validade + "T00:00:00").toLocaleDateString("pt-BR"));
          if (certificado["Arquivo Imagem"] && certificado["Arquivo Imagem"].chave) {
            paragrafo("(imagem do certificado anexada ao cadastro do instrumento - ver Certificados de Calibração)", { tamanho: 8.5, cor: [120, 120, 120] });
          }
        }
      }

      // ---------------- Um bloco por Posto de Trabalho ----------------
      avaliacoes.forEach((av, i) => {
        novaPagina();
        registrar("posto-" + i);
        tituloSecao(`6.${i + 1} ${av.Setor} - ${av["Posto Trabalho"]}`);
        campoValor("Unidade", av.Unidade);
        campoValor("Cargo", av.Cargo);
        campoValor("Atividade", av.Atividade);
        campoValor("Jornada de Trabalho", av["Jornada de Trabalho"]);
        campoValor("Pausas", av.Pausas);
        campoValor("Rodízio", av.Rodizio);
        if (av["Historico Acidentes"]) campoValor("Histórico de Acidentes", av["Historico Acidentes"]);
        y += 4;
        if (av["Descricao Setor"]) {
          subtitulo("Descrição do Setor");
          paragrafo(av["Descricao Setor"]);
        }
        if (av["Descricao Atividade Observada"]) {
          subtitulo("Descrição da Atividade (Tarefa Real Observada)");
          paragrafo(av["Descricao Atividade Observada"]);
        }
        if (av["Caracteristicas Trabalhadores"]) {
          subtitulo("Características dos Trabalhadores");
          paragrafo(av["Caracteristicas Trabalhadores"]);
        }

        // Registro fotografico do posto (fotos anexadas em "Fotos" na
        // Avaliacao Ergonomica) - grade de 2 colunas com legenda pelo nome
        // do arquivo. Os data URLs ja foram coletados uma unica vez em
        // mapaFotos (coletarFotosDataUrl), antes das duas passadas de
        // construirDocumento, para nao buscar o arquivo em duplicidade.
        const fotosDoPosto = (av.Fotos || []).filter((item) => item && item.chave && mapaFotos[item.chave]);
        if (fotosDoPosto.length) {
          subtitulo("Registro Fotográfico");
          const colunasFoto = 2;
          const gapFoto = 10;
          const larguraCelula = (larguraUtil - gapFoto * (colunasFoto - 1)) / colunasFoto;
          const alturaCelula = 150;
          for (let f = 0; f < fotosDoPosto.length; f += colunasFoto) {
            garantirEspaco(alturaCelula + 22);
            const linhaFotos = fotosDoPosto.slice(f, f + colunasFoto);
            const yLinha = y;
            linhaFotos.forEach((item, idx) => {
              const xCelula = margem + idx * (larguraCelula + gapFoto);
              const dataUrl = mapaFotos[item.chave];
              doc.setDrawColor.apply(doc, PALETA.vinhoSuave);
              doc.setFillColor.apply(doc, PALETA.creme);
              doc.roundedRect(xCelula, yLinha, larguraCelula, alturaCelula, 4, 4, "FD");
              try {
                const props = doc.getImageProperties(dataUrl);
                const proporcao = props.height / props.width;
                let larguraImg = larguraCelula - 12;
                let alturaImg = larguraImg * proporcao;
                const alturaMaxImg = alturaCelula - 24;
                if (alturaImg > alturaMaxImg) {
                  alturaImg = alturaMaxImg;
                  larguraImg = alturaImg / proporcao;
                }
                const xImg = xCelula + (larguraCelula - larguraImg) / 2;
                const yImg = yLinha + 6;
                doc.addImage(dataUrl, props.fileType, xImg, yImg, larguraImg, alturaImg);
                doc.setFont("Montserrat", "normal");
                doc.setFontSize(7.5);
                doc.setTextColor.apply(doc, PALETA.cinzaQuente);
                const legenda = doc.splitTextToSize(item.nomeArquivo || "", larguraCelula - 12)[0] || "";
                doc.text(legenda, xCelula + 6, yLinha + alturaCelula - 8);
              } catch (e) {
                doc.setFont("Montserrat", "normal");
                doc.setFontSize(8);
                doc.setTextColor.apply(doc, PALETA.cinzaQuente);
                doc.text("(não foi possível carregar a imagem)", xCelula + 8, yLinha + alturaCelula / 2);
              }
            });
            y = yLinha + alturaCelula + 12;
          }
          y += 4;
        }

        const fatores = fatoresDoPosto(av);
        if (!fatores.length) {
          paragrafo("Nenhum fator de risco com \"Existe Fator de Risco: Sim\" cadastrado para este Posto de Trabalho.", { cor: [140, 140, 140], tamanho: 9 });
        }
        fatores.forEach((fr, j) => {
          garantirEspaco(30);
          subtitulo(`6.${i + 1}.${j + 1} ${fr.Grupo} - ${fr.Fator}`);
          if (fr["Circunstancia Geradora"]) campoValor("Circunstância Geradora", fr["Circunstancia Geradora"]);
          if (fr.Consequencia) campoValor("Consequência", fr.Consequencia);
          if (fr["Medida Controle Existente"]) campoValor("Medida de Controle Existente", fr["Medida Controle Existente"]);
          const pontos = fr["Pontuacao Risco"] != null ? fr["Pontuacao Risco"] : Calc.pontuacaoDaMatriz(nomeMatriz, fr.Probabilidade, fr.Criticidade);
          const graduacao = fr["Graduacao Risco"] || Calc.nivelDaMatriz(nomeMatriz, fr.Probabilidade, fr.Criticidade);
          campoValor("Severidade", fr.Criticidade ? Calc.rotuloEscala(nomeMatriz, fr.Criticidade, "severidade") : "");
          campoValor("Probabilidade", fr.Probabilidade ? Calc.rotuloEscala(nomeMatriz, fr.Probabilidade) : "");
          campoValor("Pontuação de Risco", pontos != null ? String(pontos) : "-");
          if (graduacao) badge(graduacao, corDoNivel(graduacao, fr.Matriz || nomeMatriz));
          // V 1.2: acoes do fator (Plano de Acao) e risco residual calculado.
          const acoesDoFator = window.BI.Acoes ? window.BI.Acoes.acoesDoFator(fr._id) : [];
          if (acoesDoFator.length) {
            const AC = window.BI.Acoes;
            acoesDoFator.forEach((a, k) => {
              garantirEspaco(30);
              const reduz = a["Risco Apos Acao"] ? `${Calc.rotuloNivel(a["Risco Atual Segmento"] || graduacao)} para ${Calc.rotuloNivel(a["Risco Apos Acao"])}` : "";
              const partes = [
                a["Acao Recomendada"],
                a["Segmento Corporal"] ? `Segmento: ${a["Segmento Corporal"]}${reduz ? " (" + reduz + ")" : ""}` : "",
                a["Responsavel Acao"] ? `Responsável: ${a["Responsavel Acao"]}` : "",
                a["Dt Programada"] ? `Prazo: ${window.BI.Datas.isoParaBR(a["Dt Programada"])}` : "",
                AC.estaConcluida(a) ? "Concluída" : "",
              ].filter(Boolean);
              campoValor(`Ação ${k + 1} - ${AC.rotuloTipo(a["Tipo Acao"]) || a["Categoria Acao"] || ""}`, partes.join("; "));
            });
            const r = AC.resumoRisco(graduacao, acoesDoFator);
            if (r) {
              campoValor("Risco previsto após as ações", Calc.rotuloNivel(r.previsto));
              campoValor("Risco realizado (ações concluídas)", Calc.rotuloNivel(r.realizado));
            }
          } else {
            if (fr["Propor Acao"]) campoValor("Propor Ação?", rotuloSimNao(fr["Propor Acao"]));
            if (fr["Acao Eliminacao"]) campoValor("Ação para Eliminação", fr["Acao Eliminacao"]);
            if (fr["Controles Administrativos"]) campoValor("Controles Administrativos e Organizacionais", fr["Controles Administrativos"]);
          }
          y += 6;
        });
      });

      // ---------------- Conclusao ----------------
      novaPagina();
      registrar("conclusao");
      tituloSecao("7. Conclusão");
      paragrafo(
        modelo.Conclusao ||
          "Com base na análise realizada, recomenda-se a adoção das medidas de controle sugeridas neste laudo, priorizadas conforme a graduação de risco de cada Posto de Trabalho, em atendimento à NR-17 (Ergonomia) e à Portaria MTb nº 3.214/1978 e à Portaria MTP nº 4.219 (Gerenciamento de Riscos Ocupacionais)."
      );
      y += 30;
      garantirEspaco(60);
      doc.setDrawColor.apply(doc, PALETA.vinhoSuave2);
      doc.line(margem, y, margem + 220, y);
      y += 14;
      doc.setFont("Montserrat", "bold");
      doc.setFontSize(10);
      doc.setTextColor.apply(doc, PALETA.texto);
      doc.text(opcoes.emitidoPor || "Responsável Técnico ElevaLife", margem, y);
      y += 13;
      doc.setFont("Montserrat", "normal");
      doc.setFontSize(9);
      doc.setTextColor.apply(doc, PALETA.cinzaQuente);
      doc.text("S.I.G.E - Sistema Integrado de Gestão ElevaLife", margem, y);

      // ---------------- Rodape (so na passada final) ----------------
      if (!gravando) {
        const totalPaginas = doc.internal.getNumberOfPages();
        for (let p = 1; p <= totalPaginas; p++) {
          doc.setPage(p);
          if (p === 1 && !apenasAvaliacao) continue; // capa sem rodape
          doc.setFont("Montserrat", "normal");
          doc.setFontSize(8);
          doc.setTextColor(150, 150, 150);
          doc.text(`${opcoes.nomeCliente} - Laudo Ergonômico`, margem, alturaPagina - 20);
          doc.text(`Página ${p} de ${totalPaginas}`, margem + larguraUtil - doc.getTextWidth(`Página ${p} de ${totalPaginas}`), alturaPagina - 20);
        }
      }
      return pagina;
    }

    const docSeco = new jsPDFCtor({ unit: "pt", format: "a4" });
    if (window.BI && window.BI.registrarFontesPDF) window.BI.registrarFontesPDF(docSeco);
    const mapaPaginas = {};
    construirDocumento(docSeco, mapaPaginas, true);

    const doc = new jsPDFCtor({ unit: "pt", format: "a4" });
    if (window.BI && window.BI.registrarFontesPDF) window.BI.registrarFontesPDF(doc);
    construirDocumento(doc, mapaPaginas, false);
    // "arraybuffer" (nunca "blob"): os bytes puros funcionam em qualquer
    // contexto que monte o File/Blob final (ver ligarGeracaoLaudo) - um
    // Blob construido aqui dentro do jsPDF podia acabar de um "realm"
    // diferente do File criado logo depois, o que corrompe silenciosamente
    // o conteudo (virava um arquivo de poucos bytes).
    return doc.output("arraybuffer");
  }

  // Injeta o botao "Gerar Laudo (PDF)" na tela de Laudos - combinado com a
  // cascata Cliente/Setor/Posto (ver comCascata(ligarGeracaoLaudo) em
  // CADASTROS_CONFIG.laudo). Ao clicar: monta o PDF com gerarLaudoPDF() a
  // partir dos dados ja cadastrados (Avaliacao Ergonomica + Fatores de
  // Risco) e anexa o resultado no campo "Arquivo Url" do proprio formulario
  // - reaproveitando o MESMO caminho de upload usado pelo <input
  // type="file"> manual (ver campoFake.anexarArquivos em
  // construirCampoArquivo), sem duplicar a logica de envio.
  function ligarGeracaoLaudo(form, valoresIniciais) {
    const novoRegistro = !(valoresIniciais && valoresIniciais._id);
    // V 1.4: campos que o gerador preenche sozinho ficam ocultos (continuam no registro).
    ["Texto", "Emitido Por", "Hash Documento", "Registro Responsavel", "Registro Executor", "Abrangencia Descricao"].forEach((nome) => {
      const el = form._campos[nome];
      const caixa = el && el.closest ? el.closest(".campo-form") : null;
      if (caixa) caixa.hidden = true;
    });
    // V 1.31: revisao sugerida = quantos laudos da AEP o cliente ja tem (00, 01, 02...)
    const sugerirRevisao = () => {
      const cli = form._campos["Cliente"] ? form._campos["Cliente"].value : "";
      const n = (window.BI.dados.laudo || []).filter((l) => l.Cliente === cli && !/psicoss/i.test(String(l.Tipo || "") + String(l.Origem || ""))).length;
      if (form._campos["Revisao"]) form._campos["Revisao"].value = String(n).padStart(2, "0");
    };
    if (novoRegistro && form._campos["Revisao"] && !form._campos["Revisao"].value) sugerirRevisao();
    if (novoRegistro && form._campos["Cliente"]) form._campos["Cliente"].addEventListener("change", sugerirRevisao);
    if (novoRegistro && form._campos["Tipo"] && !form._campos["Tipo"].value) form._campos["Tipo"].value = "Laudo";
    // V 1.28: o laudo responde ao filtro geral - com um unico Cliente filtrado,
    // o formulario ja abre nele.
    const elCli = form._campos["Cliente"];
    const filtroCli = (window.BI.filtros && window.BI.filtros.Cliente) || [];
    if (novoRegistro && elCli && !elCli.value && filtroCli.length === 1) {
      if (!Array.from(elCli.options).some((o) => o.value === filtroCli[0])) {
        const opt = document.createElement("option"); opt.value = opt.textContent = filtroCli[0]; elCli.appendChild(opt);
      }
      elCli.value = filtroCli[0];
      elCli.dispatchEvent(new Event("change"));
    }
    // V 1.35: a abrangencia sai da cascata (Unidade > Setor > Cargo > Posto). Tipo e Abrangencia ficam ocultos.
    const selAbr = form._campos["Abrangencia"];
    ["Tipo", "Abrangencia"].forEach((c) => { const el = form._campos[c]; const cx = el && el.closest ? el.closest(".campo-form") : null; if (cx) cx.hidden = true; if (el) el.required = false; });
    if (form._campos.Tipo) form._campos.Tipo.value = "Laudo";
    const VAZIO_RECORTE = { Unidade: "Todas as unidades (empresa toda)", Setor: "Todos os setores / GHE", Cargo: "Todos os cargos", "Posto Trabalho": "Todos os postos" };
    function atualizarAbrangencia() {
      Object.keys(VAZIO_RECORTE).forEach((c) => {
        const el = form._campos[c]; if (!el) return; el.required = false;
        const cx = el.closest ? el.closest(".campo-form") : null; if (cx) cx.hidden = false;
        const o0 = el.options && Array.from(el.options).find((o) => o.value === ""); if (o0) o0.textContent = VAZIO_RECORTE[c];
      });
      const v = (c) => (form._campos[c] ? form._campos[c].value : "");
      if (selAbr) selAbr.value = v("Posto Trabalho") ? "Posto de trabalho" : v("Cargo") ? "Cargo" : v("Setor") ? "Setor" : v("Unidade") ? "Unidade" : "Empresa toda";
    }
    ["Cliente"].concat(Object.keys(VAZIO_RECORTE)).forEach((c) => { if (form._campos[c] && form._campos[c].addEventListener) form._campos[c].addEventListener("change", () => setTimeout(atualizarAbrangencia, 0)); });
    atualizarAbrangencia();

    // Rodape: Cancelar | Salvar sem gerar | Gerar Laudo (acao principal: gera, anexa e registra).
    const acoes = form.querySelector(".form-cadastro-acoes");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-cad-primario";
    btn.textContent = "📄 Gerar Laudo";
    const btnSalvar = acoes ? acoes.querySelector("button[type=submit]") : null;
    if (btnSalvar) { btnSalvar.className = "btn-cad-secundario"; btnSalvar.textContent = "Salvar sem gerar"; }
    if (acoes) acoes.appendChild(btn);
    const avisoEl = document.createElement("div");
    avisoEl.className = "campo-arquivo-aviso";
    avisoEl.hidden = true;
    if (acoes) acoes.parentNode.insertBefore(avisoEl, acoes);

    function mostrarAviso(msg, ehErro) {
      avisoEl.textContent = msg || "";
      avisoEl.hidden = !msg;
      avisoEl.style.color = ehErro ? "var(--vinho)" : "";
    }

    btn.addEventListener("click", async () => {
      const elCliente = form._campos["Cliente"];
      const nomeCliente = elCliente ? elCliente.value : "";
      if (!nomeCliente) {
        mostrarAviso("Selecione o Cliente antes de gerar o laudo.", true);
        return;
      }
      if (form._campos["Responsavel Tecnico"] && !form._campos["Responsavel Tecnico"].value) {
        mostrarAviso("Selecione o Responsável técnico. Se a lista estiver vazia, cadastre o ergonomista em Cadastro Interno › Ergonomistas.", true);
        return;
      }
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const empresaId = resolverEmpresaIdDoForm(form);
      const opcoes = {
        empresaId,
        nomeCliente,
        tipo: form._campos["Tipo"] ? form._campos["Tipo"].value : "Laudo",
        unidade: form._campos["Unidade"] ? form._campos["Unidade"].value : "",
        setor: form._campos["Setor"] ? form._campos["Setor"].value : "",
        cargo: form._campos["Cargo"] ? form._campos["Cargo"].value : "",
        postoTrabalho: form._campos["Posto Trabalho"] ? form._campos["Posto Trabalho"].value : "",
        apenasPaginasAvaliacao: form._campos["Apenas Paginas Avaliacao"] ? form._campos["Apenas Paginas Avaliacao"].value : "",
        // V 1.35: certificados marcados (paginas no final do laudo)
        certificados: ((form._campos["Certificados Calibracao"] && form._campos["Certificados Calibracao"].value) || []).map((n) => (window.BI.dados.certificadoCalibracao || []).find((c) => c.Nome === n)).filter(Boolean),
        emitidoPor: form._campos["Emitido Por"] ? form._campos["Emitido Por"].value : "",
        emitidoEm: form._campos["Emitido Em"] ? form._campos["Emitido Em"].value : "",
        responsavelTecnico: form._campos["Responsavel Tecnico"] ? form._campos["Responsavel Tecnico"].value : "",
        ergonomistaExecutor: form._campos["Ergonomista Executor"] ? form._campos["Ergonomista Executor"].value : "",
        revisao: (form._campos["Revisao"] && form._campos["Revisao"].value) || "00",
        codigo: (form._campos["Codigo Verificacao"] && form._campos["Codigo Verificacao"].dataset.valorReal) || "",
      };
      const vAbr = {};
      ["Abrangencia", "Unidade", "Setor", "Posto Trabalho", "Cargo"].forEach((c) => { vAbr[c] = form._campos[c] ? form._campos[c].value : ""; });
      opcoes.abrangenciaDescricao = descreverAbrangencia(vAbr);
      if (form._campos["Abrangencia Descricao"]) form._campos["Abrangencia Descricao"].value = opcoes.abrangenciaDescricao;
      if (!opcoes.codigo && window.BI.Laudo) {
        opcoes.codigo = window.BI.Laudo.novoCodigo((window.BI.dados.laudo || []).map((l) => l["Codigo Verificacao"]), "AEP");
      }

      btn.disabled = true;
      let geradoEAnexado = false;
      mostrarAviso("Gerando laudo...");
      // V 2.98 (Alexandre): progresso ao vivo (a geração cede a thread, então a mensagem atualiza e a
      // página não "congela"). Mostra "posto X/Y" durante o PDF e as fases de montagem/Word.
      opcoes.aoProgresso = (fase, feito, total) => {
        try {
          const txt = fase === "medindo" ? "Gerando laudo… preparando"
            : fase === "montando" ? "Gerando laudo… montando PDF"
            : fase === "posto" ? `Gerando laudo… posto ${feito}/${total}`
            : "Gerando laudo…";
          mostrarAviso(txt);
        } catch (e) { /* */ }
      };
      try {
        const bufferPDF = await gerarLaudoPDF(opcoes);
        mostrarAviso("Gerando laudo… montando Word");
        await new Promise((r) => setTimeout(r));
        form._acoesLaudo = { ids: (opcoes.saida && opcoes.saida.acoes) || [], revisao: (form._campos["Revisao"] && form._campos["Revisao"].value) || "00" };
        // V 1.9: todo laudo sai em PDF e em Word (.docx editavel), do mesmo
        // conteudo (Editor de Texto). Se o Word falhar, nada e registrado.
        if (!window.BI.Laudo || !window.BI.Laudo.gerarDocx) throw new Error("O gerador de Word não carregou. Atualize a página (Ctrl+F5) e tente de novo.");
        const bufferDocx = await window.BI.Laudo.gerarDocx(Object.assign({}, opcoes, { codigo: opcoes.codigo, saida: opcoes.saida }));
        // V 1.3: registra no formulario o codigo de verificacao, a impressao digital
        // (SHA-256) do arquivo e os registros profissionais; a pagina publica
        // /verificar consulta esses campos depois que o Laudo for SALVO.
        const definirCalculado = (campo, valor) => {
          const el = form._campos[campo];
          if (!el) return;
          el.dataset.valorReal = valor || "";
          el.textContent = valor || "-";
        };
        try {
          const dig = await window.crypto.subtle.digest("SHA-256", bufferPDF);
          definirCalculado("Hash Documento", Array.from(new Uint8Array(dig)).map((b) => b.toString(16).padStart(2, "0")).join(""));
        } catch (e) { definirCalculado("Hash Documento", ""); }
        const saida = opcoes.saida || {};
        definirCalculado("Codigo Verificacao", saida.codigo || opcoes.codigo);
        definirCalculado("Registro Responsavel", saida.registroResponsavel);
        definirCalculado("Registro Executor", saida.registroExecutor);
        if (form._campos["Revisao"] && !form._campos["Revisao"].value) form._campos["Revisao"].value = saida.revisao || "00";
        if (form._campos["Emitido Por"] && !form._campos["Emitido Por"].value && opcoes.responsavelTecnico) form._campos["Emitido Por"].value = opcoes.responsavelTecnico;
        const dataArquivo = hojeMeiaNoite().toISOString().slice(0, 10);
        const nomeArquivo = `laudo-${slug(nomeCliente)}-${dataArquivo}.pdf`;
        const arquivoGerado = new File([bufferPDF], nomeArquivo, { type: "application/pdf" });
        const TIPO_DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        const nomeWord = nomeArquivo.replace(/\.pdf$/, ".docx");
        const arquivoWord = new File([bufferDocx], nomeWord, { type: TIPO_DOCX });

        const baixarBlob = (buf, nome, tipo) => {
          const url = URL.createObjectURL(new Blob([buf], { type: tipo }));
          const link = document.createElement("a");
          link.href = url; link.download = nome;
          document.body.appendChild(link); link.click(); document.body.removeChild(link);
          URL.revokeObjectURL(url);
        };
        const campoArquivo = form._campos["Arquivo Url"];
        const campoWord = form._campos["Arquivo Word"];
        if (!window.BI.DB.estado.modoApi) {
          // Sem banco (pré-visualização local): baixa os arquivos; nada é registrado.
          mostrarAviso("Laudo gerado. O upload/registro automático só funciona na versão publicada (produção). Baixando o PDF e o Word...");
          baixarBlob(bufferPDF, nomeArquivo, "application/pdf");
          baixarBlob(bufferDocx, nomeWord, TIPO_DOCX);
        } else {
          // V 2.50 (Alexandre - "o laudo não está ficando salvo no histórico"): o
          // registro do laudo passa a acontecer SEMPRE, mesmo que o upload de um
          // arquivo falhe. Antes, qualquer falha no anexo (PDF ou Word) lançava erro e
          // NADA era registrado - o laudo era gerado mas sumia do histórico. Agora
          // seguimos a mesma robustez do laudo da AET (js/laudo-aet.js): tenta anexar
          // cada arquivo isoladamente e grava o registro de qualquer forma.
          let falhouUpload = false;
          try { if (campoArquivo && campoArquivo.anexarArquivos) await campoArquivo.anexarArquivos([arquivoGerado], empresaId || "GLOBAL"); else falhouUpload = true; }
          catch (e) { falhouUpload = true; console.error("Upload PDF do laudo", e); }
          try { if (campoWord && campoWord.anexarArquivos) await campoWord.anexarArquivos([arquivoWord], empresaId || "GLOBAL"); else falhouUpload = true; }
          catch (e) { falhouUpload = true; console.error("Upload Word do laudo", e); }
          geradoEAnexado = true; // o registro do laudo acontece de qualquer forma
          if (falhouUpload) {
            mostrarAviso("Laudo registrado no histórico, mas um arquivo não subiu. Baixando o PDF e o Word para você guardar/anexar depois.", true);
            baixarBlob(bufferPDF, nomeArquivo, "application/pdf");
            baixarBlob(bufferDocx, nomeWord, TIPO_DOCX);
          }
        }
        if (form._campos["Emitido Em"] && !form._campos["Emitido Em"].value) {
          form._campos["Emitido Em"].value = hojeMeiaNoite().toISOString().slice(0, 10);
        }
        // "Texto do Laudo" nao e mais obrigatorio (ver camposLaudo), mas
        // preenche sozinho um resumo pra quem quiser ver algo no campo/na
        // lista - nunca obriga o usuario a digitar nada so pra conseguir
        // salvar o registro depois de gerar o PDF.
        if (form._campos["Texto"] && !form._campos["Texto"].value) {
          form._campos["Texto"].value = `Laudo gerado automaticamente pela plataforma S.I.G.E (Sistema Integrado de Gestão ElevaLife) em ${hojeMeiaNoite().toLocaleDateString("pt-BR")}, a partir das Avaliações Ergonômicas e do Inventário de Riscos já registrados para ${nomeCliente}. Ver arquivos PDF e Word anexados.`;
        }
        // Registra o laudo na mesma acao (o submit do formulario grava o registro com o
        // codigo de verificacao e o arquivo); a lista passa a oferecer Baixar/Imprimir.
        if (geradoEAnexado) {
          mostrarAviso("Laudo gerado. Registrando...");
          form.requestSubmit();
        }
      } catch (erro) {
        mostrarAviso(erro && erro.message ? erro.message : "Falha ao gerar o laudo.", true);
      } finally {
        btn.disabled = false;
      }
    });
  }

  // Mascaras de digitacao (campos que tem formato fixo). Guarda o texto ja
  // formatado - os leitores existentes (CNPJ etc.) so olham os digitos.
  const MASCARAS = {
    cnpj(t) {
      const n = t.replace(/\D/g, "").slice(0, 14);
      return n.replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2");
    },
    cep(t) { const n = t.replace(/\D/g, "").slice(0, 8); return n.length > 5 ? n.slice(0, 5) + "-" + n.slice(5) : n; },
    telefone(t) {
      const n = t.replace(/\D/g, "").slice(0, 11);
      if (n.length <= 2) return n;
      if (n.length <= 6) return `(${n.slice(0, 2)}) ${n.slice(2)}`;
      if (n.length <= 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
      return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
    },
  };

  function sugestoes(campo) {
    const chaves = ["mapaRisco", "planoAcao", "absenteismo", "compativeis", "aet"];
    const set = new Set();
    chaves.forEach((c) => (window.BI.dados[c] || []).forEach((l) => { if (l[campo]) set.add(l[campo]); }));
    return Array.from(set).sort((a, b) => String(a).localeCompare(String(b), "pt-BR"));
  }

  // ------------------------------------------------------------------
  // Cadastro-mestre - fonte unica de verdade de Cliente > Unidade > Setor >
  // Posto de Trabalho > Cargo > Atividade, normalizada em 6 tabelas (uma
  // tela de cadastro por entidade - ver aba "Cadastro"). Os 4 cadastros
  // operacionais (Mapa Risco, Plano Acao, Absenteismo, Compativeis) usam
  // selects em cascata validados contra elas - nunca texto livre.
  // Hierarquia revista 02/10/2026 (pedido do Leo: "o campo posto de
  // trabalho vem antes de cargo... EMPRESA > UNIDADE > SETOR > POSTO DE
  // TRABALHO > CARGO > ATIVIDADE AVALIADA") - Posto de Trabalho deixou de
  // ser irmao de Cargo dentro do Setor: agora um Cargo pertence a um Posto
  // de Trabalho especifico (Posto e ancestral de Cargo), e Atividade
  // continua filha do par Posto de Trabalho + Cargo. Isso ja refletia o
  // lado operacional (ver Calc.DIMENSOES em js/calc.js e idMapaRisco em
  // js/db.js, que ja usavam essa ordem) - so o cadastro-mestre ainda
  // estava com a ordem antiga.
  // ------------------------------------------------------------------
  const NIVEIS_HIERARQUIA = ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo", "Atividade"];

  // Colecao do cadastro-mestre que guarda cada nivel, e os campos
  // ancestrais que identificam um registro daquele nivel (usados para
  // filtrar em cascata).
  const COLECAO_DO_NIVEL = { Cliente: "cliente", Unidade: "unidade", Setor: "setor", "Posto Trabalho": "posto", Cargo: "cargo", Atividade: "atividade" };
  const ANCESTRAIS_DO_NIVEL = {
    Cliente: [],
    Unidade: ["Cliente"],
    Setor: ["Cliente", "Unidade"],
    "Posto Trabalho": ["Cliente", "Unidade", "Setor"],
    Cargo: ["Cliente", "Unidade", "Setor", "Posto Trabalho"],
    Atividade: ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"],
  };

  function linhasCadastroMestre(nivel) {
    return (window.BI.dados[COLECAO_DO_NIVEL[nivel]] || []);
  }

  // Opcoes validas para `nivel`, dado o que ja foi escolhido nos niveis
  // ANCESTRAIS (valoresAtuais) - lidas diretamente da tabela do
  // cadastro-mestre daquele nivel (nao mais de uma unica tabela plana).
  function opcoesHierarquia(nivel, valoresAtuais) {
    const ancestrais = ANCESTRAIS_DO_NIVEL[nivel] || [];
    const linhas = linhasCadastroMestre(nivel);
    const filtradas = linhas.filter((l) => ancestrais.every((c) => !valoresAtuais[c] || l[c] === valoresAtuais[c]));
    const set = new Set(filtradas.map((l) => l[nivel]).filter(Boolean));
    return Array.from(set).sort((a, b) => String(a).localeCompare(String(b), "pt-BR"));
  }

  function repopularSelectCascata(el, opcoes, valorDesejado, rotulo) {
    const atual = valorDesejado != null ? valorDesejado : el.value;
    el.innerHTML = "";
    const optBranco = document.createElement("option");
    optBranco.value = "";
    optBranco.textContent = opcoes.length ? "-" : "(selecione o nível anterior)";
    el.appendChild(optBranco);
    opcoes.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = rotulo ? rotulo(v) : T(v);
      el.appendChild(opt);
    });
    el.value = opcoes.includes(atual) ? atual : "";
    // V 1.38: AEP - cadastrar unidade/setor/posto/cargo novo direto no formulario (criado ao salvar)
    if (el.dataset.permiteNovo) { const o = document.createElement("option"); o.value = "__novo__"; o.textContent = "+ Cadastrar novo…"; el.appendChild(o); }
  }

  function valoresAtuaisHierarquia(form) {
    const v = {};
    NIVEIS_HIERARQUIA.forEach((n) => { if (form._campos[n]) v[n] = form._campos[n].value; });
    return v;
  }

  // Recalcula as opcoes de todo nivel estritamente posterior a
  // `nivelAlterado` (na ordem de NIVEIS_HIERARQUIA) - ex.: mudar Setor
  // recalcula Posto de Trabalho, Cargo e Atividade em cascata.
  function atualizarCascataDeNivel(form, nivelAlterado) {
    const idxAlterado = NIVEIS_HIERARQUIA.indexOf(nivelAlterado);
    const v = valoresAtuaisHierarquia(form);
    NIVEIS_HIERARQUIA.forEach((nivel, idx) => {
      if (idx <= idxAlterado) return;
      const el = form._campos[nivel];
      if (!el) return;
      const opcoes = opcoesHierarquia(nivel, v);
      repopularSelectCascata(el, opcoes, el.value);
      v[nivel] = el.value;
    });
  }

  // Popula os 6 selects em cascata na abertura do formulario, respeitando
  // valoresIniciais (edicao de um registro existente). Se um registro
  // legado tiver uma combinacao que nao existe mais no Cadastro de
  // Hierarquia, o valor original ainda aparece (para nao "sumir" o dado),
  // mas o proximo nivel so mostra o que realmente casa com a hierarquia.
  function ligarCascataHierarquia(form, valoresIniciais) {
    const v = {};
    NIVEIS_HIERARQUIA.forEach((nivel) => {
      const el = form._campos[nivel];
      if (!el) return;
      const opcoes = opcoesHierarquia(nivel, v);
      const desejado = valoresIniciais && valoresIniciais[nivel] != null ? valoresIniciais[nivel] : "";
      const opcoesComInicial = desejado && !opcoes.includes(desejado) ? opcoes.concat([desejado]) : opcoes;
      repopularSelectCascata(el, opcoesComInicial, desejado);
      v[nivel] = el.value;
    });
    NIVEIS_HIERARQUIA.forEach((nivel) => {
      const el = form._campos[nivel];
      if (!el) return;
      el.addEventListener("change", () => {
        if (el.value === "__novo__") {
          const rot = nivel === "Posto Trabalho" ? "posto de trabalho" : nivel === "Setor" ? "setor / GHE" : nivel.toLowerCase();
          const nome = String(window.prompt(`Nome do novo ${rot}:`) || "").trim();
          if (!nome) { el.value = ""; } else {
            if (!Array.from(el.options).some((o) => o.value === nome)) { const o = document.createElement("option"); o.value = nome; o.textContent = nome + " (novo)"; el.insertBefore(o, el.lastChild); }
            el.value = nome; form._hierarquiaNova = true;
          }
        }
        atualizarCascataDeNivel(form, nivel);
      });
    });
  }

  // Combina a ligacao da cascata de hierarquia (sempre) com a logica
  // especifica de cada cadastro operacional (ex.: calculo de Risco Global).
  function comCascata(extra, permiteNovo) {
    return function (form, valoresIniciais) {
      if (permiteNovo) ["Unidade", "Setor", "Posto Trabalho", "Cargo"].forEach((n) => { if (form._campos[n]) form._campos[n].dataset.permiteNovo = "1"; });
      ligarCascataHierarquia(form, valoresIniciais);
      if (extra) extra(form, valoresIniciais);
    };
  }

  // "Selecionar um ja existente OU incluir novo" para o PROPRIO nivel de
  // cada tela do cadastro-mestre (pedido do Leo 02/10/2026: o campo do
  // nivel sendo cadastrado - Setor/Posto de Trabalho/Cargo/Atividade - nao
  // pode ser um <select> fixo/desabilitado; tem que aceitar tanto escolher
  // um valor que ja existe (dentre os ancestrais escolhidos) quanto
  // digitar um nome novo). Usa o mesmo mecanismo de <input type="text"
  // list="..."> + <datalist> ja usado por sugestoesDe/sugestoesLista em
  // montarFormulario, so que recalculado dinamicamente a cada mudanca de
  // um campo ancestral (cascata) - por isso o campo precisa ser declarado
  // com `sugestoesDinamicas: true` (forca a criacao do <datalist> mesmo
  // sem uma sugestoesLista inicial - ver montarFormulario).
  function ligarSugestoesNivelProprio(nivelProprio, chaveCadastro, poolBase) {
    return function (form) {
      const campoProprio = form._campos[nivelProprio];
      if (!campoProprio) return;
      const ancestrais = ANCESTRAIS_DO_NIVEL[nivelProprio] || [];
      const listId = "dl-" + slug(chaveCadastro + "-" + nivelProprio);

      function atualizarSugestoes() {
        const dl = document.getElementById(listId);
        if (!dl) return;
        const valoresAtuais = {};
        ancestrais.forEach((a) => { valoresAtuais[a] = form._campos[a] ? form._campos[a].value : ""; });
        const existentes = linhasCadastroMestre(nivelProprio)
          .filter((l) => ancestrais.every((a) => !valoresAtuais[a] || l[a] === valoresAtuais[a]))
          .map((l) => l[nivelProprio])
          .filter(Boolean);
        const todas = Array.from(new Set((poolBase || []).concat(existentes))).sort((a, b) => String(a).localeCompare(String(b), "pt-BR"));
        dl.innerHTML = "";
        todas.forEach((v) => {
          const opt = document.createElement("option");
          opt.value = v;
          dl.appendChild(opt);
        });
      }

      ancestrais.forEach((a) => {
        if (form._campos[a]) form._campos[a].addEventListener("change", atualizarSugestoes);
      });
      atualizarSugestoes();
    };
  }

  function regioesCorporais() {
    const m = window.BI.dados._meta || {};
    return [].concat(m.regioes_frente || [], m.regioes_tras || []);
  }

  // Seletor hierarquico de CID (Capitulo > Grupo > Categoria), restrito aos
  // capitulos que respondem pela quase totalidade do absenteismo ergonomico
  // - M (osteomuscular), S (lesoes/traumatismos), F (transtornos
  // mentais/stress) - pedido do Leo pra facilitar achar o codigo certo em
  // vez de rolar uma lista unica e desordenada. G (nervos/raizes/plexos)
  // entrou depois, como excecao: restrito ao bloco G50-G59 (mononeuropatias
  // do membro superior - tunel do carpo, nervo ulnar/radial etc.), que sao
  // as doencas neurologicas mais associadas a ergonomia/LER-DORT - pedido
  // do Leo em 24/09/2026 ("abra excecao para as doencas mais relacionadas a
  // Ergonomia e deixe-as disponiveis"). Cada "listaCID[i].Grupo" ja vem
  // pronto (ex.: "M50-M54 - Outras dorsopatias") direto da tabela de
  // referencia, entao a arvore e so um agrupamento em cima dela - nenhuma
  // duplicacao de dado.
  const CAPITULOS_CID = {
    M: "M - Doenças do sistema osteomuscular e do tecido conjuntivo",
    S: "S - Lesões, envenenamentos e outras consequências de causas externas",
    F: "F - Transtornos mentais e comportamentais",
    G: "G - Doenças do sistema nervoso",
  };
  const ORDEM_CAPITULOS_CID = ["M", "S", "F", "G"];

  function hierarquiaCID() {
    const arvore = {};
    (window.BI.dados.listaCID || []).forEach((l) => {
      const cap = l.Capitulo;
      if (!CAPITULOS_CID[cap]) return; // fora do escopo M/S/F/G
      arvore[cap] = arvore[cap] || {};
      const grupo = l.Grupo || "Outros";
      arvore[cap][grupo] = arvore[cap][grupo] || [];
      arvore[cap][grupo].push({ codigo: l["Cod CID"], cid: l["CID"], abrev: l["CID Abrev"] });
    });
    return arvore;
  }

  // Acha em qual Capitulo/Grupo um codigo ja salvo se encaixa (usado ao
  // editar um registro existente, pra pre-selecionar os 3 niveis certos).
  function localizarCID(codigo) {
    if (!codigo) return null;
    const linha = (window.BI.dados.listaCID || []).find((l) => l["Cod CID"] === codigo);
    // So retorna se o capitulo cair dentro de M/S/F/G (a arvore nova nao tem
    // ramo pra nenhum outro capitulo) - um codigo legado fora desse escopo
    // cai no fallback "Outro (codigo legado)" em vez de tentar (e falhar)
    // achar um grupo que nao existe na arvore.
    if (!linha || !CAPITULOS_CID[linha.Capitulo]) return null;
    return { capitulo: linha.Capitulo, grupo: linha.Grupo };
  }

  function ligarCalculoRiscoGlobal(form) {
    const Calc = window.BI.Calc;
    function recalcular() {
      const scores = {};
      Calc.DIMENSOES_RISCO.forEach((d) => { scores[d] = form._campos[d].value; });
      const nivel = Calc.calcularRiscoGlobal(scores);
      const el = form._campos["Risco Global"];
      el.textContent = Calc.rotuloNivel(nivel);
      el.dataset.valorReal = nivel;
      el.style.color = Calc.corStatus(nivel) || "";
      el.style.fontWeight = "700";
    }
    Calc.DIMENSOES_RISCO.forEach((d) => { form._campos[d].addEventListener("input", recalcular); });
    recalcular();
  }

  function ligarPlanoAcao(form, valoresIniciaisPlano) {
    const Calc = window.BI.Calc;
    // V 1.29: risco do posto = maior graduacao dos fatores do Inventario (ver Calc.riscoDosPostos).
    function atualizarRiscoDoPosto() {
      const v = (c) => (form._campos[c] ? form._campos[c].value : "");
      if (!v("Cliente") || !v("Setor")) return;
      const origem = Calc.origemDe(valoresIniciaisPlano || {});
      const achado = (window.BI.riscoPostos || Calc.riscoDosPostos(window.BI.dados.fatorRisco || [], window.BI.dados.avaliacaoErgonomica || []))
        .find((p) => p.Origem === origem && ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"].every((c) => (p[c] || "") === v(c)));
      if (achado && form._campos["Risco Global"]) form._campos["Risco Global"].value = achado["Risco Global"];
    }
    Calc.DIMENSOES.forEach((c) => form._campos[c].addEventListener("blur", atualizarRiscoDoPosto));
    atualizarRiscoDoPosto();

    function atualizarEstadoFatorPosAcao() {
      const temConclusao = !!form._campos["Dt Conclusao"].value;
      form._campos["Fator Risco pos Acao"].disabled = !temConclusao;
      if (!temConclusao) form._campos["Fator Risco pos Acao"].value = "";
    }
    form._campos["Dt Conclusao"].addEventListener("change", atualizarEstadoFatorPosAcao);
    atualizarEstadoFatorPosAcao();

    // E-mail do responsavel: se ja foi informado em outra acao do mesmo
    // responsavel, preenche sozinho (so quando o campo esta vazio).
    form._campos["Responsavel Acao"].addEventListener("change", () => {
      const campoEmail = form._campos["E-mail Responsavel"];
      if (!campoEmail || campoEmail.value) return;
      const nome = form._campos["Responsavel Acao"].value;
      const anterior = (window.BI.dados.planoAcao || []).find((a) => a["Responsavel Acao"] === nome && a["E-mail Responsavel"]);
      if (anterior) campoEmail.value = anterior["E-mail Responsavel"];
    });
    form._campos["Acao Recomendada"].addEventListener("change", () => {
      const cat = ACOES_CATEGORIA_MAP[form._campos["Acao Recomendada"].value];
      if (cat) form._campos["Categoria Acao"].value = cat;
    });
    ligarPlanoAcaoV12(form, valoresIniciaisPlano);
    travarCamposDaOrigem(form, valoresIniciaisPlano);
  }

  // V 1.29: a acao nasce na AEP (Inventario) ou no Psicossocial (AET quando existir); no Plano de
  // Acao so se completa responsavel, e-mail, prazo, situacao, conclusao e evidencia. Os dados da
  // propria acao ficam somente leitura aqui (mudam na origem).
  const CAMPOS_DA_ORIGEM = ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo", "Atividade", "Nr Acao", "Acao Recomendada", "Categoria Acao",
    "Gestao Acao", "Tipo Acao", "Complexidade", "Segmento Corporal", "Risco Atual Segmento", "Reduz Risco", "Risco Apos Acao", "Risco Global"];
  function travarCamposDaOrigem(form, ini) {
    ini = ini || {};
    if (!ini._id) return;
    const recebida = !!ini["Fator Risco Id"] || /psicoss|aet/i.test(String(ini.Origem || ""));
    if (!recebida) return;
    const origem = window.BI.Calc.origemDe(ini);
    CAMPOS_DA_ORIGEM.forEach((n) => {
      const el = form._campos[n];
      const caixa = el && el.closest ? el.closest(".campo-form") : null;
      if (!caixa) return;
      caixa.classList.add("campo-da-origem");
      el.tabIndex = -1;
      if ("readOnly" in el && el.tagName === "INPUT") el.readOnly = true;
    });
    const aviso = document.createElement("div");
    aviso.className = "aviso-origem-acao";
    aviso.textContent = `Ação recebida ${origem === "Psicossocial" ? "dos Riscos Psicossociais" : origem === "AET" ? "da AET" : "da AEP (Inventário de Riscos)"}. ` +
      "A descrição, o segmento e a redução do risco são definidos na origem; aqui você define responsável, e-mail, prazo, conclusão e evidência. " +
      "Com prazo, a ação passa a Em andamento; vencido, aparece como Atrasada; e o responsável recebe o e-mail automaticamente.";
    form.insertBefore(aviso, form.firstChild.nextSibling);
  }

  // V 1.2 - Plano de Acao: ligacao com o Inventario, "reduz o risco para",
  // situacao x data de conclusao, evidencia obrigatoria e excecao do
  // Administrador (justificativa + prazo). A regra de verdade esta no servidor
  // (api/src/shared/planoAcaoRegras.js); aqui so se orienta a pessoa antes.
  function ligarPlanoAcaoV12(form, ini) {
    ini = ini || {};
    const Calc = window.BI.Calc;
    const C = form._campos;
    const papel = (window.BI.DB.estado.identidade && window.BI.DB.estado.identidade.papel) || "";
    const ehAdmin = papel === "Administrador";
    const caixa = (nome) => {
      if (nome === "Evidencias") { const w = form.querySelector(".campo-arquivo"); return w ? w.closest(".campo-form") : null; }
      return C[nome] && C[nome].closest ? C[nome].closest(".campo-form") : null;
    };

    // V 1.33: campos antigos que nao fazem mais parte do Plano de Acao ficam escondidos (os valores gravados
    // continuam no registro): atividade (a AEP e por posto e cargo), auditoria, medida ADM, fator pos acao e
    // segmento (o segmento acometido e do fator, no Inventario).
    ["Atividade", "Auditoria Ergonomista", "Dt Auditoria", "Medida Controle ADM", "Fator Risco pos Acao", "Segmento Corporal"].forEach((n) => { const c = caixa(n); if (c) c.hidden = true; });

    // Fator vinculado: so leitura (quem liga e o Inventario).
    if (C["Fator Risco Nome"]) { C["Fator Risco Nome"].readOnly = true; C["Fator Risco Nome"].title = "Definido pelo Inventário de Riscos"; }
    if (!ini["Fator Risco Id"] && caixa("Fator Risco Nome")) caixa("Fator Risco Nome").hidden = true;

    // Tipo -> categoria (mantem a categoria antiga coerente).
    if (C["Tipo Acao"]) C["Tipo Acao"].addEventListener("change", () => {
      if (C["Tipo Acao"].value && window.BI.Acoes) C["Categoria Acao"].value = window.BI.Acoes.categoriaDoTipo(C["Tipo Acao"].value);
    });

    // V 1.33: o e-mail do responsavel so e liberado depois da previsao de conclusao (prazo);
    // tirar o prazo tira o e-mail (sem prazo nao ha aviso).
    if (C["E-mail Responsavel"] && C["Dt Programada"]) {
      const em = C["E-mail Responsavel"], dp = C["Dt Programada"];
      const travarEmail = () => {
        const sem = !dp.value;
        if (sem && em.value) em.value = "";
        em.disabled = sem || em.dataset.travadoOrigem === "1";
        em.placeholder = sem ? "Informe o prazo para liberar o e-mail" : "email@empresa.com.br";
        em.title = sem ? "O e-mail é liberado depois da previsão de conclusão (prazo)" : "Ao informar o e-mail, o responsável recebe o aviso automaticamente";
      };
      dp.addEventListener("change", travarEmail); dp.addEventListener("input", travarEmail); travarEmail();
    }

    // "Reduz o risco para" so oferece niveis abaixo do atual do segmento.
    function atualizarAlvo() {
      const alvo = C["Risco Apos Acao"]; if (!alvo) return;
      // V 1.32: niveis da matriz do fator (cliente); "Eliminado" sempre permitido
      const fv = ini["Fator Risco Id"] ? (window.BI.dados.fatorRisco || []).find((f) => f._id === ini["Fator Risco Id"]) : null;
      const mz = (fv && fv.Matriz) || Calc.matrizDoCliente(window.BI.dados.cliente, ini.Cliente || (C.Cliente && C.Cliente.value));
      const permitidos = (window.BI.Acoes ? window.BI.Acoes.niveisAbaixo(C["Risco Atual Segmento"].value, mz) : []).concat([window.BI.Acoes ? window.BI.Acoes.ELIMINADO : "Eliminado"]);
      const atual = alvo.value;
      Array.from(alvo.options).forEach((o) => { o.hidden = !!o.value && !permitidos.includes(o.value); o.disabled = o.hidden; });
      if (atual && !permitidos.includes(atual)) alvo.value = "";
    }
    if (C["Risco Atual Segmento"]) { C["Risco Atual Segmento"].addEventListener("change", atualizarAlvo); atualizarAlvo(); }

    // Situacao <-> data de conclusao.
    const st = C["Status Execucao"], dc = C["Dt Conclusao"];
    if (st && dc) {
      if (dc.value && st.value !== "Concluida") st.value = "Concluida";
      if (!st.value) st.value = "Nao iniciada";
      st.addEventListener("change", () => {
        if (st.value === "Concluida") { if (!dc.value) dc.value = BI.Datas.hojeISO(); } else if (dc.value) dc.value = "";
        dc.dispatchEvent(new Event("change"));
      });
      const aoMudarData = () => {
        if (dc.value) st.value = "Concluida";
        else if (st.value === "Concluida") st.value = "Em andamento";
        atualizarEvidencia();
      };
      dc.addEventListener("input", aoMudarData);
      dc.addEventListener("change", aoMudarData);
      // V 1.27: com prazo definido, a acao passa a "Em andamento" (sem prazo e nao concluida, volta a "Nao iniciada")
      const dp = C["Dt Programada"];
      if (dp) {
        const aoMudarPrazo = () => {
          if (dc.value || st.value === "Concluida") return;
          st.value = dp.value ? "Em andamento" : "Nao iniciada";
        };
        dp.addEventListener("change", aoMudarPrazo);
        if (dp.value && st.value === "Nao iniciada" && !dc.value) st.value = "Em andamento";
      }
    }

    // Bloco da excecao do Administrador.
    const concluida = () => !!(dc && dc.value);
    // V 2.77 (Alexandre): evidência DIGITADA (≥10 caracteres) também conta como evidência.
    const temEvidTexto = () => !!(C["Evidencia Descrita"] && String(C["Evidencia Descrita"].value || "").trim().length >= 10);
    const temEvidencia = () => (!!(C["Evidencias"] && Array.isArray(C["Evidencias"].value) && C["Evidencias"].value.length)) || temEvidTexto();
    const dispensaVigente = ini._dispensa && !ini._dispensa.regularizadaEm;
    const eraConcluida = !!(ini["Dt Conclusao"] || ini["Status Execucao"] === "Concluida");
    const tinhaEvidencia = (ini.Evidencias || []).length > 0;
    function atualizarEvidencia() {
      const mostrar = ehAdmin && concluida() && !temEvidencia();
      ["Justificativa Sem Evidencia", "Prazo Evidencia"].forEach((n) => { const c = caixa(n); if (c) c.hidden = !mostrar; });
      let aviso = form.querySelector(".aviso-evidencia");
      if (concluida() && !temEvidencia()) {
        if (!aviso) {
          aviso = document.createElement("div"); aviso.className = "aviso-evidencia";
          const cx = caixa("Evidencias"); if (cx) cx.appendChild(aviso);
        }
        if (aviso) {
          const legado = eraConcluida && !tinhaEvidencia && !dispensaVigente;
          aviso.textContent = dispensaVigente
            ? `Evidência pendente até ${BI.Datas.isoParaBR(ini._dispensa.prazo)} (concluída sem evidência por ${ini._dispensa.por}). Anexe a foto ou o PDF aqui.`
            : legado ? "Ação concluída antes da exigência de evidência. Você pode anexar a evidência quando tiver."
            : ehAdmin ? "Anexe a evidência (foto ou PDF) OU descreva a evidência no campo “Evidência descrita” (para ações administrativas sem foto). Como Administrador, você também pode concluir informando a justificativa e a data-limite abaixo."
            : "Anexe a evidência (foto ou PDF) OU descreva a evidência no campo “Evidência descrita” (para ações administrativas sem foto). Sem nenhuma das duas, a ação fica aguardando a aprovação de um Administrador.";
        }
      } else if (aviso) aviso.remove();
    }
    const lista = form.querySelector(".campo-arquivo-lista");
    if (lista && window.MutationObserver) new MutationObserver(atualizarEvidencia).observe(lista, { childList: true });
    // V 2.77 (Alexandre): ao digitar a evidência descrita, some o aviso de "sem evidência".
    if (C["Evidencia Descrita"]) C["Evidencia Descrita"].addEventListener("input", atualizarEvidencia);
    atualizarEvidencia();

    form._validarEvidencia = () => {
      if (!concluida() || temEvidencia()) return null;
      if (eraConcluida && !tinhaEvidencia) return null; // legado ou dispensa ja concedida: o servidor mantem
      // V 1.78 (Alexandre): o ergonomista (nao-admin) pode concluir sem evidencia -
      // a acao e salva como "Aguardando aprovacao" do Administrador (aoPrepararDados
      // marca "Aprovacao Pendente"). Nao bloqueia mais a conclusao.
      if (!ehAdmin) return null;
      if (String(C["Justificativa Sem Evidencia"].value || "").trim().length < 10) return "Para concluir sem evidência, informe a justificativa (mínimo de 10 caracteres).";
      if (!C["Prazo Evidencia"].value) return "Para concluir sem evidência, informe a data-limite para anexá-la.";
      return null;
    };
  }

  // Consulta automatica de CNPJ no Cadastro de Cliente (pedido do Leo
  // 02/10/2026: "eu digitei o CNPJ da empresa e ele nao fez a busca
  // automatica com a validacao e auto preenchimento das informacoes").
  // Ao sair do campo CNPJ (blur) com os 14 digitos, busca na BrasilAPI (via
  // api/src/functions/cnpj.js, que espelha o cadastro da Receita Federal) e
  // preenche Razao Social/CNAE/telefone/endereco sozinho - so em campos
  // ainda VAZIOS, nunca sobrescrevendo algo ja digitado (nem num cliente
  // existente sendo editado, nem se a pessoa mudar o CNPJ na mao depois).
  // Inscricao Estadual (registro ESTADUAL - a Receita Federal nao tem esse
  // dado) e Grau de Risco NR-4 (classificacao de Seg. do Trabalho por CNAE,
  // nao algo que a consulta devolve) continuam so preenchimento manual.
  function ligarConsultaCNPJ(form) {
    const campoCNPJ = form._campos["CNPJ"];
    if (!campoCNPJ) return;

    function preencherSeVazio(nomeCampo, valor) {
      const el = form._campos[nomeCampo];
      if (el && valor && !el.value) { el.value = valor; el.dispatchEvent(new Event("input")); }
    }

    // Grau de Risco (NR-4): a API so devolve uma APROXIMACAO (por Divisao do
    // CNAE, ver GRAU_RISCO_POR_DIVISAO em api/src/functions/cnpj.js - nao e
    // a tabela oficial do Quadro I, que e por Classe/Subclasse) - pedido do
    // Leo 02/10/2026, ciente do risco ("monta uma tabela e marca pra
    // conferencia"). Por isso, alem de preencher, marca visualmente o campo
    // (contorno laranja + title) ate alguem tocar nele confirmando/corrigindo.
    function preencherGrauRiscoAproximado(valor) {
      const el = form._campos["Grau Risco NR4"];
      if (!el || !valor || el.value) return false;
      el.value = valor;
      el.style.outline = "2px solid #c77700";
      el.title = "Preenchido automaticamente por aproximação (pela Divisão do CNAE) - confirme o grau correto antes de salvar.";
      el.addEventListener("change", () => { el.style.outline = ""; el.title = ""; }, { once: true });
      return true;
    }

    async function buscarCNPJ() {
      const numero = String(campoCNPJ.value || "").replace(/\D/g, "");
      if (numero.length !== 14) return;
      form._erroEl.hidden = true;
      campoCNPJ.disabled = true;
      const avisos = [];
      try {
        const resp = await fetch("/api/cnpj/" + numero, { credentials: "same-origin" });
        const corpo = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          form._erroEl.hidden = false;
          form._erroEl.textContent = (corpo && corpo.erro) || "Falha ao consultar o CNPJ.";
          return;
        }
        if (corpo.RazaoSocial) preencherSeVazio("Cliente", corpo.RazaoSocial);
        preencherSeVazio("CNAE", corpo.CNAE);
        preencherSeVazio("Telefone", corpo.Telefone);
        preencherSeVazio("CEP", corpo.CEP);
        preencherSeVazio("Logradouro", corpo.Logradouro);
        preencherSeVazio("Numero", corpo.Numero);
        preencherSeVazio("Complemento", corpo.Complemento);
        preencherSeVazio("Bairro", corpo.Bairro);
        preencherSeVazio("Cidade", corpo.Cidade);
        preencherSeVazio("Estado", corpo.Estado);
        if (preencherGrauRiscoAproximado(corpo.GrauRiscoNR4)) {
          avisos.push('Grau de Risco (NR-4) preenchido por aproximação, pela Divisão do CNAE – não é a classificação oficial do Quadro I (essa é por Classe/Subclasse). Confirme o grau correto antes de salvar.');
        }
        if (corpo.situacaoAtiva === false) {
          avisos.push(`Atenção: este CNPJ consta como "${corpo.SituacaoCadastral}" na Receita Federal (dados preenchidos mesmo assim - confira antes de salvar).`);
        }
        if (avisos.length) {
          form._erroEl.hidden = false;
          form._erroEl.textContent = avisos.join(" ");
        }
      } catch (e) {
        form._erroEl.hidden = false;
        form._erroEl.textContent = "Falha ao consultar o CNPJ: " + (e && e.message ? e.message : String(e));
      } finally {
        campoCNPJ.disabled = false;
      }
    }

    campoCNPJ.addEventListener("blur", buscarCNPJ);
  }

  function novoIdRegistro() {
    return (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  // V 1.2 - editor das acoes de um fator (ver js/acoes.js). Guarda o editor
  // em form._editorAcoes; o id do fator novo e gerado ANTES de salvar, para as
  // acoes ja nascerem ligadas a ele ("Fator Risco Id").
  function construirEditorAcoesDoFator(form, iniciais) {
    const lerCampo = (n) => (form._campos[n] && form._campos[n].value) || "";
    const idExistente = iniciais && iniciais._id;
    const editor = window.BI.Acoes.criarEditor({
      fatorId: idExistente || null,
      podeEditar: !window.BI.DB.estado.somenteLeitura,
      contexto: () => {
        const c = {};
        window.BI.Calc.DIMENSOES.forEach((d) => { c[d] = lerCampo(d); });
        return c;
      },
      nivelAtual: () => {
        const el = form._campos["Graduacao Risco"];
        return (el && el.dataset && el.dataset.valorReal) || "";
      },
      matriz: () => { const el = form._campos["Matriz"]; return (el && el.dataset && el.dataset.valorReal) || ""; },
      nomeFator: () => lerCampo("Fator"),
      legado: { eliminacao: iniciais && iniciais["Acao Eliminacao"], organizacional: iniciais && iniciais["Controles Administrativos"] },
      aoAbrirNoPlano: (acao) => {
        if (editor.temAlteracoes() && !window.confirm("Há alterações nas ações que ainda não foram salvas. Sair do Inventário sem salvar?")) return;
        ativarAba("registro");
        selecionarSubAbaCadastro("registro", "planoAcao");
        abrirFormEditar("planoAcao", acao._id);
      },
    });
    form._editorAcoes = editor;
    return editor.el;
  }

  // Liga o Inventario de Riscos (Fator de Risco) as duas fontes de opcoes
  // dinamicas que nao vem mais fixas na declaracao de camposFatorRisco():
  // 1) Fator depende do Grupo escolhido (checklist ISO TS-20646 - ver
  //    Calc.fatoresDoGrupo); 2) Criticidade/Probabilidade (e o calculo de
  //    Pontuacao/Graduacao) dependem da Matriz de Risco configurada para o
  //    Cliente escolhido (Cadastro de Cliente > "Matriz Risco" - ver
  //    Calc.matrizDoCliente/escalaDaMatriz/nivelDaMatriz/pontuacaoDaMatriz).
  // Mesmo padrao visual de ligarCalculoRiscoGlobal para campos "calculado"
  // (textContent = rotulo exibido, dataset.valorReal = valor gravado).
  function ligarCascataFatorRisco(form, valoresIniciais) {
    const Calc = window.BI.Calc;
    const iniciais = valoresIniciais || {};

    function nomeMatrizAtual() {
      const nomeCliente = form._campos["Cliente"] ? form._campos["Cliente"].value : "";
      return Calc.matrizDoCliente(window.BI.dados.cliente, nomeCliente);
    }

    function atualizarFator(valorDesejado) {
      const grupo = form._campos["Grupo"].value;
      repopularSelectCascata(form._campos["Fator"], Calc.fatoresDoGrupo(grupo), valorDesejado);
    }

    function recalcularPontuacao() {
      const nomeMatriz = nomeMatrizAtual();
      const criticidade = form._campos["Criticidade"].value;
      const probabilidade = form._campos["Probabilidade"].value;
      const elPontuacao = form._campos["Pontuacao Risco"];
      const elGraduacao = form._campos["Graduacao Risco"];
      const temAmbos = !!(criticidade && probabilidade);
      const pontuacao = temAmbos ? Calc.pontuacaoDaMatriz(nomeMatriz, probabilidade, criticidade) : null;
      const nivel = temAmbos ? Calc.nivelDaMatriz(nomeMatriz, probabilidade, criticidade) : "";
      elPontuacao.textContent = pontuacao != null ? String(pontuacao) : "-";
      elPontuacao.dataset.valorReal = pontuacao != null ? pontuacao : "";
      elGraduacao.textContent = nivel || "-";
      elGraduacao.dataset.valorReal = nivel || "";
      { const hxN = nivel ? Calc.corRiscoHex(nivel, nomeMatriz) : ""; elGraduacao.style.color = hxN ? "#" + hxN : (nivel ? (Calc.corStatus(nivel) || "") : ""); }
      elGraduacao.style.fontWeight = "700";
      if (form._editorAcoes) form._editorAcoes.atualizarNivel(); // V 1.2: acoes acompanham o nivel do fator
    }

    function atualizarMatriz(valorDesejadoCriticidade, valorDesejadoProbabilidade) {
      const nomeMatriz = nomeMatrizAtual();
      const escala = Calc.escalaDaMatriz(nomeMatriz);
      const rotuloEsc = (v) => Calc.rotuloEscala(nomeMatriz, v);
      repopularSelectCascata(form._campos["Criticidade"], escala, valorDesejadoCriticidade, (v) => Calc.rotuloEscala(nomeMatriz, v, "severidade"));
      repopularSelectCascata(form._campos["Probabilidade"], escala, valorDesejadoProbabilidade, rotuloEsc);
      const elMatriz = form._campos["Matriz"];
      elMatriz.textContent = nomeMatriz;
      elMatriz.dataset.valorReal = nomeMatriz;
      recalcularPontuacao();
    }

    // Estado inicial (novo registro ou edicao) - usa os valores gravados
    // (iniciais), nunca form._campos[...].value, porque os selects "Fator"/
    // "Criticidade"/"Probabilidade" comecam com opcoes vazias (a lista real
    // so existe depois de saber o Grupo/a Matriz) e perderiam o valor
    // gravado se a gente tentasse ler o value antes de repopular as opcoes.
    atualizarFator(iniciais["Fator"] || "");
    atualizarMatriz(iniciais["Criticidade"] || "", iniciais["Probabilidade"] || "");

    form._campos["Grupo"].addEventListener("change", () => atualizarFator());
    form._campos["Cliente"].addEventListener("change", () => atualizarMatriz());
    form._campos["Criticidade"].addEventListener("change", recalcularPontuacao);
    form._campos["Probabilidade"].addEventListener("change", recalcularPontuacao);
  }

  // ------------------------------------------------------------------
  // Checklist de Inventario de Riscos (pedido do Leo 28/09/2026: "criou a
  // avaliacao, vai registrar o inventario de risco daquela avaliacao. Abre
  // uma tela com caixas de selecao... nao queria uma copia do outro
  // sistema, queria que voce se baseasse na estrutura do sistema, na
  // logica, e fizesse um novo"). Substitui, so pra este fluxo (a partir de
  // uma linha ja existente de Avaliacao Ergonomica), o caminho antigo de
  // abrir "Novo Registro" em Inventario de Riscos e escolher Grupo/Fator um
  // a um: aqui os 41 fatores da ISO TS-20646 (Calc.GRUPOS_FATOR_RISCO/
  // fatoresDoGrupo - mesma fonte unica do cadastro antigo) aparecem todos
  // de uma vez, agrupados, cada um com uma caixa de selecao. O cadastro
  // antigo (tela "Inventário de Riscos (AEP)") continua existindo do lado -
  // util pra buscar/editar/excluir um fator especifico depois.
  // ------------------------------------------------------------------
  let elChecklistPainel = null;
  let elOverlayChecklist = null;

  function obterPainelChecklist() {
    if (elChecklistPainel) return elChecklistPainel;

    const overlay = document.createElement("div");
    overlay.className = "overlay-drilldown overlay-checklist";
    overlay.id = "overlay-checklist";
    overlay.hidden = true;
    document.body.appendChild(overlay);
    elOverlayChecklist = overlay;

    const painel = document.createElement("aside");
    painel.className = "drilldown-painel checklist-painel";
    painel.id = "checklist-painel";
    painel.setAttribute("aria-hidden", "true");

    const cab = document.createElement("div");
    cab.className = "drilldown-cabecalho";
    const titulos = document.createElement("div");
    titulos.className = "drilldown-titulos";
    const titulo = document.createElement("div");
    titulo.className = "titulo";
    titulo.id = "checklist-titulo";
    const sub = document.createElement("div");
    sub.className = "sub";
    sub.id = "checklist-sub";
    titulos.appendChild(titulo);
    titulos.appendChild(sub);
    const btnFechar = document.createElement("button");
    btnFechar.type = "button";
    btnFechar.className = "drilldown-fechar";
    btnFechar.setAttribute("aria-label", "Fechar checklist de inventário de riscos");
    btnFechar.textContent = "×";
    btnFechar.addEventListener("click", fecharPainelChecklist);
    cab.appendChild(titulos);
    cab.appendChild(btnFechar);

    const corpo = document.createElement("div");
    corpo.className = "drilldown-corpo checklist-corpo";
    corpo.id = "checklist-corpo";

    const erro = document.createElement("div");
    erro.className = "form-cadastro-erro checklist-erro";
    erro.hidden = true;
    erro.id = "checklist-erro";

    const rodape = document.createElement("div");
    rodape.className = "checklist-rodape";
    const btnCancelar = document.createElement("button");
    btnCancelar.type = "button"; btnCancelar.className = "btn-cad-secundario"; btnCancelar.textContent = "Cancelar";
    btnCancelar.addEventListener("click", fecharPainelChecklist);
    const btnSalvar = document.createElement("button");
    btnSalvar.type = "button"; btnSalvar.className = "btn-cad-primario"; btnSalvar.textContent = "Salvar Inventário de Riscos";
    // V 1.38: "Salvar e continuar" - grava sem fechar a edicao do inventario
    const btnSalvarCont = document.createElement("button");
    btnSalvarCont.type = "button"; btnSalvarCont.className = "btn-cad-secundario"; btnSalvarCont.textContent = "Salvar e continuar editando";
    rodape.appendChild(btnCancelar);
    rodape.appendChild(btnSalvarCont);
    rodape.appendChild(btnSalvar);
    painel.rodapeBotaoSalvar = btnSalvar;
    painel.rodapeBotaoSalvarCont = btnSalvarCont;

    painel.appendChild(cab);
    painel.appendChild(corpo);
    painel.appendChild(erro);
    painel.appendChild(rodape);
    document.body.appendChild(painel);

    elChecklistPainel = painel;
    return painel;
  }

  function fecharPainelChecklist() {
    if (window.BI.Tempo) window.BI.Tempo.descartar("aep:inv");
    if (elChecklistPainel) { elChecklistPainel.classList.remove("aberto"); elChecklistPainel.setAttribute("aria-hidden", "true"); }
    if (elOverlayChecklist) elOverlayChecklist.hidden = true;
  }

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && elChecklistPainel && elChecklistPainel.classList.contains("aberto")) fecharPainelChecklist();
  });
  document.addEventListener("click", (ev) => {
    if (!elChecklistPainel || !elChecklistPainel.classList.contains("aberto")) return;
    // Exclui o proprio botao que ABRE o painel (linha da tabela de Avaliacao
    // Ergonomica) - senao o clique que abre o painel borbulha ate aqui no
    // MESMO evento (o listener do botao ja rodou e marcou ".aberto" antes de
    // este listener no document ser alcancado) e fecha o painel na hora,
    // igual ao workaround ja existente pro drill-down com canvas/clique-que-abre.
    if (ev.target.closest(".checklist-painel") || ev.target.closest(".btn-acao-linha-checklist")) return;
    fecharPainelChecklist();
  });

  // Acha o registro de fatorRisco ja cadastrado (se algum) para esta
  // combinacao exata de posto (chave completa da Avaliacao) + Grupo/Fator.
  // V 1.28: a AEP e por posto e cargo (sem atividade) - um fator pertence a AEP do mesmo Cliente/Unidade/Setor/Posto/Cargo.
  function mesmoPostoAEP(f, av) {
    return f.Cliente === av.Cliente && f.Unidade === av.Unidade && f.Setor === av.Setor &&
      f.Cargo === av.Cargo && f["Posto Trabalho"] === av["Posto Trabalho"];
  }
  function fatorRiscoExistente(linhaAval, grupo, fator) {
    return (window.BI.dados.fatorRisco || []).find((f) => mesmoPostoAEP(f, linhaAval) && f.Grupo === grupo && f.Fator === fator);
  }
  // V 1.28: registra na AEP que ela foi atualizada (o servidor grava quem e quando - _editadoEm/_editadoPor
  // - e o historico); a data da ultima atualizacao e a que sai no laudo.
  // ------------------------------------------------------------------
  // V 1.31 - Reavaliacao do risco ao concluir uma acao (AEP e AET). Abre uma janela com o fator, o risco
  // atual e a expectativa da acao; o ergonomista informa a nova probabilidade e severidade (a graduacao vem
  // da matriz do cliente) ou marca "risco eliminado". Devolve { data, probabilidade, severidade, graduacao,
  // pontuacao, eliminado } ou null (cancelou).
  // ------------------------------------------------------------------
  function abrirReavaliacaoRisco(acao, fator, data) {
    const Calc = window.BI.Calc;
    const nomeMatriz = fator.Matriz || Calc.matrizDoCliente(window.BI.dados.cliente, fator.Cliente);
    const escala = Calc.escalaDaMatriz(nomeMatriz);
    return new Promise((resolver) => {
      const fundo = document.createElement("div"); fundo.className = "reav-fundo";
      const caixa = document.createElement("div"); caixa.className = "reav-caixa"; caixa.setAttribute("role", "dialog"); caixa.setAttribute("aria-label", "Reavaliação do risco");
      const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
      caixa.appendChild(h("div", "reav-titulo", "Reavaliação do risco"));
      const alvo = acao["Risco Apos Acao"] === window.BI.Acoes.ELIMINADO ? "eliminar o risco" : acao["Risco Apos Acao"] ? "reduzir o risco para " + Calc.rotuloNivel(acao["Risco Apos Acao"]) : "reduzir o risco";
      caixa.appendChild(h("p", "reav-texto", `A ação ${acao["Nr Acao"] != null ? "A-" + String(acao["Nr Acao"]).padStart(2, "0") + " " : ""}“${acao["Acao Recomendada"] || ""}” foi proposta para ${alvo}. Ao concluí-la, informe como ficou o risco do fator no posto.`));
      const info = h("div", "reav-info");
      [["Fator", fator.Fator], ["Posto", `${fator.Setor || ""} › ${fator["Posto Trabalho"] || ""}${fator.Cargo ? " (" + fator.Cargo + ")" : ""}`], ["Segmento acometido", fator["Segmento Corporal"] || "-"],
        ["Risco atual", `${fator["Graduacao Risco"] || "-"} (probabilidade ${Calc.rotuloEscala(nomeMatriz, fator.Probabilidade) || "-"} × severidade ${Calc.rotuloEscala(nomeMatriz, fator.Criticidade, "severidade") || "-"})`]]
        .forEach(([r, v]) => { const l = h("div", "reav-linha"); l.appendChild(h("span", "reav-rot", r)); l.appendChild(h("span", null, v || "-")); info.appendChild(l); });
      caixa.appendChild(info);
      const grade = h("div", "reav-grade");
      const sel = (rot, eixo) => { const d = h("label", "reav-campo"); d.appendChild(h("span", null, rot)); const s = document.createElement("select"); const o0 = document.createElement("option"); o0.value = ""; o0.textContent = "-"; s.appendChild(o0); escala.forEach((v) => { const o = document.createElement("option"); o.value = v; o.textContent = Calc.rotuloEscala(nomeMatriz, v, eixo); s.appendChild(o); }); d.appendChild(s); grade.appendChild(d); return s; };
      const sP = sel("Nova probabilidade"); const sS = sel("Nova severidade", "severidade");
      const dN = h("div", "reav-campo"); dN.appendChild(h("span", null, "Novo risco do fator")); const badge = h("span", "reav-badge", "-"); dN.appendChild(badge); grade.appendChild(dN);
      caixa.appendChild(grade);
      const lElim = h("label", "reav-elim"); const cElim = document.createElement("input"); cElim.type = "checkbox"; lElim.appendChild(cElim); lElim.appendChild(h("span", null, "Risco eliminado (o fator deixou de existir no posto)")); caixa.appendChild(lElim);
      const erro = h("div", "reav-erro"); erro.hidden = true; caixa.appendChild(erro);
      const pintar = () => {
        sP.disabled = sS.disabled = cElim.checked;
        const n = cElim.checked ? "" : (sP.value && sS.value ? Calc.nivelDaMatriz(nomeMatriz, sP.value, sS.value) : "");
        const hx = n ? Calc.corRiscoHex(n, nomeMatriz) : null;
        badge.textContent = cElim.checked ? "Eliminado" : (n || "-");
        badge.style.background = hx ? "#" + hx : ""; badge.style.color = hx ? "#" + Calc.textoSobreHex(hx) : "";
      };
      [sP, sS, cElim].forEach((x) => x.addEventListener("change", pintar));
      const barra = h("div", "reav-barra");
      const bC = h("button", "btn-cad-secundario", "Cancelar"); bC.type = "button";
      const bOk = h("button", "btn-cad-primario", "Confirmar e concluir a ação"); bOk.type = "button";
      barra.appendChild(bC); barra.appendChild(bOk); caixa.appendChild(barra);
      const fechar = (r) => { fundo.remove(); resolver(r); };
      bC.addEventListener("click", () => fechar(null));
      bOk.addEventListener("click", () => {
        if (!cElim.checked && (!sP.value || !sS.value)) { erro.hidden = false; erro.textContent = "Informe a nova probabilidade e a nova severidade, ou marque “Risco eliminado”."; return; }
        fechar(cElim.checked ? { data, eliminado: true } : { data, eliminado: false, probabilidade: sP.value, severidade: sS.value, graduacao: Calc.nivelDaMatriz(nomeMatriz, sP.value, sS.value), pontuacao: Calc.pontuacaoDaMatriz(nomeMatriz, sP.value, sS.value), matriz: nomeMatriz });
      });
      fundo.appendChild(caixa); document.body.appendChild(fundo);
      pintar(); sP.focus();
    });
  }
  // Grava a reavaliacao no fator (historico do risco) e registra a atualizacao da AEP do posto.
  async function aplicarReavaliacaoRisco(acao, r, foto) {
    const fator = (window.BI.dados.fatorRisco || []).find((f) => f._id === acao["Fator Risco Id"]);
    if (!fator || !r) return;
    const nr = acao["Nr Acao"] != null ? "A-" + String(acao["Nr Acao"]).padStart(2, "0") : "ação";
    const dados = semInternos(fator);
    const anterior = fator["Risco Eliminado"] === "Sim" ? "Eliminado" : fator["Graduacao Risco"];
    if (!dados["Graduacao Inicial"]) dados["Graduacao Inicial"] = window.BI.Calc.graduacaoInicial(fator) || anterior;
    const evento = { data: r.data, de: anterior, para: r.eliminado ? "Eliminado" : r.graduacao, probabilidade: r.eliminado ? null : r.probabilidade, severidade: r.eliminado ? null : r.severidade, motivo: `Ação ${nr} concluída`, acaoId: acao._id || null, nrAcao: acao["Nr Acao"] != null ? acao["Nr Acao"] : null };
    dados["Historico Risco"] = (fator["Historico Risco"] || []).concat([evento]);
    if (r.eliminado) { dados["Risco Eliminado"] = "Sim"; dados["Eliminado Em"] = r.data; }
    else { Object.assign(dados, { Probabilidade: r.probabilidade, Criticidade: r.severidade, "Graduacao Risco": r.graduacao, "Pontuacao Risco": r.pontuacao, "Risco Eliminado": null, "Eliminado Em": null }); }
    // V 1.78 (Alexandre): a nova foto do fator (anexada na conclusao da acao) vira a foto
    // da situacao apos a acao no Inventario - atualiza a analise automaticamente.
    if (foto && foto.chave) {
      try {
        const dtBR = window.BI.Datas.isoParaBR(r.data || window.BI.Datas.hojeISO());
        const legenda = `Situação após a ação ${nr} (${dtBR})`;
        let nova = { chave: foto.chave, nomeArquivo: foto.nomeArquivo || foto.chave, legenda, aposAcao: true };
        if (window.BI.DB.enviarArquivo && window.BI.DB.urlArquivo) {
          const r0 = await fetch(window.BI.DB.urlArquivo(foto.chave), { credentials: "same-origin" });
          if (r0.ok) { const b = await r0.blob(); const env = await window.BI.DB.enviarArquivo("fatorRisco", fator.EmpresaId, new File([b], foto.nomeArquivo || "apos-acao.jpg", { type: b.type || "image/jpeg" })); nova = { chave: env.chave, nomeArquivo: env.nomeArquivo || foto.nomeArquivo, legenda, aposAcao: true }; }
        }
        dados["Foto Fator"] = [nova].concat([].concat(fator["Foto Fator"] || []).map((f) => Object.assign({}, f, f.antes ? {} : { antes: true, legenda: f.legenda ? "Antes: " + f.legenda : "Antes da ação" })));
      } catch (e) { console.error("foto do fator (reavaliacao)", e); }
    }
    await window.BI.DB.salvar("fatorRisco", fator._id, dados);
    const aval = (window.BI.dados.avaliacaoErgonomica || []).find((a) => ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"].every((c) => (a[c] || "") === (fator[c] || "")));
    if (aval) await registrarAtualizacaoAEP(aval, `Risco reavaliado após a ação ${nr} (${fator.Fator}: ${r.eliminado ? "risco eliminado" : r.graduacao})`);
  }

  // V 1.31: marca as acoes com a revisao do laudo em que apareceram (so as que ainda nao tem revisao).
  async function carimbarRevisaoAcoes(ids, revisao) {
    const set = new Set(ids || []);
    for (const a of (window.BI.dados.planoAcao || [])) {
      if (!set.has(a._id) || (a["Revisao Laudo"] != null && a["Revisao Laudo"] !== "")) continue;
      try { await window.BI.DB.salvar("planoAcao", a._id, Object.assign(semInternos(a), { "Revisao Laudo": revisao })); } catch (e) { console.error("revisao da acao", e); }
    }
  }
  window.BI.carimbarRevisaoAcoes = carimbarRevisaoAcoes;

  // V 2.50 (Alexandre): cria as AÇÕES no Plano de Ação a partir dos fatores recém-importados pelo
  // Inventário de Riscos (gancho def.aposGravar do importador). "Acao Eliminacao" vira ação de
  // ENGENHARIA e "Controles Administrativos" vira ação ORGANIZACIONAL — mesma regra do import de laudo
  // AEP. Não duplica (pula fator que já tem ação) e não cria ação de fator sem texto de ação.
  async function gerarAcoesDoInventario(salvos) {
    const VAZIO = /^(-+|n[aã]o( h[aá])?\.?|nenhum[ao]?\.?|n\/a|sim|n[aã]o)$/i;
    let n = 0;
    for (const s of (salvos || [])) {
      const f = (s && s.dados) || {}; const fatorId = s && s.id;
      if (!fatorId) continue;
      if ((window.BI.dados.planoAcao || []).some((a) => a["Fator Risco Id"] === fatorId)) continue;
      const textos = [["Engenharia", f["Acao Eliminacao"]], ["Organizacional", f["Controles Administrativos"]]]
        .filter(([, t]) => t && !VAZIO.test(String(t).trim()));
      if (!textos.length) continue;
      const base = { Cliente: f.Cliente, Unidade: f.Unidade || "", Setor: f.Setor || "", "Posto Trabalho": f["Posto Trabalho"] || "", Cargo: f.Cargo || "" };
      const origem = String(f.Origem || "").toUpperCase() === "AET" ? "AET" : "AEP";
      for (const [tipo, txt] of textos) {
        const nrs = (window.BI.dados.planoAcao || []).filter((a) => a.Cliente === f.Cliente).map((a) => Number(a["Nr Acao"]) || 0);
        try {
          await window.BI.DB.salvar("planoAcao", null, Object.assign({}, base, {
            Origem: origem, "Nr Acao": (nrs.length ? Math.max.apply(null, nrs) : 0) + 1,
            "Fator Risco Id": fatorId, "Fator Risco Nome": f.Fator || "", "Status Execucao": "Nao iniciada",
            "Tipo Acao": tipo, "Acao Recomendada": String(txt).trim(),
            "Categoria Acao": window.BI.Acoes && window.BI.Acoes.categoriaDoTipo ? window.BI.Acoes.categoriaDoTipo(tipo) : null,
            "Gestao Acao": "ElevaLife", "Segmento Corporal": f["Segmento Corporal"] || null,
            "Risco Atual Segmento": f["Graduacao Risco"] || null, "Reduz Risco": "Nao", "Importado Laudo Anterior": true,
          }, true));
          n++;
        } catch (e) { console.error("criar ação do inventário", e); }
      }
    }
    return n;
  }

  // V 2.51 (Alexandre): quando o inventário importado é de AET (coluna Origem = AET), cria UMA
  // avaliação de AET por posto (Cliente+Unidade+Setor+Posto+Cargo) — assim a análise aparece na
  // aba AET, no gráfico de avaliações e na dashboard, sem passar pela AEP. Campos que a planilha
  // não traz (Data da Análise, Ergonomista) ficam para a ergonomista completar; a Data da Análise
  // usa a Dt Identificação da planilha ou, na falta, a data de importação (para já entrar no gráfico).
  async function gerarAETsDoInventario(salvos) {
    const chaves = ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"];
    const nk = (o) => chaves.map((k) => String((o && o[k]) || "").trim().toLowerCase()).join("¦");
    const hoje = new Date().toISOString().slice(0, 10);
    const vistos = new Set();
    let n = 0;
    for (const s of (salvos || [])) {
      const f = (s && s.dados) || {};
      if (String(f.Origem || "").toUpperCase() !== "AET") continue;
      const chave = nk(f);
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      if ((window.BI.dados.aet || []).some((a) => nk(a) === chave)) continue;
      try {
        await window.BI.DB.salvar("aet", null, {
          Cliente: f.Cliente, Unidade: f.Unidade || "", Setor: f.Setor || "",
          "Posto Trabalho": f["Posto Trabalho"] || "", Cargo: f.Cargo || "",
          Atividade: f.Atividade || f["Circunstancia Geradora"] || "",
          "Data Analise": f["Dt Identificacao"] || f["Data Analise"] || hoje,
          "Ergonomista Responsavel": f["Ergonomista Responsavel"] || f.Ergonomista || "",
          "Metodologia AET": f["Metodologia AET"] || "AET (laudo externo)",
          Observacoes: f.Consequencia ? ("Segmento de maior sobrecarga: " + (f["Segmento Corporal"] || "-") + ". Queixa: " + f.Consequencia) : "",
        }, true);
        n++;
      } catch (e) { console.error("criar AET do inventário", e); }
    }
    return n;
  }

  async function registrarAtualizacaoAEP(linhaAval, resumo) {
    if (!linhaAval || !linhaAval._id || !window.BI.DB.estado.disponivel) return;
    const atual = (window.BI.dados.avaliacaoErgonomica || []).find((a) => a._id === linhaAval._id) || linhaAval;
    const dados = {};
    Object.keys(atual).forEach((k) => { if (k[0] !== "_" && k !== "id") dados[k] = atual[k]; });
    dados["Ultima Atualizacao"] = resumo || "Avaliação atualizada";
    dados["Ultima Atualizacao Em"] = new Date().toISOString();
    try { await window.BI.DB.salvar("avaliacaoErgonomica", linhaAval._id, dados); } catch (e) { console.error("AEP: falha ao registrar a atualização", e); }
  }

  function abrirInventarioChecklist(linhaAval) {
    const Calc = window.BI.Calc;
    const painel = obterPainelChecklist();
    // V 1.91 (Alexandre): o UsuarioCliente pode ABRIR o Inventário de Riscos da AEP, mas
    // somente para VER (read-only) — antes ficava totalmente bloqueado e ele não via os
    // riscos. Todo o checklist respeita `podeEditar` (campos/botões desabilitados).
    const podeEditar = window.BI.DB.estado.disponivel && !ehUsuarioCliente();
    // V 1.40: contabilidade de tempo (aba Coordenacao) - sessao do Inventario (AEP).
    if (podeEditar && window.BI.Tempo) window.BI.Tempo.iniciar("aep:inv", { Categoria: "AEP", Tipo: "avaliacaoErgonomica", Acao: "editar", RefId: linhaAval._id || "", Cliente: linhaAval.Cliente, Unidade: linhaAval.Unidade, Setor: linhaAval.Setor, "Posto Trabalho": linhaAval["Posto Trabalho"], Cargo: linhaAval.Cargo });

    document.getElementById("checklist-titulo").textContent = "Inventário de Riscos - " + (linhaAval["Posto Trabalho"] || "");
    document.getElementById("checklist-sub").textContent =
      [nrAvaliacaoTexto(linhaAval) !== "—" ? nrAvaliacaoTexto(linhaAval) : "", linhaAval.Cliente, linhaAval.Unidade, linhaAval.Setor, linhaAval.Cargo].filter(Boolean).join(" › ");

    const corpo = document.getElementById("checklist-corpo");
    corpo.innerHTML = "";
    const erroEl = document.getElementById("checklist-erro");
    erroEl.hidden = true;
    erroEl.textContent = "";

    const nomeMatriz = Calc.matrizDoCliente(window.BI.dados.cliente, linhaAval.Cliente);
    const escala = Calc.escalaDaMatriz(nomeMatriz);

    const aviso = document.createElement("div");
    aviso.className = "checklist-aviso-matriz";
    aviso.textContent = "Matriz de Risco em uso: " + nomeMatriz + " (definida no Cadastro de Cliente).";
    corpo.appendChild(aviso);

    // Uma "linha" por fator (41 no total) - guarda tudo que o Salvar precisa
    // pra decidir se cria/atualiza/marca "Nao" cada uma.
    const linhasChecklist = [];

    // V 1.28: cada fator pode ser "repetido" (ex.: outro segmento corporal) - cada repeticao e um
    // registro proprio do Inventario, com fonte, consequencia, medidas, classificacao e acoes.
    // Todos os campos sao obrigatorios para salvar.
    const fatoresPorChave = (grupo, fator) => (window.BI.dados.fatorRisco || []).filter((f) => mesmoPostoAEP(f, linhaAval) && f.Grupo === grupo && f.Fator === fator);

    Calc.GRUPOS_FATOR_RISCO.forEach((grupo) => {
      // V 1.41: grupo recolhível - primeiro os grupos, clique abre só os fatores daquele grupo.
      const tituloGrupo = document.createElement("button");
      tituloGrupo.type = "button";
      tituloGrupo.className = "checklist-grupo-titulo checklist-grupo-toggle";
      const setaGrupo = document.createElement("span");
      setaGrupo.className = "checklist-grupo-seta";
      setaGrupo.textContent = "▸";
      const rotGrupo = document.createElement("span");
      rotGrupo.className = "checklist-grupo-rot";
      rotGrupo.textContent = grupo;
      const contGrupo = document.createElement("span");
      contGrupo.className = "checklist-grupo-contador";
      tituloGrupo.appendChild(setaGrupo);
      tituloGrupo.appendChild(rotGrupo);
      tituloGrupo.appendChild(contGrupo);
      corpo.appendChild(tituloGrupo);
      const grupoCorpo = document.createElement("div");
      grupoCorpo.className = "checklist-grupo-corpo";
      corpo.appendChild(grupoCorpo);
      let grupoMarcados = 0;
      const atualizarContadorGrupo = () => { contGrupo.textContent = grupoMarcados ? grupoMarcados + " marcado(s)" : ""; };

      Calc.fatoresDoGrupo(grupo).forEach((fator) => {
        const existentes = fatoresPorChave(grupo, fator);
        const existentesSim = existentes.filter((r) => r["Existe Fator Risco"] === "Sim");
        const marcadoInicialmente = existentesSim.length > 0;

        const linha = document.createElement("div");
        linha.className = "checklist-fator-linha";

        const cabecalhoLinha = document.createElement("label");
        cabecalhoLinha.className = "checklist-fator-cabecalho";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = marcadoInicialmente;
        checkbox.disabled = !podeEditar;
        const textoFator = document.createElement("span");
        textoFator.textContent = fator;
        const contador = document.createElement("span");
        contador.className = "checklist-contador";
        cabecalhoLinha.appendChild(checkbox);
        cabecalhoLinha.appendChild(textoFator);
        cabecalhoLinha.appendChild(contador);
        linha.appendChild(cabecalhoLinha);

        const detalhes = document.createElement("div");
        detalhes.className = "checklist-fator-detalhes checklist-fator-instancias";
        detalhes.hidden = !marcadoInicialmente;
        const listaInst = document.createElement("div");
        detalhes.appendChild(listaInst);
        const btnRepetir = document.createElement("button");
        btnRepetir.type = "button";
        btnRepetir.className = "btn-cad-secundario checklist-repetir";
        btnRepetir.textContent = "+ Repetir este fator (outro segmento)";
        btnRepetir.disabled = !podeEditar;
        detalhes.appendChild(btnRepetir);
        linha.appendChild(detalhes);
        grupoCorpo.appendChild(linha);
        if (marcadoInicialmente) grupoMarcados++;

        const instancias = [];
        const ativasInst = () => instancias.filter((x) => !x.removida);
        function atualizarContador() {
          const n = checkbox.checked ? ativasInst().length : 0;
          contador.textContent = n ? ` · ${n} cadastrado${n > 1 ? "s" : ""}` : "";
          instancias.forEach((x) => {
            if (x.removida) return;
            const i = ativasInst().indexOf(x);
            x.titulo.textContent = ativasInst().length > 1 ? `Cadastro ${i + 1} de ${ativasInst().length}` : "";
            x.titulo.hidden = ativasInst().length <= 1;
            x.btnRemover.hidden = ativasInst().length <= 1 || !podeEditar;
          });
        }

        function campoDetalhe(rotulo, dentro) {
          const div = document.createElement("div");
          div.className = "campo-form";
          const lbl = document.createElement("label");
          lbl.textContent = rotulo;
          div.appendChild(lbl);
          dentro.appendChild(div);
          return div;
        }
        function titulinho(texto, dentro) {
          const t = document.createElement("div");
          t.className = "checklist-sub-titulo";
          t.textContent = texto;
          dentro.appendChild(t);
        }

        function criarInstancia(reg) {
          reg = reg || {};
          const inst = { registro: reg._id ? reg : null, removida: false, idFator: reg._id || novoIdRegistro(), editor: null };
          const caixa = document.createElement("div");
          caixa.className = "checklist-instancia";
          inst.caixa = caixa;
          const cab = document.createElement("div");
          cab.className = "checklist-instancia-cab";
          inst.titulo = document.createElement("div");
          inst.titulo.className = "checklist-instancia-titulo";
          inst.btnRemover = document.createElement("button");
          inst.btnRemover.type = "button";
          inst.btnRemover.className = "btn-cad-secundario";
          inst.btnRemover.textContent = "Remover este cadastro";
          inst.btnRemover.addEventListener("click", () => {
            if (inst.registro && !window.confirm("Remover este cadastro do fator? Ao salvar, ele deixa de constar no inventário (as ações já lançadas no Plano de Ação continuam lá).")) return;
            inst.removida = true; caixa.hidden = true; atualizarContador();
          });
          cab.appendChild(inst.titulo);
          cab.appendChild(inst.btnRemover);
          caixa.appendChild(cab);

          titulinho("Descrição do risco", caixa);
          const area = (rotulo, chave, dica) => {
            const div = campoDetalhe(rotulo + " *", caixa);
            div.className += " campo-form-largo";
            const ta = document.createElement("textarea");
            ta.rows = 2; ta.value = reg[chave] || ""; if (dica) ta.placeholder = dica;
            if (!podeEditar) ta.disabled = true;
            div.appendChild(ta);
            return { div, el: ta };
          };
          const tFonte = area("Fonte geradora", "Circunstancia Geradora", "O que gera este risco no posto");
          const tConseq = area("Consequência", "Consequencia", "Escolha na lista acima ou descreva");
          // lista padrao de consequencias do fator: cada escolha entra no texto (pode escolher mais de uma)
          const padrao = Calc.consequenciasDoFator ? Calc.consequenciasDoFator(fator) : [];
          if (padrao.length) {
            const sel = document.createElement("select");
            sel.className = "checklist-conseq-padrao";
            const o0 = document.createElement("option"); o0.value = ""; o0.textContent = "Escolher consequência da lista padrão…"; sel.appendChild(o0);
            padrao.forEach((t) => { const o = document.createElement("option"); o.value = t; o.textContent = t; sel.appendChild(o); });
            sel.disabled = !podeEditar;
            sel.addEventListener("change", () => {
              const v = sel.value; sel.value = ""; if (!v) return;
              const atual = tConseq.el.value.trim();
              if (atual.split(/;\s*/).includes(v)) return;
              tConseq.el.value = atual ? atual + "; " + v : v;
            });
            tConseq.div.insertBefore(sel, tConseq.el);
          }
          const tMedida = area("Medidas de controle existentes", "Medida Controle Existente", "O que já é feito hoje (se não houver, escreva \"Não há\")");
          // V 1.31: segmento acometido e do risco. V 1.84 (Alexandre): agora aceita VÁRIOS segmentos -
          // ao salvar, cada segmento escolhido vira um registro de fator próprio (1 segmento por registro).
          { const sv = reg["Segmento Corporal"] || (window.BI.Acoes.acoesDoFator(reg._id).map((a) => a["Segmento Corporal"]).filter(Boolean)[0]) || ""; inst.selSegmentos = window.BI.Acoes.criarSeletorSegmentos(sv ? [sv] : []); }
          if (!podeEditar) inst.selSegmentos.setDisabled(true);
          campoDetalhe("Segmento(s) acometido(s) * — escolha um ou mais", caixa).appendChild(inst.selSegmentos);
          // V 1.38: as ferramentas ergonomicas ficam so na AET (sairam da AEP)
          titulinho("Classificação atual", caixa);
          const selecaoEscala = (valorAtual, eixo) => {
            const sel = document.createElement("select");
            sel.appendChild(document.createElement("option"));
            escala.forEach((v) => { const o = document.createElement("option"); o.value = v; o.textContent = Calc.rotuloEscala(nomeMatriz, v, eixo); sel.appendChild(o); });
            sel.value = valorAtual || ""; if (!podeEditar) sel.disabled = true;
            return sel;
          };
          inst.selCriticidade = selecaoEscala(reg.Criticidade, "severidade");
          inst.selProbabilidade = selecaoEscala(reg.Probabilidade);
          campoDetalhe("Severidade *", caixa).appendChild(inst.selCriticidade);
          campoDetalhe("Probabilidade *", caixa).appendChild(inst.selProbabilidade);
          const divGrad = campoDetalhe("Graduação (calculada)", caixa);
          const badge = document.createElement("span"); badge.className = "checklist-badge-graduacao"; divGrad.appendChild(badge);
          inst.nivel = () => (inst.selCriticidade.value && inst.selProbabilidade.value ? Calc.nivelDaMatriz(nomeMatriz, inst.selProbabilidade.value, inst.selCriticidade.value) : "");
          const pintar = () => { const n = inst.nivel(); const hx = n ? Calc.corRiscoHex(n, nomeMatriz) : null; badge.textContent = n || "-"; badge.style.background = hx ? "#" + hx : ""; badge.style.color = hx ? "#" + Calc.textoSobreHex(hx) : ""; badge.classList.toggle("com-cor", !!hx); if (inst.editor) inst.editor.atualizarNivel(); };
          inst.selCriticidade.addEventListener("change", pintar);
          inst.selProbabilidade.addEventListener("change", pintar);

          titulinho("Ações para reduzir o risco", caixa);
          const slot = document.createElement("div"); slot.className = "campo-form-largo"; caixa.appendChild(slot);
          inst.editor = window.BI.Acoes.criarEditor({
            fatorId: inst.registro ? inst.registro._id : null,
            podeEditar,
            contexto: () => ({ Cliente: linhaAval.Cliente, Unidade: linhaAval.Unidade, Setor: linhaAval.Setor, Cargo: linhaAval.Cargo, "Posto Trabalho": linhaAval["Posto Trabalho"] }),
            nivelAtual: inst.nivel,
            matriz: () => nomeMatriz,
            nomeFator: () => fator,
            segmento: () => (inst.selSegmentos.valores()[0] || ""),
            legado: { eliminacao: reg["Acao Eliminacao"], organizacional: reg["Controles Administrativos"] },
          });
          slot.appendChild(inst.editor.el);
          pintar();
          inst.campos = { "Circunstancia Geradora": tFonte.el, Consequencia: tConseq.el, "Medida Controle Existente": tMedida.el };
          listaInst.appendChild(caixa);
          instancias.push(inst);
          atualizarContador();
          return inst;
        }

        existentesSim.forEach((r) => criarInstancia(r));
        checkbox.addEventListener("change", () => {
          detalhes.hidden = !checkbox.checked;
          if (checkbox.checked && !ativasInst().length) criarInstancia(null);
          atualizarContador();
          grupoMarcados += checkbox.checked ? 1 : -1; if (grupoMarcados < 0) grupoMarcados = 0;
          atualizarContadorGrupo();
        });
        btnRepetir.addEventListener("click", () => { const x = criarInstancia(null); atualizarContador(); if (x.caixa.scrollIntoView) x.caixa.scrollIntoView({ block: "center", behavior: "smooth" }); });

        linhasChecklist.push({ grupo, fator, linha, checkbox, existentes, existentesSim, instancias, ativasInst });
      });
      // Grupo começa recolhido; se já tem fator marcado, abre para o usuário ver.
      atualizarContadorGrupo();
      const abrirInicial = grupoMarcados > 0;
      grupoCorpo.hidden = !abrirInicial;
      tituloGrupo.classList.toggle("aberto", abrirInicial);
      setaGrupo.textContent = abrirInicial ? "▾" : "▸";
      tituloGrupo.addEventListener("click", () => {
        const abrir = grupoCorpo.hidden;
        grupoCorpo.hidden = !abrir;
        tituloGrupo.classList.toggle("aberto", abrir);
        setaGrupo.textContent = abrir ? "▾" : "▸";
      });
    });

    const btnSalvar = painel.rodapeBotaoSalvar;
    btnSalvar.disabled = !podeEditar;
    let continuar = false;
    if (painel.rodapeBotaoSalvarCont) { painel.rodapeBotaoSalvarCont.disabled = !podeEditar; painel.rodapeBotaoSalvarCont.onclick = () => { continuar = true; btnSalvar.onclick().finally(() => { continuar = false; }); }; }
    btnSalvar.onclick = async () => {
      erroEl.hidden = true;
      linhasChecklist.forEach((l) => l.linha.classList.remove("checklist-fator-com-erro"));
      const mostrarErroFator = (l, msg, alvo) => {
        erroEl.hidden = false;
        erroEl.textContent = `Fator "${l.fator}": ${msg}`;
        l.linha.classList.add("checklist-fator-com-erro");
        const el = alvo || l.linha;
        if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "center", behavior: "smooth" });
      };

      // Valida ANTES de salvar qualquer coisa: nenhum campo do fator marcado pode ficar em branco.
      for (const l of linhasChecklist) {
        if (!l.checkbox.checked) continue;
        for (const x of l.ativasInst()) {
          const nomes = { "Circunstancia Geradora": "a fonte geradora", Consequencia: "a consequência", "Medida Controle Existente": "as medidas de controle existentes" };
          const vazio = Object.keys(x.campos).find((k) => !String(x.campos[k].value || "").trim());
          if (vazio) { mostrarErroFator(l, `preencha ${nomes[vazio]}.`, x.caixa); x.campos[vazio].focus(); return; }
          if (!x.selSegmentos.valores().length) { mostrarErroFator(l, "informe pelo menos um segmento acometido.", x.caixa); return; }
          if (!x.selCriticidade.value || !x.selProbabilidade.value) { mostrarErroFator(l, "preencha Severidade e Probabilidade.", x.caixa); return; }
          const erroAcao = x.editor.validar();
          if (erroAcao) { mostrarErroFator(l, erroAcao, x.caixa); return; }
        }
      }

      // O que gravar: cada repeticao marcada (nova ou alterada) e os registros "Sim" que sairam.
      const tarefas = [];
      linhasChecklist.forEach((l) => {
        const marcado = l.checkbox.checked;
        const ativos = marcado ? l.ativasInst() : [];
        ativos.forEach((x) => {
          const r = x.registro;
          const segsAgora = x.selSegmentos.valores();
          const mudou = !r || r["Existe Fator Risco"] !== "Sim" || r.Criticidade !== x.selCriticidade.value || r.Probabilidade !== x.selProbabilidade.value || (r["Segmento Corporal"] || "") !== (segsAgora[0] || "") || segsAgora.length > 1 ||
            Object.keys(x.campos).some((k) => (r[k] || "") !== (x.campos[k].value || "")) || x.editor.temAlteracoes();
          if (mudou) tarefas.push({ l, x, marcar: true });
        });
        // Registros que estavam "Sim" e nao estao mais ativos: passam a "Nao" (mantem o historico).
        l.existentesSim.forEach((r) => {
          if (!ativos.some((x) => x.registro && x.registro._id === r._id)) tarefas.push({ l, registroSair: r });
        });
      });
      if (!tarefas.length) { if (continuar) { erroEl.hidden = false; erroEl.textContent = "Nada a salvar."; return; } fecharPainelChecklist(); return; }

      btnSalvar.disabled = true;
      const textoOriginal = btnSalvar.textContent;
      let alterados = 0;
      try {
        for (let i = 0; i < tarefas.length; i++) {
          const t = tarefas[i];
          btnSalvar.textContent = `Salvando (${i + 1}/${tarefas.length})...`;
          if (t.registroSair) {
            const dados = Object.assign({}, t.registroSair, { "Existe Fator Risco": "Nao", Criticidade: null, Probabilidade: null, "Pontuacao Risco": null, "Graduacao Risco": null, Matriz: null });
            delete dados._id;
            await window.BI.DB.salvar("fatorRisco", t.registroSair._id, dados);
            alterados++;
            continue;
          }
          const { l, x } = t;
          let nivel = Calc.nivelDaMatriz(nomeMatriz, x.selProbabilidade.value, x.selCriticidade.value);
          let pontuacao = Calc.pontuacaoDaMatriz(nomeMatriz, x.selProbabilidade.value, x.selCriticidade.value);
          // V 2.95 (Alexandre): a ergonomista REALMENTE mexeu na severidade/probabilidade? E a matriz
          // do cliente mudou? (Relato da Vivian: o histórico mostrava "Reavaliação no inventário de
          // riscos" sem ela ter feito nada — porque ao salvar o inventário o sistema recalculava a
          // graduação e, em fatores IMPORTADOS de laudo antigo, o valor importado não batia com o que
          // a matriz calcula, então "corrigia" sozinho e registrava uma reavaliação falsa.)
          const probCritMudou = !!x.registro && (String(x.registro.Criticidade || "") !== String(x.selCriticidade.value || "") || String(x.registro.Probabilidade || "") !== String(x.selProbabilidade.value || ""));
          const matrizMudou = !!x.registro && !!x.registro.Matriz && !!nomeMatriz && String(x.registro.Matriz) !== String(nomeMatriz);
          const reabriuEliminado = !!x.registro && x.registro["Risco Eliminado"] === "Sim";
          // Nem prob/crit nem matriz mudaram → PRESERVA a graduação que já estava (não recalcula por
          // cima nem inventa histórico). Só recalcula quando a ergonomista muda prob/crit ou a matriz muda.
          if (x.registro && x.registro["Graduacao Risco"] && !probCritMudou && !matrizMudou) {
            nivel = x.registro["Graduacao Risco"];
            if (x.registro["Pontuacao Risco"] != null) pontuacao = x.registro["Pontuacao Risco"];
          }
          const dados = Object.assign({
            SLA: null, Observacao: null, "Valido Ate": null, Status: STATUS_FATOR_RISCO_POOL[0],
          }, x.registro || {}, {
            Cliente: linhaAval.Cliente, Unidade: linhaAval.Unidade, Setor: linhaAval.Setor,
            Cargo: linhaAval.Cargo, Cargos: window.BI.Calc.cargosDe(linhaAval), "Posto Trabalho": linhaAval["Posto Trabalho"], Atividade: null,
            Grupo: l.grupo, Fator: l.fator,
            "Existe Fator Risco": "Sim",
            Criticidade: x.selCriticidade.value, Probabilidade: x.selProbabilidade.value,
            "Pontuacao Risco": pontuacao, "Graduacao Risco": nivel || null, Matriz: nomeMatriz,
          });
          Object.keys(x.campos).forEach((k) => { dados[k] = String(x.campos[k].value || "").trim(); });
          // V 1.31 / V 2.95: histórico do risco — só registra quando houve mudança REAL feita pela
          // ergonomista (prob/crit ou matriz) OU reabertura de um risco eliminado, e a graduação de fato mudou.
          const graduMudou = !!x.registro && x.registro["Graduacao Risco"] && x.registro["Graduacao Risco"] !== dados["Graduacao Risco"];
          if (x.registro && x.registro["Graduacao Risco"] && (probCritMudou || matrizMudou || reabriuEliminado) && (graduMudou || reabriuEliminado)) {
            dados["Historico Risco"] = (x.registro["Historico Risco"] || []).concat([{ data: BI.Datas.hojeISO(), de: reabriuEliminado ? "Eliminado" : x.registro["Graduacao Risco"], para: dados["Graduacao Risco"], probabilidade: dados.Probabilidade, severidade: dados.Criticidade, motivo: (matrizMudou && !probCritMudou) ? "Matriz de risco do cliente alterada para " + dados.Matriz : "Reavaliação no inventário de riscos" }]);
            dados["Risco Eliminado"] = null; dados["Eliminado Em"] = null;
          }
          if (!dados["Graduacao Inicial"]) dados["Graduacao Inicial"] = (x.registro && x.registro["Graduacao Risco"]) || dados["Graduacao Risco"];
          if (x.editor.total() > 0) dados["Propor Acao"] = "Sim";
          if (!dados["Dt Identificacao"]) dados["Dt Identificacao"] = BI.Datas.hojeISO();
          delete dados._id;
          // V 1.84 (Alexandre): um registro de fator por segmento escolhido. O 1º segmento fica no
          // registro principal (mantém histórico e ações); os demais viram novos registros (1 segmento cada).
          const segsSalvar = x.selSegmentos.valores(); const segList = segsSalvar.length ? segsSalvar : [null];
          for (let si = 0; si < segList.length; si++) {
            if (si === 0) {
              const d0 = Object.assign({}, dados, { "Segmento Corporal": segList[0] || null });
              if (x.registro) await window.BI.DB.salvar("fatorRisco", x.registro._id, d0);
              else await window.BI.DB.salvar("fatorRisco", x.idFator, d0, true); // id escolhido aqui: as acoes nascem ligadas a ele
              if (x.editor.temAlteracoes()) await x.editor.salvar(x.idFator);
            } else {
              // segmento adicional: registro novo e independente (sem herdar histórico/ações do principal)
              const dN = Object.assign({}, dados, { "Segmento Corporal": segList[si] || null });
              delete dN["Historico Risco"]; delete dN["Risco Eliminado"]; delete dN["Eliminado Em"];
              dN["Graduacao Inicial"] = dN["Graduacao Risco"]; dN["Propor Acao"] = null;
              await window.BI.DB.salvar("fatorRisco", novoIdRegistro(), dN, true);
            }
          }
          alterados++;
        }
        // V 1.28: a AEP registra a atualizacao (data e ergonomista entram no historico e no laudo)
        await registrarAtualizacaoAEP(linhaAval, `Inventário de riscos atualizado (${alterados} ${alterados === 1 ? "fator" : "fatores"})`);
        if (window.BI.Tempo) window.BI.Tempo.salvar("aep:inv", { RefId: linhaAval._id || "", RefNome: [linhaAval.Setor, linhaAval["Posto Trabalho"], linhaAval.Cargo].filter(Boolean).join(" › "), Cliente: linhaAval.Cliente, Unidade: linhaAval.Unidade, Setor: linhaAval.Setor, "Posto Trabalho": linhaAval["Posto Trabalho"], Cargo: linhaAval.Cargo, EmpresaId: linhaAval.EmpresaId || "" });
        if (continuar) { // reabre com o que foi gravado, na mesma posicao
          const corpoEl = document.getElementById("checklist-corpo"); const topo = corpoEl ? corpoEl.scrollTop : 0;
          const atual = (window.BI.dados.avaliacaoErgonomica || []).find((a) => a._id === linhaAval._id) || linhaAval;
          abrirInventarioChecklist(atual);
          setTimeout(() => { const c2 = document.getElementById("checklist-corpo"); if (c2) c2.scrollTop = topo; if (window.BI.avisar) window.BI.avisar("Inventário salvo. Continue editando."); }, 50);
          return;
        }
        fecharPainelChecklist();
      } catch (e) {
        erroEl.hidden = false;
        erroEl.textContent = "Erro ao salvar o inventário de riscos: " + (e && e.message ? e.message : String(e));
      } finally {
        btnSalvar.disabled = !podeEditar;
        btnSalvar.textContent = textoOriginal;
      }
    };

    painel.classList.add("aberto");
    painel.setAttribute("aria-hidden", "false");
    if (elOverlayChecklist) elOverlayChecklist.hidden = false;
    corpo.scrollTop = 0;
  }

  // V 1.10 - importacao do Inventario de Riscos exportado do sistema anterior
  // (relatorio com Empresa, Unidade, Setor, Cargo, Posto, Grupo, Fator, Criticidade,
  // Probabilidade, Pontuacao, Graduacao, acoes...). Matriz usada para ler a escala:
  // a do Cliente, se ja existir; senao a que sera atribuida ao Cliente novo.
  const MATRIZ_LEGADO_PADRAO = "Matriz 4x4";
  const SINONIMOS_ESCALA_LEGADO = {
    leve: "Baixa", baixo: "Baixa", baixa: "Baixa", "muito baixo": "Muito Baixa", "muito baixa": "Muito Baixa",
    medio: "Media", media: "Media", alto: "Alta", alta: "Alta", "muito alto": "Muito Alta", "muito alta": "Muito Alta",
  };
  function clienteJaCadastrado(nome) {
    return (window.BI.dados.cliente || []).some((c) => c.Cliente === nome);
  }
  function matrizParaImportacao(nomeCliente) {
    const Calc = window.BI.Calc;
    return clienteJaCadastrado(nomeCliente) ? Calc.matrizDoCliente(window.BI.dados.cliente, nomeCliente) : MATRIZ_LEGADO_PADRAO;
  }
  function validarLinhaInventarioLegado(v) {
    const Calc = window.BI.Calc;
    const nome = matrizParaImportacao(v.Cliente);
    const novo = { Matriz: nome };
    const avisos = [];
    const marcas = [];
    const pontSigeCalc = Calc.pontuacaoDaMatriz(nome, v.Probabilidade, v.Criticidade);
    const nivelSige = Calc.nivelDaMatriz(nome, v.Probabilidade, v.Criticidade);
    // Regra combinada com o Leo: o que veio do legado e gravado exatamente como veio;
    // o SIGE so calcula se a planilha nao trouxer pontuacao/graduacao.
    if (v["Pontuacao Risco"] == null && pontSigeCalc != null) novo["Pontuacao Risco"] = pontSigeCalc;
    if (!v["Graduacao Risco"] && nivelSige) novo["Graduacao Risco"] = nivelSige;
    if (v["Graduacao Risco"] && nivelSige && window.BI.Importador.norm(v["Graduacao Risco"]) !== window.BI.Importador.norm(nivelSige)) {
      marcas.push("gradDiverge");
      avisos.push(`Graduação do legado “${v["Graduacao Risco"]}” difere da matriz do SIGE (“${nivelSige}”): mantida a do legado`);
    }
    if (clienteJaCadastrado(v.Cliente) && nome !== MATRIZ_LEGADO_PADRAO) {
      marcas.push("matrizDiverge");
      avisos.push(`O cliente usa a ${nome}, o legado usava a ${MATRIZ_LEGADO_PADRAO}: escala convertida por equivalência`);
    }
    const hoje = window.BI.Datas.hojeISO().split("-").reverse().join("/");
    novo.Observacao = [v.Observacao, `Importado do sistema anterior em ${hoje}.`].filter(Boolean).join("\n");
    if (v["Propor Acao"] == null && (v["Acao Eliminacao"] || v["Controles Administrativos"])) novo["Propor Acao"] = "Sim";
    return { valores: novo, avisos, marcas };
  }

  // V 1.52 (Alexandre): marca uma linha da importação (Absenteísmo/Restritos) como
  // pendente quando faltam campos essenciais. A linha é importada assim mesmo (com o
  // que tem), aparece nas Notificações para o ergonomista corrigir e só é
  // contabilizada no gráfico depois de corrigida. `camposRotulos` = { campo: rótulo }.
  function pendenciaImportacao(valores, camposRotulos) {
    const faltando = [];
    Object.keys(camposRotulos).forEach((k) => {
      const v = valores[k];
      if (v == null || v === "" || (Array.isArray(v) && !v.length)) faltando.push(camposRotulos[k]);
    });
    return faltando.length ? { valores: { "Pendencia Importacao": "Faltando: " + faltando.join(", ") } } : {};
  }

  // grupo "mestre" = aba Cadastro (setup: estrutura organizacional valida);
  // grupo "registro" = aba Registro (input operacional do dia a dia).
  const CADASTROS_CONFIG = {
    cliente: {
      grupo: "mestre", icone: "🏢", tituloMenu: "Cliente",
      titulo: "Cadastro de Cliente (Empresa)",
      colunasTabela: ["Cliente"],
      colunasData: [], camposData: [],
      campos: camposCadastroCliente(),
      aoConstruir: ligarConsultaCNPJ,
    },
    unidade: {
      grupo: "mestre", icone: "🏭", tituloMenu: "Unidade",
      titulo: "Cadastro de Unidade",
      colunasTabela: ["Cliente", "Unidade"],
      colunasData: [], camposData: [],
      campos: camposCadastroUnidade(),
      // V 1.63: a Unidade agora tem CNPJ e dados cadastrais; a consulta automática de CNPJ
      // (BrasilAPI) que preenchia o cliente passou para cá.
      // V 1.90 (Alexandre): repassar os valoresIniciais ao comCascata — sem isso, ao EDITAR
      // uma unidade o Cliente/Unidade era repopulado vazio (apagava os dados salvos na tela).
      aoConstruir: (form, valoresIniciais) => { comCascata(null)(form, valoresIniciais); try { ligarConsultaCNPJ(form); } catch (e) { /* */ } },
    },
    setor: {
      grupo: "mestre", icone: "🗂️", tituloMenu: "Setor / GHE",
      titulo: "Cadastro de Setor / GHE",
      colunasTabela: ["Cliente", "Unidade", "Setor", "Tipo Setor"],
      colunasData: [], camposData: [],
      campos: camposCadastroSetor(),
      aoConstruir: comCascata(ligarSugestoesNivelProprio("Setor", "setor", SETORES_POOL)),
    },
    // V 1.27: colaboradores (questionario HSE-IT dos Riscos Psicossociais).
    colaborador: {
      grupo: "mestre", icone: "👥", tituloMenu: "Colaboradores",
      titulo: "Cadastro de Colaboradores",
      colunasTabela: ["Cliente", "Unidade", "Setor", "Matricula", "Nome"],
      colunasData: [], camposData: [],
      campos: camposCadastroColaborador(),
      aoConstruir: comCascata(null),
      importacao: {
        chaveNatural: ["Cliente", "Matricula"],
        arquivo: "colaboradores",
        nomePlanilha: "Colaboradores",
        colunasPrevia: ["Cliente", "Unidade", "Setor", "Matricula", "Nome"],
        opcionais: ["Cargo Colaborador"],
        apelidos: { Matricula: ["matricula", "matrícula", "registro", "re", "chapa"], Nome: ["nome", "colaborador", "funcionario", "funcionário", "nome completo"], Setor: ["setor", "ghe", "setor/ghe", "setor / ghe"] },
        exemplo: { Matricula: "000123", Nome: "Maria da Silva", "Cargo Colaborador": "Auxiliar administrativo" },
        maxLinhas: 12000,
        descricao: "Importe a lista de colaboradores com unidade, setor/GHE, matrícula e nome. A matrícula é a chave: a mesma matrícula na mesma empresa é atualizada, nunca duplicada. É ela que o colaborador digita para responder o questionário HSE-IT.",
      },
    },
    // V 1.28: no menu, Cargo vem antes de Posto de Trabalho (a hierarquia dos dados continua Setor › Posto › Cargo).
    cargo: {
      grupo: "mestre", icone: "💼", tituloMenu: "Cargo",
      titulo: "Cadastro de Cargo",
      colunasTabela: ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"],
      colunasData: [], camposData: [],
      campos: camposCadastroCargo(),
      aoConstruir: comCascata(ligarSugestoesNivelProprio("Cargo", "cargo", [])),
    },
    posto: {
      grupo: "mestre", icone: "📍", tituloMenu: "Posto de Trabalho",
      titulo: "Cadastro de Posto de Trabalho",
      colunasTabela: ["Cliente", "Unidade", "Setor", "Posto Trabalho"],
      colunasData: [], camposData: [],
      campos: camposCadastroPosto(),
      aoConstruir: comCascata(ligarSugestoesNivelProprio("Posto Trabalho", "posto", [])),
    },
    atividade: {
      grupo: "mestre", icone: "🏷️", tituloMenu: "Atividade",
      titulo: "Cadastro de Atividade",
      colunasTabela: ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo", "Atividade"],
      colunasData: [], camposData: [],
      campos: camposCadastroAtividade(),
      aoConstruir: comCascata(ligarSugestoesNivelProprio("Atividade", "atividade", [])),
    },
    mapaRisco: {
      // V 1.29: o Mapa de Risco manual (12 notas) saiu do menu - o risco do posto passa a ser a
      // maior graduacao dos fatores do Inventario (ver Calc.riscoDosPostos). Os registros antigos ficam.
      grupo: "legado", icone: "⚠️", tituloMenu: "Mapa de Risco",
      titulo: "Mapa de Risco",
      colunasTabela: ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo", "Dt Avaliacao", "Risco Global"],
      colunasData: ["Dt Avaliacao"],
      camposData: ["Dt Avaliacao"],
      campos: camposChave().concat(
        [{ campo: "Dt Avaliacao", rotulo: "Data da avaliação", tipo: "data", obrigatorio: true, padraoHoje: true }],
        window.BI.Calc ? window.BI.Calc.DIMENSOES_RISCO.map((d) => ({ campo: d, rotulo: d, tipo: "numero", obrigatorio: true, min: 1, max: 4 })) : [],
        [{ campo: "Risco Global", rotulo: "Risco Global (calculado)", tipo: "calculado" }]
      ),
      aoConstruir: comCascata(ligarCalculoRiscoGlobal),
    },
    planoAcao: {
      grupo: "registro", icone: "🛠️", tituloMenu: "Plano de Ação",
      titulo: "Plano de Ação",
      // V 1.29: Plano de Acao unico - recebe as acoes da AEP (Inventario) e do Psicossocial
      // (AET quando o modulo existir). Aqui so se completa responsavel, e-mail, prazo,
      // conclusao e evidencia; o status e o e-mail ao responsavel sao automaticos.
      colunasTabela: ["Origem", "Revisao Laudo", "Nr Acao", "Cliente", "Unidade", "Setor", "Posto Trabalho", "Fator Risco Nome", "Acao Recomendada", "Responsavel Acao", "Dt Programada", "Dt Conclusao"],
      rotulosColunas: { "Revisao Laudo": "Revisão do laudo", "Nr Acao": "Nº", "Setor": "Setor / GHE", "Fator Risco Nome": "Fator", "Acao Recomendada": "Ação", "Responsavel Acao": "Responsável", "Dt Programada": "Prazo", "Dt Conclusao": "Conclusão" },
      // V 1.31: a acao fica no plano como historico, marcada com a revisao do laudo em que apareceu.
      colunasVirtuais: { Origem: (l) => window.BI.Calc.origemDe(l), "Revisao Laudo": (l) => (l["Revisao Laudo"] != null && l["Revisao Laudo"] !== "" ? "Rev. " + l["Revisao Laudo"] : "A emitir") },
      semNovo: true,
      colunasData: ["Dt Programada", "Dt Conclusao"],
      camposData: ["Dt Programada", "Dt Conclusao"],
      campos: camposChaveAtividadeOpcional().concat([
        { campo: "Nr Acao", rotulo: "Nr Acao", tipo: "numero", obrigatorio: true, min: 1 },
        { campo: "Acao Recomendada", rotulo: "Acao Recomendada", tipo: "texto", obrigatorio: true, sugestoesLista: Object.keys(ACOES_CATEGORIA_MAP) },
        { campo: "Categoria Acao", rotulo: "Categoria Acao", tipo: "select", obrigatorio: true, opcoes: CATEGORIAS_ACAO_POOL },
        { campo: "Gestao Acao", rotulo: "Gestao Acao", tipo: "select", obrigatorio: true, opcoes: GESTAO_ACAO_POOL },
        { campo: "Responsavel Acao", rotulo: "Responsavel Acao", tipo: "texto", obrigatorio: true, sugestoesDe: "Responsavel Acao" },
        { campo: "E-mail Responsavel", rotulo: "E-mail do Responsável", tipo: "texto", inputType: "email" },
        { campo: "Dt Programada", rotulo: "Dt Programada", tipo: "data", obrigatorio: true },
        { campo: "Dt Conclusao", rotulo: "Dt Conclusao", tipo: "data" },
        { campo: "Auditoria Ergonomista", rotulo: "Auditoria Ergonomista", tipo: "select", opcoes: SIM_NAO },
        { campo: "Dt Auditoria", rotulo: "Dt Auditoria", tipo: "data" },
        { campo: "Medida Controle ADM", rotulo: "Medida Controle ADM", tipo: "select", opcoes: SIM_NAO },
        { campo: "Risco Global", rotulo: "Risco Global (do posto)", tipo: "select", opcoes: window.BI.Calc ? window.BI.Calc.NIVEIS_RISCO : [] },
        { campo: "Fator Risco pos Acao", rotulo: "Fator Risco pos Acao", tipo: "select", opcoes: window.BI.Calc ? window.BI.Calc.NIVEIS_RISCO : [] },
        // V 1.2 - ligacao com o Inventario de Riscos, execucao e evidencias.
        { campo: "Fator Risco Nome", rotulo: "Fator de risco vinculado (Inventário)", tipo: "texto" },
        { campo: "Tipo Acao", rotulo: "Tipo da ação", tipo: "select", opcoes: () => (window.BI.Acoes ? window.BI.Acoes.tipos().map((t) => ({ valor: t.codigo, label: t.rotulo })) : []) },
        { campo: "Complexidade", rotulo: "Complexidade de execução", tipo: "select", opcoes: () => (window.BI.Acoes ? window.BI.Acoes.COMPLEXIDADES : []) },
        { campo: "Segmento Corporal", rotulo: "Segmento corporal atingido", tipo: "select", opcoes: () => (window.BI.Acoes ? window.BI.Acoes.segmentosDisponiveis() : []) },
        { campo: "Risco Atual Segmento", rotulo: "Risco atual do fator", tipo: "select", opcoes: window.BI.Calc ? window.BI.Calc.TODOS_NIVEIS : [] },
        // V 1.31: marcacao do ergonomista - a acao vai reduzir ou eliminar o risco (reavaliacao ao concluir)
        { campo: "Reduz Risco", rotulo: "Vai reduzir ou eliminar o risco?", tipo: "select", opcoes: [{ valor: "Sim", label: "Sim" }, { valor: "Nao", label: "Não (organizacional / de controle)" }] },
        { campo: "Risco Apos Acao", rotulo: "Reduz o risco para", tipo: "select", opcoes: (window.BI.Calc ? window.BI.Calc.TODOS_NIVEIS : []).concat(["Eliminado"]) },
        { campo: "Status Execucao", rotulo: "Situação da execução", tipo: "select", opcoes: STATUS_EXECUCAO_POOL },
        {
          campo: "Evidencias", rotulo: "Evidências da conclusão (foto ou PDF, até 15MB cada)", tipo: "arquivo", multiplo: true,
          colecaoArquivo: "planoAcao", aceitaTipos: "image/jpeg,image/png,application/pdf", anonimizarRostos: true,
          tamanhoMaximoBytes: 15 * 1024 * 1024,
        },
        // V 2.77 (Alexandre - solicitação 7): evidência DIGITADA. Ações administrativas (ex.:
        // manutenção de funções) não têm evidência física — o ergonomista descreve aqui o que foi
        // feito e isso já vale como evidência para concluir (sem precisar de foto/PDF nem aprovação).
        { campo: "Evidencia Descrita", rotulo: "Evidência descrita (o que foi feito — para ações administrativas sem foto)", tipo: "textarea" },
        { campo: "Justificativa Sem Evidencia", rotulo: "Justificativa para concluir sem evidência (só Administrador)", tipo: "textarea" },
        { campo: "Prazo Evidencia", rotulo: "Data-limite para anexar a evidência", tipo: "data" },
      ]),
      aoConstruir: comCascata(ligarPlanoAcao),
      aoValidar: (form) => (form._validarEvidencia ? form._validarEvidencia() : null),
      // V 1.31: ao concluir uma acao da AEP/AET que reduz ou elimina o risco, o ergonomista reavalia o fator
      // (nova probabilidade e severidade, ou risco eliminado) - a evolucao fica no historico do risco.
      aoConfirmarAntes: async (form, dados) => {
        form._reavaliacao = null; form._fotoEliminacao = null; form._fotoReav = null;
        const ini = estadoCadastro.planoAcao.valoresForm || {};
        const concluiAgora = !!(dados["Dt Conclusao"] || dados["Status Execucao"] === "Concluida") && !(ini["Dt Conclusao"] || ini["Status Execucao"] === "Concluida");
        const acharFoto = () => (Array.isArray(dados.Evidencias) ? dados.Evidencias : []).find((e) => /^image\//.test(e.tipoConteudo || "") || /\.(jpe?g|png)$/i.test(e.nomeArquivo || e.chave || ""));
        const ehElimAET = concluiAgora && ini.Origem === "AET" && ini["Tipo Acao"] === "Eliminacao";
        // V 1.78 (Alexandre): toda acao que REDUZ/ELIMINA o risco exige, ao concluir, uma nova
        // foto do fator de risco (situacao apos a acao). Ela atualiza a analise automaticamente
        // (fatorRisco.Foto Fator) e, na eliminacao da AET, vira a foto da atividade.
        const reduzComFator = concluiAgora && window.BI.Acoes.reduzRisco(ini) && !/psicoss/i.test(String(ini.Origem || "")) && !!ini["Fator Risco Id"];
        if (ehElimAET || reduzComFator) {
          const foto = acharFoto();
          if (!foto) {
            form._erroEl.hidden = false;
            form._erroEl.textContent = ehElimAET
              ? "Ação de eliminação da AET: anexe nas evidências a foto da nova situação (após a eliminação do risco). Ela passa a ser a foto da atividade na AET."
              : "Esta ação vai reduzir o risco: anexe nas evidências a nova foto do fator de risco (situação após a ação). Ela atualiza automaticamente a análise.";
            return false;
          }
          if (ehElimAET) form._fotoEliminacao = foto; else form._fotoReav = foto;
        }
        if (!reduzComFator) return true;
        const fator = (window.BI.dados.fatorRisco || []).find((f) => f._id === ini["Fator Risco Id"]);
        if (!fator) return true;
        const r = await abrirReavaliacaoRisco(ini, fator, dados["Dt Conclusao"] || BI.Datas.hojeISO());
        if (!r) { form._erroEl.hidden = false; form._erroEl.textContent = "Para concluir esta ação, faça a reavaliação do risco (nova probabilidade e severidade, ou risco eliminado)."; return false; }
        form._reavaliacao = r;
        return true;
      },
      aoSalvarDepois: async (form, idSalvo, dados) => {
        const ini = estadoCadastro.planoAcao.valoresForm || {};
        if (form._fotoEliminacao) { try { await atualizarFotoAtividadeAET(Object.assign({}, ini, dados, { _id: idSalvo }), form._fotoEliminacao); } catch (e) { console.error("foto da eliminacao", e); mostrarErro("A ação foi concluída, mas a foto da atividade na AET não pôde ser atualizada: " + (e && e.message ? e.message : e)); } }
        if (!form._reavaliacao) return;
        // V 1.78: a nova foto do fator (form._fotoReav) e anexada ao fator ("Foto Fator") junto da reavaliacao.
        await aplicarReavaliacaoRisco(Object.assign({}, ini, dados, { _id: idSalvo }), form._reavaliacao, form._fotoReav);
      },
      // Excecao do Administrador so vale na hora em que ele conclui: nos demais
      // casos os dois campos seguem como estavam (sem apagar a dispensa).
      aoPrepararDados: (form, dados) => {
        const papel = (window.BI.DB.estado.identidade && window.BI.DB.estado.identidade.papel) || "";
        const email = (window.BI.DB.estado.identidade && window.BI.DB.estado.identidade.email) || "";
        const ini = estadoCadastro.planoAcao.valoresForm || {};
        const concluida = !!(dados["Dt Conclusao"] || dados["Status Execucao"] === "Concluida");
        // V 2.77 (Alexandre - solicitação 7): evidência DIGITADA (≥10 caracteres) também conta —
        // ação administrativa concluída com evidência descrita NÃO fica aguardando aprovação.
        const temEvidTxt = String(dados["Evidencia Descrita"] || "").trim().length >= 10;
        const temEvid = (Array.isArray(dados.Evidencias) && dados.Evidencias.length > 0) || temEvidTxt;
        if (papel !== "Administrador") {
          dados["Justificativa Sem Evidencia"] = ini["Justificativa Sem Evidencia"] || null;
          dados["Prazo Evidencia"] = ini["Prazo Evidencia"] || null;
          // V 1.78 (Alexandre): conclusao do ergonomista sem evidencia -> fica "Aguardando
          // aprovacao" do Administrador. Com evidencia (ou nao concluida), nao fica pendente.
          if (concluida && !temEvid) {
            if (ini["Aprovacao Pendente"] !== "Sim") {
              dados["Aprovacao Pendente"] = "Sim";
              dados["Aprovacao Solicitada Por"] = email || ini["Aprovacao Solicitada Por"] || null;
              dados["Aprovacao Solicitada Em"] = new Date().toISOString();
            } else {
              dados["Aprovacao Pendente"] = "Sim";
              dados["Aprovacao Solicitada Por"] = ini["Aprovacao Solicitada Por"] || null;
              dados["Aprovacao Solicitada Em"] = ini["Aprovacao Solicitada Em"] || null;
            }
          } else {
            dados["Aprovacao Pendente"] = null;
          }
        } else {
          // Administrador concluindo/editando = aprovacao: limpa a pendencia.
          if (ini["Aprovacao Pendente"] === "Sim") {
            dados["Aprovacao Pendente"] = null;
            dados["Aprovado Por"] = email || null;
            dados["Aprovado Em"] = new Date().toISOString();
          }
        }
        if (form._reavaliacao) dados["Reavaliacao Risco"] = form._reavaliacao;
      },
    },
    absenteismo: {
      grupo: "mestre", icone: "🩺", tituloMenu: "Absenteísmo",
      titulo: "Absenteísmo",
      colunasTabela: ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Matricula", "Nome", "Cod CID", "Dt Afastamento", "Qtd Dias", "Regiao Corporal"],
      rotulosColunas: { "Regiao Corporal": "Segmento corporal" },
      colunasVirtuais: { "Regiao Corporal": (l) => window.BI.Calc.regiaoSemLado(l["Regiao Corporal"]) },
      colunasData: ["Dt Afastamento"],
      camposData: ["Dt Afastamento"],
      // V 1.42 (Alexandre): absenteísmo não precisa de Atividade; tem Nome e Matrícula do colaborador.
      campos: camposChaveAEP().concat([
        { campo: "Matricula", rotulo: "Matrícula", tipo: "texto", obrigatorio: true },
        { campo: "Nome", rotulo: "Nome do colaborador", tipo: "texto", obrigatorio: true },
        { campo: "Cod CID", rotulo: "Cod CID", tipo: "cid-hierarquico", obrigatorio: true },
        { campo: "Dt Afastamento", rotulo: "Dt Afastamento", tipo: "data", obrigatorio: true },
        { campo: "Qtd Dias", rotulo: "Qtd Dias", tipo: "numero", obrigatorio: true, min: 1 },
        // V 1.29: segmento geral, sem direito/esquerdo (pedido do Alexandre)
        // V 1.50 (Alexandre): na importação, o segmento aceita lado (D/E) e "não
        // informado" - normalizarImport tira o lado e trata vazio/não informado
        // como "Não identificado".
        { campo: "Regiao Corporal", rotulo: "Segmento corporal", tipo: "select", obrigatorio: true, opcoes: () => window.BI.Calc.regioesSemLado(regioesCorporais()).concat(window.BI.Calc.SEGMENTOS_GERAIS), normalizarImport: (v) => window.BI.Calc.normalizarSegmento(v) },
        { campo: "Dt Retorno", rotulo: "Dt Retorno", tipo: "data" },
      ]),
      // V 1.42: importação por planilha (vários atestados de uma vez) com modelo para baixar.
      // V 1.50 (Alexandre): sem chaveNatural - linhas repetidas são contabilizadas
      // (cada linha vira um registro próprio); Nome e Matrícula não são obrigatórios
      // na importação.
      // V 1.52 (Alexandre): é possível importar mesmo com linhas incompletas -
      // nenhuma coluna é obrigatória na importação. A linha que estiver faltando
      // algo essencial (CID, data ou dias) entra marcada com "Pendencia Importacao"
      // (aparece nas Notificações para o ergonomista corrigir) e só conta no
      // gráfico de absenteísmo depois de corrigida.
      importacao: {
        arquivo: "absenteismo",
        nomePlanilha: "Dados",
        opcionais: ["Posto Trabalho", "Matricula", "Nome", "Cod CID", "Dt Afastamento", "Qtd Dias", "Regiao Corporal"],
        colunasPrevia: ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo", "Matricula", "Nome", "Cod CID", "Dt Afastamento", "Qtd Dias", "Regiao Corporal"],
        exemplo: { Matricula: "12345", Nome: "Nome do colaborador", "Cod CID": "M54.5", "Dt Afastamento": "01/10/2026", "Qtd Dias": 3, "Regiao Corporal": "Lombar" },
        validarLinha: (valores) => pendenciaImportacao(valores, { "Cod CID": "CID", "Dt Afastamento": "data de afastamento", "Qtd Dias": "nº de dias" }),
        descricao: "Importe vários atestados de uma só vez. Cada linha vira um registro (linhas repetidas são contabilizadas). Nome e Matrícula são opcionais. Linhas incompletas (sem CID, data ou dias) são importadas assim mesmo, ficam pendentes nas Notificações e só entram no gráfico depois de corrigidas. Unidade, Setor, Posto e Cargo são ligados aos cadastros existentes (ou criados, se você marcar a opção).",
      },
      // V 1.52: ao salvar pelo formulário (correção), limpa a pendência da importação.
      aoPrepararDados: (form, dados) => { dados["Pendencia Importacao"] = ""; },
      aoConstruir: comCascata((form) => {
        // V 1.29: registro antigo com lado ("Ombro Direito") abre no segmento geral ("Ombro").
        const el = form._campos["Regiao Corporal"];
        if (!el || !el.value) return;
        const geral = window.BI.Calc.regiaoSemLado(el.value);
        if (geral !== el.value && Array.from(el.options).some((o) => o.value === geral)) {
          Array.from(el.options).forEach((o) => { if (o.value === el.value) o.remove(); });
          el.value = geral;
        }
      }),
    },
    // HHT/Dias Uteis - base de calculo da Taxa de Frequencia (NBR 14280,
    // ver js/calc.js/hhtDaLinha e calcularTaxaFrequencia) no dashboard Med
    // Ocup. Ate 28/09/2026 era uma tabela de referencia ESTATICA
    // (data/mock_data.json) com linhas so pras 3 empresas ficticias
    // originais - qualquer empresa nova cadastrada ficava com Taxa de
    // Frequencia zerada (sem HHT nenhum) ate alguem editar o JSON a mao e
    // commitar de novo. Pedido do Leo (28/09/2026): "isso nao pode ficar so
    // pra essas 3 empresas... toda vez que subir empresa nova eu tenho que
    // ficar commitando, ai nao faz sentido - precisa ficar pronto e
    // estavel pra qualquer nova empresa". Virou colecao normal por
    // EmpresaId (ver "diasUteis" em api/src/functions/entidades.js/
    // COLECOES) - um Administrador/Consultor so preenche esta tela pra
    // cada Cliente/Unidade/Setor novo, sem depender de nenhum deploy.
    // Nivel Setor/mes (nao por Posto/Cargo/Atividade) porque e assim que
    // taxaFrequenciaPorSetor consome ("Qtd Colaboradores" = media de
    // colaboradores do setor naquele mes; "Qtd Dias Uteis" = dias uteis
    // trabalhados no mes) - ver js/calc.js.
    diasUteis: {
      grupo: "mestre", icone: "🕒", tituloMenu: "HHT / Taxa de frequência",
      titulo: "HHT / Dias Úteis",
      colunasTabela: ["Cliente", "Unidade", "Setor", "Ano/Mes Uteis", "Qtd Colaboradores", "Qtd Dias Uteis"],
      colunasData: ["Ano/Mes Uteis"],
      camposData: ["Ano/Mes Uteis"],
      campos: [
        { campo: "Cliente", rotulo: "Cliente", tipo: "cascata", obrigatorio: true },
        { campo: "Unidade", rotulo: "Unidade", tipo: "cascata", obrigatorio: true },
        { campo: "Setor", rotulo: "Setor", tipo: "cascata", obrigatorio: true },
        { campo: "Ano/Mes Uteis", rotulo: "Ano/Mês", tipo: "mes", obrigatorio: true },
        { campo: "Qtd Colaboradores", rotulo: "Qtd Colaboradores (média do mês, no setor)", tipo: "numero", obrigatorio: true, min: 0 },
        { campo: "Qtd Dias Uteis", rotulo: "Qtd Dias Úteis no mês", tipo: "numero", obrigatorio: true, min: 0, max: 31 },
      ],
      aoConstruir: comCascata(null),
      // V 1.6: um unico lancamento por Cliente + Unidade + Setor + Mes (duas
      // linhas iguais somariam o HHT em dobro na Taxa de Frequencia) e
      // importacao por planilha Excel (modelo + previa + confirmacao).
      aoValidar: (form, dados) => erroDuplicidade("diasUteis", dados, "Já existe lançamento de HHT / Dias Úteis para este Cliente, Unidade, Setor e mês. Edite o registro existente."),
      importacao: {
        chaveNatural: ["Cliente", "Unidade", "Setor", "Ano/Mes Uteis"],
        arquivo: "hht-dias-uteis",
        nomePlanilha: "Dados",
        colunasPrevia: ["Cliente", "Unidade", "Setor", "Ano/Mes Uteis", "Qtd Colaboradores", "Qtd Dias Uteis"],
        exemplo: { "Ano/Mes Uteis": "10/2026", "Qtd Colaboradores": 120, "Qtd Dias Uteis": 21 },
        descricao: "Importe de uma só vez a quantidade de colaboradores e de dias úteis por Cliente, Unidade, Setor e mês. Lançamentos que já existem para o mesmo Setor e mês são atualizados, nunca duplicados.",
      },
    },
    compativeis: {
      grupo: "mestre", icone: "🔄", tituloMenu: "Restritos",
      titulo: "Compatíveis",
      colunasTabela: ["Cliente", "Unidade", "Setor", "Funcionario", "Status Restricao", "Turno Trabalho", "Segmento Corporal", "Inicio Restricao"],
      colunasData: ["Inicio Restricao"],
      camposData: ["Inicio Restricao"],
      // V 1.84 (Alexandre): no cadastro de Restritos, só o Cliente é obrigatório (para o registro
      // ser alocado à empresa). Todos os demais campos passam a ser opcionais para salvar.
      campos: [
        { campo: "Cliente", rotulo: "Cliente", tipo: "cascata", obrigatorio: true },
        { campo: "Unidade", rotulo: "Unidade", tipo: "cascata" },
        { campo: "Setor", rotulo: "Setor", tipo: "cascata" },
        { campo: "Posto Trabalho", rotulo: "Posto de Trabalho", tipo: "cascata" },
        { campo: "Cargo", rotulo: "Cargo", tipo: "cascata" },
        { campo: "Atividade", rotulo: "Atividade", tipo: "cascata" },
      ].concat([
        { campo: "Status Restricao", rotulo: "Status Restricao", tipo: "select", opcoes: STATUS_RESTRICAO_POOL },
        { campo: "Matricula", rotulo: "Matricula", tipo: "texto" },
        { campo: "Funcionario", rotulo: "Funcionario", tipo: "texto" },
        { campo: "Turno Trabalho", rotulo: "Turno Trabalho", tipo: "select", opcoes: TURNOS_POOL },
        { campo: "Genero", rotulo: "Genero", tipo: "select", opcoes: GENEROS_POOL },
        { campo: "Idade", rotulo: "Idade", tipo: "numero", min: 14, max: 90 },
        { campo: "Tempo Empresa (meses)", rotulo: "Tempo Empresa (meses)", tipo: "numero", min: 0 },
        { campo: "Responsavel Area", rotulo: "Responsavel Area", tipo: "texto", sugestoesDe: "Responsavel Area" },
        { campo: "Medico Avaliador", rotulo: "Medico Avaliador", tipo: "texto", sugestoesDe: "Medico Avaliador" },
        { campo: "Queixa Principal", rotulo: "Queixa Principal", tipo: "texto", sugestoesDe: "Queixa Principal" },
        { campo: "Segmento Corporal", rotulo: "Segmento Corporal", tipo: "select", opcoes: () => regioesCorporais().concat(window.BI.Calc.SEGMENTOS_GERAIS), normalizarImport: (v) => window.BI.Calc.normalizarSegmento(v) },
        { campo: "Restricao Medica", rotulo: "Restricao Medica", tipo: "texto", sugestoesDe: "Restricao Medica" },
        { campo: "Inicio Restricao", rotulo: "Inicio Restricao", tipo: "data" },
        { campo: "Fim Restricao", rotulo: "Fim Restricao", tipo: "data" },
        { campo: "Historico Restricao", rotulo: "Historico Restricao", tipo: "select", opcoes: SIM_NAO },
        { campo: "Doc Atividade Compativel", rotulo: "Doc Atividade Compativel", tipo: "select", opcoes: SIM_NAO },
        { campo: "Retorno Medico", rotulo: "Retorno Medico", tipo: "data" },
        { campo: "Atividade Compativel (recomendada)", rotulo: "Atividade Compativel (recomendada)", tipo: "texto", sugestoesDe: "Atividade Compativel (recomendada)" },
        { campo: "Atividade Compativel", rotulo: "Atividade Compativel", tipo: "select", opcoes: SIM_NAO },
      ]),
      aoConstruir: comCascata(null),
      // V 1.6: importacao por planilha Excel. Um mesmo colaborador (Cliente +
      // Matricula) pode ter varias restricoes ao longo do tempo; a chave de
      // atualizacao inclui o inicio da restricao.
      // V 1.50 (Alexandre): sem chaveNatural - cada linha vira um registro próprio
      // (linhas repetidas são contabilizadas); Matrícula e Funcionário não são
      // obrigatórios na importação.
      // V 1.52 (Alexandre): importa mesmo com linhas incompletas - nenhuma coluna é
      // obrigatória; linha sem Status, Turno ou Início da restrição entra marcada
      // como pendente (aparece nas Notificações para corrigir).
      importacao: {
        arquivo: "restritos-compativeis",
        nomePlanilha: "Dados",
        opcionais: ["Posto Trabalho", "Matricula", "Funcionario", "Status Restricao", "Turno Trabalho", "Inicio Restricao"],
        colunasPrevia: ["Cliente", "Setor", "Matricula", "Funcionario", "Status Restricao", "Inicio Restricao"],
        exemplo: { Matricula: "12345", Funcionario: "Nome do colaborador", "Inicio Restricao": "01/10/2026" },
        validarLinha: (valores) => pendenciaImportacao(valores, { "Status Restricao": "status", "Turno Trabalho": "turno", "Inicio Restricao": "início da restrição" }),
        descricao: "Importe várias restrições de uma só vez. Cada linha vira um registro (linhas repetidas são contabilizadas). Matrícula e Funcionário são opcionais. Linhas incompletas (sem status, turno ou início da restrição) são importadas assim mesmo e ficam pendentes nas Notificações. Unidade, Setor, Posto e Cargo são ligados aos cadastros existentes (ou criados, se você marcar a opção).",
      },
      aoPrepararDados: (form, dados) => { dados["Pendencia Importacao"] = ""; },
    },
    // As 3 telas abaixo sao o pacote "Sistema de Gestao Integrada" (ver
    // docs/bi-ergonomia-manual.md) - reproduzem, dentro do proprio BI
    // Ergonomia, os cadastros de Avaliacao Ergonomica, Inventario de Riscos
    // e Laudos do sistema legado da ElevaLife.
    //
    // Avaliacao Ergonomica + Inventario de Riscos SAO o modulo AEP (Analise
    // Ergonomica Preliminar), feito nativamente aqui dentro do sistema -
    // combinado com o Leo em 28/09: risco por posto se divide em 2 trilhas
    // paralelas, AEP (aqui, nativo) e AET (ver "aet" abaixo, upload externo
    // de Excel/PDF). Rotulo "(AEP)" no tituloMenu/titulo so pra deixar isso
    // visivel no menu, ja que antes so "AET" aparecia com sigla propria.
    avaliacaoErgonomica: {
      grupo: "aep", icone: "📋",
      titulo: "Avaliações Ergonômicas (AEP)",
      tituloMenu: "Avaliações (AEP)",
      // V 1.28: numero, quem cadastrou, ultima atualizacao (data e ergonomista) - ver colunasVirtuais
      colunasTabela: ["Nr Avaliacao", "Cliente", "Unidade", "Setor", "Cargo", "Posto Trabalho", "Cadastrado Em", "Cadastrado Por", "Atualizado Em", "Atualizado Por"],
      rotulosColunas: { "Nr Avaliacao": "Nº", "Cadastrado Em": "Data de cadastro", "Cadastrado Por": "Cadastrada por", "Atualizado Em": "Última atualização", "Atualizado Por": "Atualizada por" },
      colunasVirtuais: {
        "Nr Avaliacao": (l) => nrAvaliacaoTexto(l),
        // V 1.93 (Alexandre): mostra todos os cargos da avaliação (não só o principal).
        "Cargo": (l) => window.BI.Calc.rotuloCargos(l) || "-",
        "Cadastrado Em": (l) => dataCadastroAEP(l),
        "Cadastrado Por": (l) => nomeDoUsuario(l._criadoPor),
        "Atualizado Em": (l) => dataAtualizacaoAEP(l),
        "Atualizado Por": (l) => nomeDoUsuario(l._editadoPor || l._criadoPor),
      },
      colunasData: ["Data Avaliacao"], camposData: ["Data Avaliacao"],
      campos: camposAvaliacaoErgonomica(),
      aoConstruir: comCascata(null, true), // V 1.38: "+ Cadastrar novo…" em unidade, setor, posto e cargo
      permiteNovoNaCascata: true,
      // V 2.02 (Alexandre): status "Concluída" exige data de conclusão (mês do KPI).
      aoValidar: (form, dados) => {
        if (dados["Status Avaliacao"] === "Concluída" && !dados["Dt Conclusao Avaliacao"]) {
          return "Para marcar a AEP como “Concluída”, informe a data de conclusão.";
        }
        return null;
      },
      // V 1.93 (Alexandre): monta a lista completa de cargos (principal + adicionais escolhidos no
      // campo personalizado "Cargos"). "Cargo" continua o principal; "Cargos" é a lista para exibir/filtrar.
      aoPrepararDados: (form, dados) => {
        const extras = (form._campos["Cargos"] && Array.isArray(form._campos["Cargos"].value)) ? form._campos["Cargos"].value : [];
        dados.Cargos = Array.from(new Set([dados.Cargo].concat(extras))).filter(Boolean);
      },
      // V 2.12 (Alexandre): o vínculo com o KPI passou a ser por LINHA do KPI (cliente+unidade,
      // na planilha de KPI operacional), então NÃO se pergunta mais o cliente do KPI ao finalizar
      // a AEP. A contagem do KPI vem da própria AEP (cliente/unidade + datas), de forma automática.
      aoConfirmarAntes: async () => true,
      // Pedido do Leo (28/09/2026): "achei muito longa a tela, tem que
      // ficar rolando a tela... faz varias abas" - as 3 secoes do form (ver
      // camposAvaliacaoErgonomica) viram abas clicaveis em vez de ficarem
      // empilhadas (ver montarFormulario/emAbas). Nao e um redesign do
      // sistema legado - e a propria estrutura/logica do BI Ergonomia
      // (secoes ja existentes), so apresentada em abas.
      emAbas: true,
      // Pedido do Leo: depois de criada a Avaliacao, registrar o Inventario
      // de Riscos dela nao deve parecer "criar um novo registro" formulario
      // a formulario - abre uma tela de checklist com caixas de selecao (ver
      // abrirInventarioChecklist), 1 por fator da ISO TS-20646, agrupados
      // por Grupo. Substitui, pra este fluxo, o antigo caminho de abrir
      // "Novo Registro" em Inventario de Riscos e escolher Grupo/Fator um a
      // um - o cadastro antigo continua existindo (util pra buscar/editar/
      // excluir um fator especifico depois).
      temInventarioChecklist: true,
      // V 1.8: importacao do historico de AEP por planilha Excel (sistema legado).
      // Mesmo motor da V 1.6 (modelo + mapeamento de colunas + previa + confirmacao).
      // Jornada/Pausas/Rodizio sao obrigatorios no formulario, mas historicos antigos
      // podem nao ter - na importacao ficam opcionais (ver "opcionais").
      importacao: {
        // V 1.28: sem Atividade - uma avaliacao por posto e cargo
        chaveNatural: ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"],
        arquivo: "historico-aep",
        nomePlanilha: "Dados",
        colunasPrevia: ["Cliente", "Setor", "Posto Trabalho", "Cargo", "Data Avaliacao"],
        // V 1.11: Data da avaliacao tambem e opcional na importacao.
        opcionais: ["Jornada de Trabalho", "Pausas", "Rodizio", "Data Avaliacao"],
        // V 1.12: o relatorio de Inventario de Riscos do sistema anterior tambem tem Empresa/Unidade/Setor/Posto/Cargo;
        // importado aqui, so a hierarquia entra e as avaliacoes ficam vazias. Avisa para usar a tela certa.
        redirecionar: (cabecalhos) => {
          const tem = (...ns) => ns.some((n) => cabecalhos.indexOf(n) !== -1);
          const sinais = [tem("grupo"), tem("fator", "fator de risco"), tem("criticidade", "gravidade"), tem("probabilidade"), tem("graduacao do risco", "pontuacao de risco")].filter(Boolean).length;
          return sinais >= 3 ? "fatorRisco" : null;
        },
        avisoPlanilha: (cabecalhos) => {
          const tem = (...ns) => ns.some((n) => cabecalhos.indexOf(n) !== -1);
          const sinais = [tem("grupo"), tem("fator", "fator de risco"), tem("criticidade", "gravidade"), tem("probabilidade"), tem("graduacao do risco", "pontuacao de risco")].filter(Boolean).length;
          return sinais >= 3
            ? "Esta planilha parece ser um Inventário de Riscos (tem Grupo, Fator, Criticidade/Probabilidade…). Aqui, na Avaliação Ergonômica, só Cliente, Unidade, Setor, Posto e Cargo seriam lidos e os fatores de risco seriam ignorados. Para importar o inventário, use Registro › Inventário de Riscos (AEP) › Importar Excel."
            : null;
        },
        padroes: [
          { campo: "Data Avaliacao", rotulo: "Data da avaliação para as linhas sem data (opcional – em branco, não preenche)", sugestao: "" },
        ],
        // Nomes de coluna comuns em planilhas do sistema anterior (reconhecidos sem mapear na mao).
        apelidos: {
          "Cliente": ["Empresa", "Razao Social", "Nome da Empresa"],
          "Unidade": ["Filial", "Planta", "Local"],
          "Setor": ["Area", "Departamento"],
          "Posto Trabalho": ["Posto", "Posto de Trabalho"],
          "Cargo": ["Funcao"],
          "Data Avaliacao": ["Data", "Data da AEP", "Data AEP", "Data Avaliacao", "Dt Avaliacao", "Data da Avaliacao"],
          "Jornada de Trabalho": ["Jornada"],
          "Rodizio": ["Rodizio de Atividades"],
          "Descricao Setor": ["Descricao do Setor"],
          "Descricao Atividade Observada": ["Descricao da Atividade", "Tarefa Real Observada"],
          "Caracteristicas Trabalhadores": ["Caracteristicas dos Trabalhadores", "Perfil dos Trabalhadores"],
          "Historico Acidentes": ["Historico de Acidentes", "Acidentes"],
        },
        exemplo: { "Data Avaliacao": "15/03/2025", "Jornada de Trabalho": "Segunda a sexta, 08h às 17h48", "Pausas": "10 min a cada 50 min", "Rodizio": "Não há" },
        descricao: "Importe o histórico de avaliações ergonômicas (AEP) de uma planilha Excel, inclusive a exportada do sistema anterior: na prévia você liga cada coluna do arquivo ao campo correspondente. Cliente, Unidade, Setor, Posto e Cargo precisam estar cadastrados (ou ser criados na prévia); a Data da avaliação é opcional. Fotos não são importadas. Há uma avaliação por posto e cargo: a mesma combinação é atualizada, nunca duplicada.",
      },
    },
    fatorRisco: {
      // V 1.35: sem sub-aba (o inventario e consultado na Gestao de Riscos; os fatores da AEP sao lancados
      // pelo botao "Inventario de Riscos" de cada AEP). O bloco continua existindo (formularios e importacao).
      semMenu: true,
      grupo: "aep", icone: "🧩", tituloMenu: "Inventário de Riscos (AEP)",
      titulo: "Inventário de Riscos (AEP)",
      colunasTabela: ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo", "Fator", "Segmento Corporal", "Graduacao Risco", "Evolucao Risco", "Dt Identificacao", "Status"],
      rotulosColunas: { "Segmento Corporal": "Segmento", "Graduacao Risco": "Risco atual", "Evolucao Risco": "Evolução do risco" },
      // V 1.31: risco vigente e a evolucao (reavaliacoes ao concluir acoes, reaplicacao do Psicossocial)
      colunasVirtuais: { "Graduacao Risco": (l) => (l["Risco Eliminado"] === "Sim" ? "Eliminado" : l["Graduacao Risco"]), "Evolucao Risco": (l) => window.BI.Calc.textoEvolucaoRisco(l) || "-" },
      colunasData: ["Dt Identificacao", "Valido Ate"], camposData: ["Dt Identificacao"],
      campos: camposFatorRisco(),
      aoConstruir: comCascata(ligarCascataFatorRisco),
      // V 1.2 - ganchos do editor de acoes (ver renderizarFormCadastro).
      aoValidar: (form) => (form._editorAcoes ? form._editorAcoes.validar() : null),
      gerarIdNovo: true,
      aoPrepararDados: (form, dados) => {
        if (form._editorAcoes && form._editorAcoes.total() > 0) dados["Propor Acao"] = "Sim";
        // V 2.99.4 (Alexandre): marca risco incluído À MÃO (para poder editar/excluir na Gestão de
        // Riscos e para NÃO ser tratado como "órfão" nas notificações, já que não tem AEP/AET ligada).
        const estF = estadoCadastro.fatorRisco;
        const origF = (estF && estF.editandoId) ? (window.BI.dados.fatorRisco || []).find((r) => r._id === estF.editandoId) : null;
        if (criandoRiscoManual || (origF && origF["Inclusao Manual"])) dados["Inclusao Manual"] = true;
        // V 2.83 (Alexandre): grava o histórico manual (datas + graduações) e a graduação inicial.
        if (form._editorHistorico) {
          const hr = form._editorHistorico.ler();
          dados["Historico Risco"] = hr.eventos;
          dados["Graduacao Inicial"] = hr.inicial;
        }
      },
      aoSalvarDepois: async (form, idFator) => {
        if (form._editorAcoes && form._editorAcoes.temAlteracoes()) await form._editorAcoes.salvar(idFator);
      },
      // V 1.10: importa o Inventario de Riscos exportado do sistema anterior (nao se
      // perde historico). Cria o que faltar na hierarquia, revisa duplicadas e nomes
      // parecidos, pede Atividade/Data padrao (o legado nao tem) e mantem a graduacao do legado.
      importacao: {
        arquivo: "inventario-riscos",
        nomePlanilha: "Dados",
        matrizNovoCliente: MATRIZ_LEGADO_PADRAO,
        colunasPrevia: ["Cliente", "Setor", "Posto Trabalho", "Cargo", "Grupo", "Fator", "Criticidade", "Probabilidade", "Graduacao Risco"],
        valoresVazios: ["-", "--", "Não informado", "N/A"],
        sobrescrever: {
          Grupo: { tipo: "texto" }, Fator: { tipo: "texto" }, Criticidade: { tipo: "texto" }, Probabilidade: { tipo: "texto" },
          "Pontuacao Risco": { tipo: "numero", rotulo: "Pontuação de Risco", min: 0 },
          "Graduacao Risco": { tipo: "texto", rotulo: "Graduação do Risco" },
        },
        camposExtras: [
          { campo: "Propor Acao", rotulo: "Propor ação?", tipo: "select", opcoes: SIM_NAO },
          { campo: "Acao Eliminacao", rotulo: "Ação para eliminação", tipo: "textarea" },
          { campo: "Controles Administrativos", rotulo: "Controles administrativos e organizacionais", tipo: "textarea" },
        ],
        apelidos: {
          "Cliente": ["Empresa", "Razao Social"],
          "Posto Trabalho": ["Posto de trabalho", "Posto"],
          "Medida Controle Existente": ["Medida de controle existente"],
        },
        // V 1.11: Data da identificacao NAO e obrigatoria na importacao (o sistema anterior
        // nao traz). V 1.28: a AEP nao usa mais Atividade.
        // V 2.50 (Alexandre): Severidade (Criticidade) e Probabilidade tambem sao opcionais na
        // importacao. Assim da para importar fatores de AETs narrativas SEM graduacao (a ergonomista
        // classifica depois — o sistema ja notifica "fator sem graduacao/criticidade"). Quando a
        // planilha trouxer os dois, a graduacao e calculada normalmente pela matriz do cliente.
        opcionais: ["Dt Identificacao", "Criticidade", "Probabilidade"],
        padroes: [
          { campo: "Dt Identificacao", rotulo: "Data de identificação para as linhas sem data (opcional – em branco, não preenche)", sugestao: "" },
        ],
        correspondencia: () => ({
          campos: ["Grupo", "Fator", "Criticidade", "Probabilidade"],
          opcoesDe: (campo, valores) => {
            const Calc = window.BI.Calc;
            if (campo === "Grupo") return { opcoes: Calc.GRUPOS_FATOR_RISCO };
            if (campo === "Fator") return { opcoes: Calc.fatoresDoGrupo(valores.Grupo), contexto: valores.Grupo };
            const matriz = matrizParaImportacao(valores.Cliente);
            return { opcoes: Calc.escalaDaMatriz(matriz), contexto: matriz };
          },
          sinonimos: {
            Criticidade: SINONIMOS_ESCALA_LEGADO, Probabilidade: SINONIMOS_ESCALA_LEGADO,
            Fator: { temperatura: "Ambiente de trabalho extremamente quente ou frio" },
          },
        }),
        duplicidade: {
          campos: ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo", "Grupo", "Fator", "Circunstancia Geradora"],
          ignorarNaAssinatura: ["Observacao", "Dt Identificacao", "Pontuacao Risco", "Graduacao Risco"],
        },
        marcas: {
          gradDiverge: { chip: "graduação ≠ matriz SIGE", rotulo: "Graduação do legado difere da matriz do SIGE" },
          matrizDiverge: { chip: "matriz do cliente ≠ legado", rotulo: "Matriz do cliente difere da do legado" },
        },
        validarLinha: validarLinhaInventarioLegado,
        // V 2.50 (Alexandre): após gravar os fatores, cria as AÇÕES no Plano de Ação a partir de
        // "Acao Eliminacao" (Engenharia) e "Controles Administrativos" (Organizacional). Assim as ações
        // das AETs importadas por planilha aparecem no Plano de Ação (antes o import só criava os fatores).
        // V 2.51 (Alexandre): após gravar, cria as AÇÕES (sempre) e, quando o inventário é de AET
        // (coluna Origem = AET), também UMA avaliação de AET por posto — centralizando tudo em AET.
        aposGravar: async (salvos) => {
          const nAc = await gerarAcoesDoInventario(salvos);
          const nAet = await gerarAETsDoInventario(salvos);
          return [{ rotulo: "ações no Plano de Ação", qtd: nAc }, { rotulo: "avaliações de AET", qtd: nAet }];
        },
        // V 1.13: importacao unica - alem dos fatores e dos cadastros, cria a AEP (V 1.28: uma por posto+cargo) a que eles pertencem.
        // V 2.51: NAO cria a AEP quando o inventario e de AET (nesse caso a avaliacao derivada e uma AET - ver gerarAETsDoInventario).
        derivados: [{
          colecao: "avaliacaoErgonomica",
          rotulo: "avaliações de AEP",
          descricao: "O inventário pertence a uma avaliação (AEP) de cada posto e cargo. O SIGE cria a avaliação com os dados que a planilha tem (jornada, pausas e rodízio ficam para preencher depois) e reaproveita as que já existem.",
          chave: ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"],
          quando: (ativos) => !(ativos && ativos.length) || !ativos.every((i) => String((i.valores || {}).Origem || "").toUpperCase() === "AET"),
        }],
        descricao: "Importe o Inventário de Riscos exportado do sistema anterior (uma linha por fator de risco). Cliente, Unidade, Setor, Posto e Cargo que ainda não existirem podem ser criados automaticamente. A Graduação do Risco é mantida como veio do sistema anterior (as linhas em que ela difere da matriz do SIGE ficam marcadas). Linhas repetidas e nomes parecidos são apresentados para revisão. Antes de gravar nada, você confere tudo na prévia.",
      },
    },
    laudo: {
      grupo: "aep", icone: "📄", tituloMenu: "Laudos",
      titulo: "Laudos da AEP",
      // V 1.35: so os laudos da AEP (os da AET ficam na aba AET; os do Psicossocial, no modulo).
      filtrarLinhas: (l) => !/AET|psicoss/i.test(String(l.Tipo || "") + " " + String(l.Origem || "")),
      // V 1.28: a lista e o historico de laudos emitidos (do cliente filtrado).
      colunasTabela: ["Emitido Em", "Cliente", "Abrangencia Descricao", "Tipo", "Revisao", "Emitido Por", "Codigo Verificacao"],
      rotulosColunas: { "Abrangencia Descricao": "Abrangência", "Revisao": "Revisão", "Codigo Verificacao": "Código" },
      colunasVirtuais: { "Abrangencia Descricao": (l) => descreverAbrangencia(l) },
      colunasData: ["Emitido Em"], camposData: ["Emitido Em"],
      rotuloNovo: "📄 Emitir laudo",
      semEditar: true,
      // V 1.31: ao registrar o laudo, as acoes dele que ainda nao tem revisao recebem a revisao deste laudo.
      aoSalvarDepois: async (form) => { if (form._acoesLaudo) await carimbarRevisaoAcoes(form._acoesLaudo.ids, form._acoesLaudo.revisao); },
      campos: camposLaudo(),
      // Alem da cascata Cliente/Setor/Posto (comCascata), injeta o botao
      // "Gerar Laudo (PDF)" - ver ligarGeracaoLaudo.
      aoConstruir: comCascata(ligarGeracaoLaudo),
      // Pedido do Leo (28/09/2026): "laudo nao e novo registro, ja esta
      // registrado - so tem que dar a opcao das analises lancadas e
      // imprimir ou baixar". Ate aqui, um Laudo ja gerado so tinha o PDF
      // acessivel reabrindo o form inteiro em "Editar" - agora a tabela
      // (ver renderizarListaCadastro) ganha um botao "Baixar/Imprimir"
      // direto na linha quando ja existe um arquivo anexado.
      campoArquivoPrincipal: "Arquivo Url",
      // V 1.9: segundo botao na linha, para o Word editavel gerado junto.
      campoArquivoSecundario: { campo: "Arquivo Word", rotulo: "⬇ Word" },
    },
    // AET (Analise Ergonomica do Trabalho) - hoje feita fora do sistema
    // (Excel/PDF) e so anexada aqui; o cadastro le e classifica o conteudo
    // de cada arquivo automaticamente (ver camposAET/extrairTextoParaClassificacaoAET
    // acima e docs/bi-ergonomia-manual.md, secao AET).
    aet: {
      semMenu: true, // V 1.35: AETs anexadas saem da tela (os registros antigos continuam guardados)
      grupo: "aet", icone: "📊", tituloMenu: "AET",
      titulo: "AETs anexadas (arquivos de análises feitas fora do sistema)",
      colunasTabela: ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo", "Data Analise"],
      colunasData: ["Data Analise"], camposData: ["Data Analise"],
      // V 2.50 (Alexandre - solicitação 6): quem criou a AET (ergonomista) e quando, para o
      // drill-down do gráfico "Avaliações (AEP/AET)". Vem da auditoria do servidor (_criadoPor/_criadoEm).
      colunasVirtuais: {
        "Cadastrado Por": (l) => nomeDoUsuario(l._criadoPor),
        "Cadastrado Em": (l) => (l._criadoEm ? String(l._criadoEm).slice(0, 10) : (l["Data Analise"] || "")),
      },
      campos: camposAET(),
      aoConstruir: comCascata(null),
    },
    // Certificado de Calibracao e Editor de Texto do Laudo (telas "Emissor" /
    // sub-telas do Laudo do sistema legado) - bibliotecas GLOBAIS (nao
    // presas a uma empresa-cliente, ver COLECOES_GLOBAIS no backend e
    // camposCertificadoCalibracao/camposModeloLaudo acima). Por isso, sem
    // "aoConstruir": nao ha cascata Cliente/Unidade/... nenhuma aqui.
    certificadoCalibracao: {
      grupo: "interno", icone: "📐", tituloMenu: "Certificado Calibração",
      titulo: "Certificados de Calibração",
      colunasTabela: ["Nome", "Validade"],
      colunasData: ["Validade"], camposData: ["Validade"],
      campos: camposCertificadoCalibracao(),
    },
    modeloLaudo: {
      // V 1.35: o Editor de Texto do laudo da AEP passa a ser sub-aba da AEP (so a equipe ElevaLife).
      grupo: "aep", icone: "📝", tituloMenu: "Editor de texto", soEquipe: true,
      titulo: "Editor de Texto do Laudo da AEP",
      colunasTabela: ["Nome"],
      colunasData: [], camposData: [],
      campos: camposModeloLaudo(),
      aoConstruir: ligarTextoPadraoModelo,
      aoPrepararDados: prepararTextoModelo,
    },
    // V 1.3: ergonomistas (global) - assinatura e registro usados no laudo.
    ergonomista: {
      grupo: "interno", icone: "🧑‍⚕️", tituloMenu: "Ergonomistas",
      titulo: "Ergonomistas (responsável técnico do laudo)",
      colunasTabela: ["Nome", "Registro", "Titulo", "Email"],
      colunasData: [], camposData: [],
      campos: camposErgonomista(),
    },
  };

  const estadoCadastro = {};
  // V 2.99.4 (Alexandre): true enquanto o usuário cria um risco pelo botão "+ Novo risco (manual)".
  let criandoRiscoManual = false;

  // Resolve o EmpresaId do Cliente ja escolhido no proprio formulario (campo
  // "Cliente", select em cascata - ver ligarCascataHierarquia) - usado pelo
  // campo de upload de arquivo pra saber em qual empresa gravar, do mesmo
  // jeito que db.js/anexarEmpresaId() resolve na hora de salvar o registro.
  function resolverEmpresaIdDoForm(form) {
    const elCliente = form._campos["Cliente"];
    // Cadastros GLOBAIS (Certificado de Calibracao, Modelo de Laudo - ver
    // js/db.js/COLECOES e docs/bi-ergonomia-manual.md, secao Laudos) nao tem
    // campo "Cliente" nenhum: sao uma biblioteca unica compartilhada por
    // todas as empresas-cliente, entao sempre gravam com o EmpresaId fixo
    // "GLOBAL" (mesmo sentinel do backend, ver api/src/functions/entidades.js
    // EMPRESA_GLOBAL).
    if (!elCliente) return "GLOBAL";
    const nomeCliente = elCliente.value;
    if (!nomeCliente) return null;
    const doc = (window.BI.DB.estado.colecoes.cliente || []).find((c) => c.Cliente === nomeCliente);
    if (doc) return doc.id || doc._id;
    // Cadastro de Cliente propriamente dito (campo "Cliente" e texto livre,
    // nao uma cascata pra um registro ja existente - ver
    // camposCadastroCliente/Logotipo): o id e sempre derivado do proprio
    // nome (idCliente/idCadastroMestre em js/db.js - o MESMO calculo usado
    // ao salvar o registro), entao da pra resolver o EmpresaId de destino do
    // upload mesmo antes de o Cliente novo ter sido salvo pela 1a vez.
    return window.BI.DB.idCliente({ Cliente: nomeCliente });
  }

  // Campo de upload de arquivo (Fotos da Avaliacao Ergonomica, Arquivo do
  // Laudo - ver docs/bi-ergonomia-manual.md e js/db.js/enviarArquivo). So
  // funciona de verdade na versao publicada em producao (BI.DB.estado.
  // modoApi) - e onde existe um Blob Storage de verdade pra guardar o
  // arquivo; nas demais visualizacoes (Cowork, preview local, somente
  // leitura) mostra so um aviso, sem tentar enviar nada.
  function construirCampoArquivo(def, campoFake, form) {
    const wrap = document.createElement("div");
    wrap.className = "campo-arquivo";

    const listaEl = document.createElement("div");
    listaEl.className = "campo-arquivo-lista";
    wrap.appendChild(listaEl);

    const avisoEl = document.createElement("div");
    avisoEl.className = "campo-arquivo-aviso";
    avisoEl.hidden = true;
    wrap.appendChild(avisoEl);

    function mostrarAviso(msg) {
      avisoEl.textContent = msg || "";
      avisoEl.hidden = !msg;
    }

    // Normaliza pra sempre trabalhar com uma lista, mesmo no campo unico
    // (Laudo) - onde so o 1o (e unico) item importa.
    function itensAtuais() {
      if (def.multiplo) return Array.isArray(campoFake.value) ? campoFake.value : [];
      return campoFake.value ? [campoFake.value] : [];
    }

    function renderizarLista() {
      listaEl.innerHTML = "";
      itensAtuais().forEach((item, idx) => {
        const chip = document.createElement("div");
        chip.className = "campo-arquivo-chip";

        const ehImagem = /^image\//.test(item.tipoConteudo || "") || /\.(jpe?g|png)$/i.test(item.nomeArquivo || "");
        if (ehImagem) {
          const img = document.createElement("img");
          img.src = window.BI.DB.urlArquivo(item.chave);
          img.alt = item.nomeArquivo || "";
          chip.appendChild(img);
        } else {
          const link = document.createElement("a");
          link.href = window.BI.DB.urlArquivo(item.chave);
          link.target = "_blank";
          link.rel = "noopener";
          link.textContent = "📎 " + (item.nomeArquivo || "arquivo");
          chip.appendChild(link);
        }

        // Classificacao por CONTEUDO (so nos campos que declaram
        // extrairTextoParaClassificacao - hoje, so a AET; ver
        // js/calc.js/classificarTextoAET e docs/bi-ergonomia-manual.md,
        // secao AET). Mostra o rotulo detectado automaticamente ao ler o
        // arquivo e deixa o usuario confirmar ou corrigir - nunca assume o
        // tipo por extensao, e a escolha final de quem confirma e o que
        // fica gravado (item.classificacaoConfirmada).
        if (def.extrairTextoParaClassificacao && item.classificacao !== undefined) {
          const selClassificacao = document.createElement("select");
          selClassificacao.className = "campo-arquivo-classificacao";
          selClassificacao.title = "Classificação do conteúdo deste arquivo (detectada automaticamente pela leitura do Excel/PDF - confira e corrija se necessário)";
          (window.BI.Calc.NOMES_CLASSIFICACAO_AET || []).forEach((rotulo) => {
            const opt = document.createElement("option");
            opt.value = rotulo;
            opt.textContent = T(rotulo);
            selClassificacao.appendChild(opt);
          });
          selClassificacao.value = item.classificacaoConfirmada || item.classificacao || "Não identificado";
          selClassificacao.addEventListener("change", () => {
            item.classificacaoConfirmada = selClassificacao.value;
          });
          chip.appendChild(selClassificacao);
        }

        const btnRemover = document.createElement("button");
        btnRemover.type = "button";
        btnRemover.className = "campo-arquivo-remover";
        btnRemover.textContent = "×";
        btnRemover.title = "Remover";
        // So tira a referencia do registro - o arquivo em si fica no Blob
        // Storage (orfao). Suficiente pro volume desta fase; uma limpeza
        // periodica de orfaos fica pro backlog (ver docs/bi-ergonomia-manual.md).
        btnRemover.addEventListener("click", () => {
          if (def.multiplo) {
            const atual = itensAtuais().slice();
            atual.splice(idx, 1);
            campoFake.value = atual;
          } else {
            campoFake.value = null;
          }
          renderizarLista();
        });
        chip.appendChild(btnRemover);

        listaEl.appendChild(chip);
      });
    }
    renderizarLista();

    // Envia uma lista de arquivos (validar tamanho -> classificar por
    // conteudo se aplicavel -> gravar no Blob -> anexar ao campo -> atualizar
    // a lista visivel). Extraido do listener do <input type="file"> abaixo
    // pra poder ser chamado tambem programaticamente - ex.: o botao "Gerar
    // Laudo (PDF)" (ver ligarGeracaoLaudo) usa o mesmo caminho de upload pra
    // anexar o PDF gerado no campo "Arquivo Url", sem duplicar essa logica.
    // empresaIdForcado permite chamar isso fora do fluxo normal do form (ex.:
    // geracao de laudo, que ja sabe o EmpresaId sem depender do campo
    // "Cliente" estar preenchido nesse form especifico).
    async function anexarArquivos(arquivos, empresaIdForcado) {
      arquivos = Array.from(arquivos || []);
      if (!arquivos.length) return;

      const empresaId = empresaIdForcado || resolverEmpresaIdDoForm(form);
      if (!empresaId) {
        mostrarAviso("Selecione o Cliente antes de anexar arquivo.");
        throw new Error("Selecione o Cliente antes de anexar arquivo.");
      }
      if (!def.multiplo && arquivos.length > 1) {
        mostrarAviso("So e permitido 1 arquivo aqui.");
        throw new Error("So e permitido 1 arquivo aqui.");
      }

      // V 1.38: fotos com rostos anonimizados (conferencia antes do envio); PDFs seguem direto
      if (def.anonimizarRostos && window.BI.Fotos) {
        const imgs = arquivos.filter((a) => /^image\/(jpeg|png)$/.test(a.type)), outros = arquivos.filter((a) => !/^image\/(jpeg|png)$/.test(a.type));
        mostrarAviso("Conferindo os rostos nas fotos...");
        arquivos = outros.concat(await window.BI.Fotos.prepararLista(imgs));
        if (!arquivos.length) { mostrarAviso(null); return; }
      }
      mostrarAviso("Enviando...");
      try {
        for (const arquivo of arquivos) {
          if (def.tamanhoMaximoBytes && arquivo.size > def.tamanhoMaximoBytes) {
            throw new Error(`"${arquivo.name}" e maior que o limite de ${(def.tamanhoMaximoBytes / (1024 * 1024)).toFixed(0)} MB.`);
          }
          // Classificacao por CONTEUDO (nunca por extensao/tipo - ver
          // js/calc.js/classificarTextoAET e docs/bi-ergonomia-manual.md,
          // secao AET). So o campo que declara "extrairTextoParaClassificacao"
          // passa por aqui (hoje: o upload da AET) - os demais cadastros
          // (Fotos da Avaliacao, Arquivo do Laudo) nao usam isso e seguem
          // exatamente como antes. Falha ao extrair/classificar nao impede o
          // upload em si - so fica sem pre-classificacao automatica (usuario
          // classifica manualmente no select que aparece no chip do arquivo).
          let classificacaoDetectada;
          if (def.extrairTextoParaClassificacao) {
            try {
              const texto = await def.extrairTextoParaClassificacao(arquivo);
              classificacaoDetectada = window.BI.Calc.classificarTextoAET(texto);
            } catch (erroClassificacao) {
              classificacaoDetectada = "Não identificado";
            }
            if (campoFake.aoClassificar) campoFake.aoClassificar(classificacaoDetectada);
          }
          const resultado = await window.BI.DB.enviarArquivo(def.colecaoArquivo, empresaId, arquivo);
          const item = {
            chave: resultado.chave,
            nomeArquivo: resultado.nomeArquivo,
            tamanho: resultado.tamanho,
            tipoConteudo: arquivo.type,
          };
          if (def.extrairTextoParaClassificacao) {
            item.classificacao = classificacaoDetectada;
            item.classificacaoConfirmada = classificacaoDetectada;
          }
          campoFake.value = def.multiplo ? itensAtuais().concat([item]) : item;
        }
        mostrarAviso(null);
      } finally {
        renderizarLista();
      }
    }
    // Ponto de entrada programatico (ver comentario acima) - usado pelo
    // gerador de Laudo pra anexar o PDF/imagem gerado sem passar pelo
    // <input type="file"> manual.
    campoFake.anexarArquivos = anexarArquivos;

    // V 1.46 (Alexandre): campos que só recebem o arquivo GERADO (laudo PDF/Word) não mostram
    // o seletor manual "Escolher arquivo" - ele não faz sentido ali. O chip com o arquivo gerado
    // (link de download) continua aparecendo, e o gerador segue usando campoFake.anexarArquivos.
    if (def.ocultarSeletor) return wrap;

    if (!window.BI.DB.estado.modoApi) {
      mostrarAviso("Upload de arquivo disponível só na versão publicada (produção).");
      return wrap;
    }

    const input = document.createElement("input");
    input.type = "file";
    if (def.aceitaTipos) input.accept = def.aceitaTipos;
    if (def.multiplo) input.multiple = true;

    input.addEventListener("change", async () => {
      const arquivos = Array.from(input.files || []);
      input.value = "";
      if (!arquivos.length) return;

      input.disabled = true;
      try {
        await anexarArquivos(arquivos);
      } catch (erro) {
        mostrarAviso(erro.message || "Falha ao enviar arquivo.");
      } finally {
        input.disabled = false;
        renderizarLista();
      }
    });

    // V 1.38: campo de varios arquivos - botao "+ Adicionar" / "+ Adicionar mais" (sem limite de quantidade)
    if (def.multiplo) {
      const lb = document.createElement("label"); lb.className = "btn-cad-secundario campo-arquivo-add";
      const tx = document.createElement("span"); lb.appendChild(tx); input.className = "campo-arquivo-input-oculto"; lb.appendChild(input);
      const rotular = () => { const n = itensAtuais().length; const foto = /image/.test(def.aceitaTipos || "") && !/pdf/.test(def.aceitaTipos || ""); tx.textContent = n ? (foto ? "+ Adicionar mais fotos" : "+ Adicionar mais arquivos") : (foto ? "+ Adicionar fotos" : "+ Adicionar arquivos"); };
      const rl = renderizarLista; renderizarLista = function () { rl(); rotular(); }; rotular();
      wrap.appendChild(lb);
      return wrap;
    }
    wrap.appendChild(input);
    return wrap;
  }

  // V 2.50 (Alexandre - solicitação final): corretor ortográfico NATIVO do navegador (pt-BR).
  // Liga o spellcheck nos campos de texto livre (textarea e input de texto) e o desliga nos
  // campos técnicos (máscara, código, e-mail, número, data) para não grifar o que não é texto.
  function ativarCorretorOrtografico(el, def) {
    try {
      const alvo = (el && el.tagName) ? el : (el && el.elementoDOM && el.elementoDOM.tagName ? el.elementoDOM : null);
      if (!alvo) return;
      const tag = alvo.tagName;
      const tipo = (alvo.getAttribute && alvo.getAttribute("type")) || alvo.type || "text";
      const ehTextoLivre = tag === "TEXTAREA" || (tag === "INPUT" && (tipo === "text" || tipo === ""));
      if (!ehTextoLivre) { try { alvo.setAttribute("spellcheck", "false"); } catch (_) {} return; }
      const campo = (def && def.campo) || (alvo.dataset && alvo.dataset.campo) || "";
      const tecnico = (def && (def.mascara || def.tipo === "calculado"))
        || (alvo.inputMode === "numeric")
        || /mail|cnpj|cep|telefone|c[óo]digo|registro|url|hash|senha/i.test(campo);
      alvo.setAttribute("spellcheck", tecnico ? "false" : "true");
      if (!tecnico) alvo.setAttribute("lang", "pt-BR");
    } catch (_) { /* nunca quebra o render por causa do corretor */ }
  }

  // Liga o corretor em TODAS as caixas de texto longo (textarea) de qualquer tela — AET, editor
  // de laudo, reavaliações, etc. — inclusive nas criadas dinamicamente (MutationObserver). Texto
  // longo é sempre redação livre, então é seguro ligar em todas.
  function iniciarCorretorOrtograficoGlobal() {
    try { document.documentElement.lang = "pt-BR"; } catch (_) {}
    const ligarTextareas = (raiz) => {
      try {
        (raiz.querySelectorAll ? raiz.querySelectorAll("textarea") : []).forEach((t) => {
          if (t.getAttribute("spellcheck") == null) { t.setAttribute("spellcheck", "true"); t.setAttribute("lang", "pt-BR"); }
        });
      } catch (_) {}
    };
    ligarTextareas(document);
    try {
      const obs = new MutationObserver((muts) => {
        muts.forEach((m) => m.addedNodes && m.addedNodes.forEach((n) => {
          if (n.nodeType !== 1) return;
          if (n.tagName === "TEXTAREA" && n.getAttribute("spellcheck") == null) { n.setAttribute("spellcheck", "true"); n.setAttribute("lang", "pt-BR"); }
          else ligarTextareas(n);
        }));
      });
      obs.observe(document.body, { childList: true, subtree: true });
    } catch (_) { /* navegador sem MutationObserver: os campos dos formulários já são cobertos */ }
  }

  function montarFormulario(cfg, chave, valoresIniciais) {
    const form = document.createElement("form");
    form.className = "form-cadastro";
    // A validacao "required" nativa do navegador bloqueia o submit
    // silenciosamente quando o campo invalido esta escondido (display:none) -
    // e o caso de um campo obrigatorio numa aba que nao e a ativa (ver
    // cfg.emAbas): o navegador nao consegue rolar/focar um campo escondido
    // pra avisar o usuario, entao o clique em "Salvar" simplesmente nao faz
    // nada, sem nenhuma mensagem. lerValoresFormulario ja faz a mesma
    // checagem (obrigatorio + vazio) e mostra a mensagem certa, alem de
    // pular pra aba certa - entao desliga a validacao nativa e usa so a
    // nossa, que funciona igual em formularios com ou sem abas.
    form.noValidate = true;
    form._campos = {};

    const titulo = document.createElement("div");
    titulo.className = "form-titulo";
    titulo.textContent = valoresIniciais && valoresIniciais._id ? "Editar registro" : (chave === "laudo" ? "Emitir laudo" : "Novo registro");
    form.appendChild(titulo);

    // Corpo do formulario: por padrao uma unica grade de campos (comportamento
    // historico, inalterado). Quando ALGUM campo declara "secao" (string com
    // icone+titulo, ex.: "Descricao do Risco"), o corpo vira uma serie de
    // blocos - um titulo de secao + sua propria grade - toda vez que o texto
    // da secao muda de um campo pro proximo (pedido do Leo: telas do pacote
    // "Sistema de Gestao Integrada" mais organizadas/modernas). Cadastros que
    // nao usam "secao" continuam com a grade unica de sempre.
    const corpo = document.createElement("div");
    corpo.className = "form-cadastro-corpo";
    const usandoSecoes = cfg.campos.some((d) => d.secao);
    // Modo "abas" (pedido do Leo, 28/09/2026: a tela de Avaliacao Ergonomica
    // "ficava rolando", queria varias abas em vez de 1 grade longa) - so
    // ativado por cfg.emAbas (hoje so avaliacaoErgonomica). Em vez de
    // empilhar titulo+grade de cada secao um embaixo do outro, cada secao
    // vira uma aba clicavel (form-cadastro-abas-nav) e so a grade da aba
    // ativa fica visivel por vez - reaproveita a MESMA leitura/gravacao de
    // campos de sempre (lerValoresFormulario nao muda nada), so a
    // apresentacao visual e diferente.
    const emAbas = !!cfg.emAbas && usandoSecoes;
    let abasNav = null;
    const secoesAbas = []; // [{ titulo, grade }] na ordem de aparicao
    function trocarAba(indice) {
      secoesAbas.forEach((s, i) => {
        s.grade.hidden = i !== indice;
        s.botao.classList.toggle("ativa", i === indice);
      });
    }
    form._trocarAba = trocarAba; // exposto pra "Preencha o campo X" poder pular pra aba certa (ver renderizarFormCadastro)
    form._secoesAbas = secoesAbas;
    form._abaDoCampo = {}; // { "Jornada de Trabalho": 1, ... } - preenchido abaixo, usado pelo mesmo motivo
    let abaIndiceAtual = -1;
    let grade = null;
    let secaoAtual;
    function novaGrade() {
      const g = document.createElement("div");
      g.className = "form-cadastro-grade";
      corpo.appendChild(g);
      return g;
    }
    if (!usandoSecoes) grade = novaGrade();
    if (emAbas) {
      abasNav = document.createElement("div");
      abasNav.className = "form-cadastro-abas-nav";
      corpo.appendChild(abasNav);
    }

    cfg.campos.forEach((def) => {
      if (usandoSecoes && def.secao !== secaoAtual) {
        secaoAtual = def.secao;
        if (secaoAtual && !emAbas) {
          const tituloSecao = document.createElement("div");
          tituloSecao.className = "form-cadastro-secao-titulo";
          tituloSecao.textContent = secaoAtual;
          corpo.appendChild(tituloSecao);
        }
        grade = novaGrade();
        if (emAbas && secaoAtual) {
          const indice = secoesAbas.length;
          abaIndiceAtual = indice;
          const botaoAba = document.createElement("button");
          botaoAba.type = "button";
          botaoAba.className = "form-cadastro-aba-botao";
          botaoAba.textContent = secaoAtual;
          botaoAba.addEventListener("click", () => trocarAba(indice));
          abasNav.appendChild(botaoAba);
          secoesAbas.push({ titulo: secaoAtual, grade, botao: botaoAba });
        }
      }
      if (emAbas) form._abaDoCampo[def.campo] = abaIndiceAtual;

      const campoDiv = document.createElement("div");
      campoDiv.className = "campo-form";
      const label = document.createElement("label");
      label.textContent = T(def.rotulo || def.campo);
      campoDiv.appendChild(label);

      let el;
      const valorInicial = valoresIniciais ? valoresIniciais[def.campo] : undefined;

      if (def.tipo === "calculado") {
        el = document.createElement("div");
        el.className = "valor-calculado";
        el.textContent = valorInicial ? window.BI.Calc.rotuloNivel(valorInicial) : "-";
        if (valorInicial) el.dataset.valorReal = valorInicial;
      } else if (def.tipo === "select") {
        el = document.createElement("select");
        const opcoes = typeof def.opcoes === "function" ? def.opcoes() : (def.opcoes || []);
        const optBranco = document.createElement("option");
        optBranco.value = ""; optBranco.textContent = "-";
        el.appendChild(optBranco);
        opcoes.forEach((op) => {
          const opt = document.createElement("option");
          if (op && typeof op === "object") { opt.value = op.valor; opt.textContent = T(op.label); }
          else { opt.value = op; opt.textContent = T(window.BI.Calc.rotuloNivel(op)); }
          el.appendChild(opt);
        });
        // Valor antigo que nao esta mais na lista (ex.: campo que era texto
        // livre e virou lista): mantem como opcao pra nao perder o dado.
        if (valorInicial && opcoes.length && !Array.from(el.options).some((o) => o.value === String(valorInicial))) {
          const optAntigo = document.createElement("option");
          optAntigo.value = valorInicial; optAntigo.textContent = String(valorInicial);
          el.appendChild(optAntigo);
        }
        el.value = valorInicial != null ? valorInicial : "";
        // V 2.02 (Alexandre): valor padrão para selects (ex.: Status "A validar").
        // Vale tanto para registro novo quanto para registro antigo sem o campo.
        if ((valorInicial == null || valorInicial === "") && def.padraoValor) el.value = def.padraoValor;
      } else if (def.tipo === "booleano") {
        // V 2.76 (Alexandre): caixa de marcar simples (ex.: "Login demonstrativo" em Usuários).
        el = document.createElement("input");
        el.type = "checkbox";
        el.checked = valorInicial === true;
        el.style.cssText = "width:auto;height:18px;margin-top:4px";
      } else if (def.tipo === "multiselect") {
        // Select multiplo nativo (ex.: "Empresas Vinculadas" no cadastro de
        // Usuarios - ver camposUsuario) - mais simples que o multi-select
        // com checkboxes usado nos filtros (criarMultiSelect), suficiente
        // pra um campo de formulario. form._campos[def.campo] guarda o
        // <select multiple> em si; lerValoresFormulario le
        // Array.from(el.selectedOptions).
        el = document.createElement("select");
        el.multiple = true;
        el.size = Math.min(6, Math.max(3, (typeof def.opcoes === "function" ? def.opcoes() : (def.opcoes || [])).length));
        const opcoesMulti = typeof def.opcoes === "function" ? def.opcoes() : (def.opcoes || []);
        const selecionados = Array.isArray(valorInicial) ? valorInicial : [];
        opcoesMulti.forEach((op) => {
          const opt = document.createElement("option");
          if (op && typeof op === "object") { opt.value = op.valor; opt.textContent = T(op.label); }
          else { opt.value = op; opt.textContent = T(op); }
          opt.selected = selecionados.includes(opt.value);
          el.appendChild(opt);
        });
      } else if (def.tipo === "cascata") {
        // Select em cascata da hierarquia Cliente>Unidade>Setor>Cargo>Posto>
        // Atividade - as opcoes sao preenchidas depois por
        // ligarCascataHierarquia() (chamada em cfg.aoConstruir), que tambem
        // conhece os valores ja escolhidos nos niveis anteriores.
        el = document.createElement("select");
        const optBranco = document.createElement("option");
        optBranco.value = ""; optBranco.textContent = "-";
        el.appendChild(optBranco);
        el.className = "select-cascata";
      } else if (def.tipo === "cid-hierarquico") {
        // 3 selects em cascata (Capitulo > Grupo > Categoria) que, juntos,
        // escolhem UM codigo CID de 4 caracteres - so a 3a select (Categoria)
        // e "oficial" pro formulario (form._campos[def.campo]), as outras 2
        // sao so navegacao visual. Autocontido: ao contrario do "cascata" de
        // Cliente/Unidade/Setor, nao depende de outros campos do form nem de
        // aoConstruir, entao ja monta e popula tudo aqui mesmo.
        const wrap = document.createElement("div");
        wrap.className = "campo-cid-cascata";
        const selCapitulo = document.createElement("select");
        const selGrupo = document.createElement("select");
        const selCategoria = document.createElement("select");
        selCategoria.dataset.campo = def.campo;

        const arvore = hierarquiaCID();
        function popularCapitulos() {
          selCapitulo.innerHTML = "";
          const optBranco2 = document.createElement("option");
          optBranco2.value = ""; optBranco2.textContent = "Capitulo...";
          selCapitulo.appendChild(optBranco2);
          ORDEM_CAPITULOS_CID.forEach((cap) => {
            if (!arvore[cap]) return;
            const opt = document.createElement("option");
            opt.value = cap; opt.textContent = CAPITULOS_CID[cap];
            selCapitulo.appendChild(opt);
          });
        }
        function popularGrupos(cap, grupoDesejado) {
          selGrupo.innerHTML = "";
          const optBranco2 = document.createElement("option");
          optBranco2.value = ""; optBranco2.textContent = "Grupo...";
          selGrupo.appendChild(optBranco2);
          selGrupo.disabled = !cap;
          if (!cap) return;
          Object.keys(arvore[cap]).sort().forEach((grupo) => {
            const opt = document.createElement("option");
            opt.value = grupo; opt.textContent = grupo;
            selGrupo.appendChild(opt);
          });
          if (grupoDesejado) selGrupo.value = grupoDesejado;
        }
        function popularCategorias(cap, grupo, codigoDesejado) {
          selCategoria.innerHTML = "";
          const optBranco2 = document.createElement("option");
          optBranco2.value = ""; optBranco2.textContent = "Código CID...";
          selCategoria.appendChild(optBranco2);
          selCategoria.disabled = !cap || !grupo;
          if (!cap || !grupo || !arvore[cap][grupo]) return;
          arvore[cap][grupo].forEach((c) => {
            const opt = document.createElement("option");
            opt.value = c.codigo; opt.textContent = `${c.codigo} - ${c.cid}`;
            selCategoria.appendChild(opt);
          });
          if (codigoDesejado) selCategoria.value = codigoDesejado;
        }

        popularCapitulos();
        popularGrupos(null);
        popularCategorias(null, null);

        // Pre-seleciona os 3 niveis se ja existe um codigo salvo (edicao).
        const localizacao = localizarCID(valorInicial);
        if (localizacao) {
          selCapitulo.value = localizacao.capitulo;
          popularGrupos(localizacao.capitulo, localizacao.grupo);
          popularCategorias(localizacao.capitulo, localizacao.grupo, valorInicial);
        } else if (valorInicial) {
          // Codigo legado fora de M/S/F/G (ex.: um antigo codigo de outro
          // capitulo que tenha ficado gravado num registro) - mantem
          // visivel num "Outro" pra nao sumir/quebrar ao abrir um registro
          // antigo pra editar, mesmo sem aparecer na arvore nova.
          const optOutroCap = document.createElement("option");
          optOutroCap.value = "_legado"; optOutroCap.textContent = "Outro (código legado)";
          selCapitulo.appendChild(optOutroCap);
          selCapitulo.value = "_legado";
          selGrupo.innerHTML = "";
          selGrupo.disabled = true;
          const optOutroCod = document.createElement("option");
          optOutroCod.value = valorInicial; optOutroCod.textContent = valorInicial;
          selCategoria.innerHTML = "";
          selCategoria.appendChild(optOutroCod);
          selCategoria.value = valorInicial;
        }

        selCapitulo.addEventListener("change", () => {
          popularGrupos(selCapitulo.value || null);
          popularCategorias(null, null);
        });
        selGrupo.addEventListener("change", () => {
          popularCategorias(selCapitulo.value || null, selGrupo.value || null);
        });

        wrap.appendChild(selCapitulo);
        wrap.appendChild(selGrupo);
        wrap.appendChild(selCategoria);
        el = wrap;
        form._campos[def.campo] = selCategoria;
        if (def.obrigatorio) selCategoria.required = true;
        campoDiv.appendChild(el);
        grade.appendChild(campoDiv);
        return; // ja registrou form._campos, anexou o campo e o campoDiv na grade - pula o trecho comum abaixo
      } else if (def.tipo === "checklist") {
        // V 1.27: lista de caixas de marcar (ex.: "Serviços contratados" no
        // Cliente, "Empresas vinculadas" no Usuario). def.opcoes: lista de
        // textos ou {valor, label, sub}; def.busca: mostra campo de busca.
        // O valor e um array (como o multiselect).
        campoDiv.className += " campo-form-largo";
        const campoFake = { value: Array.isArray(valorInicial) ? valorInicial.slice() : [] };
        form._campos[def.campo] = campoFake;
        campoDiv.appendChild(construirChecklist(def, campoFake, form));
        grade.appendChild(campoDiv);
        return;
      } else if (def.tipo === "personalizado") {
        // V 1.2: bloco montado por quem declara o campo (def.construir) - ex.:
        // o editor de acoes do Inventario. Nao entra nos dados do registro
        // (ver lerValoresFormulario); quem usa cuida de ler/gravar por conta
        // propria via os ganchos aoValidar/aoSalvarDepois da tela.
        campoDiv.className += " campo-form-largo";
        const fake = { value: null, personalizado: true };
        form._campos[def.campo] = fake;
        campoDiv.appendChild(def.construir(form, valoresIniciais || {}, fake));
        grade.appendChild(campoDiv);
        return;
      } else if (def.tipo === "arquivo") {
        // Upload de arquivo (Fotos da Avaliacao Ergonomica, Arquivo do
        // Laudo - ver construirCampoArquivo acima). Guarda o(s) "chave(s)"
        // do Blob Storage num objeto "fake" (nao e um elemento do DOM) so
        // pra reaproveitar o mesmo mecanismo generico de leitura de
        // lerValoresFormulario(), que le "el.value" de cada campo.
        const campoFake = {
          value: def.multiplo ? (Array.isArray(valorInicial) ? valorInicial.slice() : []) : valorInicial || null,
        };
        form._campos[def.campo] = campoFake;
        campoDiv.appendChild(construirCampoArquivo(def, campoFake, form));
        grade.appendChild(campoDiv);
        return; // ja registrou form._campos, anexou o campo e o campoDiv na grade - pula o trecho comum abaixo
      } else if (def.tipo === "textarea") {
        // Texto longo (Jornada de Trabalho, Circunstancia Geradora etc. -
        // campos do pacote "Sistema de Gestao Integrada", ver
        // docs/bi-ergonomia-manual.md) - mesmo campoDiv.className "largo"
        // usado pra ocupar a grade inteira, texto puro (sem editor rico).
        el = document.createElement("textarea");
        el.rows = 3;
        el.value = valorInicial != null ? valorInicial : "";
        campoDiv.className += " campo-form-largo";
      } else if (def.tipo === "data" || def.tipo === "mes") {
        // V 1.1: texto com mascara DD/MM/AAAA (MM/AAAA no mes) + calendario
        // (js/datas.js). O .value continua no formato interno AAAA-MM-DD /
        // AAAA-MM, entao o resto do sistema nao muda. `padraoHoje` preenche
        // com a data de hoje so em registro novo.
        const novo = !(valoresIniciais && valoresIniciais._id);
        let inicial = valorInicial || "";
        if (!inicial && novo && def.padraoHoje) inicial = def.tipo === "mes" ? BI.Datas.hojeISO().slice(0, 7) : BI.Datas.hojeISO();
        el = BI.Datas.criarCampo(def.tipo, inicial);
      } else if (def.tipo === "numero") {
        el = document.createElement("input");
        el.type = "number";
        if (def.min != null) el.min = def.min;
        if (def.max != null) el.max = def.max;
        el.value = valorInicial != null ? valorInicial : "";
      } else {
        el = document.createElement("input");
        el.type = def.inputType || "text";
        el.value = valorInicial != null ? valorInicial : "";
        if (def.mascara && MASCARAS[def.mascara]) {
          const mascarar = () => { const m = MASCARAS[def.mascara](el.value); if (m !== el.value) el.value = m; };
          el.inputMode = "numeric";
          el.addEventListener("input", mascarar);
          mascarar();
        }
        const listaSugestoes = def.sugestoesFn ? def.sugestoesFn() : (def.sugestoesDe ? sugestoes(def.sugestoesDe) : def.sugestoesLista);
        // `sugestoesDinamicas: true` forca a criacao do <datalist> mesmo
        // sem itens ainda (ex.: Cargo/Atividade no cadastro-mestre, cuja
        // lista so e conhecida depois de escolher os ancestrais) - quem
        // populares os <option> depois e o aoConstruir da tela (ver
        // ligarSugestoesNivelProprio).
        if ((listaSugestoes && listaSugestoes.length) || def.sugestoesDinamicas) {
          const listId = "dl-" + slug(chave + "-" + def.campo);
          el.setAttribute("list", listId);
          let dl = document.getElementById(listId);
          if (!dl) {
            dl = document.createElement("datalist");
            dl.id = listId;
            document.body.appendChild(dl);
          }
          dl.innerHTML = "";
          (listaSugestoes || []).forEach((v) => {
            const opt = document.createElement("option");
            opt.value = v;
            dl.appendChild(opt);
          });
        }
      }
      el.dataset.campo = def.campo;
      if (def.obrigatorio && def.tipo !== "calculado") el.required = true;
      // V 2.50 (Alexandre): corretor ortográfico nativo (pt-BR) nos campos de texto livre.
      // Liga em textarea e input de texto comum; desliga em campos técnicos (máscara/código/
      // e-mail/número/data), onde o corretor só atrapalharia.
      ativarCorretorOrtografico(el, def);
      campoDiv.appendChild(el.elementoDOM || el);
      form._campos[def.campo] = el;
      grade.appendChild(campoDiv);
    });

    if (emAbas && secoesAbas.length) trocarAba(0);

    form.appendChild(corpo);

    const erro = document.createElement("div");
    erro.className = "form-cadastro-erro";
    erro.hidden = true;
    form.appendChild(erro);
    form._erroEl = erro;

    const acoes = document.createElement("div");
    acoes.className = "form-cadastro-acoes";
    const btnCancelar = document.createElement("button");
    btnCancelar.type = "button"; btnCancelar.className = "btn-cad-secundario"; btnCancelar.textContent = "Cancelar";
    const btnSalvar = document.createElement("button");
    btnSalvar.type = "submit"; btnSalvar.className = "btn-cad-primario"; btnSalvar.textContent = "Salvar";
    acoes.appendChild(btnCancelar);
    acoes.appendChild(btnSalvar);
    form.appendChild(acoes);
    form._btnCancelar = btnCancelar;

    if (cfg.aoConstruir) cfg.aoConstruir(form, valoresIniciais || {});

    return form;
  }

  // V 1.27 - lista de caixas de marcar com busca opcional (ver tipo "checklist").
  function construirChecklist(def, campoFake, form) {
    const caixa = document.createElement("div");
    caixa.className = "checklist-form";
    const marcados = new Set(campoFake.value);
    const sincronizar = () => { campoFake.value = Array.from(marcados); };
    let busca = null;
    if (def.busca) {
      busca = document.createElement("input");
      busca.type = "search"; busca.className = "checklist-busca"; busca.placeholder = def.placeholderBusca || "Buscar…";
      caixa.appendChild(busca);
    }
    const lista = document.createElement("div");
    lista.className = "checklist-lista" + (def.colunas ? " checklist-colunas" : "");
    caixa.appendChild(lista);
    if (def.nota) { const n = document.createElement("p"); n.className = "checklist-nota"; n.textContent = def.nota; caixa.appendChild(n); }
    // V 1.92 (Alexandre): checklist pode depender de outro campo (def.dependeDe). Ex.: "Unidades
    // vinculadas" lista só as unidades das empresas marcadas em "Empresas vinculadas". A função
    // def.opcoes recebe o valor atual do campo do qual depende.
    const itens = () => {
      const extra = (def.dependeDe && form && form._campos[def.dependeDe]) ? (form._campos[def.dependeDe].value || []) : undefined;
      return (typeof def.opcoes === "function" ? def.opcoes(extra) : (def.opcoes || []))
        .map((op) => (op && typeof op === "object" ? op : { valor: op, label: op }));
    };
    function desenhar() {
      const q = busca ? busca.value.trim().toLowerCase() : "";
      lista.innerHTML = "";
      const vis = itens().filter((it) => !q || (String(it.label) + " " + String(it.sub || "")).toLowerCase().includes(q));
      if (!vis.length) {
        const v = document.createElement("div"); v.className = "checklist-vazio";
        v.textContent = q ? "Nada encontrado." : (def.vazio || "Nenhuma opção cadastrada.");
        lista.appendChild(v); return;
      }
      vis.forEach((it) => {
        const l = document.createElement("label"); l.className = "checklist-item";
        const c = document.createElement("input"); c.type = "checkbox"; c.checked = marcados.has(it.valor);
        c.addEventListener("change", () => { if (c.checked) marcados.add(it.valor); else marcados.delete(it.valor); sincronizar(); if (form) { try { form.dispatchEvent(new CustomEvent("checklist-change", { detail: { campo: def.campo } })); } catch (e) { /* */ } } });
        const t = document.createElement("span"); t.textContent = T(it.label);
        if (it.sub) { const sm = document.createElement("small"); sm.textContent = it.sub; t.appendChild(sm); }
        l.appendChild(c); l.appendChild(t); lista.appendChild(l);
      });
    }
    if (busca) busca.addEventListener("input", desenhar);
    // V 1.92: redesenha quando o campo do qual depende mudar; remove marcados que saíram das
    // novas opções (ex.: desmarcou a empresa → tira as unidades dela do vínculo).
    if (def.dependeDe && form) {
      form.addEventListener("checklist-change", (e) => {
        if (!e || !e.detail || e.detail.campo !== def.dependeDe) return;
        const validos = new Set(itens().map((it) => it.valor));
        let mudou = false;
        Array.from(marcados).forEach((v) => { if (!validos.has(v)) { marcados.delete(v); mudou = true; } });
        if (mudou) sincronizar();
        desenhar();
      });
    }
    desenhar();
    caixa._redesenhar = desenhar;
    return caixa;
  }

  function lerValoresFormulario(cfg, form) {
    const dados = {};
    let erro = null;
    let campoComErro = null;
    cfg.campos.forEach((def) => {
      if (def.tipo === "personalizado") return;
      const el = form._campos[def.campo];
      let valor;
      if (def.tipo === "calculado") {
        valor = el.dataset.valorReal || null;
      } else if (def.tipo === "numero") {
        valor = el.value === "" ? null : Number(el.value);
      } else if (def.tipo === "multiselect") {
        valor = Array.from(el.selectedOptions || []).map((o) => o.value);
      } else if (def.tipo === "checklist") {
        valor = Array.isArray(el.value) ? el.value.slice() : [];
      } else if (def.tipo === "booleano") {
        valor = !!el.checked;
      } else {
        valor = el.value === "" ? null : el.value;
      }
      const vazio = def.tipo === "multiselect" || def.tipo === "checklist" ? valor.length === 0 : (def.tipo === "booleano" ? false : (valor === null || valor === ""));
      if ((def.tipo === "data" || def.tipo === "mes") && el.validationMessage && !erro) {
        erro = `${T(def.rotulo || def.campo)}: ${el.validationMessage}`;
        campoComErro = def.campo;
      }
      if (def.obrigatorio && vazio && !erro) {
        erro = `Preencha o campo “${T(def.rotulo || def.campo)}”.`;
        campoComErro = def.campo;
      }
      dados[def.campo] = valor;
    });
    return { dados, erro, campoComErro };
  }

  // Dois grupos de cadastro, cada um com sua propria grade e sub-menu de
  // abas (mesmo padrao da aba Cadastro do Cockpit Comercial: um sub-item
  // por entidade, so um bloco visivel por vez):
  //  - "mestre"   -> aba Cadastro (setup): Cliente/Unidade/Setor/Cargo/
  //                  Posto de Trabalho/Atividade
  //  - "registro" -> aba Registro (input do dia a dia): Mapa Risco/Plano
  //                  Acao/Absenteismo/Compativeis
  // V 1.28: Cadastro Cliente (mestre), Cadastro Interno, AEP e Registro.
  const GRUPOS_CADASTRO = {
    mestre: { grade: "grade-cadastro-mestre", subnav: "subnav-cadastro-mestre" },
    interno: { grade: "grade-cadastro-interno", subnav: "subnav-cadastro-interno" },
    aep: { grade: "grade-aep", subnav: "subnav-aep" },
    registro: { grade: "grade-registro", subnav: "subnav-registro" },
    aet: { grade: "grade-aet", subnav: "subnav-aet" },
  };
  const estadoSubAbaCadastro = {};

  // V 1.35: ordem das sub-abas. Alem dos cadastros, ha sub-abas com tela propria (SUBABAS_EXTRAS).
  const ORDEM_SUBABAS = {
    interno: ["ergonomista", "certificadoCalibracao", "usuarios"],
    aep: ["avaliacaoErgonomica", "laudo", "aepImportar", "modeloLaudo"],
    aet: ["aetLista", "aetLaudos", "aetImportar", "aetEditor"],
  };
  const souEquipe = () => !ehUsuarioCliente();
  const SUBABAS_EXTRAS = {
    aepImportar: { grupo: "aep", icone: "⬆", tituloMenu: "Importar Excel", visivel: souEquipe, montar: montarImportarAEP },
    aetLista: { grupo: "aet", icone: "📊", tituloMenu: "AETs", montar: (el) => { el.id = "aet-modulo"; el.classList.add("grade"); }, aoAbrir: () => { if (window.BI.AET) window.BI.AET.renderPainel(); } },
    aetLaudos: { grupo: "aet", icone: "📄", tituloMenu: "Laudos", montar: (el) => { el.id = "aet-laudos"; }, aoAbrir: () => { if (window.BI.LaudoAET) window.BI.LaudoAET.renderAba(document.getElementById("aet-laudos")); } },
    aetImportar: { grupo: "aet", icone: "⬆", tituloMenu: "Importar AET", visivel: souEquipe, montar: (el) => { el.id = "aet-importar"; }, aoAbrir: () => {
      const cont = document.getElementById("aet-importar");
      if (window.BI.AETImport) window.BI.AETImport.renderAba(cont);
      // V 2.51 (Alexandre): importar AET por PLANILHA (Inventário de Riscos). Fluxo 100% AET — cria os
      // fatores (Origem AET), as ações no Plano de Ação e UMA avaliação de AET por posto (sem AEP).
      // Útil para subir em lote AETs de laudo externo (ex.: Ultragaz) convertidas em planilha.
      if (cont && !cont.querySelector(".aet-import-planilha")) {
        const card = document.createElement("div"); card.className = "cartao aet-import-planilha"; card.style.marginTop = "16px";
        const t = document.createElement("div"); t.className = "cartao-titulo"; t.textContent = "Importar AET por planilha (Inventário de Riscos)";
        const p = document.createElement("p"); p.className = "aet-ajuda";
        p.textContent = "Sobe várias AETs de uma vez a partir de uma planilha de Inventário de Riscos (coluna Origem = AET). Cria os fatores de risco, as ações no Plano de Ação e uma avaliação de AET por posto. Severidade/Probabilidade em branco ficam para a ergonomista classificar (gera notificação).";
        const b = document.createElement("button"); b.type = "button"; b.className = "btn-cad-primario"; b.textContent = "🧩 Importar Inventário de Riscos (planilha)";
        b.addEventListener("click", () => abrirImportacao("fatorRisco"));
        card.appendChild(t); card.appendChild(p); card.appendChild(b); cont.appendChild(card);
      }
    } },
    aetEditor: { grupo: "aet", icone: "📝", tituloMenu: "Editor de texto", visivel: ehAdministradorAtual, montar: (el) => { el.id = "aet-editor-texto"; }, aoAbrir: () => { if (window.BI.LaudoAET) window.BI.LaudoAET.renderEditorTexto(document.getElementById("aet-editor-texto")); } }, // V 2.99.33: Editor de texto da AET só para Administrador do SIGE
    usuarios: { grupo: "interno", icone: "👥", tituloMenu: "Usuários", visivel: () => { const i = window.BI.DB && window.BI.DB.estado.identidade; return !!(i && (i.papel === "Administrador" || i.papel === "Consultor")); },
      montar: (el) => { const card = document.querySelector("#aba-usuarios > .bloco-cadastro"); if (card) el.appendChild(card); }, aoAbrir: () => { try { configurarUsuarios(); } catch (_) { /* sem sessao */ } } },
  };
  const cfgSubAba = (chave) => CADASTROS_CONFIG[chave] || SUBABAS_EXTRAS[chave];
  // paraMenu: so as sub-abas que aparecem no menu (sem as ocultas e as que o perfil nao ve).
  function chavesDoGrupo(grupo, paraMenu) {
    let lista = Object.keys(CADASTROS_CONFIG).filter((c) => CADASTROS_CONFIG[c].grupo === grupo)
      .concat(Object.keys(SUBABAS_EXTRAS).filter((c) => SUBABAS_EXTRAS[c].grupo === grupo));
    if (paraMenu) lista = lista.filter((c) => { const cfg = cfgSubAba(c); return !cfg.semMenu && !(cfg.soEquipe && !souEquipe()) && !(cfg.visivel && !cfg.visivel()); });
    const ordem = ORDEM_SUBABAS[grupo];
    return ordem ? lista.sort((a, b) => (ordem.indexOf(a) + 1 || 99) - (ordem.indexOf(b) + 1 || 99)) : lista;
  }

  function selecionarSubAbaCadastro(grupo, chave) {
    estadoSubAbaCadastro[grupo] = chave;
    const nav = document.getElementById(GRUPOS_CADASTRO[grupo].subnav);
    if (nav) {
      Array.from(nav.children).forEach((btn) => btn.classList.toggle("ativa", btn.dataset.chave === chave));
    }
    // Mantem a arvore do menu lateral (Cadastro/Registro) em sincronia com
    // a sub-aba escolhida, tanto por um clique la dentro quanto por um
    // clique direto no item da arvore do menu.
    const navLateral = document.getElementById("sidebar-sub-" + ABA_DO_GRUPO[grupo]);
    if (navLateral) {
      Array.from(navLateral.children).forEach((btn) => btn.classList.toggle("ativa", btn.dataset.chave === chave));
    }
    chavesDoGrupo(grupo).forEach((c) => {
      const bloco = document.getElementById("bloco-cadastro-" + c);
      if (bloco) bloco.hidden = c !== chave;
    });
    if (chave === "modeloLaudo") abrirEditorTextoDireto();
    const extra = SUBABAS_EXTRAS[chave];
    if (extra && extra.aoAbrir) { try { extra.aoAbrir(); } catch (e) { console.error("sub-aba " + chave, e); } }
  }

  // V 1.33: o Editor de Texto abre direto no texto do laudo (o modelo unico da ElevaLife). Sem modelo
  // gravado, abre um novo ja preenchido com o texto padrao - nunca uma lista vazia.
  function abrirEditorTextoDireto() {
    if (ehUsuarioCliente() || !Array.isArray(window.BI.dados.modeloLaudo)) return;
    const aba = document.getElementById("aba-aep");
    if (!aba || aba.hidden) return;
    const estado = estadoCadastro.modeloLaudo;
    if (!estado || estado.formAberto) return;
    const m = window.BI.dados.modeloLaudo[0];
    if (m) { abrirFormEditar("modeloLaudo", m._id); return; }
    estado.editandoId = null; estado.formAberto = true; estado.valoresForm = { Nome: "Modelo ElevaLife" };
    renderizarFormCadastro("modeloLaudo");
  }

  // Mapeamento entre o "grupo" usado no CADASTROS_CONFIG (mestre/registro)
  // e a aba correspondente no nav principal (cadastro/registro) - os nomes
  // divergem porque a aba "Cadastro" contem os dados MESTRE.
  // V 1.29: "registro" e a aba Plano de Acao (so o planoAcao); "aet" e o modulo AET.
  const ABA_DO_GRUPO = { mestre: "cadastro", interno: "interno", aep: "aep", registro: "registro", aet: "aet" };
  const GRUPO_DA_ABA = { cadastro: "mestre", interno: "interno", aep: "aep", registro: "registro", aet: "aet" };

  // Constroi, dentro do proprio menu lateral, a arvore retratil de
  // sub-itens de "Cadastro" (6 entidades) e "Registro" (4 tabelas) - mesmo
  // padrao de menu em arvore do Cockpit Comercial (ex.: "Comercial" abre e
  // revela "Cadastro", que abre e revela "Empresa/Contato/Oportunidade").
  // Sem caixa de selecao aqui: e so navegacao, um bloco visivel por vez -
  // a multi-selecao ja existe nos dropdowns de filtro.
  function montarSidebarSubnav() {
    Object.keys(ABA_DO_GRUPO).forEach((grupo) => {
      const aba = ABA_DO_GRUPO[grupo];
      const nav = document.getElementById("sidebar-sub-" + aba);
      if (!nav) return;
      nav.innerHTML = "";
      chavesDoGrupo(grupo, true).forEach((chave) => {
        const cfg = cfgSubAba(chave);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.chave = chave;
        const icone = document.createElement("span");
        icone.className = "icone";
        icone.textContent = cfg.icone || "";
        const rotulo = document.createElement("span");
        rotulo.className = "rotulo";
        rotulo.textContent = T(cfg.tituloMenu || cfg.titulo);
        btn.appendChild(icone);
        btn.appendChild(rotulo);
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          ativarAba(aba);
          selecionarSubAbaCadastro(grupo, chave);
          fecharSidebarMobile();
        });
        nav.appendChild(btn);
      });
      // montarCadastros() ja rodou e escolheu a 1a sub-aba de cada grupo
      // antes deste menu lateral existir - sincroniza o estado "ativa" aqui.
      const chaveAtual = estadoSubAbaCadastro[grupo];
      if (chaveAtual) {
        Array.from(nav.children).forEach((btn) => btn.classList.toggle("ativa", btn.dataset.chave === chaveAtual));
      }
    });
  }

  // Expande/recolhe a arvore de um grupo (cadastro/registro) no menu
  // lateral. So um grupo fica aberto por vez (accordion), como no Cockpit.
  function expandirGrupoSidebar(aba, forcarAberto) {
    document.querySelectorAll(".sidebar-nav-grupo").forEach((grupoEl) => {
      const ehEsteGrupo = grupoEl.dataset.grupoNav === aba;
      const abrir = ehEsteGrupo && (forcarAberto !== false);
      grupoEl.classList.toggle("expandido", ehEsteGrupo ? abrir : false);
      // O atributo "hidden" (usado no HTML para nao piscar a lista antes do
      // JS carregar) tem prioridade sobre display:flex por classe no CSS
      // padrao do navegador - por isso precisa ser removido/reposto aqui
      // tambem, em vez de confiar so na classe "expandido".
      const sub = grupoEl.querySelector(".sidebar-subnav-lateral");
      if (sub) sub.hidden = !abrir;
    });
  }

  // V 1.98 (Alexandre): menu suspenso da Coordenação no sidebar (igual aos grupos de
  // Cadastro) — lista as sub-abas visíveis pelo perfil (Contabilidade de tempo, Avaliação
  // de Ergonomistas e o Painel de avaliações) e abre cada uma direto pelo menu lateral.
  function montarSidebarCoordenacao() {
    const nav = document.getElementById("sidebar-sub-coordenacao");
    if (!nav || !window.BI.Coordenacao || !window.BI.Coordenacao.subabas) return;
    const subs = window.BI.Coordenacao.subabas();
    const atual = window.BI.Coordenacao.subAtiva ? window.BI.Coordenacao.subAtiva() : null;
    const ICON = { tempo: "⏱", avaliacao: "📋", painel: "📊", kpiop: "📈", dashboardkpi: "📈", preenchimentokpi: "📝", inconsistencias: "⚠️", apresentacao: "📑" };
    nav.innerHTML = "";
    subs.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.dataset.chave = s.chave;
      const ic = document.createElement("span"); ic.className = "icone"; ic.textContent = ICON[s.chave] || "•";
      const rot = document.createElement("span"); rot.className = "rotulo"; rot.textContent = s.rotulo;
      btn.appendChild(ic); btn.appendChild(rot);
      btn.classList.toggle("ativa", s.chave === atual);
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        ativarAba("coordenacao");
        try { window.BI.Coordenacao.abrir(s.chave); } catch (e) { console.error(e); }
        montarSidebarCoordenacao();
        fecharSidebarMobile();
      });
      nav.appendChild(btn);
    });
  }

  // V 2.01: menu suspenso da aba Ergonomista no sidebar (mesmo padrão da
  // Coordenação) — lista as sub-abas visíveis pelo perfil (Minha avaliação,
  // Minha agenda e, para o coordenador, Montar agendas e Painel da agenda).
  function montarSidebarErgonomista() {
    const nav = document.getElementById("sidebar-sub-ergonomista");
    if (!nav || !window.BI.AgendaErgo || !window.BI.AgendaErgo.subabas) return;
    const subs = window.BI.AgendaErgo.subabas();
    const atual = window.BI.AgendaErgo.subAtiva ? window.BI.AgendaErgo.subAtiva() : null;
    const ICON = { minhaaval: "📋", minhaagenda: "🗓", montaragendas: "🧩", painel: "📊" };
    nav.innerHTML = "";
    subs.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.dataset.chave = s.chave;
      const ic = document.createElement("span"); ic.className = "icone"; ic.textContent = ICON[s.chave] || "•";
      const rot = document.createElement("span"); rot.className = "rotulo"; rot.textContent = s.rotulo;
      btn.appendChild(ic); btn.appendChild(rot);
      btn.classList.toggle("ativa", s.chave === atual);
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        ativarAba("ergonomista");
        try { window.BI.AgendaErgo.abrir(s.chave); } catch (e) { console.error(e); }
        montarSidebarErgonomista();
        fecharSidebarMobile();
      });
      nav.appendChild(btn);
    });
  }

  // V 2.05: menu suspenso da aba Contratos & Budget (restrita à allowlist).
  function montarSidebarContratos() {
    const nav = document.getElementById("sidebar-sub-contratos");
    if (!nav || !window.BI.Contratos || !window.BI.Contratos.subabas) return;
    const subs = window.BI.Contratos.subabas();
    const atual = window.BI.Contratos.subAtiva ? window.BI.Contratos.subAtiva() : null;
    const ICON = { coordenadores: "👥", inativos: "🗂", analise: "📅", painel: "📊", acessos: "🔑" };
    nav.innerHTML = "";
    subs.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.dataset.chave = s.chave;
      const ic = document.createElement("span"); ic.className = "icone"; ic.textContent = ICON[s.chave] || "•";
      const rot = document.createElement("span"); rot.className = "rotulo"; rot.textContent = s.rotulo;
      btn.appendChild(ic); btn.appendChild(rot);
      btn.classList.toggle("ativa", s.chave === atual);
      btn.addEventListener("click", (ev) => { ev.stopPropagation(); ativarAba("contratos"); try { window.BI.Contratos.abrir(s.chave); } catch (e) { console.error(e); } montarSidebarContratos(); fecharSidebarMobile(); });
      nav.appendChild(btn);
    });
  }

  // V 2.05: Modo apresentação (sistema todo). Liga/desliga a classe body.modo-apresentacao,
  // que, via CSS, embaralha (oculta) os elementos marcados ap-nome (nomes de usuários/
  // ergonomistas) e ap-dinheiro (valores em R$). Nomes de clientes e porcentagens permanecem.
  // Também redesenha os gráficos para respeitar o modo (os canvases não são afetados por CSS).
  window.BI.apresentacaoAtiva = () => document.body.classList.contains("modo-apresentacao");
  function configurarModoApresentacao() {
    const btn = document.getElementById("btn-apresentacao");
    const aplicar = (v, avisar) => {
      document.body.classList.toggle("modo-apresentacao", v);
      if (btn) { btn.setAttribute("aria-pressed", v ? "true" : "false"); btn.classList.toggle("ativo", v); }
      try { localStorage.setItem("sige-apresentacao", v ? "1" : "0"); } catch (e) { /* */ }
      // V 2.74: anonimização GLOBAL (nomes de empresa/unidade/pessoa, e-mails e valores em R$).
      if (v) { try { renderizarTudo(); } catch (e) { /* */ } try { if (window.BI.Apresenta) window.BI.Apresenta.ligar(); } catch (e) { /* */ } }
      else { try { if (window.BI.Apresenta) window.BI.Apresenta.desligar(); } catch (e) { /* */ } try { renderizarTudo(); } catch (e) { /* */ } }
      if (avisar && window.BI.avisar) window.BI.avisar(v ? "Modo apresentação ligado — empresas, pessoas e valores anonimizados." : "Modo apresentação desligado.");
    };
    let on = false;
    try { on = localStorage.getItem("sige-apresentacao") === "1"; } catch (e) { /* */ }
    if (on) aplicar(true, false);
    if (btn) btn.addEventListener("click", () => aplicar(!document.body.classList.contains("modo-apresentacao"), true));
  }

  // V 2.86 (Alexandre): MODO DEMONSTRATIVO (só Administrador). Em vez de um login separado,
  // um botão no topo coloca o próprio sistema numa versão demonstrativa que mostra APENAS a
  // Empresa Demonstrativa (isolada do SIGE oficial — ver shared/tenant.js + db.js). O estado
  // fica em sessionStorage e o toggle recarrega a página para refazer o carregamento no escopo
  // certo. Um botão/aviso permite voltar ao SIGE oficial. Nada do demo polui as telas normais.
  function modoDemoLigado() { try { return sessionStorage.getItem("sige-modo-demo") === "1"; } catch (e) { return false; } }
  function atualizarBotaoDemo() {
    const btn = document.getElementById("btn-demonstrativo");
    if (!btn) return;
    const on = modoDemoLigado();
    // O botão só existe para Administrador. No modo demo, o papel continua Administrador.
    btn.hidden = !ehAdministradorAtual();
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.classList.toggle("ativo", on);
    const rot = btn.querySelector(".rotulo-topo");
    if (on) {
      if (rot) rot.textContent = "Voltar ao SIGE";
      btn.title = "Você está no MODO DEMONSTRATIVO (só a Empresa Demonstrativa). Clique para voltar ao SIGE oficial.";
    } else {
      if (rot) rot.textContent = "Demonstrativo";
      btn.title = "Entrar no modo demonstrativo: o sistema passa a mostrar só a Empresa Demonstrativa (isolada do SIGE oficial). Só Administrador.";
    }
    document.body.classList.toggle("modo-demonstrativo", on);
    atualizarAvisoDemo();
  }
  function atualizarAvisoDemo() {
    const on = modoDemoLigado();
    let faixa = document.getElementById("faixa-modo-demo");
    if (!on) { if (faixa) faixa.remove(); return; }
    if (!faixa) {
      faixa = document.createElement("div");
      faixa.id = "faixa-modo-demo";
      faixa.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#6b2f37;color:#fff;font:600 13px/1.4 system-ui,sans-serif;padding:8px 14px;display:flex;align-items:center;justify-content:center;gap:14px;box-shadow:0 -2px 10px rgba(0,0,0,.25)";
      const txt = document.createElement("span");
      txt.textContent = "🎦 MODO DEMONSTRATIVO — você está vendo apenas a Empresa Demonstrativa. Nada aqui afeta o SIGE oficial.";
      // V 2.87: botão para (re)gerar os dados de demonstração sem sair do modo — útil quando a
      // empresa demo ainda está vazia. Escreve só em "empresa-demo" (permitido no escopo demo).
      const bGerar = document.createElement("button");
      bGerar.type = "button"; bGerar.textContent = "↻ Recriar dados demo";
      bGerar.style.cssText = "background:transparent;color:#fff;border:1px solid rgba(255,255,255,.6);border-radius:6px;padding:5px 12px;font-weight:700;cursor:pointer";
      bGerar.addEventListener("click", () => regenerarDemo(bGerar));
      const b = document.createElement("button");
      b.type = "button"; b.textContent = "Voltar ao SIGE oficial";
      b.style.cssText = "background:#fff;color:#6b2f37;border:0;border-radius:6px;padding:5px 12px;font-weight:700;cursor:pointer";
      b.addEventListener("click", sairModoDemo);
      faixa.appendChild(txt); faixa.appendChild(bGerar); faixa.appendChild(b);
      document.body.appendChild(faixa);
    }
  }
  // V 2.87: overlay simples de progresso enquanto a demonstração é preparada (o seed leva alguns segundos).
  function overlayDemo(msgInicial) {
    let ov = document.getElementById("overlay-demo");
    if (!ov) {
      ov = document.createElement("div"); ov.id = "overlay-demo";
      ov.style.cssText = "position:fixed;inset:0;z-index:10000;background:rgba(43,20,24,.92);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font:600 15px/1.5 system-ui,sans-serif;text-align:center;padding:24px";
      const sp = document.createElement("div"); sp.style.cssText = "width:34px;height:34px;border:3px solid rgba(255,255,255,.25);border-top-color:#fff;border-radius:50%;animation:sigeSpin 1s linear infinite";
      const st = document.createElement("style"); st.textContent = "@keyframes sigeSpin{to{transform:rotate(360deg)}}";
      const tt = document.createElement("div"); tt.id = "overlay-demo-txt"; tt.textContent = msgInicial || "Preparando a demonstração…";
      const sub = document.createElement("div"); sub.style.cssText = "font-weight:400;font-size:13px;opacity:.85"; sub.textContent = "Isso leva alguns segundos — estou criando a empresa, avaliações, riscos, ações e cases.";
      ov.appendChild(st); ov.appendChild(sp); ov.appendChild(tt); ov.appendChild(sub);
      document.body.appendChild(ov);
    }
    return { set: (t) => { const el = document.getElementById("overlay-demo-txt"); if (el && t) el.textContent = t; }, remove: () => { const e = document.getElementById("overlay-demo"); if (e) e.remove(); } };
  }
  // V 2.87: verifica (no escopo demo) se a Empresa Demonstrativa já tem cadastro.
  async function demoTemDados() {
    try {
      const r = await fetch("/api/cliente", { credentials: "same-origin", headers: { "x-sige-demo": "1" } });
      if (!r.ok) return false;
      const l = await r.json();
      return Array.isArray(l) && l.some((c) => (c.EmpresaId || c.id) === "empresa-demo");
    } catch (e) { return false; }
  }
  async function entrarModoDemo() {
    if (!ehAdministradorAtual()) return;
    // Garante que a demonstração tenha dados ANTES de entrar — senão o usuário cai numa tela vazia.
    let ov = null;
    try {
      const tem = await demoTemDados();
      if (!tem) {
        ov = overlayDemo("Preparando a demonstração…");
        await criarEmpresaExemploElevaLife(null, { silencioso: true, aoProgresso: (t) => ov && ov.set(t) });
      }
    } catch (e) {
      if (ov) ov.remove();
      window.alert("Não consegui preparar os dados de demonstração agora: " + (e && e.message ? e.message : e) + "\n\nTente novamente, ou use “Criar/recriar Empresa Demonstrativa” em Cadastro Empresa › Clientes.");
      return;
    }
    try { sessionStorage.setItem("sige-modo-demo", "1"); } catch (e) { /* */ }
    location.reload();
  }
  // V 2.87: (re)gera os dados de demonstração já dentro do modo demo (botão na faixa).
  async function regenerarDemo(botao) {
    if (!ehAdministradorAtual()) return;
    if (!window.confirm("Recriar os dados da Empresa Demonstrativa do zero? (só afeta a demonstração, nada do SIGE oficial)")) return;
    const ov = overlayDemo("Recriando a demonstração…");
    try {
      await criarEmpresaExemploElevaLife(null, { silencioso: true, aoProgresso: (t) => ov.set(t) });
      location.reload();
    } catch (e) {
      ov.remove();
      window.alert("Não consegui recriar os dados de demonstração: " + (e && e.message ? e.message : e));
    }
  }
  function sairModoDemo() {
    try { sessionStorage.removeItem("sige-modo-demo"); } catch (e) { /* */ }
    location.reload();
  }
  window.BI.atualizarBotaoDemo = atualizarBotaoDemo;
  function configurarModoDemonstrativo() {
    const btn = document.getElementById("btn-demonstrativo");
    if (btn && !btn.__sigeLig) {
      btn.__sigeLig = true;
      btn.addEventListener("click", () => { if (modoDemoLigado()) sairModoDemo(); else entrarModoDemo(); });
    }
    atualizarBotaoDemo();
  }

  // V 2.05: mostra/esconde a aba Contratos conforme a allowlist (só quem tem acesso vê).
  window.BI.atualizarAbaContratos = function () {
    const grupo = document.getElementById("grupo-nav-contratos");
    if (!grupo) return;
    const temAcesso = !!(window.BI.Contratos && window.BI.Contratos.temAcesso && window.BI.Contratos.temAcesso());
    grupo.hidden = !temAcesso;
    if (temAcesso) { try { montarSidebarContratos(); } catch (e) { /* */ } }
  };

  function remontarSubAbas() {
    Object.keys(GRUPOS_CADASTRO).forEach((grupo) => {
      montarSubNavCadastro(grupo);
      const doMenu = chavesDoGrupo(grupo, true);
      const atual = doMenu.includes(estadoSubAbaCadastro[grupo]) ? estadoSubAbaCadastro[grupo] : doMenu[0];
      if (atual) selecionarSubAbaCadastro(grupo, atual);
    });
    montarSidebarSubnav();
  }

  // V 1.35: sub-aba "Importar Excel" da AEP (avaliacoes e inventario do sistema anterior).
  // V 1.42 (Alexandre): importação da AEP antiga em UMA opção só - o ergonomista
  // sobe APENAS o laudo em PDF do sistema anterior. O SIGE lê tudo (dados do posto,
  // fotos, fatores de risco e as recomendações - eliminação vira ação de Engenharia,
  // administrativas/organizacionais viram Organizacional) e transcreve para o novo
  // sistema. Antes de gravar, abre a conferência (comparação posto a posto) para o
  // ergonomista confirmar. É só o módulo AEPLaudoImport apresentado como "Importar AEP".
  function montarImportarAEP(el) {
    el.className = "cartao bloco-cadastro";
    const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    el.innerHTML = "";
    const cab = h("div", "cadastro-cabecalho"); cab.appendChild(h("div", "cartao-titulo", "Importar AEP (laudo em PDF)")); el.appendChild(cab);
    const area = h("div", "importar-conf-area"); el.appendChild(area);
    if (window.BI.AEPLaudoImport) window.BI.AEPLaudoImport.montar(area);
    else area.appendChild(h("div", "aet-msg erro", "O leitor de laudo em PDF não carregou. Atualize a página (Ctrl+F5)."));
  }

  function montarSubNavCadastro(grupo) {
    const nav = document.getElementById(GRUPOS_CADASTRO[grupo].subnav);
    if (!nav) return;
    nav.innerHTML = "";
    chavesDoGrupo(grupo, true).forEach((chave) => {
      const cfg = cfgSubAba(chave);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "subnav-cadastro-item";
      btn.dataset.chave = chave;
      const icone = document.createElement("span");
      icone.className = "icone";
      icone.textContent = cfg.icone || "";
      const rotulo = document.createElement("span");
      rotulo.className = "rotulo";
      rotulo.textContent = T(cfg.tituloMenu || cfg.titulo);
      btn.appendChild(icone);
      btn.appendChild(rotulo);
      btn.addEventListener("click", () => selecionarSubAbaCadastro(grupo, chave));
      nav.appendChild(btn);
    });
  }

  function montarCadastros() {
    Object.keys(GRUPOS_CADASTRO).forEach((grupo) => {
      const grade = document.getElementById(GRUPOS_CADASTRO[grupo].grade);
      if (grade) grade.innerHTML = "";
    });

    Object.keys(CADASTROS_CONFIG).forEach((chave) => {
      // "selecionados": Set de _id marcados via checkbox (ver renderizarListaCadastro/
      // excluirSelecionados) - pedido do Leo 02/10/2026: "estou levando muito
      // tempo para excluir informacoes do sistema" - exclusao em bloco.
      estadoCadastro[chave] = estadoCadastro[chave] || { formAberto: false, editandoId: null, busca: "", pagina: 1, valoresForm: null, ordenarCampo: null, ordenarAsc: true, selecionados: new Set() };
      const cfg = CADASTROS_CONFIG[chave];
      // V 1.29: grupo "legado" (Mapa de Risco manual) nao tem tela.
      const grade = GRUPOS_CADASTRO[cfg.grupo] ? document.getElementById(GRUPOS_CADASTRO[cfg.grupo].grade) : null;
      if (!grade) return;

      const cartao = document.createElement("div");
      cartao.className = "cartao col-12 bloco-cadastro";
      cartao.id = "bloco-cadastro-" + chave;

      const cab = document.createElement("div");
      cab.className = "cadastro-cabecalho";
      const titulo = document.createElement("div");
      titulo.className = "cartao-titulo";
      titulo.appendChild(document.createTextNode(cfg.titulo + " "));
      const contagem = document.createElement("span");
      contagem.className = "contagem-tabela";
      contagem.id = "contagem-cad-" + chave;
      titulo.appendChild(contagem);
      const btnNovo = document.createElement("button");
      btnNovo.type = "button"; btnNovo.className = "btn-novo-registro"; btnNovo.id = "btn-novo-" + chave;
      btnNovo.textContent = cfg.rotuloNovo || "+ Novo registro";
      btnNovo.addEventListener("click", () => abrirFormNovo(chave));
      cab.appendChild(titulo);
      // V 1.27: baixar a aba em Excel (todos os perfis; o cliente so consulta).
      if (cfg.grupo === "registro" || cfg.grupo === "mestre" || cfg.grupo === "aep" || cfg.grupo === "interno" || cfg.grupo === "aet") {
        const btnExcel = document.createElement("button");
        btnExcel.type = "button"; btnExcel.className = "btn-cad-secundario btn-baixar-excel"; btnExcel.id = "btn-excel-" + chave;
        btnExcel.textContent = "⬇ Baixar Excel";
        btnExcel.title = "Baixa esta aba em planilha Excel, com a busca e os filtros aplicados";
        btnExcel.addEventListener("click", () => exportarCadastroExcel(chave));
        cab.appendChild(btnExcel);
      }
      if (cfg.importacao && cfg.grupo !== "aep") { // V 1.35: a importacao da AEP tem sub-aba propria
        const btnImportar = document.createElement("button");
        btnImportar.type = "button"; btnImportar.className = "btn-cad-secundario btn-importar-excel"; btnImportar.id = "btn-importar-" + chave;
        btnImportar.textContent = "⬆ Importar Excel";
        btnImportar.addEventListener("click", () => abrirImportacao(chave));
        cab.appendChild(btnImportar);
      }
      // V 1.37: Administrador limpa os dados que sobraram de empresas excluidas antes desta versao.
      if (chave === "cliente") {
        // V 1.41: lixeira de empresas (restaurar / excluir definitivamente)
        const bLix = document.createElement("button");
        bLix.type = "button"; bLix.className = "btn-cad-secundario"; bLix.id = "btn-lixeira-cliente";
        bLix.textContent = "🗑 Lixeira de empresas";
        bLix.title = "Empresas excluídas (restauráveis). Apagadas de vez automaticamente após 30 dias.";
        bLix.hidden = !ehAdministradorAtual();
        bLix.addEventListener("click", abrirLixeira);
        cab.appendChild(bLix);
        // V 1.41: botão de empresa de exemplo (ElevaLife) - só para o Alexandre (apresentação).
        // Sempre criado (a identidade ainda não carregou no montarCadastros); a
        // visibilidade é ajustada em renderizarListaCadastro, após o login.
        const bEx = document.createElement("button");
        bEx.type = "button"; bEx.className = "btn-cad-secundario"; bEx.id = "btn-exemplo-elevalife";
        bEx.textContent = "✨ Criar/recriar Empresa Demonstrativa";
        bEx.title = "Cria a “Empresa Demonstrativa” com dados fictícios completos (AEP, AET, Riscos Psicossociais, Absenteísmo e Restritos) para apresentações comerciais. Recria do zero se já existir. Visível para Administradores.";
        bEx.hidden = !ehAdministradorAtual();
        bEx.addEventListener("click", () => criarEmpresaExemploElevaLife(bEx));
        cab.appendChild(bEx);
        const bOrf = document.createElement("button");
        bOrf.type = "button"; bOrf.className = "btn-cad-secundario"; bOrf.id = "btn-orfaos-cliente";
        bOrf.textContent = "🧹 Dados de empresas excluídas";
        bOrf.title = "Lista e apaga os dados que ficaram no sistema de empresas já excluídas";
        bOrf.hidden = !ehAdministradorAtual();
        bOrf.addEventListener("click", abrirLimpezaOrfaos);
        cab.appendChild(bOrf);
        // V 2.41 (Alexandre): limpa a URL/paginação do rodapé do laudo antigo que grudou no meio do texto.
        const bUrl = document.createElement("button");
        bUrl.type = "button"; bUrl.className = "btn-cad-secundario"; bUrl.id = "btn-limpar-url-laudo";
        bUrl.textContent = "🧽 Limpar URLs do laudo antigo";
        bUrl.title = "Remove de todas as análises a URL/paginação do laudo antigo (ex.: “https://elevalife-digital.com.br/… 57/130”) que entrou no meio do texto na importação. Só remove a URL, não altera o resto.";
        bUrl.hidden = !ehAdministradorAtual();
        bUrl.addEventListener("click", () => limparUrlsImportadas(bUrl));
        cab.appendChild(bUrl);
        // V 2.43 (Alexandre): limpar fatores/ações órfãos (de avaliações excluídas).
        const bOrfaos = document.createElement("button");
        bOrfaos.type = "button"; bOrfaos.className = "btn-cad-secundario"; bOrfaos.id = "btn-limpar-orfaos";
        bOrfaos.textContent = "🧹 Limpar fatores/ações órfãos";
        bOrfaos.title = "Remove de todas as empresas os fatores de risco e ações que sobraram de avaliações (AEP/AET) já excluídas — o que aparecia 'solto' no Inventário e no Plano de Ação.";
        bOrfaos.hidden = !ehAdministradorAtual();
        bOrfaos.addEventListener("click", () => limparOrfaos(bOrfaos));
        cab.appendChild(bOrfaos);
      }
      if (!cfg.semNovo) cab.appendChild(btnNovo);

      const formContainer = document.createElement("div");
      formContainer.id = "form-container-" + chave;
      let migEl = null;
      // V 1.28: painel de emissao do laudo - mostra para qual cliente (filtro geral) o laudo sai.
      if (chave === "laudo") {
        migEl = document.createElement("div");
        migEl.id = "laudo-emissao"; migEl.className = "laudo-emissao";
      }
      if (chave === "avaliacaoErgonomica") {
        migEl = document.createElement("div");
        migEl.id = "aep-migracao"; migEl.className = "aep-migracao"; migEl.hidden = true;
      }

      const controles = document.createElement("div");
      controles.className = "tabela-controles";
      const busca = document.createElement("input");
      busca.type = "search";
      busca.placeholder = "Buscar em " + cfg.titulo + "...";
      busca.addEventListener("input", (ev) => {
        estadoCadastro[chave].busca = ev.target.value;
        estadoCadastro[chave].pagina = 1;
        // Uma busca nova muda o conjunto filtrado - limpa a selecao pra nao
        // deixar marcado (e sujeito a exclusao) algo que nem aparece mais.
        estadoCadastro[chave].selecionados.clear();
        renderizarListaCadastro(chave);
      });
      controles.appendChild(busca);

      // Barra de selecao em bloco (pedido do Leo 02/10/2026 - ver comentario
      // acima em estadoCadastro). Escondida (via CSS .barra-selecao:empty ou
      // disabled) quando nada esta selecionado - atualizarBarraSelecao()
      // decide o que mostrar a cada render.
      const barraSelecao = document.createElement("div");
      barraSelecao.className = "barra-selecao";
      barraSelecao.id = "barra-selecao-" + chave;
      barraSelecao.hidden = true;
      const contagemSelecao = document.createElement("span");
      contagemSelecao.className = "barra-selecao-contagem";
      contagemSelecao.id = "barra-selecao-contagem-" + chave;
      const btnSelecionarFiltrados = document.createElement("button");
      btnSelecionarFiltrados.type = "button";
      btnSelecionarFiltrados.className = "btn-cad-secundario";
      btnSelecionarFiltrados.id = "btn-selecionar-filtrados-" + chave;
      btnSelecionarFiltrados.hidden = true;
      btnSelecionarFiltrados.addEventListener("click", () => selecionarTodosFiltrados(chave));
      const btnLimparSelecao = document.createElement("button");
      btnLimparSelecao.type = "button";
      btnLimparSelecao.className = "btn-cad-secundario";
      btnLimparSelecao.textContent = "Limpar seleção";
      btnLimparSelecao.addEventListener("click", () => {
        estadoCadastro[chave].selecionados.clear();
        renderizarListaCadastro(chave);
      });
      const btnExcluirSelecionados = document.createElement("button");
      btnExcluirSelecionados.type = "button";
      btnExcluirSelecionados.className = "btn-cad-primario btn-excluir-selecionados";
      btnExcluirSelecionados.id = "btn-excluir-selecionados-" + chave;
      btnExcluirSelecionados.addEventListener("click", () => excluirSelecionados(chave));
      barraSelecao.appendChild(contagemSelecao);
      barraSelecao.appendChild(btnSelecionarFiltrados);
      barraSelecao.appendChild(btnLimparSelecao);
      barraSelecao.appendChild(btnExcluirSelecionados);
      controles.appendChild(barraSelecao);

      const scroll = document.createElement("div");
      scroll.className = "tabela-scroll";
      const tabela = document.createElement("table");
      tabela.className = "tabela-dados";
      tabela.id = "tabela-cad-" + chave;
      tabela.appendChild(document.createElement("thead"));
      tabela.appendChild(document.createElement("tbody"));
      scroll.appendChild(tabela);

      const paginacao = document.createElement("div");
      paginacao.className = "tabela-paginacao";
      paginacao.id = "paginacao-cad-" + chave;

      cartao.appendChild(cab);
      if (migEl) cartao.appendChild(migEl);
      cartao.appendChild(formContainer);
      cartao.appendChild(controles);
      cartao.appendChild(scroll);
      cartao.appendChild(paginacao);
      grade.appendChild(cartao);
    });

    // V 1.35: blocos das sub-abas de tela propria
    Object.keys(SUBABAS_EXTRAS).forEach((chave) => {
      const ex = SUBABAS_EXTRAS[chave]; const grade = document.getElementById(GRUPOS_CADASTRO[ex.grupo].grade); if (!grade) return;
      const bloco = document.createElement("div"); bloco.className = "col-12 bloco-subaba"; bloco.id = "bloco-cadastro-" + chave; bloco.hidden = true;
      const miolo = document.createElement("div"); bloco.appendChild(miolo); grade.appendChild(bloco);
      try { ex.montar(miolo); } catch (e) { console.error("sub-aba " + chave, e); }
    });
    Object.keys(GRUPOS_CADASTRO).forEach((grupo) => {
      montarSubNavCadastro(grupo);
      const doMenu = chavesDoGrupo(grupo, true);
      const primeira = doMenu.includes(estadoSubAbaCadastro[grupo]) ? estadoSubAbaCadastro[grupo] : doMenu[0];
      if (primeira) selecionarSubAbaCadastro(grupo, primeira);
    });

    atualizarBotoesSomenteLeitura();
  }

  function atualizarBotoesSomenteLeitura() {
    const disponivel = window.BI.DB.estado.disponivel;
    ["aviso-somente-leitura-cadastro", "aviso-somente-leitura-registro", "aviso-somente-leitura-interno", "aviso-somente-leitura-aep"].forEach((id) => {
      const aviso = document.getElementById(id);
      if (aviso) aviso.hidden = disponivel;
    });
    Object.keys(CADASTROS_CONFIG).forEach((chave) => {
      const btn = document.getElementById("btn-novo-" + chave);
      if (btn) btn.disabled = !disponivel;
      const btnImp = document.getElementById("btn-importar-" + chave);
      if (btnImp) btnImp.disabled = !disponivel;
    });
  }

  // ------------------------------------------------------------------
  // V 1.6 - Importacao por Excel (ver js/importador.js). Cada cadastro que
  // declara "importacao" em CADASTROS_CONFIG ganha o botao "Importar Excel".
  // ------------------------------------------------------------------
  function chaveNaturalDe(valores, campos) {
    const Imp = window.BI.Importador;
    return campos.map((k) => Imp.norm(valores[k] == null ? "" : valores[k])).join("|");
  }

  // Mensagem de erro (ou null) se ja existe OUTRO registro com a mesma chave
  // natural - usado pelo formulario manual para nao duplicar lancamentos.
  function erroDuplicidade(chave, dados, mensagem) {
    const cfg = CADASTROS_CONFIG[chave];
    const campos = cfg.importacao.chaveNatural;
    const k = chaveNaturalDe(dados, campos);
    const idAtual = estadoCadastro[chave] ? estadoCadastro[chave].editandoId : null;
    const outro = (window.BI.dados[chave] || []).find((l) => l._id !== idAtual && chaveNaturalDe(l, campos) === k);
    return outro ? mensagem : null;
  }

  // V 1.27 - perfil Usuario Cliente: sem acesso ao Cadastro; no Registro so
  // consulta e baixa cada aba em Excel (sem incluir, editar, importar ou
  // excluir). A API recusa qualquer gravacao desse perfil (entidades.js).
  function ehUsuarioCliente() {
    const i = window.BI.DB && window.BI.DB.estado.identidade;
    return !!(i && i.papel === "UsuarioCliente");
  }
  function configurarPerfilCliente() {
    document.body.classList.toggle("perfil-cliente", ehUsuarioCliente());
    // V 1.40: aba Coordenacao (contabilidade de tempo) so aparece para o Administrador.
    document.body.classList.toggle("perfil-admin", ehAdministradorAtual());
    // V 1.94: equipe interna (Administrador ou Consultor) - a aba Coordenação
    // aparece para a equipe (o Consultor vê a própria avaliação de desempenho).
    document.body.classList.toggle("perfil-equipe", ehEquipeNotif());
  }
  // Baixa em Excel a aba do Cadastro/Registro como esta na tela (busca e filtros aplicados).
  function exportarCadastroExcel(chave) {
    if (typeof XLSX === "undefined") { mostrarErro("A biblioteca de exportação Excel não carregou (script externo bloqueado ou indisponível)."); return; }
    if (chave === "planoAcao") { // V 1.38: exporta o que a lista mostra (filtro geral, origem e filtros da lista), com colunas legiveis
      const l = linhasPlanoExcel(linhasFiltradasParaExportar("planoAcao", "registro"));
      const wb0 = XLSX.utils.book_new(); const ws0 = XLSX.utils.json_to_sheet(l.length ? l : [{ "Sem registros": "" }]);
      ws0["!cols"] = Object.keys(l[0] || { a: 1 }).map((k) => ({ wch: ["Ação", "Fator de risco"].includes(k) ? 50 : 16 }));
      XLSX.utils.book_append_sheet(wb0, ws0, "Plano de Ação"); XLSX.writeFile(wb0, `sige-plano-de-acao-${hojeMeiaNoite().toISOString().slice(0, 10)}.xlsx`); return;
    }
    const cfg = CADASTROS_CONFIG[chave];
    const linhas = linhasFiltradasCadastro(chave).linhas;
    const defs = cfg.campos.filter((c) => !["personalizado", "arquivo"].includes(c.tipo));
    const hoje = hojeMeiaNoite();
    const dados = linhas.map((l) => {
      const o = {};
      defs.forEach((d) => {
        let v = l[d.campo];
        if (Array.isArray(v)) v = v.join(", ");
        else if (v && typeof v === "object") v = "";
        if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) v = BI.Datas.isoParaBR(v);
        o[T(d.rotulo || d.campo)] = v == null ? "" : v;
      });
      if (chave === "planoAcao") o[T("Status Acao")] = window.BI.Calc.statusDaLinhaAcao(l, hoje);
      Object.keys(cfg.colunasVirtuais || {}).forEach((c) => { const v = valorColuna(cfg, c, l); o[T((cfg.rotulosColunas && cfg.rotulosColunas[c]) || c)] = /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? BI.Datas.isoParaBR(v) : (v || ""); });
      if (l.Origem && !(cfg.colunasVirtuais && cfg.colunasVirtuais.Origem)) o.Origem = l.Origem;
      return o;
    });
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(dados.length ? dados : [{ "Sem registros": "" }]);
    XLSX.utils.book_append_sheet(wb, ws, String(T(cfg.tituloMenu || chave)).replace(/[^A-Za-zÀ-ÿ0-9 ()_-]/g, "-").slice(0, 31));
    XLSX.writeFile(wb, `sige-${chave}-${hoje.toISOString().slice(0, 10)}.xlsx`);
  }

  function abrirImportacao(chave, inicial, aoConcluir) {
    if (ehUsuarioCliente()) return;
    const cfg = CADASTROS_CONFIG[chave];
    if (!cfg || !cfg.importacao) return;
    if (!window.BI.Importador) { mostrarErro("O módulo de importação não carregou. Recarregue a página."); return; }
    if (!window.BI.DB.estado.disponivel) { mostrarErro("Banco de dados indisponível nesta visualização. Não é possível importar agora."); return; }
    const imp = cfg.importacao;
    const niveisNoCadastro = NIVEIS_HIERARQUIA.filter((n) => cfg.campos.some((c) => c.campo === n && c.tipo === "cascata"));
    const identidade = window.BI.DB.estado.identidade;
    const ehAdmin = !!(identidade && identidade.papel === "Administrador");
    const def = {
      colecao: chave,
      titulo: cfg.titulo,
      campos: cfg.campos.map((c) => {
        const opcional = imp.opcionais && imp.opcionais.indexOf(c.campo) >= 0;
        const apelidos = imp.apelidos && imp.apelidos[c.campo];
        const sobre = imp.sobrescrever && imp.sobrescrever[c.campo];
        return opcional || apelidos || sobre
          ? Object.assign({}, c, opcional ? { obrigatorio: false } : {}, apelidos ? { apelidos } : {}, sobre || {})
          : c;
      }).concat(imp.camposExtras || []),
      chaveNatural: imp.chaveNatural,
      maxLinhas: imp.maxLinhas,
      arquivo: imp.arquivo,
      nomePlanilha: imp.nomePlanilha,
      colunasPrevia: imp.colunasPrevia,
      descricao: imp.descricao,
      rotulo: (c) => T(c.rotulo || c.campo),
      // V 1.10
      valoresVazios: imp.valoresVazios,
      padroes: imp.padroes,
      correspondencia: imp.correspondencia ? imp.correspondencia() : null,
      duplicidade: imp.duplicidade,
      marcas: imp.marcas,
      validarLinha: imp.validarLinha,
      avisoPlanilha: imp.avisoPlanilha,
      redirecionar: imp.redirecionar,
      derivados: imp.derivados,
    };
    const ctx = {
      existentes: () => window.BI.dados[chave] || [],
      opcoesCascata: (campo, atuais) => opcoesHierarquia(campo, atuais),
      // V 1.10: cria no Cadastro o que a planilha traz e ainda nao existe (so Administrador cria Cliente).
      hierarquia: niveisNoCadastro.length ? {
        niveis: NIVEIS_HIERARQUIA,
        colecao: (nivel) => COLECAO_DO_NIVEL[nivel],
        // V 1.42: Administrador e Consultor criam empresa nova pela importação.
        podeCriar: (nivel) => nivel !== "Cliente" || ehAdmin || (identidade && identidade.papel === "Consultor"),
        dadosNovo: (nivel, dados) => (nivel === "Cliente"
          ? Object.assign({}, dados, { "Matriz Risco": imp.matrizNovoCliente || window.BI.Calc.MATRIZ_PADRAO })
          : Object.assign({}, dados)),
        id: (nivel, dados) => window.BI.DB.idCadastroMestre[COLECAO_DO_NIVEL[nivel]](dados),
      } : null,
      // V 1.27: colaborador tem id pela chave (Cliente + Matricula) - reimportar nunca duplica.
      gerarId: (dados) => (chave === "colaborador" && dados ? window.BI.DB.idCadastroMestre.colaborador(dados) : novoIdRegistro()),
      existentesDe: (colecao) => window.BI.dados[colecao] || [],
      abrirOutra: (outraChave, arquivoInicial) => abrirImportacao(outraChave, arquivoInicial),
      // Aba "Referências" do modelo: combinacoes da hierarquia ja cadastradas
      // (somente as que o usuario enxerga), ate o nivel mais profundo do cadastro.
      referencias: () => {
        if (!niveisNoCadastro.length) return [];
        const fundo = niveisNoCadastro[niveisNoCadastro.length - 1];
        const colunas = NIVEIS_HIERARQUIA.slice(0, NIVEIS_HIERARQUIA.indexOf(fundo) + 1);
        const linhas = linhasCadastroMestre(fundo)
          .map((l) => colunas.map((c) => l[c] || ""))
          .sort((a, b) => a.join("|").localeCompare(b.join("|"), "pt-BR"));
        return [{ nome: "Referências", colunas: colunas.map((c) => T(c)), linhas }];
      },
      exemplos: () => {
        const fundo = niveisNoCadastro[niveisNoCadastro.length - 1];
        const base = fundo ? linhasCadastroMestre(fundo).slice(0, 2) : [{}];
        return base.map((l) => Object.assign({}, l, imp.exemplo || {}));
      },
      // V 1.41: callback ao concluir a importação (usado para encadear planilha -> laudo na importação unificada da AEP)
      aoConcluir: typeof aoConcluir === "function" ? aoConcluir : undefined,
    };
    window.BI.Importador.abrir(def, ctx, inicial);
  }

  function abrirFormNovo(chave) {
    if (ehUsuarioCliente()) return;
    criandoRiscoManual = false; // V 2.99.4: só abrirNovoRiscoManual liga essa flag
    const estado = estadoCadastro[chave];
    estado.editandoId = null;
    estado.formAberto = true;
    const filtros = window.BI.filtros;
    const prefill = {};
    window.BI.Calc.DIMENSOES.forEach((d) => { if (filtros[d] && filtros[d].length === 1) prefill[d] = filtros[d][0]; });
    estado.valoresForm = prefill;
    if (window.BI.Tempo) window.BI.Tempo.iniciar("cad:" + chave, { Categoria: "Cadastro", Tipo: chave, Acao: "criar" });
    renderizarFormCadastro(chave);
  }

  // V 2.99.4 (Alexandre): "+ Novo risco (manual)" — lança um fator de risco à mão (análises que não
  // são da Eleva) escolhendo a Origem (AEP/AET/Psicossocial). Entra no Inventário, nos gráficos e pode
  // gerar ações no Plano. Edição/exclusão ficam só para os riscos incluídos à mão.
  function abrirNovoRiscoManual() {
    if (ehUsuarioCliente()) return;
    abrirFormNovo("fatorRisco");
    criandoRiscoManual = true;
    const est = estadoCadastro.fatorRisco;
    est.valoresForm = Object.assign({}, est.valoresForm, { "Existe Fator Risco": "Sim" });
    renderizarFormCadastro("fatorRisco");
    try { const fc = document.getElementById("form-container-fatorRisco"); if (fc && fc.scrollIntoView) fc.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* */ }
  }
  function abrirEditarRiscoManual(id) {
    if (ehUsuarioCliente()) return;
    criandoRiscoManual = false;
    abrirFormEditar("fatorRisco", id);
    try { const fc = document.getElementById("form-container-fatorRisco"); if (fc && fc.scrollIntoView) fc.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* */ }
  }
  async function excluirRiscoManual(l) {
    if (ehUsuarioCliente() || window.BI.DB.estado.somenteLeitura) return;
    if (!l["Inclusao Manual"]) return;
    if (!window.confirm(`Excluir o risco manual "${l.Fator || ""}" (${l.Setor || ""} › ${l["Posto Trabalho"] || ""})? Esta ação não pode ser desfeita.`)) return;
    try { await window.BI.DB.excluir("fatorRisco", l._id); if (window.BI.DB.recarregar) await window.BI.DB.recarregar(["fatorRisco"]); agendarRerender(); }
    catch (e) { window.alert("Não foi possível excluir: " + (e && e.message ? e.message : e)); }
  }

  function abrirFormEditar(chave, id) {
    if (ehUsuarioCliente()) return;
    const linha = (window.BI.dados[chave] || []).find((l) => l._id === id);
    if (!linha) return;
    const estado = estadoCadastro[chave];
    estado.editandoId = id;
    estado.formAberto = true;
    estado.valoresForm = linha;
    // V 1.35: cliente antigo com "Gestao de Risco" ja abre com AEP, AET e Plano de Acao marcados.
    if (chave === "cliente" && Array.isArray(linha.Servicos)) {
      const sv = linha.Servicos.slice(); ["aep", "aet", "registro"].forEach((x) => { if (empresaTemServico(linha, x) && !sv.includes(x)) sv.push(x); });
      estado.valoresForm = Object.assign({}, linha, { Servicos: sv });
    }
    if (window.BI.Tempo) window.BI.Tempo.iniciar("cad:" + chave, { Categoria: "Cadastro", Tipo: chave, Acao: "editar", RefId: id });
    renderizarFormCadastro(chave);
  }

  // Rotulo amigavel de um registro para a contabilidade de tempo (aba Coordenacao).
  function rotuloRegistroTempo(chave, dados) {
    return dados.Nome || dados.Cliente || dados["Posto Trabalho"] || dados.Cargo || dados.Setor || dados.Unidade ||
      dados.Titulo || dados.Descricao || dados["Acao Recomendada"] || "";
  }

  function fecharFormCadastro(chave) {
    if (chave === "fatorRisco") criandoRiscoManual = false; // V 2.99.4
    if (window.BI.Tempo) window.BI.Tempo.descartar("cad:" + chave);
    estadoCadastro[chave].formAberto = false;
    estadoCadastro[chave].editandoId = null;
    renderizarFormCadastro(chave);
  }

  function renderizarFormCadastro(chave) {
    const container = document.getElementById("form-container-" + chave);
    if (!container) return;
    container.innerHTML = "";
    const estado = estadoCadastro[chave];
    if (!estado.formAberto) return;
    const cfg = CADASTROS_CONFIG[chave];
    const form = montarFormulario(cfg, chave, estado.valoresForm || {});
    form._btnCancelar.addEventListener("click", () => fecharFormCadastro(chave));
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (!window.BI.DB.estado.disponivel) {
        form._erroEl.hidden = false;
        form._erroEl.textContent = "Banco de dados indisponível nesta visualização. Não é possível salvar agora.";
        return;
      }
      const { dados, erro, campoComErro } = lerValoresFormulario(cfg, form);
      if (erro) {
        form._erroEl.hidden = false;
        form._erroEl.textContent = erro;
        // Modo "abas" (ver montarFormulario): o campo com erro pode estar
        // numa aba que nao e a ativa no momento - pula pra ela sozinho, senao
        // a mensagem de erro fica "sem explicacao" pro usuario (ele nao ve o
        // campo citado na tela).
        if (form._trocarAba && campoComErro != null && form._abaDoCampo[campoComErro] != null) {
          form._trocarAba(form._abaDoCampo[campoComErro]);
        }
        return;
      }
      if (cfg.aoValidar) {
        const erroGancho = cfg.aoValidar(form, dados);
        if (erroGancho) { form._erroEl.hidden = false; form._erroEl.textContent = erroGancho; return; }
      }
      // V 1.31: gancho assincrono (ex.: reavaliacao do risco ao concluir uma acao que reduz/elimina o risco)
      if (cfg.aoConfirmarAntes) {
        const seguir = await cfg.aoConfirmarAntes(form, dados);
        if (!seguir) return;
      }
      if (cfg.aoPrepararDados) cfg.aoPrepararDados(form, dados);
      try {
        // V 1.38: unidade/setor/posto/cargo novos escolhidos no formulario entram no Cadastro Empresa
        if (cfg.permiteNovoNaCascata && form._hierarquiaNova) await window.BI.garantirHierarquia({ Cliente: dados.Cliente, Unidade: dados.Unidade, Setor: dados.Setor, "Posto Trabalho": dados["Posto Trabalho"], Cargo: dados.Cargo });
        const idAtual = estado.editandoId;
        let idSalvo = idAtual;
        // mapaRisco e as 6 tabelas do cadastro-mestre tem id derivado dos
        // proprios campos (chave composta) - editar um campo-chave "renomeia"
        // o registro (salva no novo id, exclui o antigo). Os demais
        // cadastros (planoAcao/absenteismo/compativeis) mantem o id gerado
        // automaticamente na criacao.
        const geradorId = chave === "mapaRisco" ? window.BI.DB.idMapaRisco : window.BI.DB.idCadastroMestre[chave];
        if (geradorId) {
          const novoId = geradorId(dados);
          // V 1.70 (Alexandre): RENOMEAR um nível da hierarquia (Cliente, Unidade, Setor,
          // Posto, Cargo, Atividade) - editar o nome mudaria o id derivado do nome e orfanaria
          // tudo abaixo. Agora o registro MANTÉM o id e o EmpresaId (PUT no mesmo id) e o novo
          // nome é propagado para todos os descendentes (cascataRenomearHierarquia). Nada é
          // movido de partição nem excluído: as informações prévias continuam alocadas na edição.
          if (idAtual && idAtual !== novoId && NIVEL_CAMPO[chave]) {
            const registroAntigo = (colecaoEmMemoria(chave) || []).find((r) => idDoRegistro(r) === idAtual) || {};
            const dadosPut = chave === "cliente" ? Object.assign({}, dados, { EmpresaId: registroAntigo.EmpresaId || idAtual }) : dados;
            await window.BI.DB.salvar(chave, idAtual, dadosPut);
            await cascataRenomearHierarquia(chave, registroAntigo, dados);
            idSalvo = idAtual;
          } else {
            // Registro novo OU edicao que mudou campo-chave (ex.: renomeou o
            // Cliente) - o id calculado ainda nao existe no banco, entao tem
            // que CRIAR (POST), nunca atualizar (PUT) um id inexistente (ver
            // comentario em js/db.js/salvar - bug "Erro ao salvar: Nao
            // encontrado" reportado pelo Leo 02/10/2026 ao cadastrar empresa nova).
            const ehRegistroNovo = !idAtual || idAtual !== novoId;
            await window.BI.DB.salvar(chave, novoId, dados, ehRegistroNovo);
            if (idAtual && idAtual !== novoId) await window.BI.DB.excluir(chave, idAtual);
            idSalvo = novoId;
          }
        } else if (cfg.gerarIdNovo && !idAtual) {
          // Registro novo com id escolhido AQUI (um so por formulario, mesmo se
          // o salvamento for repetido): as acoes ligadas ja nascem apontando
          // para ele e um segundo "Salvar" nao cria outro registro.
          if (!form._idNovo) form._idNovo = novoIdRegistro();
          await window.BI.DB.salvar(chave, form._idNovo, dados, true);
          idSalvo = form._idNovo;
        } else {
          await window.BI.DB.salvar(chave, idAtual, dados);
        }
        if (cfg.aoSalvarDepois) await cfg.aoSalvarDepois(form, idSalvo, dados);
        if (window.BI.Tempo) window.BI.Tempo.salvar("cad:" + chave, {
          RefId: idSalvo, RefNome: rotuloRegistroTempo(chave, dados), Acao: estado.editandoId ? "editar" : "criar",
          Cliente: dados.Cliente || "", Unidade: dados.Unidade || "", Setor: dados.Setor || "", "Posto Trabalho": dados["Posto Trabalho"] || "", Cargo: dados.Cargo || "",
          EmpresaId: chave === "cliente" ? idSalvo : (dados.EmpresaId || ""),
        });
        fecharFormCadastro(chave);
      } catch (e) {
        form._erroEl.hidden = false;
        form._erroEl.textContent = "Erro ao salvar: " + (e && e.message ? e.message : String(e));
      }
    });
    container.appendChild(form);
  }

  // V 1.70 (Alexandre): cascata da hierarquia (Cliente > Unidade > Setor > Posto > Cargo > Atividade).
  // Usada para (a) renomear um nível sem orfanar os filhos e (b) excluir um nível levando junto
  // tudo o que está abaixo dele (avaliações, fatores, AET, plano, etc.).
  const CAMPOS_HIER = ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo", "Atividade"];
  const NIVEL_CAMPO = { cliente: "Cliente", unidade: "Unidade", setor: "Setor", posto: "Posto Trabalho", cargo: "Cargo", atividade: "Atividade" };
  // Coleções POR-EMPRESA que carregam os campos da hierarquia (as GLOBAIS - certificado,
  // modelo de laudo, configuração, ergonomista - e a própria "cliente" ficam de fora).
  const COLECOES_HIER = ["mapaRisco", "planoAcao", "absenteismo", "compativeis", "unidade", "setor", "posto", "cargo", "atividade", "avaliacaoErgonomica", "fatorRisco", "laudo", "aet", "diasUteis", "colaborador", "tempoTrabalho", "acaoAbsenteismo", "psicoLaudo"];
  const colecaoEmMemoria = (col) => (window.BI.DB.estado.colecoes[col] || window.BI.dados[col] || []);
  const idDoRegistro = (r) => r._id || r.id;

  // Renomeia um nível da hierarquia MANTENDO o id e o EmpresaId estáveis (PUT), e
  // propaga o novo nome para TODOS os descendentes. Não move partição nem exclui nada
  // (sem risco de perda de dados): só atualiza o campo do nome onde ele aparece.
  async function cascataRenomearHierarquia(chave, registroAntigo, dadosNovos, progresso) {
    const campo = NIVEL_CAMPO[chave];
    if (!campo) return { atualizados: 0 };
    const oldVal = registroAntigo[campo], newVal = dadosNovos[campo];
    if (oldVal == null || String(oldVal) === String(newVal)) return { atualizados: 0 };
    const empresaId = registroAntigo.EmpresaId || (chave === "cliente" ? idDoRegistro(registroAntigo) : null);
    const ancestrais = CAMPOS_HIER.slice(0, CAMPOS_HIER.indexOf(campo)); // níveis acima do renomeado
    let atualizados = 0;
    for (const col of COLECOES_HIER) {
      const itens = [];
      for (const r of colecaoEmMemoria(col)) {
        if (!(campo in r) || String(r[campo]) !== String(oldVal)) continue;
        if (empresaId && r.EmpresaId && r.EmpresaId !== empresaId) continue;
        let ok = true;
        for (const a of ancestrais) { if (a in r && dadosNovos[a] != null && String(r[a]) !== String(dadosNovos[a])) { ok = false; break; } }
        if (!ok) continue;
        const novo = Object.assign({}, r, { [campo]: newVal }); delete novo._origem;
        itens.push({ id: idDoRegistro(r), dados: novo, criar: false });
      }
      if (itens.length) { const res = await window.BI.DB.salvarEmLote(col, itens, progresso); atualizados += itens.length - ((res.falhas || []).length); }
    }
    return { atualizados };
  }

  // Exclui um nível da hierarquia e TODOS os seus descendentes (avaliações, fatores,
  // AET, plano de ação, colaboradores, etc.). O próprio registro do nível também é
  // apagado da sua coleção.
  async function cascataExcluirHierarquia(chave, registro) {
    const campo = NIVEL_CAMPO[chave];
    if (!campo) return { excluidos: 0 };
    const empresaId = registro.EmpresaId;
    const ancestrais = CAMPOS_HIER.slice(0, CAMPOS_HIER.indexOf(campo) + 1); // inclui o próprio nível
    let excluidos = 0;
    const colecoes = COLECOES_HIER.indexOf(chave) === -1 ? COLECOES_HIER.concat([chave]) : COLECOES_HIER;
    for (const col of colecoes) {
      const ids = [];
      for (const r of colecaoEmMemoria(col)) {
        if (empresaId && r.EmpresaId && r.EmpresaId !== empresaId) continue;
        let match = true;
        for (const a of ancestrais) { if (!(a in r) || String(r[a]) !== String(registro[a])) { match = false; break; } }
        if (match) ids.push(idDoRegistro(r));
      }
      if (ids.length) { const res = await window.BI.DB.excluirEmLote(col, ids); excluidos += ids.length - ((res && res.falhas) || 0); }
    }
    return { excluidos };
  }

  // Exposto para reuso (ex.: vincular unidades a outra empresa) e testes.
  window.BI.cascataRenomearHierarquia = cascataRenomearHierarquia;
  window.BI.cascataExcluirHierarquia = cascataExcluirHierarquia;

  // V 1.74 (Alexandre): mover uma unidade (e todos os dados dela) para outra empresa.
  function abrirMoverUnidade(linha) {
    if (!ehAdministradorAtual()) return;
    const empresaIdOrigem = linha.EmpresaId; const unidade = linha.Unidade;
    if (!empresaIdOrigem || !unidade) { mostrarErro("Unidade sem empresa/nome identificados."); return; }
    const outras = (window.BI.dados.cliente || []).filter((c) => (c.id || c._id) !== empresaIdOrigem && !c.Excluida);
    if (!outras.length) { mostrarErro("Não há outra empresa cadastrada para vincular esta unidade."); return; }
    const ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px";
    const cx = document.createElement("div");
    cx.style.cssText = "background:#fff;border-radius:12px;max-width:460px;width:100%;padding:20px;box-shadow:0 10px 40px rgba(0,0,0,.3);font-family:inherit;max-height:85vh;overflow:auto";
    const nomeOrigem = (((window.BI.dados.cliente || []).find((c) => (c.id || c._id) === empresaIdOrigem) || {}).Cliente) || "";
    const tit = document.createElement("h3"); tit.style.cssText = "margin:0 0 6px;color:#5E2A30;font-size:17px"; tit.textContent = "Vincular unidade a outra empresa"; cx.appendChild(tit);
    const desc = document.createElement("p"); desc.style.cssText = "margin:0 0 14px;font-size:13px;color:#6b5b58";
    desc.textContent = 'Mover "' + unidade + '"' + (nomeOrigem ? ' (de "' + nomeOrigem + '")' : '') + ' e todos os dados dela (avaliações, fatores, AET, plano de ação) para:';
    cx.appendChild(desc);
    const sel = document.createElement("select");
    sel.style.cssText = "width:100%;padding:9px;border:1px solid #d8cfcf;border-radius:8px;font-size:14px;margin-bottom:16px";
    sel.appendChild(new Option("Selecione a empresa de destino…", ""));
    outras.sort((a, b) => String(a.Cliente || "").localeCompare(String(b.Cliente || ""), "pt-BR")).forEach((c) => sel.appendChild(new Option(c.Cliente, c.id || c._id)));
    cx.appendChild(sel);
    const linhaBtn = document.createElement("div"); linhaBtn.style.cssText = "display:flex;gap:10px;justify-content:flex-end";
    const bCancel = document.createElement("button"); bCancel.type = "button"; bCancel.textContent = "Cancelar"; bCancel.className = "btn-cad-secundario";
    const bOk = document.createElement("button"); bOk.type = "button"; bOk.textContent = "Mover unidade"; bOk.className = "btn-cad-primario";
    const fechar = () => { try { document.body.removeChild(ov); } catch (e) {} };
    bCancel.addEventListener("click", fechar);
    bOk.addEventListener("click", async () => {
      const destino = sel.value; if (!destino) { sel.focus(); return; }
      const nomeDestino = (outras.find((c) => (c.id || c._id) === destino) || {}).Cliente || "";
      if (!window.confirm('Mover a unidade "' + unidade + '" e TODOS os dados dela para "' + nomeDestino + '"? Essa ação reorganiza os dados entre as empresas.')) return;
      bOk.disabled = true; bCancel.disabled = true; bOk.textContent = "Movendo…";
      try {
        const r = await window.BI.DB.moverUnidade(empresaIdOrigem, unidade, destino);
        fechar();
        try { window.alert('Unidade "' + unidade + '" movida para "' + nomeDestino + '" (' + ((r && r.movidos) || 0) + ' registros).'); } catch (e) {}
        try { renderizarTudo(); } catch (e) {}
      } catch (e) {
        bOk.disabled = false; bCancel.disabled = false; bOk.textContent = "Mover unidade";
        mostrarErro("Não foi possível mover a unidade: " + (e && e.message ? e.message : String(e)));
      }
    });
    linhaBtn.appendChild(bCancel); linhaBtn.appendChild(bOk); cx.appendChild(linhaBtn);
    ov.appendChild(cx); ov.addEventListener("click", (ev) => { if (ev.target === ov) fechar(); });
    document.body.appendChild(ov); sel.focus();
  }

  // V 2.43 (Alexandre): exclusão em CASCATA de AEP e de fator de risco, para não deixar ações/fatores
  // órfãos no Plano de Ação e na Gestão de Riscos. Mesma lógica da AET (excluirAET): ações "intocadas"
  // (sem responsável, datas, status ou evidência) são apagadas; ações já trabalhadas ficam como histórico
  // (e o filtro defensivo da lista do Plano de Ação esconde as que ficaram sem fator).
  function chavePostoCad(l) { return ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"].map((d) => l[d] || "").join("||"); }
  function acaoIntocadaCad(r) { return !r["Responsavel Acao"] && !r["E-mail Responsavel"] && !r["Dt Programada"] && !r["Dt Conclusao"] && (!r["Status Execucao"] || r["Status Execucao"] === "Nao iniciada") && !(Array.isArray(r.Evidencias) && r.Evidencias.length); }
  async function excluirAcoesDoFator(fatorId, soIntocadas) {
    const acoes = (window.BI.dados.planoAcao || []).filter((a) => a["Fator Risco Id"] === fatorId);
    for (const ac of acoes) { if (!soIntocadas || acaoIntocadaCad(ac)) await window.BI.DB.excluir("planoAcao", ac._id || ac.id); }
  }
  async function excluirFatorEmCascata(fator, soIntocadas) {
    await excluirAcoesDoFator(fator._id || fator.id, soIntocadas);
    await window.BI.DB.excluir("fatorRisco", fator._id || fator.id);
  }
  async function excluirAEPEmCascata(aep) {
    const id = aep._id || aep.id; const k = chavePostoCad(aep);
    // Só apaga os fatores do posto se NÃO sobrar outra AEP no mesmo posto (senão são dela).
    const outraNoPosto = (window.BI.dados.avaliacaoErgonomica || []).some((a) => (a._id || a.id) !== id && chavePostoCad(a) === k);
    if (!outraNoPosto) {
      const fatores = (window.BI.dados.fatorRisco || []).filter((f) => window.BI.Calc.origemDe(f) === "AEP" && chavePostoCad(f) === k);
      for (const f of fatores) await excluirFatorEmCascata(f, true);
    }
    await window.BI.DB.excluir("avaliacaoErgonomica", id);
  }

  function excluirRegistro(chave, id) {
    if (ehUsuarioCliente()) return;
    if (!window.BI.DB.estado.disponivel) return;
    // V 1.37: excluir a empresa-cliente apaga todos os dados dela
    // V 1.54 (Alexandre): excluir empresa manda para a LIXEIRA (rápido e restaurável);
    // a exclusão definitiva é feita depois, dentro da Lixeira. Os demais cadastros
    // continuam com exclusão direta.
    // V 1.70 (Alexandre): excluir um nível da hierarquia (Unidade/Setor/Posto/Cargo/Atividade)
    // leva junto TODOS os dados abaixo dele (avaliações, fatores, AET, plano, colaboradores...).
    // O Cliente continua indo para a Lixeira (exclusão completa já tratada pelo backend).
    const registro = (colecaoEmMemoria(chave) || []).find((r) => idDoRegistro(r) === id);
    const ehNivelComFilhos = !!NIVEL_CAMPO[chave] && chave !== "cliente" && chave !== "atividade";
    const campoNivel = NIVEL_CAMPO[chave];
    const msg = chave === "cliente"
      ? "Enviar esta empresa para a lixeira? Ela e os dados dela somem das telas, mas podem ser restaurados depois (a exclusão definitiva é feita dentro da Lixeira)."
      : ehNivelComFilhos
        ? `Excluir ${campoNivel === "Unidade" ? "esta unidade" : "este " + String(campoNivel).toLowerCase()} e TODOS os dados ligados a ela (avaliações, fatores de risco, AET, plano de ação e demais cadastros abaixo)? Essa ação não pode ser desfeita.`
        : "Excluir este registro definitivamente? Essa ação não pode ser desfeita.";
    if (!window.confirm(msg)) return;
    if (ehNivelComFilhos && registro) {
      cascataExcluirHierarquia(chave, registro).catch((e) => {
        mostrarErro("Erro ao excluir em cascata: " + (e && e.message ? e.message : String(e)));
      });
      return;
    }
    // V 2.43 (Alexandre): AEP e fator saem em cascata (não deixam ações/fatores órfãos).
    if (chave === "avaliacaoErgonomica" && registro) {
      excluirAEPEmCascata(registro).catch((e) => mostrarErro("Erro ao excluir a avaliação: " + (e && e.message ? e.message : String(e))));
      return;
    }
    if (chave === "fatorRisco" && registro) {
      excluirFatorEmCascata(registro, true).catch((e) => mostrarErro("Erro ao excluir o fator: " + (e && e.message ? e.message : String(e))));
      return;
    }
    window.BI.DB.excluir(chave, id).catch((e) => {
      mostrarErro("Erro ao excluir registro: " + (e && e.message ? e.message : String(e)));
    });
  }

  // Linhas de `chave` depois dos filtros globais do topo + a busca local da
  // tela de cadastro - fatorado pra fora de renderizarListaCadastro porque
  // selecionarTodosFiltrados() (selecao em bloco) precisa do MESMO conjunto
  // (nao so a pagina atual de 10) sem duplicar a logica de filtro/busca.
  // V 1.28 - AEP: numero, cadastro e ultima atualizacao (data e ergonomista).
  // Autor e datas vem da auditoria do servidor (_criadoEm/_criadoPor/_editadoEm/_editadoPor);
  // o e-mail do usuario vira o nome do ergonomista quando ele esta em Cadastro Interno › Ergonomistas.
  function nomeDoUsuario(email) {
    if (!email) return "—";
    const e = String(email).trim().toLowerCase();
    // V 2.10 (Alexandre): prefere o Nome cadastrado no usuário (login); se não houver,
    // cai para o Nome do ergonomista e, por fim, o próprio e-mail.
    const usr = (estadoUsuarios && Array.isArray(estadoUsuarios.lista) ? estadoUsuarios.lista : []).find((x) => String(x.Email || "").trim().toLowerCase() === e);
    if (usr && usr.Nome) return usr.Nome;
    const erg = (window.BI.dados.ergonomista || []).find((x) => String(x.Email || "").trim().toLowerCase() === e);
    return erg ? erg.Nome : email;
  }
  function nrAvaliacaoTexto(l) {
    const n = Number(l["Nr Avaliacao"]);
    return n ? "AEP-" + String(n).padStart(3, "0") : "—";
  }
  function dataCadastroAEP(l) {
    if (l._criadoEm) return String(l._criadoEm).slice(0, 10);
    return l["Data Avaliacao"] || "";
  }
  function dataAtualizacaoAEP(l) {
    const datas = [l._editadoEm, l._criadoEm].filter(Boolean).map((d) => String(d).slice(0, 10));
    return datas.length ? datas.sort().pop() : (l["Data Avaliacao"] || "");
  }
  function valorColuna(cfg, coluna, linha) {
    const f = cfg.colunasVirtuais && cfg.colunasVirtuais[coluna];
    return f ? f(linha) : linha[coluna];
  }

  // ------------------------------------------------------------------
  // V 1.28 - AEP: "Mais detalhes" organizado (identificacao, registro, rotina,
  // observacoes, inventario e historico de atualizacoes).
  // ------------------------------------------------------------------
  function abrirDetalhesAEP(linha) {
    const Calc = window.BI.Calc;
    const atual = (window.BI.dados.avaliacaoErgonomica || []).find((a) => a._id === linha._id) || linha;
    window.BI.Historico.abrirPainel(`Avaliação ${nrAvaliacaoTexto(atual)} · ${atual["Posto Trabalho"] || ""}`, (corpo, h) => {
      const { el, dh } = h;
      const secao = (titulo) => { const d = el("div", "aep-det-secao"); d.appendChild(el("div", "aep-det-secao-titulo", titulo)); corpo.appendChild(d); return d; };
      const grade = (pai, pares) => {
        const g = el("div", "aep-det-grade");
        pares.forEach(([rot, val, largo]) => {
          if (val == null || val === "") return;
          const c = el("div", "aep-det-item" + (largo ? " aep-det-largo" : ""));
          c.appendChild(el("div", "aep-det-rot", rot));
          c.appendChild(el("div", "aep-det-val", String(val)));
          g.appendChild(c);
        });
        if (!g.children.length) g.appendChild(el("div", "aep-det-vazio", "Não informado."));
        pai.appendChild(g);
      };
      const nome = nomeDoUsuario;

      grade(secao("Identificação"), [
        ["Nº da avaliação", nrAvaliacaoTexto(atual)], ["Cliente", atual.Cliente], ["Unidade", atual.Unidade], ["Setor", atual.Setor],
        ["Cargo", atual.Cargo], ["Posto de trabalho", atual["Posto Trabalho"]], ["Data da avaliação", atual["Data Avaliacao"] ? formatarDataBR(atual["Data Avaliacao"]) : ""],
      ]);
      grade(secao("Registro"), [
        ["Cadastrada em", atual._criadoEm ? dh(atual._criadoEm) : formatarDataBR(dataCadastroAEP(atual))],
        ["Cadastrada por", atual._criadoPor ? nome(atual._criadoPor) : "sem informação (registro anterior ao histórico)"],
        ["Última atualização", atual._editadoEm ? dh(atual._editadoEm) : formatarDataBR(dataAtualizacaoAEP(atual))],
        ["Atualizada por", nome(atual._editadoPor || atual._criadoPor)],
        ["Última alteração", atual["Ultima Atualizacao"]],
      ]);
      grade(secao("Rotina de trabalho"), [["Jornada", atual["Jornada de Trabalho"], true], ["Pausas", atual.Pausas, true], ["Rodízio", atual.Rodizio, true]]);
      grade(secao("Observações da avaliação"), [
        ["Descrição do setor", atual["Descricao Setor"], true], ["Atividade observada (tarefa real)", atual["Descricao Atividade Observada"], true],
        ["Características dos trabalhadores", atual["Caracteristicas Trabalhadores"], true], ["Histórico de acidentes", atual["Historico Acidentes"], true],
        ["Fotos", (atual.Fotos || []).length ? `${atual.Fotos.length} foto(s) anexada(s)` : ""],
      ]);

      // Inventario de riscos desta avaliacao
      const sInv = secao("Inventário de riscos");
      const fatores = (window.BI.dados.fatorRisco || []).filter((f) => mesmoPostoAEP(f, atual) && f["Existe Fator Risco"] === "Sim");
      if (!fatores.length) sInv.appendChild(el("div", "aep-det-vazio", "Nenhum fator de risco registrado. Use o botão \"Inventário de Riscos\" na linha da avaliação."));
      else {
        const t = el("table", "tabela-dados aep-det-tabela");
        const th = el("tr"); ["Grupo", "Fator", "Graduação", "Ações"].forEach((x) => th.appendChild(el("th", null, x)));
        const thead = el("thead"); thead.appendChild(th); t.appendChild(thead);
        const tb = el("tbody");
        fatores.slice().sort((a, b) => (Calc.GRUPOS_FATOR_RISCO.indexOf(a.Grupo) - Calc.GRUPOS_FATOR_RISCO.indexOf(b.Grupo)) || String(a.Fator).localeCompare(String(b.Fator))).forEach((f) => {
          const tr = el("tr");
          tr.appendChild(el("td", null, f.Grupo || ""));
          tr.appendChild(el("td", null, f.Fator || ""));
          const td = el("td", null, f["Graduacao Risco"] || "-");
          const hxG = f["Graduacao Risco"] ? Calc.corRiscoHex(f["Graduacao Risco"], f.Matriz) : ""; const cor = hxG ? "#" + hxG : (f["Graduacao Risco"] ? Calc.corStatus(f["Graduacao Risco"]) : ""); if (cor) { td.style.color = cor; td.style.fontWeight = "700"; }
          tr.appendChild(td);
          tr.appendChild(el("td", null, String(window.BI.Acoes ? window.BI.Acoes.acoesDoFator(f._id).length : 0)));
          tb.appendChild(tr);
        });
        t.appendChild(tb);
        const sc = el("div", "tabela-scroll"); sc.appendChild(t); sInv.appendChild(sc);
      }

      // Historico de atualizacoes (linha do tempo da auditoria do servidor)
      const sHist = secao("Histórico de atualizações");
      const hist = Array.isArray(atual._historico) ? atual._historico.slice().reverse() : [];
      if (!hist.length) sHist.appendChild(el("div", "aep-det-vazio", "Sem histórico registrado (avaliação anterior ao controle de histórico)."));
      const ROT = { "Data Avaliacao": "data da avaliação", "Jornada de Trabalho": "jornada", Pausas: "pausas", Rodizio: "rodízio", "Descricao Setor": "descrição do setor", "Descricao Atividade Observada": "atividade observada", "Caracteristicas Trabalhadores": "características dos trabalhadores", "Historico Acidentes": "histórico de acidentes", Fotos: "fotos", "Nr Avaliacao": "número", Atividade: "atividade" };
      hist.forEach((x) => {
        const item = el("div", "aep-det-hist");
        item.appendChild(el("div", "aep-det-hist-cab", `${dh(x.em)} · ${nome(x.por)}`));
        let texto;
        if (x.acao === "criou") texto = "Cadastrou a avaliação";
        else {
          const alts = (x.alteracoes || []);
          const inv = alts.find((a) => a.campo === "Ultima Atualizacao");
          const outros = alts.filter((a) => !["Ultima Atualizacao", "Ultima Atualizacao Em"].includes(a.campo)).map((a) => ROT[a.campo] || String(a.campo).toLowerCase());
          texto = [inv ? inv.para : "", outros.length ? "Editou: " + outros.join(", ") : ""].filter(Boolean).join(" · ") || "Atualizou a avaliação";
        }
        item.appendChild(el("div", "aep-det-hist-txt", texto));
        sHist.appendChild(item);
      });
    });
  }

  // ------------------------------------------------------------------
  // V 1.28 - Atualizacao das AEPs antigas (so Administrador): tira a atividade,
  // junta as avaliacoes do mesmo posto e cargo (mantem a mais recente e traz os
  // dados que faltarem das outras; os fatores das outras passam a ser dela) e
  // numera as avaliacoes que ainda nao tem numero.
  // ------------------------------------------------------------------
  const chaveAEP = (l) => ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"].map((k) => String(l[k] || "").trim().toLowerCase()).join("|");
  function pendenciasAEP() {
    const avs = window.BI.dados.avaliacaoErgonomica || [];
    const grupos = {};
    avs.forEach((a) => { (grupos[chaveAEP(a)] = grupos[chaveAEP(a)] || []).push(a); });
    const duplicadas = Object.values(grupos).filter((g) => g.length > 1);
    const comAtividade = avs.filter((a) => String(a.Atividade || "").trim());
    const semNumero = window.BI.DB.estado.modoApi ? avs.filter((a) => !Number(a["Nr Avaliacao"])) : [];
    const fatoresComAtividade = (window.BI.dados.fatorRisco || []).filter((f) => String(f.Atividade || "").trim());
    return { grupos, duplicadas, comAtividade, semNumero, fatoresComAtividade, total: duplicadas.length + comAtividade.length + semNumero.length + fatoresComAtividade.length };
  }
  // V 2.79 (Alexandre): banner "Organizar as avaliações (AEP) — uma por posto e cargo" REMOVIDO.
  // Postos/cargos iguais em UNIDADES diferentes são avaliações DISTINTAS e devem ficar como estão —
  // não se mescla/numera em lote nada mais. A chave da AEP já considera a Unidade; se duas análises
  // forem realmente iguais, ficam as duas do jeito que estão. O banner some de vez.
  function atualizarAvisoMigracaoAEP() {
    const cont = document.getElementById("aep-migracao");
    if (!cont) return;
    cont.hidden = true; cont.innerHTML = "";
  }
  function semInternos(l) { const o = {}; Object.keys(l).forEach((k) => { if (k[0] !== "_" && k !== "id") o[k] = l[k]; }); return o; }
  async function migrarAEPs(progresso) {
    const DB = window.BI.DB;
    const recente = (a) => [a._editadoEm, a._criadoEm, a["Data Avaliacao"]].filter(Boolean).map((x) => String(x)).sort().pop() || "";
    const CAMPOS_TEXTO = ["Data Avaliacao", "Jornada de Trabalho", "Pausas", "Rodizio", "Descricao Setor", "Descricao Atividade Observada", "Caracteristicas Trabalhadores", "Historico Acidentes"];
    let p = pendenciasAEP(), n = 0;
    // 1) junta as avaliacoes do mesmo posto e cargo
    for (const g of p.duplicadas) {
      const ord = g.slice().sort((a, b) => recente(b).localeCompare(recente(a)));
      const fica = ord[0], saem = ord.slice(1);
      const dados = semInternos(fica);
      saem.forEach((o) => {
        CAMPOS_TEXTO.forEach((k) => { if (!String(dados[k] || "").trim() && String(o[k] || "").trim()) dados[k] = o[k]; });
        if (Array.isArray(o.Fotos) && o.Fotos.length) dados.Fotos = (dados.Fotos || []).concat(o.Fotos.filter((f) => !(dados.Fotos || []).some((x) => x && f && x.chave === f.chave)));
      });
      dados.Atividade = null;
      dados["Ultima Atualizacao"] = `Avaliações do mesmo posto e cargo juntadas (${g.length})`;
      progresso(`Juntando avaliações… ${++n} de ${p.duplicadas.length}`);
      await DB.salvar("avaliacaoErgonomica", fica._id, dados);
      for (const o of saem) await DB.excluir("avaliacaoErgonomica", o._id);
    }
    // 2) tira a atividade das avaliacoes e dos fatores
    p = pendenciasAEP(); n = 0;
    for (const a of p.comAtividade) {
      progresso(`Tirando a atividade das avaliações… ${++n} de ${p.comAtividade.length}`);
      await DB.salvar("avaliacaoErgonomica", a._id, Object.assign(semInternos(a), { Atividade: null }));
    }
    n = 0;
    for (const f of p.fatoresComAtividade) {
      progresso(`Atualizando o inventário… ${++n} de ${p.fatoresComAtividade.length}`);
      await DB.salvar("fatorRisco", f._id, Object.assign(semInternos(f), { Atividade: null }));
    }
    // 3) numera por empresa, na ordem de cadastro
    p = pendenciasAEP();
    if (p.semNumero.length) {
      const porCliente = {};
      (window.BI.dados.avaliacaoErgonomica || []).forEach((a) => { (porCliente[a.Cliente] = porCliente[a.Cliente] || []).push(a); });
      n = 0;
      for (const cli of Object.keys(porCliente)) {
        const lista = porCliente[cli];
        let prox = Math.max(0, ...lista.map((a) => Number(a["Nr Avaliacao"]) || 0)) + 1;
        const sem = lista.filter((a) => !Number(a["Nr Avaliacao"])).sort((a, b) => String(dataCadastroAEP(a)).localeCompare(String(dataCadastroAEP(b))));
        for (const a of sem) {
          progresso(`Numerando as avaliações… ${++n} de ${p.semNumero.length}`);
          await DB.salvar("avaliacaoErgonomica", a._id, Object.assign(semInternos(a), { "Nr Avaliacao": prox++ }));
        }
      }
    }
  }

  function linhasFiltradasCadastro(chave) {
    if (COLECOES_COM_ORIGEM.hasOwnProperty(chave)) carimbarOrigens();
    const cfg = CADASTROS_CONFIG[chave];
    const estado = estadoCadastro[chave];
    const linhasBrutas = window.BI.dados[chave] || [];
    let linhas = window.BI.Calc.filtrar(linhasBrutas, window.BI.filtros, cfg.camposData);
    // V 1.34: a tabela de AETs anexadas nao lista as AETs feitas no modulo (essas ficam no painel acima)
    if (chave === "aet") linhas = linhas.filter((l) => l["Tipo Registro"] !== "AET");
    if (cfg.filtrarLinhas) linhas = linhas.filter(cfg.filtrarLinhas);
    const totalFiltrado = linhas.length;
    if (estado.busca) {
      const termo = estado.busca.toLowerCase();
      linhas = linhas.filter((l) => cfg.colunasTabela.some((c) => String(valorColuna(cfg, c, l) || "").toLowerCase().includes(termo)));
    }
    return { linhasBrutas, linhas, totalFiltrado };
  }

  // V 1.2 - situacao da evidencia de uma acao do Plano de Acao.
  function textoEvidenciaAcao(linha) {
    const n = (linha.Evidencias || []).length;
    const concluida = !!(linha["Dt Conclusao"] || linha["Status Execucao"] === "Concluida");
    if (n) return `Anexada (${n})`;
    // V 2.77 (Alexandre): evidência DIGITADA (ações administrativas sem foto).
    if (String(linha["Evidencia Descrita"] || "").trim().length >= 10) return "Descrita";
    if (!concluida) return "-";
    const d = linha._dispensa;
    if (d && !d.regularizadaEm) return `Pendente até ${window.BI.Datas.isoParaBR(d.prazo)}`;
    return "Sem evidência";
  }

  // V 1.28: painel acima do historico de laudos - para qual cliente (filtro
  // geral) o laudo sai, quantas AEPs ele tem e o botao "Emitir laudo".
  function atualizarPainelEmissaoLaudo() {
    const el = document.getElementById("laudo-emissao");
    if (!el) return;
    const sel = (window.BI.filtros && window.BI.filtros.Cliente) || [];
    el.innerHTML = "";
    const txt = document.createElement("div");
    txt.className = "laudo-emissao-texto";
    if (sel.length === 1) {
      const nAep = (window.BI.dados.avaliacaoErgonomica || []).filter((a) => a.Cliente === sel[0]).length;
      const nLaudos = (window.BI.dados.laudo || []).filter((l) => l.Cliente === sel[0]).length;
      const forte = document.createElement("strong");
      forte.textContent = sel[0];
      txt.appendChild(forte);
      txt.appendChild(document.createTextNode(` · ${nAep} AEP(s) cadastrada(s) · ${nLaudos} laudo(s) emitido(s). Abaixo, o histórico de laudos deste cliente.`));
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "btn-cad-primario";
      btn.textContent = "📄 Emitir laudo atual";
      btn.disabled = !nAep;
      btn.title = nAep ? "Emite o laudo com as AEPs e o inventário atuais (empresa toda ou um recorte)" : "Cadastre ao menos uma AEP deste cliente";
      btn.addEventListener("click", () => abrirFormNovo("laudo"));
      el.appendChild(txt); el.appendChild(btn);
    } else {
      txt.textContent = sel.length > 1
        ? "Vários clientes no filtro geral. Para emitir, escolha um único cliente no filtro (ou selecione o cliente no formulário). O histórico abaixo mostra os laudos dos clientes filtrados."
        : "Selecione um cliente no filtro geral (topo da página) para emitir o laudo dele e ver o histórico de laudos já emitidos.";
      el.appendChild(txt);
    }
  }

  function ehAdministradorAtual() { const i = window.BI.DB && window.BI.DB.estado.identidade; return !!(i && i.papel === "Administrador"); }
  // V 1.41: ferramentas de apresentação (empresa de exemplo) só para o Alexandre.
  function ehUsuarioAlexandre() { const i = window.BI.DB && window.BI.DB.estado.identidade; return !!(i && String(i.email || "").toLowerCase() === "alexandre.berloffa@elevalife.com.br"); }
  // V 1.37: dados de empresas excluidas (antes da exclusao completa) - lista e apaga, so Administrador.
  async function abrirLimpezaOrfaos() {
    if (!ehAdministradorAtual()) return;
    const fundo = document.createElement("div"); fundo.className = "aet-modal-fundo";
    const cx = document.createElement("div"); cx.className = "aet-modal orfaos-modal"; fundo.appendChild(cx);
    const tit = document.createElement("div"); tit.className = "aet-modal-titulo"; tit.textContent = "Dados de empresas excluídas"; cx.appendChild(tit);
    const corpo = document.createElement("div"); corpo.textContent = "Procurando dados de empresas que não estão mais cadastradas…"; cx.appendChild(corpo);
    const barra = document.createElement("div"); barra.className = "reav-barra";
    const bF = document.createElement("button"); bF.type = "button"; bF.className = "btn-cad-secundario"; bF.textContent = "Fechar"; bF.addEventListener("click", () => fundo.remove());
    barra.appendChild(bF); cx.appendChild(barra); document.body.appendChild(fundo);
    const NOMES = { unidade: "unidades", setor: "setores/GHE", cargo: "cargos", posto: "postos", atividade: "atividades", planoAcao: "ações do Plano", avaliacaoErgonomica: "AEP", fatorRisco: "fatores do Inventário", laudo: "laudos", aet: "AET", colaborador: "colaboradores", absenteismo: "absenteísmo", diasUteis: "HHT/dias úteis", mapaRisco: "mapa de risco", compativeis: "compatíveis" };
    let algoApagado = false;
    async function listar() {
      corpo.innerHTML = "";
      let lista;
      try {
        const r = await fetch("/api/manutencao/orfaos", { credentials: "same-origin" });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || "Falha (" + r.status + ")");
        lista = (await r.json()).empresas || [];
      } catch (e) { corpo.textContent = "Não foi possível consultar: " + (e && e.message ? e.message : e); return; }
      if (!lista.length) { corpo.textContent = "Nenhum dado de empresa excluída. Está tudo limpo."; return; }
      const p = document.createElement("p"); p.className = "aet-nota"; p.textContent = "Estas empresas já foram excluídas, mas os dados abaixo ainda estão no banco (exclusões feitas antes da V 1.37). Apagar remove os registros e as fotos/arquivos de forma definitiva."; corpo.appendChild(p);
      lista.forEach((e) => {
        const l = document.createElement("div"); l.className = "orfaos-linha";
        const t = document.createElement("div");
        const b = document.createElement("strong"); b.textContent = e.Cliente || "(empresa sem nome)"; t.appendChild(b);
        const d = document.createElement("div"); d.className = "aet-nota"; d.textContent = `${e.total} registro(s): ` + Object.keys(e.porColecao).map((k) => `${e.porColecao[k]} ${NOMES[k] || k}`).join(", "); t.appendChild(d);
        l.appendChild(t);
        const bx = document.createElement("button"); bx.type = "button"; bx.className = "btn-excluir"; bx.textContent = "Apagar dados";
        bx.addEventListener("click", async () => {
          if (!window.confirm(`Apagar definitivamente os ${e.total} registro(s) da empresa excluída “${e.Cliente || e.EmpresaId}”?`)) return;
          bx.disabled = true; bx.textContent = "Apagando…";
          try {
            for (let i = 0; i < 200; i++) {
              const r = await fetch("/api/manutencao/orfaos", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ EmpresaId: e.EmpresaId }) });
              const j = await r.json().catch(() => ({}));
              if (!r.ok) throw new Error(j.erro || "Falha (" + r.status + ")");
              if (!j.restante) break;
            }
            algoApagado = true; await listar();
          } catch (err) { bx.disabled = false; bx.textContent = "Apagar dados"; window.alert("Não foi possível apagar: " + (err && err.message ? err.message : err)); }
        });
        l.appendChild(bx); corpo.appendChild(l);
      });
    }
    bF.addEventListener("click", () => { if (algoApagado && window.BI.DB.recarregarTudo) window.BI.DB.recarregarTudo(); });
    await listar();
  }

  // V 1.41: Lixeira de empresas - excluídas mas restauráveis; expurgo automático após 30 dias.
  async function abrirLixeira() {
    if (!ehAdministradorAtual()) return;
    const fundo = document.createElement("div"); fundo.className = "aet-modal-fundo";
    const cx = document.createElement("div"); cx.className = "aet-modal orfaos-modal"; fundo.appendChild(cx);
    const tit = document.createElement("div"); tit.className = "aet-modal-titulo"; tit.textContent = "Lixeira de empresas"; cx.appendChild(tit);
    const corpo = document.createElement("div"); corpo.textContent = "Carregando a lixeira…"; cx.appendChild(corpo);
    const barra = document.createElement("div"); barra.className = "reav-barra";
    const bF = document.createElement("button"); bF.type = "button"; bF.className = "btn-cad-secundario"; bF.textContent = "Fechar";
    barra.appendChild(bF); cx.appendChild(barra); document.body.appendChild(fundo);
    let mudou = false;
    const PRAZO = 30;
    async function listar() {
      corpo.innerHTML = "";
      let lista;
      try {
        const r = await fetch("/api/cliente?lixeira=1", { credentials: "same-origin" });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || "Falha (" + r.status + ")");
        lista = await r.json();
      } catch (e) { corpo.textContent = "Não foi possível carregar a lixeira: " + (e && e.message ? e.message : e); return; }
      if (!lista.length) { corpo.textContent = "A lixeira está vazia. Empresas excluídas aparecem aqui e podem ser restauradas por até 30 dias."; return; }
      const p = document.createElement("p"); p.className = "aet-nota"; p.textContent = "Empresas excluídas. Os dados ficam guardados e podem ser restaurados. Após 30 dias na lixeira, a empresa é apagada definitivamente de forma automática."; corpo.appendChild(p);
      lista.forEach((e) => {
        const l = document.createElement("div"); l.className = "orfaos-linha";
        const t = document.createElement("div");
        const b = document.createElement("strong"); b.textContent = e.Cliente || "(empresa sem nome)"; t.appendChild(b);
        const d = document.createElement("div"); d.className = "aet-nota";
        const dias = e.ExcluidaEm ? Math.max(0, PRAZO - Math.floor((Date.now() - new Date(e.ExcluidaEm).getTime()) / 86400000)) : PRAZO;
        d.textContent = `Excluída em ${e.ExcluidaEm ? formatarDataBR(e.ExcluidaEm.slice(0, 10)) : "—"}${e.ExcluidaPor ? " por " + e.ExcluidaPor : ""} · apaga de vez em ${dias} dia(s)`;
        t.appendChild(d); l.appendChild(t);
        const acoes = document.createElement("div"); acoes.className = "lixeira-acoes";
        const bR = document.createElement("button"); bR.type = "button"; bR.className = "btn-cad-secundario"; bR.textContent = "↩ Restaurar";
        bR.addEventListener("click", async () => {
          bR.disabled = true; bR.textContent = "Restaurando…";
          try {
            const r = await fetch("/api/cliente/" + encodeURIComponent(e.id), { method: "PUT", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({}, e, { Excluida: false, ExcluidaEm: null, ExcluidaPor: null })) });
            if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || "Falha (" + r.status + ")");
            mudou = true; await listar();
          } catch (err) { bR.disabled = false; bR.textContent = "↩ Restaurar"; window.alert("Não foi possível restaurar: " + (err && err.message ? err.message : err)); }
        });
        const bX = document.createElement("button"); bX.type = "button"; bX.className = "btn-excluir"; bX.textContent = "Excluir definitivamente";
        bX.addEventListener("click", async () => {
          if (!window.confirm(`Apagar DEFINITIVAMENTE a empresa “${e.Cliente || e.id}” e TODOS os seus dados? Esta ação não pode ser desfeita.`)) return;
          bX.disabled = true; bX.textContent = "Apagando…";
          try {
            for (let i = 0; i < 200; i++) {
              const r = await fetch("/api/cliente/" + encodeURIComponent(e.id) + "?definitivo=1", { method: "DELETE", credentials: "same-origin" });
              if (r.status === 202) continue;
              if (!r.ok && r.status !== 204) throw new Error((await r.json().catch(() => ({}))).erro || "Falha (" + r.status + ")");
              break;
            }
            mudou = true; await listar();
          } catch (err) { bX.disabled = false; bX.textContent = "Excluir definitivamente"; window.alert("Não foi possível apagar: " + (err && err.message ? err.message : err)); }
        });
        acoes.appendChild(bR); acoes.appendChild(bX); l.appendChild(acoes); corpo.appendChild(l);
      });
    }
    bF.addEventListener("click", () => { fundo.remove(); if (mudou && window.BI.DB.recarregarTudo) window.BI.DB.recarregarTudo(); });
    await listar();
  }

  // V 1.41: empresa ElevaLife de EXEMPLO (apresentação) - só para o Alexandre.
  // Cria tudo pela própria API (no navegador): cadastro, colaboradores, AEP com
  // inventário, AET, Plano de Ação, absenteísmo, restritos e Riscos Psicossociais.
  async function criarEmpresaExemploElevaLife(botao, opcoes) {
    opcoes = opcoes || {};
    const silencioso = !!opcoes.silencioso; // V 2.87: entrada no modo demo chama sem confirm/alert.
    if (!ehAdministradorAtual()) return false;
    if (!window.BI.DB.estado.disponivel || window.BI.DB.estado.somenteLeitura) { if (!silencioso) window.alert("Banco indisponível nesta visualização."); else throw new Error("Banco indisponível nesta visualização."); return false; }
    if (!silencioso && !window.confirm("Criar a “Empresa Demonstrativa” COMPLETA (2 unidades, AEP + AET em todos os postos, Psicossocial, Absenteísmo 2026, Restritos, colaboradores, taxa de frequência, laudos, ações de absenteísmo e cases)? Se já existir, é recriada do zero.")) return false;
    const api = async (method, path, body) => {
      const r = await fetch("/api" + path, { method, credentials: "same-origin", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
      const t = await r.text(); let d; try { d = JSON.parse(t); } catch (e) { d = t; }
      if (!r.ok) throw new Error((d && d.erro) || ("Falha " + r.status + " em " + path));
      return d;
    };
    const fila = [];
    const q = (path, body) => fila.push({ path, body });
    const setBtn = (t) => { if (botao) { botao.disabled = true; botao.textContent = t; } if (opcoes.aoProgresso) { try { opcoes.aoProgresso(t); } catch (e) { /* */ } } };
    async function flush(label) {
      const CONC = 12; const total = fila.length;
      for (let i = 0; i < total; i += CONC) {
        await Promise.all(fila.slice(i, i + CONC).map((op) => api("POST", op.path, op.body)));
        if (label) setBtn(label + " " + Math.min(i + CONC, total) + "/" + total);
      }
      fila.length = 0;
    }
    const Calc = window.BI.Calc;
    const cid = "empresa-demo", eidP = "e_sige-" + cid, CLI = "Empresa Demonstrativa", MZ = "Matriz 5x5";
    const base = { EmpresaId: cid, Cliente: CLI };
    const diasAtras = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
    const mesKey = (m) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - m); return d.toISOString().slice(0, 7); };
    const diaNoMes = (m, dia) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - m); d.setDate(dia); return d.toISOString().slice(0, 10); };
    const MESES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; // últimos ~11 meses (2026 até hoje)
    const FAIXAS = [
      { prob: "Muito Baixa", crit: "Muito Baixa" }, { prob: "Muito Baixa", crit: "Baixa" }, { prob: "Muito Baixa", crit: "Alta" },
      { prob: "Baixa", crit: "Muito Alta" }, { prob: "Media", crit: "Muito Alta" },
    ];
    const FATORES = [
      { grupo: "Posturas e movimentos", fator: "Posturas e movimentos desconfortáveis", seg: "Coluna", circ: "Execução de tarefas com tronco flexionado e rotacionado.", cons: "Desconforto e dor lombar.", medida: "Orientação postural.", ctrl: "Pausas e orientação durante a jornada." },
      { grupo: "Tipo de trabalho", fator: "Levantar e carregar objetos pesados", seg: "Coluna", circ: "Levantamento manual de cargas acima de 20 kg.", cons: "Sobrecarga lombar.", medida: "Uso de paleteira.", ctrl: "Treinamento de levantamento de cargas." },
      { grupo: "Tipo de trabalho", fator: "Trabalho repetitivo (ciclos idênticos, menores que 30 seg)", seg: "Punho", circ: "Montagem com ciclos curtos e repetitivos.", cons: "LER/DORT em membros superiores.", medida: "Rodízio de atividades.", ctrl: "Pausas programadas." },
      { grupo: "Influência do espaço de trabalho e fatores da tarefa", fator: "Altura e dimensões inadequadas da superfície de trabalho", seg: "Ombro", circ: "Bancada acima da altura dos cotovelos.", cons: "Tensão em ombros e pescoço.", medida: "Ajuste de bancada.", ctrl: "Adequação do mobiliário." },
      { grupo: "Influência de fatores do meio ambiente", fator: "Vibração em todo o corpo ou vibração na mão e braço", seg: "Membros Superiores", circ: "Operação de ferramentas vibratórias.", cons: "Síndrome mão-braço.", medida: "Luvas antivibração.", ctrl: "Revezamento de operadores." },
      { grupo: "Jornada de trabalho e concentração no trabalho", fator: "Longas e frequentes horas extras de trabalho (>2h/dia e >2x na semana)", seg: "Corpo Todo", circ: "Jornadas prolongadas com horas extras frequentes.", cons: "Fadiga acumulada.", medida: "Gestão de jornada.", ctrl: "Dimensionamento de equipe." },
    ];
    const PSICO_FATS = [
      { grupo: "Influência do fator psicossocial", fator: "Pressão de tempo e altas demandas", circ: "Metas e prazos exigentes.", cons: "Estresse ocupacional." },
      { grupo: "Influência do fator psicossocial", fator: "Sobrecarga ou subcarga mental", circ: "Volume de trabalho acima do dimensionado.", cons: "Fadiga mental." },
      { grupo: "Influência do fator psicossocial", fator: "Estresse relacionado ao trabalho", circ: "Clima organizacional e demandas conflitantes.", cons: "Ansiedade e desgaste." },
    ];
    const PSICO_DIMS = ["Demandas", "Controle", "Apoio da chefia", "Apoio dos colegas", "Relacionamentos", "Cargo", "Comunicação e mudanças"];
    const CLASSES_G = { 1: ["CRITICO", "CRITICO", "ALTO", "ALTO", "CRITICO", "ALTO", "MODERADO"], 2: ["ALTO", "ALTO", "MODERADO", "ALTO", "MODERADO", "MODERADO", "MODERADO"], 3: ["MODERADO", "MODERADO", "MODERADO", "BAIXO", "MODERADO", "MODERADO", "BAIXO"], 4: ["MODERADO", "BAIXO", "BAIXO", "BAIXO", "MODERADO", "BAIXO", "BAIXO"], 5: ["BAIXO", "BAIXO", "BAIXO", "BAIXO", "BAIXO", "MODERADO", "BAIXO"] };
    const SCORE_CLASSE = { CRITICO: "4.4", ALTO: "3.5", MODERADO: "2.6", BAIXO: "1.6" };
    const classeDominante = (arr) => { const c = {}; arr.forEach((x) => (c[x] = (c[x] || 0) + 1)); return Object.keys(c).sort((a, b) => c[b] - c[a])[0]; };
    const TIPOS = ["Organizacional", "Engenharia", "Eliminacao"];
    const RESP = ["Carlos Ferreira (SESMT)", "Mariana Lopes (Produção)", "Equipe de Manutenção", "Ana Paula (RH)", "João Batista (Engenharia)"];
    const acaoTexto = (tipo, cat) => tipo === "Eliminacao" ? "Eliminar a fonte do risco (" + String(cat.fator).toLowerCase() + ") por meio de alteração de processo ou engenharia." : tipo === "Engenharia" ? "Adequar o posto de trabalho: " + cat.medida + " Reavaliar após a implantação." : "Implementar pausas programadas e rodízio; orientar a equipe quanto a " + String(cat.medida).toLowerCase();
    let EVID = null;
    const semEvid = { statusExec: "Concluida", campos: { "Justificativa Sem Evidencia": "Ação concluída e verificada em campo; evidência fotográfica a anexar (registro de demonstração).", "Prazo Evidencia": diasAtras(-60) } };
    const comEvid = (prog, concl) => EVID ? { statusExec: "Concluida", campos: { "Dt Programada": prog, "Dt Conclusao": concl, Evidencias: [Object.assign({ legenda: "Evidência da conclusão (demonstração)", tipoConteudo: "image/png", data: concl }, EVID)] } } : { statusExec: "Concluida", campos: Object.assign({ "Dt Programada": prog, "Dt Conclusao": concl }, semEvid.campos) };
    const acaoCampos = (cenario) => {
      switch (cenario) {
        case 1: return { statusExec: "Em andamento", campos: { "Dt Programada": diasAtras(-30) } };
        case 2: return { statusExec: "Em andamento", campos: { "Dt Programada": diasAtras(25) } };
        case 3: return comEvid(diasAtras(20), diasAtras(25));
        case 4: return comEvid(diasAtras(40), diasAtras(10));
        case 5: return { statusExec: "Concluida", campos: { "Dt Programada": diasAtras(30), "Dt Conclusao": diasAtras(12), "Justificativa Sem Evidencia": "Ação concluída; evidência fotográfica pendente de anexação (registro de demonstração).", "Prazo Evidencia": diasAtras(-20) } };
        default: return { statusExec: "Nao iniciada", campos: {} };
      }
    };
    // 2 unidades, 5 setores/unidade, 3 postos/setor = 15 postos por unidade (30 no total). TODO setor é GHE
    // (gestão integrada: o mesmo setor serve AEP, AET e Psicossocial). g = faixa de risco psicossocial.
    const UNIDADES = [
      { un: "Unidade Industrial", setores: [
        { setor: "Produção", g: 1, postos: [["Linha de Montagem A", "Operador de Produção"], ["Prensa Hidráulica", "Prensista"], ["Injetora", "Operador de Injetora"]] },
        { setor: "Logística", g: 2, postos: [["Expedição", "Conferente"], ["Empilhadeira", "Operador de Empilhadeira"], ["Separação", "Separador"]] },
        { setor: "Manutenção", g: 3, postos: [["Mecânica", "Mecânico de Manutenção"], ["Elétrica", "Eletricista de Manutenção"], ["Caldeiraria", "Caldeireiro"]] },
        { setor: "Qualidade", g: 4, postos: [["Inspeção", "Inspetor de Qualidade"], ["Laboratório", "Analista de Laboratório"], ["Metrologia", "Metrologista"]] },
        { setor: "Solda", g: 2, postos: [["Solda MIG", "Soldador"], ["Corte Plasma", "Operador de Corte"], ["Esmerilhamento", "Esmerilhador"]] },
      ] },
      { un: "Unidade Administrativa", setores: [
        { setor: "Comercial", g: 4, postos: [["Vendas Internas", "Vendedor Interno"], ["Atendimento", "Assistente Comercial"], ["Pós-venda", "Analista de Pós-venda"]] },
        { setor: "Financeiro", g: 5, postos: [["Contas a Pagar", "Analista Financeiro"], ["Contabilidade", "Auxiliar Contábil"], ["Faturamento", "Assistente de Faturamento"]] },
        { setor: "Tecnologia da Informação", g: 5, postos: [["Suporte", "Analista de Suporte"], ["Desenvolvimento", "Desenvolvedor"], ["Infraestrutura", "Administrador de Redes"]] },
        { setor: "Recursos Humanos", g: 3, postos: [["Departamento Pessoal", "Analista de DP"], ["Recrutamento", "Analista de RH"], ["Treinamento", "Analista de Treinamento"]] },
        { setor: "Atendimento", g: 3, postos: [["Recepção", "Recepcionista"], ["Call Center", "Operador de Telemarketing"], ["Compras", "Comprador"]] },
      ] },
    ];
    // lista plana de setores e de postos (todo posto terá AEP e AET)
    const SETORES = []; const POSTOS = [];
    UNIDADES.forEach((u) => u.setores.forEach((s) => { SETORES.push({ un: u.un, setor: s.setor, g: s.g }); s.postos.forEach(([posto, cargo]) => POSTOS.push({ un: u.un, setor: s.setor, g: s.g, posto, cargo })); }));
    const niveis = Calc.niveisDaMatriz(MZ);
    // V 2.50: segmentos usam regioes VALIDAS do diagrama (antes havia "Coluna",
    // "Membros Superiores/Inferiores", que nao existem no corpo e nao eram contados).
    const CIDS = [["M54.5", "Lombar"], ["M75.1", "Ombro Direito"], ["M65.9", "Punho Direito"], ["M23.2", "Joelho Direito"], ["M54.2", "Cervical"], ["M51.1", "Dorsal"], ["G56.0", "Punho Esquerdo"], ["M70.0", "Mao Esquerda"], ["M77.1", "Cotovelo Direito"], ["M62.6", "Quadril Esquerdo"]];
    let nAEP = 0, nFat = 0, nAc = 0, fatSeq = 0, nrAcao = 0, acCenario = 0, nAET = 0, aetFatSeq = 0;
    try {
      setBtn("Limpando demo anterior…");
      await purgarExemplo(api, cid, eidP);

      setBtn("Criando empresa…");
      const servicos = (typeof SERVICOS_SIGE !== "undefined" && Array.isArray(SERVICOS_SIGE)) ? SERVICOS_SIGE.map((s) => (s && s.valor) ? s.valor : s) : ["aep", "aet", "psicossocial", "ergo", "registro", "medocup", "compativeis"];
      await api("POST", "/cliente", { id: cid, EmpresaId: cid, Cliente: CLI, "Matriz Risco": MZ, Servicos: servicos, CNPJ: "11.222.333/0001-44", Cidade: "São Paulo", Estado: "SP", Logradouro: "Av. Demonstração", Numero: "500", CNAE: "2599-3/99", "Grau Risco NR4": "3" });

      setBtn("Preparando evidência…");
      try {
        if (typeof document !== "undefined" && window.BI.DB && window.BI.DB.enviarArquivo) {
          const cnv = document.createElement("canvas"); cnv.width = 480; cnv.height = 320;
          const g = cnv.getContext("2d"); g.fillStyle = "#eef1f6"; g.fillRect(0, 0, 480, 320); g.fillStyle = "#6b2f37"; g.font = "bold 22px sans-serif"; g.fillText("Evidência (demonstração)", 50, 150); g.font = "14px sans-serif"; g.fillStyle = "#555"; g.fillText("Empresa Demonstrativa · SIGE", 50, 185);
          const blob = await new Promise((res) => cnv.toBlob(res, "image/png"));
          if (blob) EVID = await window.BI.DB.enviarArquivo("planoAcao", cid, new File([blob], "evidencia-demo.png", { type: "image/png" }));
        }
      } catch (e) { console.warn("Evidência demo", e); EVID = null; }

      // ---- Cadastro: unidades, setores (todos GHE), cargos (COM Posto Trabalho) e postos ----
      Array.from(new Set(SETORES.map((s) => s.un))).forEach((u) => q("/unidade", Object.assign({ id: "demo-un-" + slugLocal(u), Unidade: u }, base)));
      for (const s of SETORES) q("/setor", Object.assign({ id: "demo-se-" + slugLocal(s.un + s.setor), Unidade: s.un, Setor: s.setor, "Tipo Setor": "GHE" }, base));
      for (const p of POSTOS) {
        q("/cargo", Object.assign({ id: "demo-cg-" + slugLocal(p.un + p.setor + p.posto + p.cargo), Unidade: p.un, Setor: p.setor, "Posto Trabalho": p.posto, Cargo: p.cargo }, base));
        q("/posto", Object.assign({ id: "demo-po-" + slugLocal(p.un + p.setor + p.posto), Unidade: p.un, Setor: p.setor, "Posto Trabalho": p.posto, Cargo: p.cargo }, base));
      }
      await flush("Cadastro…");

      // ---- Para CADA posto: AEP (completa) + AET (completa) + fatores e ações (variados, todos completos) ----
      setBtn("Avaliações, fatores e ações…");
      POSTOS.forEach((p, idx) => {
        const chave = { Unidade: p.un, Setor: p.setor, "Posto Trabalho": p.posto, Cargo: p.cargo };
        const concluida = idx % 3 === 0;
        // AEP
        q("/avaliacaoErgonomica", Object.assign({
          id: "demo-aep-" + (++nAEP), "Nr Avaliacao": nAEP, Cargos: [p.cargo], "Data Avaliacao": diasAtras(300 - idx * 8),
          "Status Avaliacao": concluida ? "Concluída" : "A validar", "Dt Conclusao Avaliacao": concluida ? diasAtras(290 - idx * 8) : "",
          "Jornada de Trabalho": "De segunda a sexta-feira, das 07h às 17h.", Pausas: "1 hora de almoço e duas pausas de 10 minutos.", Rodizio: idx % 2 ? "Há rodízio entre os postos do setor." : "Não há rodízio formal.",
          "Descricao Setor": "Setor de " + p.setor + " da " + p.un + ".", "Descricao Atividade Observada": "Atividades típicas do posto " + p.posto + " (" + p.cargo + ").",
          "Caracteristicas Trabalhadores": "Equipe mista, maioria com mais de 2 anos de casa.", "Historico Acidentes": idx % 5 === 0 ? "Afastamento por lombalgia registrado no último ano." : "Sem histórico relevante.",
        }, base, chave));
        const nF = 2 + (idx % 3); // 2 a 4 fatores (todos completos)
        for (let k = 0; k < nF; k++) {
          const faixa = FAIXAS[(idx + k) % FAIXAS.length];
          const cat = FATORES[fatSeq % FATORES.length];
          const grad = Calc.nivelDaMatriz(MZ, faixa.prob, faixa.crit);
          const pont = Calc.pontuacaoDaMatriz ? Calc.pontuacaoDaMatriz(MZ, faixa.prob, faixa.crit) : null;
          const fid = "demo-fat-" + (++fatSeq);
          q("/fatorRisco", Object.assign({
            id: fid, Grupo: cat.grupo, Fator: cat.fator, "Existe Fator Risco": "Sim",
            "Circunstancia Geradora": cat.circ, Consequencia: cat.cons, "Medida Controle Existente": cat.medida, "Controles Administrativos": cat.ctrl,
            Criticidade: faixa.crit, Probabilidade: faixa.prob, "Pontuacao Risco": pont, "Graduacao Risco": grad, "Graduacao Inicial": grad, Matriz: MZ,
            Status: "Em andamento", "Segmento Corporal": cat.seg, "Dt Identificacao": diasAtras(300 - idx * 8), Origem: "AEP",
          }, base, chave));
          nFat++;
          const gradIdx = niveis.indexOf(grad);
          const nA = gradIdx <= 0 ? 1 : 1 + ((idx + k) % 3);
          for (let a = 0; a < nA; a++) {
            const tipo = TIPOS[acCenario % TIPOS.length];
            const sc = acaoCampos(acCenario % 6); acCenario++;
            const alvoNivel = tipo === "Eliminacao" ? "Eliminado" : niveis[Math.max(0, gradIdx - 1 - (a % 2))];
            q("/planoAcao", Object.assign({
              id: "demo-ac-" + (++nrAcao), Origem: "AEP", "Nr Acao": nrAcao, "Fator Risco Id": fid, "Fator Risco Nome": cat.fator,
              "Tipo Acao": tipo, "Acao Recomendada": acaoTexto(tipo, cat), "Categoria Acao": (window.BI.Acoes ? window.BI.Acoes.categoriaDoTipo(tipo) : "Administrativa"), "Gestao Acao": a % 2 ? "Cliente" : "ElevaLife",
              "Segmento Corporal": cat.seg, "Risco Atual Segmento": grad, "Reduz Risco": "Sim", "Risco Apos Acao": alvoNivel, Complexidade: ["Baixa", "Media", "Alta"][a % 3],
              "Responsavel Acao": RESP[nrAcao % RESP.length], "Status Execucao": sc.statusExec,
            }, base, chave, sc.campos));
            nAc++;
          }
        }
        // AET (todo posto tem uma) — metade por ferramenta, metade por matriz
        nAET++;
        const aid = "demo-aet-" + nAET; const porFerramenta = nAET % 2 === 0;
        const atividades = []; const fatoresAET = [];
        for (let ai = 0; ai < 1 + (idx % 2); ai++) {
          const at = { uid: aid + "-at" + ai, nome: "Atividade " + String(ai + 1).padStart(2, "0"), descricao: "Tarefa observada no posto " + p.posto + ".", fotos: [], recomendacoes: "", fatores: [] };
          for (let fi = 0; fi < 1 + ((idx + ai) % 2); fi++) {
            const faixa = FAIXAS[(nAET + ai + fi) % FAIXAS.length]; const cat = FATORES[aetFatSeq % FATORES.length];
            const grad = Calc.nivelDaMatriz(MZ, faixa.prob, faixa.crit); const expoIdx = Calc.escalaDaMatriz(MZ).indexOf(faixa.prob); const fuid = aid + "-f" + ai + fi;
            at.fatores.push(porFerramenta
              ? { uid: fuid, grupo: cat.grupo, fator: cat.fator, outro: "", consequencia: cat.cons, segmento: [cat.seg], fonte: cat.circ, ferramentas: [], exposicao: "", severidade: "", demanda: "", riscoManual: "", pontuacaoOcra: "", printsOcra: [], grauImportado: grad }
              : { uid: fuid, grupo: cat.grupo, fator: cat.fator, outro: "", consequencia: cat.cons, segmento: [cat.seg], fonte: cat.circ, ferramentas: [], exposicao: String(expoIdx), severidade: faixa.crit, demanda: "", riscoManual: "", pontuacaoOcra: "", printsOcra: [] });
            fatoresAET.push({ at: at.nome, cat, faixa, fuid, grad }); aetFatSeq++;
          }
          atividades.push(at);
        }
        q("/aet", Object.assign({ id: aid, "Tipo Registro": "AET", "Nr AET": nAET, "Data Analise": diasAtras(260 - idx * 7), Ergonomista: "Equipe ElevaLife", "Status Avaliacao": nAET % 3 === 0 ? "Concluída" : "A validar", Demandas: {}, Medicoes: [], Ciclos: [], Cargas: [], Atividades: atividades, "Foto Geral": [], Cargos: [p.cargo] }, base, chave));
        for (const fa of fatoresAET) {
          const grad = fa.grad; const pont = Calc.pontuacaoDaMatriz ? Calc.pontuacaoDaMatriz(MZ, fa.faixa.prob, fa.faixa.crit) : null; const fid = "demo-aetfat-" + (++aetFatSeq);
          const campoFerr = porFerramenta ? { Criticidade: "", Probabilidade: "", "Pontuacao Risco": null, "Metodologia AET": "Ferramenta ergonômica (REBA/RULA)", Matriz: null } : { Criticidade: fa.faixa.crit, Probabilidade: fa.faixa.prob, "Pontuacao Risco": pont, "Metodologia AET": "Matriz de risco", Matriz: MZ };
          q("/fatorRisco", Object.assign({ id: fid, Grupo: fa.cat.grupo, Fator: fa.cat.fator, "Existe Fator Risco": "Sim", Atividade: fa.at, Origem: "AET", "AET Id": aid, "AET Fator": fa.fuid, "Circunstancia Geradora": fa.cat.circ, Consequencia: fa.cat.cons, "Medida Controle Existente": fa.cat.medida, "Controles Administrativos": fa.cat.ctrl, "Graduacao Risco": grad, "Graduacao Inicial": grad, Status: "Em andamento", "Segmento Corporal": fa.cat.seg, "Dt Identificacao": diasAtras(260 - idx * 7) }, campoFerr, base, chave));
          nFat++;
          const gradIdx = niveis.indexOf(grad);
          const tipo = TIPOS[acCenario % TIPOS.length]; const sc = acaoCampos(acCenario % 6); acCenario++;
          q("/planoAcao", Object.assign({ id: "demo-ac-" + (++nrAcao), Origem: "AET", "Nr Acao": nrAcao, "Fator Risco Id": fid, "Fator Risco Nome": fa.cat.fator, Atividade: fa.at, "Tipo Acao": tipo, "Acao Recomendada": acaoTexto(tipo, fa.cat), "Categoria Acao": (window.BI.Acoes ? window.BI.Acoes.categoriaDoTipo(tipo) : "Administrativa"), "Gestao Acao": "ElevaLife", "Segmento Corporal": fa.cat.seg, "Risco Atual Segmento": grad, "Reduz Risco": "Sim", "Risco Apos Acao": tipo === "Eliminacao" ? "Eliminado" : niveis[Math.max(0, gradIdx - 1)], Complexidade: "Media", "Responsavel Acao": RESP[nrAcao % RESP.length], "Status Execucao": sc.statusExec }, base, chave, sc.campos));
          nAc++;
        }
      });
      await flush("Avaliações…");

      // ---- Psicossocial COMPLETO nas 2 unidades: fatorRisco (Gestão de Riscos) + psicoLaudo (dashboard do módulo) ----
      setBtn("Riscos Psicossociais…");
      let nPsicoFat = 0, nLaudo = 0;
      for (const s of SETORES) {
        const faixa = FAIXAS[Math.max(0, 5 - s.g)]; const grad = Calc.nivelDaMatriz(MZ, faixa.prob, faixa.crit);
        for (let k = 0; k < 1 + (s.g % 3); k++) {
          const pc = PSICO_FATS[(s.g + k) % PSICO_FATS.length]; nPsicoFat++; nFat++;
          q("/fatorRisco", Object.assign({ id: "demo-psfat-" + nPsicoFat, Unidade: s.un, Setor: s.setor, "Posto Trabalho": "", Cargo: "", Grupo: pc.grupo, Fator: pc.fator, "Existe Fator Risco": "Sim", "Circunstancia Geradora": pc.circ, Consequencia: pc.cons, "Graduacao Risco": grad, "Graduacao Inicial": grad, Status: "Em andamento", "Segmento Corporal": "Psicossocial", "Dt Identificacao": diasAtras(120), Origem: "Psicossocial" }, base));
        }
        // psicoLaudo (tabela de dimensões HSE-IT por Unidade/Grupo que o dashboard do módulo exibe)
        const classes = CLASSES_G[s.g] || CLASSES_G[3];
        const dimensoes = PSICO_DIMS.map((dn, i) => ({ nome: dn, score: SCORE_CLASSE[classes[i]], classe: classes[i] }));
        const md = classeDominante(classes); nLaudo++;
        q("/psicoLaudo", Object.assign({ id: "demo-pslaudo-" + nLaudo, Unidade: s.un, Grupo: s.setor, Dimensoes: dimensoes, MediaScore: SCORE_CLASSE[md], MediaClasse: md, Origem: "Psicossocial", Fonte: "Laudo importado (demonstração)", ImportadoEm: new Date().toISOString() }, base));
      }
      await flush("Psicossocial…");

      // ---- Colaboradores operacionais + HSE (respondentes) + estudo HSE-IT ----
      setBtn("Colaboradores e HSE…");
      let nColOp = 0, matOp = 10000; const porGhe = {}; let matP = 50000;
      for (let si = 0; si < SETORES.length; si++) {
        const s = SETORES[si]; const qtd = 8 + ((si * 5 + 3) % 15);
        for (let i = 0; i < Math.min(qtd, 10); i++) { matOp++; nColOp++; q("/colaborador", Object.assign({ id: "demo-colop-" + matOp, Unidade: s.un, Setor: s.setor, Matricula: String(matOp), Nome: "Colaborador " + s.setor + " " + (i + 1) }, base)); }
        porGhe[s.setor] = []; const nResp = 5 + (si % 4);
        for (let i = 0; i < nResp; i++) { matP++; const m = String(matP); porGhe[s.setor].push(m); q("/colaborador", Object.assign({ id: "demo-colp-" + m, Unidade: s.un, Setor: s.setor, Matricula: m, Nome: "Respondente " + s.setor + " " + (i + 1) }, base)); }
      }
      await flush("Colaboradores…");
      let nPsicoHSE = 0;
      try { nPsicoHSE = await criarPsicoExemplo(api, cid, CLI, SETORES.map((s) => ({ unidade: s.un, setor: s.setor, g: s.g })), porGhe); } catch (e) { console.warn("HSE demo", e); }

      // ---- HHT / Taxa de frequência (12 meses de 2026, por setor) ----
      setBtn("Taxa de frequência…");
      let nHHT = 0;
      for (let si = 0; si < SETORES.length; si++) { const s = SETORES[si]; const qtd = 8 + ((si * 5 + 3) % 15); for (const m of MESES) { nHHT++; q("/diasUteis", Object.assign({ id: "demo-hht-" + slugLocal(s.un + s.setor) + "-" + mesKey(m), Unidade: s.un, Setor: s.setor, "Ano/Mes Uteis": mesKey(m), "Qtd Colaboradores": qtd, "Qtd Dias Uteis": 19 + ((si + m) % 4) }, base)); } }
      await flush("HHT…");

      // ---- Absenteísmo (2026 inteiro, variado por setor e mês; segmento + dias sempre preenchidos) ----
      setBtn("Absenteísmo…");
      let nAbs = 0, matAbs = 20000;
      for (let si = 0; si < SETORES.length; si++) {
        const s = SETORES[si];
        for (const m of MESES) {
          const qtd = ((si + m) % 3); // 0..2 atestados por setor/mês (variado; alguns meses sem atestado)
          for (let i = 0; i < qtd; i++) {
            const cd = CIDS[(si + m + i) % CIDS.length]; matAbs++; nAbs++;
            q("/absenteismo", Object.assign({ id: "demo-abs-" + nAbs, Unidade: s.un, Setor: s.setor, "Posto Trabalho": (POSTOS.find((p) => p.setor === s.setor) || {}).posto || "", Cargo: (POSTOS.find((p) => p.setor === s.setor) || {}).cargo || "", Matricula: String(matAbs), Nome: "Colaborador " + s.setor + " " + (i + 1), "Cod CID": cd[0], "Regiao Corporal": cd[1], "Dt Afastamento": diaNoMes(m, 4 + (i * 7) % 20), "Qtd Dias": 1 + ((si + m + i) % 10) }, base));
          }
        }
      }
      // ---- Restritos (10, variados, todas as dimensões) ----
      const STR = (typeof STATUS_RESTRICAO_POOL !== "undefined") ? STATUS_RESTRICAO_POOL : ["Ativa", "Em Avaliacao", "Encerrada"];
      const TUR = (typeof TURNOS_POOL !== "undefined") ? TURNOS_POOL : ["1o Turno", "2o Turno", "3o Turno"];
      const GEN = (typeof GENEROS_POOL !== "undefined") ? GENEROS_POOL : ["Masculino", "Feminino"];
      let nRes = 0, matRes = 30000;
      for (let i = 0; i < 10; i++) {
        const p = POSTOS[(i * 3) % POSTOS.length]; const cd = CIDS[i % CIDS.length]; matRes++; nRes++;
        q("/compativeis", Object.assign({ id: "demo-res-" + nRes, Unidade: p.un, Setor: p.setor, "Posto Trabalho": p.posto, Cargo: p.cargo, "Status Restricao": STR[i % STR.length], Matricula: String(matRes), Funcionario: "Colaborador Restrito " + nRes, "Turno Trabalho": TUR[i % TUR.length], Genero: GEN[i % GEN.length], Idade: 25 + (i * 4) % 35, "Tempo Empresa (meses)": 6 + i * 11, "Segmento Corporal": cd[1], "Restricao Medica": "Restrição para esforço físico intenso e posturas inadequadas.", "Queixa Principal": "Dor em " + cd[1].toLowerCase() + ".", "Inicio Restricao": diaNoMes(i % 11, 5 + (i * 3) % 20), "Historico Restricao": i % 2 ? "Sim" : "Nao", "Atividade Compativel": i % 3 ? "Sim" : "Nao", "Atividade Compativel (recomendada)": "Atividades administrativas leves, sem levantamento de carga." }, base));
      }
      await flush("Absenteísmo e restritos…");

      // ---- V 2.86: Laudos gerados (AEP + AET) — histórico de laudos preenchido no demo ----
      setBtn("Laudos…");
      let nLaud = 0; const ERG_EXEC = "Equipe ElevaLife", RT = "Resp. Técnico ElevaLife";
      UNIDADES.forEach((u, ui) => {
        ["AEP", "AET"].forEach((tp, ti) => {
          nLaud++;
          q("/laudo", Object.assign({
            id: "demo-laudo-" + nLaud, Tipo: "Laudo " + tp, Origem: tp, Unidade: u.un,
            Abrangencia: "Unidade", "Abrangencia Descricao": "Unidade " + u.un,
            "Emitido Em": diasAtras(40 - ui * 10 - ti * 3), "Emitido Por": ERG_EXEC,
            "Responsavel Tecnico": RT, "Ergonomista Executor": ERG_EXEC,
            "Registro Responsavel": "CREA 0000/D", "Registro Executor": "CREFITO 00000-F",
            Revisao: 1, "Codigo Verificacao": tp + "-DEMO-" + String(nLaud).padStart(4, "0"),
            "Hash Documento": "demo-" + nLaud, "Arquivo Url": null,
            Texto: "Laudo de " + tp + " (demonstração) emitido pelo S.I.G.E para a unidade " + u.un + ".",
          }, base));
        });
      });
      await flush("Laudos…");

      // ---- V 2.86: Plano de ação do ABSENTEÍSMO (coleção própria acaoAbsenteismo) ----
      setBtn("Ações de absenteísmo…");
      let nAcAbs = 0;
      const ACOES_ABS = [
        "Campanha de ginástica laboral e orientação postural no setor.",
        "Investigar com o SESMT as causas dos afastamentos recorrentes.",
        "Revisar o dimensionamento da equipe e a escala de trabalho.",
        "Acompanhar os colaboradores com restrição pelo Médico do Trabalho.",
      ];
      const STAT_ABS = (typeof STATUS_ACAO_ABS !== "undefined") ? STATUS_ACAO_ABS : ["Nao iniciada", "Em andamento", "Concluida"];
      for (let si = 0; si < SETORES.length; si++) {
        const s = SETORES[si];
        for (let mi = 0; mi < 2; mi++) {
          const m = MESES[(si + mi) % MESES.length]; const st = STAT_ABS[(si + mi) % STAT_ABS.length]; nAcAbs++;
          q("/acaoAbsenteismo", Object.assign({
            id: "demo-acabs-" + nAcAbs, Unidade: s.un, Setor: s.setor, "Mes Referencia": mesKey(m),
            "Acao Recomendada": ACOES_ABS[nAcAbs % ACOES_ABS.length], Responsavel: RESP[nAcAbs % RESP.length],
            "Status Execucao": st, "Dt Programada": diaNoMes(m, 15),
            "Dt Conclusao": st === "Concluida" ? diaNoMes(Math.max(0, m - 1), 20) : "",
          }, base));
        }
      }
      await flush("Absenteísmo (ações)…");

      // ---- V 2.86: Cases (antes/depois) ----
      setBtn("Cases…");
      const RISCOS_CASE = ["Altíssimo", "Alto", "Moderado", "Baixo", "Trivial"];
      const IMPACTOS_CASE = ["Redução no tempo de execução", "Melhora na produtividade"];
      let nCase = 0;
      for (let i = 0; i < 6; i++) {
        const p = POSTOS[(i * 5) % POSTOS.length]; const aprovado = i % 2 === 0; nCase++;
        q("/caseErgo", Object.assign({
          id: "demo-case-" + nCase, Unidade: p.un, PostoTrabalho: p.posto,
          AcaoVinculadaId: "", AcaoVinculadaLabel: "", DataCase: diasAtras(90 - i * 12),
          RiscoAntigo: RISCOS_CASE[i % 3], RiscoAtual: RISCOS_CASE[3 + (i % 2)],
          ImpactoTipo: IMPACTOS_CASE[i % IMPACTOS_CASE.length], ImpactoDesc: "Ganho observado após a adequação do posto " + p.posto + ".",
          MidiaAntesChave: "", MidiaAntesTipo: "", MidiaDepoisChave: "", MidiaDepoisTipo: "",
          DescricaoAntes: "Antes: " + p.cargo + " executava a tarefa com sobrecarga postural e sem apoio adequado.",
          DescricaoDepois: "Depois: posto adequado, com redução do risco e da queixa relatada.",
          Status: aprovado ? "Aprovado" : "Pendente", EmailErgonomista: "equipe@elevalife.com.br",
          AprovadoPor: aprovado ? "Coordenação ElevaLife" : "", AprovadoEm: aprovado ? diasAtras(80 - i * 12) : "",
        }, base));
      }
      await flush("Cases…");

      // ---- V 2.88: Cadastro interno demo (coleções GLOBAIS marcadas Demo:true). Aparecem SÓ no
      // modo demonstrativo (ver filtrarGlobalDemo no backend) e somem do SIGE oficial. Ids fixos =
      // upsert, então recriar a demonstração não duplica. ----
      setBtn("Cadastro interno (demo)…");
      const ERGS_DEMO = [
        { id: "demo-erg-1", Nome: "Dra. Helena Martins", Titulo: "Fisioterapeuta · Ergonomista certificada ABERGO", Registro: "CREFITO-3 12345-F", Email: "helena.demo@elevalife.com.br" },
        { id: "demo-erg-2", Nome: "Dr. Rafael Souza", Titulo: "Eng. de Segurança do Trabalho · Ergonomista", Registro: "CREA-SP 1234567", Email: "rafael.demo@elevalife.com.br" },
        { id: "demo-erg-3", Nome: "Dra. Camila Nogueira", Titulo: "Fisioterapeuta do Trabalho", Registro: "CREFITO-3 67890-F", Email: "camila.demo@elevalife.com.br" },
      ];
      const CERTS_DEMO = [
        { id: "demo-cert-1", Nome: "Dinamômetro digital (demonstração)", Validade: diaNoMes(-8, 15) },
        { id: "demo-cert-2", Nome: "Luxímetro (demonstração)", Validade: diaNoMes(-5, 10) },
        { id: "demo-cert-3", Nome: "Decibelímetro (demonstração)", Validade: diaNoMes(-3, 20) },
      ];
      for (const e of ERGS_DEMO) q("/ergonomista", Object.assign({ Demo: true }, e));
      for (const c of CERTS_DEMO) q("/certificadoCalibracao", Object.assign({ Demo: true }, c));
      await flush("Cadastro interno…");

      if (window.BI.DB.recarregarTudo) await window.BI.DB.recarregarTudo();
      if (window.BI.avisar) window.BI.avisar("Empresa Demonstrativa criada. Selecione “" + CLI + "” nos filtros para apresentar.");
      if (!silencioso) window.alert("Empresa Demonstrativa COMPLETA criada (2 unidades, " + POSTOS.length + " postos — todos com AEP e AET):\n• " + nAEP + " AEPs, " + nAET + " AETs, " + nFat + " fatores e " + nAc + " ações (todas as faixas e status).\n• Psicossocial nos 2 unidades: " + nPsicoFat + " fatores, " + nLaudo + " grupos no laudo (dashboard) e " + nPsicoHSE + " respostas HSE.\n• " + nColOp + " colaboradores, " + nHHT + " lançamentos de HHT (taxa de frequência, 2026).\n• " + nAbs + " atestados (2026 inteiro) e " + nRes + " restritos.\n• " + nLaud + " laudos no histórico, " + nAcAbs + " ações de absenteísmo e " + nCase + " cases (antes/depois).\n\nSelecione “" + CLI + "” nos filtros para apresentar.");
      if (botao) { botao.disabled = false; botao.textContent = "✨ Criar/recriar Empresa Demonstrativa"; }
      return true;
    } catch (e) {
      console.error("Empresa Demonstrativa", e);
      if (botao) { botao.disabled = false; botao.textContent = "✨ Criar/recriar Empresa Demonstrativa"; }
      if (silencioso) throw e;
      window.alert("Não foi possível criar a Empresa Demonstrativa: " + (e && e.message ? e.message : e));
      return false;
    }
  }
  function slugLocal(s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60); }

  // V 1.95 (Alexandre): apaga de vez a empresa de exemplo anterior (cadastro + todos os
  // dados por empresa + Riscos Psicossociais), inclusive se estiver na lixeira, para que o
  // botão "Criar empresa de exemplo" sempre entregue um exemplo limpo.
  async function purgarExemplo(api, cid, eidP) {
    // SIGE: exclusão DEFINITIVA (a cascata do servidor apaga unidades, setores, colaboradores
    // e também os dados do módulo psicossocial). Repete enquanto faltar (HTTP 202).
    try {
      for (let i = 0; i < 300; i++) {
        const r = await fetch("/api/cliente/" + encodeURIComponent(cid) + "?definitivo=1", { method: "DELETE", credentials: "same-origin" });
        if (r.status !== 202) break;
      }
    } catch (e) { /* segue */ }
    // Psicossocial: garante a limpeza da partição e do documento raiz, mesmo que o cadastro
    // do cliente já não exista (dados órfãos de uma execução anterior).
    try { for (let i = 0; i < 300; i++) { const d = await api("DELETE", "/psico/empresa?e=" + encodeURIComponent(eidP)); if (!d || !d.restante) break; } } catch (e) { /* segue */ }
    try { await api("DELETE", "/psico/doc?c=" + encodeURIComponent("empresas/" + eidP)); } catch (e) { /* segue */ }
  }

  // V 2.41 (Alexandre): limpeza em lote da URL/paginação do laudo antigo que, na importação do PDF,
  // grudava no meio do texto de algumas análises (ex.: "https://elevalife-digital.com.br/… 57/130").
  // Varre AEPs, fatores e ações, remove SÓ a URL (não altera o resto) e grava apenas o que mudou.
  async function limparUrlsImportadas(botao) {
    if (!ehAdministradorAtual()) return;
    if (!window.BI.DB.estado.disponivel || window.BI.DB.estado.somenteLeitura) { window.alert("Banco indisponível nesta visualização."); return; }
    const Calc = window.BI.Calc; const limpar = Calc && Calc.limparUrlLaudo;
    if (!limpar) { window.alert("Função de limpeza indisponível."); return; }
    const cols = ["avaliacaoErgonomica", "fatorRisco", "planoAcao"];
    const temLixo = (v) => typeof v === "string" && (/https?:\/\//i.test(v) || /\blaudo\s+\d+\s*\/\s*\d+\b/i.test(v));
    const afetados = [];
    cols.forEach((c) => (window.BI.dados[c] || []).forEach((r) => { if (Object.keys(r).some((k) => k[0] !== "_" && k !== "id" && temLixo(r[k]))) afetados.push({ c, r }); }));
    if (!afetados.length) { window.alert("Nenhuma análise com a URL/paginação do laudo antigo no texto. 👍"); return; }
    if (!window.confirm(`Encontrei ${afetados.length} registro(s) com a URL/paginação do laudo antigo no meio do texto.\n\nLimpar agora? (remove só a URL, não altera o resto do texto)`)) return;
    const setBtn = (t) => { if (botao) { botao.disabled = true; botao.textContent = t; } };
    let ok = 0, erro = 0;
    for (let i = 0; i < afetados.length; i++) {
      setBtn(`Limpando ${i + 1}/${afetados.length}…`);
      const { c, r } = afetados[i];
      const dados = {}; let mudou = false;
      Object.keys(r).forEach((k) => {
        if (k[0] === "_" || k === "id") return;
        let v = r[k];
        if (typeof v === "string" && temLixo(v)) { const nv = limpar(v).replace(/[ \t]*\n[ \t]*/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ").trim(); if (nv !== v) { v = nv; mudou = true; } }
        dados[k] = v;
      });
      if (!mudou) continue;
      try { await window.BI.DB.salvar(c, r._id || r.id, dados); ok++; } catch (e) { console.error("limpar url laudo", e); erro++; }
    }
    if (window.BI.DB.recarregarTudo) await window.BI.DB.recarregarTudo();
    if (window.BI.avisar) window.BI.avisar(`Limpeza concluída: ${ok} registro(s) corrigido(s).`);
    window.alert(`Limpeza concluída: ${ok} registro(s) corrigido(s)${erro ? `, ${erro} com erro (veja o console)` : ""}.`);
    if (botao) { botao.disabled = false; botao.textContent = "🧽 Limpar URLs do laudo antigo"; }
  }

  // V 2.43 (Alexandre): remove fatores e ações ÓRFÃOS — os que ficaram no banco de avaliações (AEP/AET)
  // que foram excluídas sem cascata. Fator órfão: Origem AEP sem nenhuma AEP no mesmo posto, ou Origem
  // AET cujo "AET Id" não existe mais. Ação órfã: ligada a um fator que não existe mais (exceto psicossocial).
  async function limparOrfaos(botao) {
    if (!ehAdministradorAtual()) return;
    if (!window.BI.DB.estado.disponivel || window.BI.DB.estado.somenteLeitura) { window.alert("Banco indisponível nesta visualização."); return; }
    const Calc = window.BI.Calc;
    const aeps = window.BI.dados.avaliacaoErgonomica || [], aets = window.BI.dados.aet || [], fatores = window.BI.dados.fatorRisco || [], acoes = window.BI.dados.planoAcao || [];
    const postosComAEP = new Set(aeps.map(chavePostoCad));
    const idsAET = new Set(aets.map((a) => a._id || a.id));
    const fatOrfaos = fatores.filter((f) => { const o = Calc.origemDe(f); if (o === "AEP") return !postosComAEP.has(chavePostoCad(f)); if (o === "AET") return !idsAET.has(f["AET Id"]); return false; });
    const fatOrfaoIds = new Set(fatOrfaos.map((f) => f._id || f.id));
    const vivosRestantes = new Set(fatores.filter((f) => !fatOrfaoIds.has(f._id || f.id)).map((f) => f._id || f.id));
    const acOrfas = acoes.filter((a) => a.Origem !== "Riscos Psicossociais" && a["Fator Risco Id"] && !vivosRestantes.has(a["Fator Risco Id"]));
    if (!fatOrfaos.length && !acOrfas.length) { window.alert("Nenhum fator ou ação órfão encontrado — tudo está ligado a uma avaliação existente. 👍"); return; }
    if (!window.confirm(`Encontrei ${fatOrfaos.length} fator(es) de risco e ${acOrfas.length} ação(ões) ÓRFÃOS (sobraram de avaliações já excluídas).\n\nExcluir definitivamente? Remove o que ficou solto no Inventário de Riscos e no Plano de Ação.`)) return;
    const setBtn = (t) => { if (botao) { botao.disabled = true; botao.textContent = t; } };
    let okF = 0, okA = 0, erro = 0;
    for (let i = 0; i < acOrfas.length; i++) { setBtn(`Ações ${i + 1}/${acOrfas.length}…`); try { await window.BI.DB.excluir("planoAcao", acOrfas[i]._id || acOrfas[i].id); okA++; } catch (e) { console.error("orfao acao", e); erro++; } }
    for (let i = 0; i < fatOrfaos.length; i++) { setBtn(`Fatores ${i + 1}/${fatOrfaos.length}…`); try { await window.BI.DB.excluir("fatorRisco", fatOrfaos[i]._id || fatOrfaos[i].id); okF++; } catch (e) { console.error("orfao fator", e); erro++; } }
    if (window.BI.DB.recarregarTudo) await window.BI.DB.recarregarTudo();
    if (window.BI.avisar) window.BI.avisar(`Limpeza concluída: ${okF} fator(es) e ${okA} ação(ões) órfãos removidos.`);
    window.alert(`Limpeza concluída: ${okF} fator(es) e ${okA} ação(ões) órfãos removidos${erro ? `, ${erro} com erro (veja o console)` : ""}.`);
    if (botao) { botao.disabled = false; botao.textContent = "🧹 Limpar fatores/ações órfãos"; }
  }

  // Dimensão de cada um dos 35 itens do HSE-IT (ordem do instrumento, ver psicossocial.html).
  // Os itens das dimensões negativas (Demandas, Relacionamentos) são invertidos no cálculo
  // (favorabilidade = 6 - resposta). Por isso, para um GHE cair na graduação G (1..5) com nota
  // uniforme, respondemos (6 - G) nesses itens e G nos demais → todas as dimensões ficam em G.
  const PSICO_NEG_IDX = new Set([2, 4, 5, 8, 11, 13, 15, 17, 19, 20, 21, 33]);
  function respostasParaFaixa(g) { return Array.from({ length: 35 }, (_, i) => (PSICO_NEG_IDX.has(i) ? 6 - g : g)); }

  async function criarPsicoExemplo(api, cid, CLI, GHES, porGhe) {
    const eid = "e_sige-" + cid;
    const inicio = new Date().toISOString().slice(0, 10);
    const docEmpresa = { v: 127, k: eid, clienteId: cid, razao: CLI, cnpj: "12.345.678/0001-90", codigo: "EXEMPLO1", status: "aberta", inicio };
    let n = 0;
    await api("PUT", "/psico/doc?c=" + encodeURIComponent("empresas/" + eid), docEmpresa);
    // Uma faixa de risco por GHE: todos do GHE respondem o padrão que resulta na graduação alvo.
    for (const gh of GHES) {
      const respostas = respostasParaFaixa(gh.g);
      for (const mat of (porGhe[gh.setor] || [])) {
        try {
          const c = await api("POST", "/psicopub/matricula", { e: eid, matricula: mat });
          if (!c || !c.colab) continue;
          const t = (mat + "0000000000000000").slice(0, 16).replace(/[^a-f0-9]/g, "a");
          await api("POST", "/psicopub/resposta", { e: eid, matricula: mat, respostas, termo: "aceito", t });
          n++;
        } catch (e) { /* segue */ }
      }
    }
    try { const r33 = {}; for (let i = 0; i < 33; i++) r33[i] = i % 4 === 0 ? "P" : "S"; await api("POST", "/psicopub/iso", { e: eid, nome: "Gestor Exemplo", r: r33 }); } catch (e) { /* segue */ }
    // V 2.88: grava os "números resumidos" (stats) direto na empresa demo, pro Painel geral do
    // Diagnóstico já aparecer PREENCHIDO (sem precisar clicar em "Atualizar números"). Ao abrir a
    // empresa, o subsistema recalcula pelos dados reais (que existem) e mantém consistente.
    try {
      const unidadesSet = new Set(GHES.map((g) => g.unidade));
      const scoreG = { 1: 1.4, 2: 2.3, 3: 3.0, 4: 3.8, 5: 4.6 };
      const catDe = (g) => Math.max(0, Math.min(4, 5 - g)); // g baixo = risco alto (índice CAT alto)
      const cat = [0, 0, 0, 0, 0]; let soma = 0;
      GHES.forEach((g) => { cat[catDe(g.g)]++; soma += (scoreG[g.g] || 3.0); });
      const geral = GHES.length ? Math.round((soma / GHES.length) * 100) / 100 : null;
      const stats = { colab: n, unidades: unidadesSet.size, ghes: GHES.length, resp: n, recusas: 0, iso: "Intermediária (20 pts)", cat: cat, classif: GHES.length, acoes: 0, concl: 0, geral: geral };
      await api("PUT", "/psico/doc?c=" + encodeURIComponent("empresas/" + eid), Object.assign({}, docEmpresa, { stats: stats }));
    } catch (e) { /* números são best-effort */ }
    return n;
  }

  // V 1.38: concluida a acao de eliminacao da AET, a foto da evidencia vira a foto atual da atividade
  // (copiada para os arquivos da AET); as fotos anteriores ficam marcadas como "antes".
  async function atualizarFotoAtividadeAET(acao, foto) {
    const fr = (window.BI.dados.fatorRisco || []).find((f) => f._id === acao["Fator Risco Id"]);
    const aetId = fr && fr["AET Id"]; if (!aetId) return;
    const aet = (window.BI.dados.aet || []).find((a) => (a._id || a.id) === aetId); if (!aet) return;
    const ativs = (aet.Atividades || []).map((x) => Object.assign({}, x));
    const at = ativs.find((x) => (x.fatores || []).some((f) => f.uid === fr["AET Fator"])) || ativs.find((x) => x.nome === acao.Atividade); if (!at) return;
    const r0 = await fetch(window.BI.DB.urlArquivo(foto.chave), { credentials: "same-origin" }); if (!r0.ok) throw new Error("HTTP " + r0.status);
    const b = await r0.blob(); const env = await window.BI.DB.enviarArquivo("aet", aet.EmpresaId, new File([b], foto.nomeArquivo || "eliminacao.jpg", { type: b.type || "image/jpeg" }));
    const nr = acao["Nr Acao"] != null ? "A-" + String(acao["Nr Acao"]).padStart(2, "0") : "ação";
    const dt = window.BI.Datas.isoParaBR(acao["Dt Conclusao"] || window.BI.Datas.hojeISO());
    at.fotos = [{ chave: env.chave, nomeArquivo: env.nomeArquivo || foto.nomeArquivo, legenda: `Situação atual – após a eliminação do risco (${nr}, ${dt})`, eliminacao: true }]
      .concat((at.fotos || []).map((f) => Object.assign({}, f, f.antes ? {} : { antes: true, legenda: "Antes: " + (f.legenda || at.nome) })));
    const doc = {}; Object.keys(aet).forEach((k) => { if (k[0] !== "_" && k !== "id") doc[k] = aet[k]; });
    doc.Atividades = ativs; doc["Ultima Atualizacao Em"] = new Date().toISOString();
    await window.BI.DB.salvar("aet", aetId, doc);
  }

  function renderizarListaCadastro(chave) {
    if (chave === "cliente") {
      const bo = document.getElementById("btn-orfaos-cliente"); if (bo) bo.hidden = !ehAdministradorAtual();
      const bl = document.getElementById("btn-lixeira-cliente"); if (bl) bl.hidden = !ehAdministradorAtual();
      const be = document.getElementById("btn-exemplo-elevalife"); if (be) be.hidden = !ehAdministradorAtual();
      const bu = document.getElementById("btn-limpar-url-laudo"); if (bu) bu.hidden = !ehAdministradorAtual();
      const bof = document.getElementById("btn-limpar-orfaos"); if (bof) bof.hidden = !ehAdministradorAtual();
    }
    if (chave === "planoAcao") { try { renderPlanoLista(); } catch (e) { console.error(e); } }
    if (chave === "avaliacaoErgonomica") { try { atualizarAvisoMigracaoAEP(); } catch (e) { console.error(e); } }
    if (chave === "laudo") { try { atualizarPainelEmissaoLaudo(); } catch (e) { console.error(e); } }
    const Calc = window.BI.Calc;
    const cfg = CADASTROS_CONFIG[chave];
    const estado = estadoCadastro[chave];
    const hoje = hojeMeiaNoite();
    const filtradas = linhasFiltradasCadastro(chave);
    const linhasBrutas = filtradas.linhasBrutas;
    const totalFiltrado = filtradas.totalFiltrado;
    let linhas = filtradas.linhas;

    // Ordenacao por coluna (clicar no cabecalho) - pedido do Leo: A-Z/Z-A
    // pra texto, mais antigo->mais novo pra data. "Status Acao" e coluna
    // calculada (nao existe direto na linha), entao calcula na hora de
    // comparar.
    if (estado.ordenarCampo) {
      const campoOrdenar = estado.ordenarCampo;
      const ehData = !!(cfg.colunasData && cfg.colunasData.includes(campoOrdenar));
      const ehStatusAcao = campoOrdenar === "Status Acao";
      const valorOrdenavel = (linha) => ehStatusAcao
        ? Calc.statusDaLinhaAcao(linha, hoje)
        : (campoOrdenar === "Evidencia" ? textoEvidenciaAcao(linha) : valorColuna(cfg, campoOrdenar, linha));
      linhas = linhas.slice().sort((a, b) => {
        const r = compararValoresTabela(valorOrdenavel(a), valorOrdenavel(b), ehData);
        return estado.ordenarAsc ? r : -r;
      });
    }

    const porPagina = 10;
    const totalPaginas = Math.max(1, Math.ceil(linhas.length / porPagina));
    if (estado.pagina > totalPaginas) estado.pagina = totalPaginas;
    const inicio = (estado.pagina - 1) * porPagina;
    const paginaAtual = linhas.slice(inicio, inicio + porPagina);

    const tabela = document.getElementById("tabela-cad-" + chave);
    if (!tabela) return;

    const colunasExtra = chave === "planoAcao" ? ["Status Acao", "Evidencia"] : [];
    const colunas = cfg.colunasTabela.concat(colunasExtra);

    const thead = tabela.querySelector("thead");
    thead.innerHTML = "";
    const trHead = document.createElement("tr");

    // Coluna de selecao em bloco (pedido do Leo 02/10/2026) - checkbox no
    // cabecalho marca/desmarca todos os _id da PAGINA atual de uma vez
    // (selecionarTodosFiltrados, abaixo, cobre os filtrados fora da
    // pagina). Indeterminado quando so parte da pagina esta marcada.
    const thSelecao = document.createElement("th");
    thSelecao.className = "col-selecao";
    const idsPaginaSelecionaveis = paginaAtual.filter((l) => !!l._id).map((l) => l._id);
    const cbSelecionarPagina = document.createElement("input");
    cbSelecionarPagina.type = "checkbox";
    cbSelecionarPagina.title = "Selecionar todos desta página";
    cbSelecionarPagina.disabled = !window.BI.DB.estado.disponivel || idsPaginaSelecionaveis.length === 0;
    const todaPaginaMarcada = idsPaginaSelecionaveis.length > 0 && idsPaginaSelecionaveis.every((id) => estado.selecionados.has(id));
    cbSelecionarPagina.checked = todaPaginaMarcada;
    cbSelecionarPagina.indeterminate = !todaPaginaMarcada && idsPaginaSelecionaveis.some((id) => estado.selecionados.has(id));
    cbSelecionarPagina.addEventListener("change", () => {
      if (cbSelecionarPagina.checked) idsPaginaSelecionaveis.forEach((id) => estado.selecionados.add(id));
      else idsPaginaSelecionaveis.forEach((id) => estado.selecionados.delete(id));
      renderizarListaCadastro(chave);
    });
    thSelecao.appendChild(cbSelecionarPagina);
    trHead.appendChild(thSelecao);

    colunas.forEach((c) => {
      const th = document.createElement("th");
      th.textContent = T((cfg.rotulosColunas && cfg.rotulosColunas[c]) || c);
      th.title = "Clique para ordenar";
      if (estado.ordenarCampo === c) {
        th.classList.add("ordenada-por");
        const seta = document.createElement("span");
        seta.className = "seta";
        seta.textContent = estado.ordenarAsc ? "▲" : "▼";
        th.appendChild(seta);
      }
      th.addEventListener("click", () => {
        if (estado.ordenarCampo === c) estado.ordenarAsc = !estado.ordenarAsc;
        else { estado.ordenarCampo = c; estado.ordenarAsc = true; }
        renderizarListaCadastro(chave);
      });
      trHead.appendChild(th);
    });
    const thAcoes = document.createElement("th");
    thAcoes.textContent = "Ações";
    thAcoes.className = "col-acoes";
    trHead.appendChild(thAcoes);
    thead.appendChild(trHead);

    const tbody = tabela.querySelector("tbody");
    tbody.innerHTML = "";
    if (!paginaAtual.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = colunas.length + 2;
      td.className = "sem-dados";
      td.textContent = "Nenhum registro para os filtros/busca atuais.";
      tr.appendChild(td);
      tbody.appendChild(tr);
    } else {
      paginaAtual.forEach((linha) => {
        const tr = document.createElement("tr");
        const tdSelecao = document.createElement("td");
        tdSelecao.className = "col-selecao";
        // V 1.42: seleção em bloco de empresa-cliente só para o Administrador (exclusão em bloco).
        const podeSelecionar = window.BI.DB.estado.disponivel && !!linha._id && !(chave === "cliente" && !ehAdministradorAtual());
        const cbLinha = document.createElement("input");
        cbLinha.type = "checkbox";
        cbLinha.disabled = !podeSelecionar;
        if (chave === "cliente" && !ehAdministradorAtual()) cbLinha.hidden = true;
        cbLinha.checked = podeSelecionar && estado.selecionados.has(linha._id);
        cbLinha.addEventListener("change", () => {
          if (cbLinha.checked) estado.selecionados.add(linha._id);
          else estado.selecionados.delete(linha._id);
          renderizarListaCadastro(chave);
        });
        tdSelecao.appendChild(cbLinha);
        tr.appendChild(tdSelecao);
        cfg.colunasTabela.forEach((c) => {
          const td = document.createElement("td");
          if (cfg.colunasVirtuais && cfg.colunasVirtuais[c]) {
            const v = valorColuna(cfg, c, linha);
            td.textContent = /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? formatarDataBR(v) : (v || "—");
            if (c === "Nr Avaliacao") td.style.fontWeight = "700";
          } else td.appendChild(noCelula(c, linha, cfg.colunasData || []));
          tr.appendChild(td);
        });
        if (chave === "planoAcao") {
          const td = document.createElement("td");
          td.appendChild(noCelulaStatusAcao(Calc.statusDaLinhaAcao(linha, hoje)));
          tr.appendChild(td);
          const tdEv = document.createElement("td");
          tdEv.textContent = textoEvidenciaAcao(linha);
          if (/^Pendente/.test(tdEv.textContent)) tdEv.style.color = "#b45309";
          tr.appendChild(tdEv);
        }
        const tdAcoes = document.createElement("td");
        tdAcoes.className = "col-acoes";
        const podeEditar = window.BI.DB.estado.disponivel && !!linha._id;
        // "Baixar/Imprimir" direto na linha, quando este cadastro tem um
        // campo de arquivo principal (hoje so Laudo - ver campoArquivoPrincipal
        // em CADASTROS_CONFIG.laudo) e o registro ja tem arquivo anexado. Fica
        // ANTES de Editar/Excluir - e a acao mais comum pra um laudo ja
        // gerado (o usuario nao precisa reabrir o formulario inteiro so pra
        // baixar/imprimir de novo).
        if (cfg.campoArquivoPrincipal) {
          const itemArquivo = linha[cfg.campoArquivoPrincipal];
          const btnBaixar = document.createElement("button");
          btnBaixar.type = "button";
          btnBaixar.className = "btn-acao-linha btn-acao-linha-baixar";
          btnBaixar.textContent = "⬇ Baixar/Imprimir";
          btnBaixar.disabled = !(itemArquivo && itemArquivo.chave);
          if (!btnBaixar.disabled) {
            btnBaixar.title = "Abre o arquivo numa nova aba - de lá dá para imprimir ou salvar (Ctrl+P / Ctrl+S)";
            btnBaixar.addEventListener("click", () => {
              window.open(window.BI.DB.urlArquivo(itemArquivo.chave), "_blank", "noopener");
            });
          } else {
            btnBaixar.title = "Este laudo não tem arquivo anexado - emita o laudo de novo para gerar o PDF";
          }
          tdAcoes.appendChild(btnBaixar);
        }
        if (cfg.campoArquivoSecundario) {
          const itemWord = linha[cfg.campoArquivoSecundario.campo];
          const btnWord = document.createElement("button");
          btnWord.type = "button";
          btnWord.className = "btn-acao-linha btn-acao-linha-baixar";
          btnWord.textContent = cfg.campoArquivoSecundario.rotulo;
          btnWord.disabled = !(itemWord && itemWord.chave);
          if (!btnWord.disabled) {
            btnWord.title = "Baixa o laudo em Word (.docx) para editar";
            btnWord.addEventListener("click", () => {
              const a = document.createElement("a");
              a.href = window.BI.DB.urlArquivo(itemWord.chave);
              a.download = itemWord.nomeArquivo || "laudo.docx";
              document.body.appendChild(a); a.click(); document.body.removeChild(a);
            });
          } else {
            btnWord.title = "Laudos gerados antes da V 1.9 não têm Word - gere o laudo de novo para obter o arquivo editável";
          }
          tdAcoes.appendChild(btnWord);
        }
        // "Inventário de Riscos" direto na linha de Avaliacao Ergonomica
        // (pedido do Leo 28/09/2026 - ver abrirInventarioChecklist) - abre a
        // tela de checklist com os 41 fatores da ISO TS-20646 ja filtrados
        // pro posto desta linha, em vez do usuario ter que ir na tela
        // separada de Inventario de Riscos e montar um registro por vez.
        if (cfg.temInventarioChecklist) {
          const btnChecklist = document.createElement("button");
          btnChecklist.type = "button";
          btnChecklist.className = "btn-acao-linha btn-acao-linha-checklist btn-acao-editar";
          btnChecklist.textContent = "📋 Inventário de Riscos";
          btnChecklist.title = "Abre a checklist de fatores de risco (ISO TS-20646) para este posto";
          btnChecklist.addEventListener("click", () => abrirInventarioChecklist(linha));
          tdAcoes.appendChild(btnChecklist);
        }
        // "Gerar AET" na linha de Avaliacao Ergonomica (pedido do Alexandre,
        // V 1.40) - cria uma AET nova a partir desta AEP: o ergonomista escolhe
        // quais fatores do Inventario (AEP) vao para a AET. A AEP nao e alterada.
        if (chave === "avaliacaoErgonomica" && souEquipe() && window.BI.AET && window.BI.AET.gerarDaAEP) {
          const btnGerarAET = document.createElement("button");
          btnGerarAET.type = "button";
          btnGerarAET.className = "btn-acao-linha btn-acao-editar";
          btnGerarAET.textContent = "🛠 Gerar AET";
          btnGerarAET.title = "Cria uma AET a partir desta AEP (você escolhe os fatores de risco que vão para a AET); a AEP não é alterada";
          btnGerarAET.disabled = !podeEditar;
          btnGerarAET.addEventListener("click", () => window.BI.AET.gerarDaAEP(linha));
          tdAcoes.appendChild(btnGerarAET);
        }
        const btnEditar = document.createElement("button");
        btnEditar.type = "button"; btnEditar.className = "btn-acao-linha btn-acao-editar"; btnEditar.textContent = "Editar";
        btnEditar.disabled = !podeEditar;
        btnEditar.addEventListener("click", () => abrirFormEditar(chave, linha._id));
        const btnExcluir = document.createElement("button");
        btnExcluir.type = "button"; btnExcluir.className = "btn-acao-linha excluir btn-acao-excluir"; btnExcluir.textContent = "Excluir";
        // V 1.42: empresa-cliente só o Administrador exclui (Consultor cadastra/edita, não exclui).
        const podeExcluirEsta = podeEditar && !(chave === "cliente" && !ehAdministradorAtual());
        btnExcluir.disabled = !podeExcluirEsta;
        if (chave === "cliente" && !ehAdministradorAtual()) { btnExcluir.hidden = true; btnExcluir.title = "Só o Administrador pode excluir empresas."; }
        btnExcluir.addEventListener("click", () => excluirRegistro(chave, linha._id));
        const btnDetalhes = document.createElement("button");
        btnDetalhes.type = "button"; btnDetalhes.className = "btn-acao-linha btn-acao-linha-detalhes"; btnDetalhes.textContent = "Mais detalhes";
        btnDetalhes.title = "Quem criou/editou este registro, quando, e o histórico campo a campo";
        btnDetalhes.addEventListener("click", () => (chave === "avaliacaoErgonomica" ? abrirDetalhesAEP(linha) : BI.Historico.abrir(cfg, linha)));
        tdAcoes.appendChild(btnDetalhes);
        if (!cfg.semEditar) tdAcoes.appendChild(btnEditar);
        // V 1.74 (Alexandre): mover uma unidade (e seus dados) para outra empresa (só Administrador).
        if (chave === "unidade" && ehAdministradorAtual()) {
          const btnMover = document.createElement("button");
          btnMover.type = "button"; btnMover.className = "btn-acao-linha btn-acao-mover"; btnMover.textContent = "Vincular a outra empresa";
          btnMover.disabled = !podeEditar;
          btnMover.title = "Mover esta unidade e todos os dados dela (avaliações, fatores, AET, plano) para outra empresa";
          btnMover.addEventListener("click", () => abrirMoverUnidade(linha));
          tdAcoes.appendChild(btnMover);
        }
        tdAcoes.appendChild(btnExcluir);
        tr.appendChild(tdAcoes);
        tbody.appendChild(tr);
      });
    }

    const contagemEl = document.getElementById("contagem-cad-" + chave);
    if (contagemEl) {
      contagemEl.textContent = totalFiltrado !== linhasBrutas.length ? ` (filtros: ${totalFiltrado} de ${linhasBrutas.length})` : ` (${linhasBrutas.length})`;
    }

    const pagCont = document.getElementById("paginacao-cad-" + chave);
    pagCont.innerHTML = "";
    const info = document.createElement("span");
    info.textContent = linhas.length ? `Mostrando ${inicio + 1}-${Math.min(inicio + porPagina, linhas.length)} de ${linhas.length}` : "Sem resultados";
    const btnAnt = document.createElement("button");
    btnAnt.type = "button"; btnAnt.textContent = "< Anterior"; btnAnt.disabled = estado.pagina <= 1;
    btnAnt.addEventListener("click", () => { estado.pagina -= 1; renderizarListaCadastro(chave); });
    const btnProx = document.createElement("button");
    btnProx.type = "button"; btnProx.textContent = "Próxima >"; btnProx.disabled = estado.pagina >= totalPaginas;
    btnProx.addEventListener("click", () => { estado.pagina += 1; renderizarListaCadastro(chave); });
    pagCont.appendChild(info);
    pagCont.appendChild(btnAnt);
    pagCont.appendChild(btnProx);

    atualizarBarraSelecao(chave, linhas, paginaAtual);
  }

  // V 1.80 (Alexandre - desempenho): só renderiza os cadastros do GRUPO da aba
  // ativa (ou de um grupo específico passado). Antes, qualquer mudança de filtro
  // reconstruía TODAS as tabelas de cadastro de todos os grupos (lento). As tabelas
  // de outros grupos são reconstruídas quando a pessoa abre aquela aba (ativarAba).
  function renderizarTodosCadastros(grupoForcado) {
    const grupo = grupoForcado || GRUPO_DA_ABA[abaAtualChave()];
    if (!grupo) return; // aba atual não é de cadastro (ex.: Dashboard, Gestão de Riscos): nada a renderizar
    Object.keys(CADASTROS_CONFIG)
      .filter((c) => CADASTROS_CONFIG[c].grupo === grupo && GRUPOS_CADASTRO[CADASTROS_CONFIG[c].grupo])
      .forEach(renderizarListaCadastro);
  }

  // Sincroniza a barra de selecao em bloco (contador, botao "Excluir
  // selecionados" e o botao "Selecionar todos os N filtrados") com
  // estadoCadastro[chave].selecionados - chamada ao final de todo
  // renderizarListaCadastro. `linhasFiltradas` e o conjunto completo (todas
  // as paginas) depois de filtros+busca; `linhasPagina` e so a pagina atual.
  function atualizarBarraSelecao(chave, linhasFiltradas, linhasPagina) {
    const estado = estadoCadastro[chave];

    // Poda ids que nao fazem mais parte do conjunto filtrado atual (ex.: o
    // usuario trocou um filtro global do topo, nao so a busca local desta
    // tela, ou o registro foi excluido por outra via) - evita contar/excluir
    // algo que nem aparece mais na tela.
    const idsFiltrados = new Set(linhasFiltradas.map((l) => l._id).filter(Boolean));
    Array.from(estado.selecionados).forEach((id) => {
      if (!idsFiltrados.has(id)) estado.selecionados.delete(id);
    });

    const barra = document.getElementById("barra-selecao-" + chave);
    const contagemEl = document.getElementById("barra-selecao-contagem-" + chave);
    const btnSelFiltrados = document.getElementById("btn-selecionar-filtrados-" + chave);
    const btnExcluir = document.getElementById("btn-excluir-selecionados-" + chave);
    if (!barra || !contagemEl || !btnSelFiltrados || !btnExcluir) return;

    const qtd = estado.selecionados.size;
    barra.hidden = qtd === 0;
    if (qtd === 0) return;

    contagemEl.textContent = qtd === 1 ? "1 selecionado" : `${qtd} selecionados`;
    btnExcluir.textContent = qtd === 1 ? "🗑 Excluir selecionado" : `🗑 Excluir ${qtd} selecionados`;

    // So oferece "selecionar todos os filtrados" quando a pagina atual ja
    // esta 100% marcada e existe mais coisa fora dela (senao o botao nao
    // faria nada diferente do que ja esta marcado).
    const idsPagina = linhasPagina.map((l) => l._id).filter(Boolean);
    const paginaToda = idsPagina.length > 0 && idsPagina.every((id) => estado.selecionados.has(id));
    btnSelFiltrados.hidden = !(paginaToda && qtd < idsFiltrados.size);
    if (!btnSelFiltrados.hidden) {
      btnSelFiltrados.textContent = `Selecionar todos os ${idsFiltrados.size} filtrados`;
    }
  }

  // Marca TODOS os registros do conjunto filtrado atual (nao so a pagina) -
  // ligado ao botao "Selecionar todos os N filtrados" da barra de selecao.
  function selecionarTodosFiltrados(chave) {
    const estado = estadoCadastro[chave];
    const { linhas } = linhasFiltradasCadastro(chave);
    linhas.forEach((l) => { if (l._id) estado.selecionados.add(l._id); });
    renderizarListaCadastro(chave);
  }

  // Exclusao em bloco (pedido do Leo 02/10/2026: "Inclua caixas de selecao
  // e a opcao de excluir dados em bloco... estou levando muito tempo para
  // excluir informacoes do sistema"). Confirma uma unica vez com a
  // contagem, chama window.BI.DB.excluirEmLote (ver js/db.js) e reporta
  // falhas parciais em vez de um erro generico - uma falha isolada (rede,
  // permissao) nao deve mascarar que o resto foi excluido com sucesso.
  async function excluirSelecionados(chave) {
    const estado = estadoCadastro[chave];
    const ids = Array.from(estado.selecionados);
    if (!ids.length || !window.BI.DB.estado.disponivel) return;
    const cfg = CADASTROS_CONFIG[chave];
    const mensagem = ids.length === 1
      ? `Excluir o registro selecionado de "${cfg.titulo}"? Essa ação não pode ser desfeita.`
      : `Excluir os ${ids.length} registros selecionados de "${cfg.titulo}"? Essa ação não pode ser desfeita.`;
    if (!window.confirm(mensagem + (chave === "cliente" ? " A empresa e TODOS os dados dela (unidades, setores, cargos, AEP, AET, Inventário, Plano de Ação, laudos, colaboradores e Riscos Psicossociais) serão apagados." : ""))) return;

    const btnExcluir = document.getElementById("btn-excluir-selecionados-" + chave);
    if (btnExcluir) btnExcluir.disabled = true;
    try {
      const resultado = await window.BI.DB.excluirEmLote(chave, ids);
      estado.selecionados.clear();
      if (resultado && resultado.falhas) {
        mostrarErro(`Excluídos ${resultado.total - resultado.falhas} de ${resultado.total} registros selecionados - ${resultado.falhas} falharam (tente novamente ou exclua um por um).`);
      }
      renderizarListaCadastro(chave);
    } catch (e) {
      mostrarErro("Erro ao excluir em lote: " + (e && e.message ? e.message : String(e)));
    } finally {
      if (btnExcluir) btnExcluir.disabled = false;
    }
  }

  // ------------------------------------------------------------------
  // Menu lateral (retratil): no desktop recolhe para so-icones (preferencia
  // lembrada por viewer via localStorage - conveniencia local, nao afeta
  // outros usuarios nem e lida de volta pelo Claude); em telas estreitas
  // vira uma gaveta deslizante com overlay, aberta pelo botao de hamburguer.
  // ------------------------------------------------------------------
  function lerPreferenciaSidebarRecolhida() {
    try {
      return localStorage.getItem("bi-ergonomia-sidebar-recolhida") === "1";
    } catch (e) {
      return false;
    }
  }
  function salvarPreferenciaSidebarRecolhida(recolhida) {
    try {
      localStorage.setItem("bi-ergonomia-sidebar-recolhida", recolhida ? "1" : "0");
    } catch (e) {
      // localStorage indisponivel nesta visualizacao - segue sem lembrar a preferencia
    }
  }

  function fecharSidebarMobile() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebar-overlay");
    if (sidebar) sidebar.classList.remove("aberto-mobile");
    if (overlay) overlay.hidden = true;
  }

  function configurarSidebar() {
    const sidebar = document.getElementById("sidebar");
    const btnRecolher = document.getElementById("btn-recolher-sidebar");
    const btnAbrirMobile = document.getElementById("btn-abrir-sidebar-mobile");
    const btnFecharMobile = document.getElementById("btn-fechar-sidebar-mobile");
    const overlay = document.getElementById("sidebar-overlay");
    if (!sidebar) return;

    function aplicarEstadoRecolhido(recolhida) {
      sidebar.classList.toggle("recolhido", recolhida);
      if (btnRecolher) {
        btnRecolher.setAttribute("aria-expanded", String(!recolhida));
        // So um icone (setinha) - sem texto visivel (pedido do Leo), mas
        // aria-label/title continuam descritivos pra acessibilidade/tooltip.
        const texto = recolhida ? "Expandir menu" : "Recolher menu";
        btnRecolher.setAttribute("aria-label", texto);
        btnRecolher.setAttribute("title", texto);
      }
    }

    aplicarEstadoRecolhido(lerPreferenciaSidebarRecolhida());

    if (btnRecolher) {
      btnRecolher.addEventListener("click", () => {
        const agoraRecolhida = !sidebar.classList.contains("recolhido");
        aplicarEstadoRecolhido(agoraRecolhida);
        salvarPreferenciaSidebarRecolhida(agoraRecolhida);
      });
    }
    if (btnAbrirMobile) {
      btnAbrirMobile.addEventListener("click", () => {
        sidebar.classList.add("aberto-mobile");
        if (overlay) overlay.hidden = false;
      });
    }
    if (btnFecharMobile) btnFecharMobile.addEventListener("click", fecharSidebarMobile);
    if (overlay) overlay.addEventListener("click", fecharSidebarMobile);
  }

  // ------------------------------------------------------------------
  // Navegacao entre abas (Ergo / Cadastros / Med Ocup / Compativeis) e o
  // link do rodape que abre/fecha o painel de Referencia (fora do nav)
  // ------------------------------------------------------------------
  let abaVisivelAntesDeReferencia = "aba-ergo";

  // Ativa uma aba principal (ergo/medocup/compativeis/cadastro/registro) -
  // extraido do handler de clique do nav para poder ser chamado tambem
  // pelos itens da arvore do menu lateral (Cadastro > Setor, por ex.),
  // que precisam trocar de aba e escolher a sub-aba num so passo. Ao
  // trocar de fato de aba, a arvore retratil correspondente (Cadastro/
  // Registro) abre sozinha e a outra recolhe - navegar para Ergo/Med
  // Ocup/Compativeis recolhe as duas.
  function ativarAba(aba) {
    if ((aba === "cadastro" || aba === "interno") && ehUsuarioCliente()) aba = "ergo";
    // V 2.70 (Alexandre): "Cadastro Interno" é só do Administrador — ergonomista (Consultor) não entra.
    if (aba === "interno" && !ehAdministradorAtual()) aba = "ergo";
    // V 1.94: Coordenação deixa de ser exclusiva do Administrador. O Consultor
    // entra para ver a própria avaliação de desempenho (a Contabilidade de tempo
    // continua só do Administrador, filtrada dentro da aba). Cliente segue fora.
    if (aba === "coordenacao" && ehUsuarioCliente()) aba = "ergo";
    const nav = document.getElementById("nav-abas");
    const botoes = Array.from(nav.querySelectorAll("button[data-aba]"));
    const btn = botoes.find((b) => b.dataset.aba === aba);
    if (!btn || btn.disabled) return;
    botoes.forEach((b) => b.classList.toggle("ativa", b === btn));
    const alvo = "aba-" + aba;
    document.querySelectorAll('main > section[id^="aba-"]').forEach((sec) => {
      sec.hidden = sec.id !== alvo;
    });
    const btnRef = document.getElementById("btn-toggle-referencia");
    if (btnRef) btnRef.textContent = "Ver tabelas de referência";
    if (window.BI.Indicadores) window.BI.Indicadores.fecharPopover();
    atualizarEstadoExportacao();
    expandirGrupoSidebar((GRUPO_DA_ABA[aba] || aba === "coordenacao" || aba === "ergonomista" || aba === "contratos") ? aba : null);
    try { aplicarServicosContratados(); } catch (_) { /* dados ainda nao carregados */ }
    if (aba === "psicossocial") sincronizarFiltroPsico(true);
    if (aba === "aep" && estadoSubAbaCadastro.aep === "modeloLaudo") abrirEditorTextoDireto();
    if (aba === "coordenacao" && window.BI.Coordenacao) { try { montarSidebarCoordenacao(); window.BI.Coordenacao.render(); } catch (e) { console.error(e); } }
    if (aba === "ergonomista" && window.BI.AgendaErgo) { try { montarSidebarErgonomista(); window.BI.AgendaErgo.render(); } catch (e) { console.error(e); } }
    if (aba === "contratos" && window.BI.Contratos) { try { montarSidebarContratos(); window.BI.Contratos.render(); } catch (e) { console.error(e); } }
    if (aba === "cases" && window.BI.Cases) { try { window.BI.Cases.render(); } catch (e) { console.error(e); } }
    if (aba === "documentos" && window.BI.Documentos) { try { window.BI.Documentos.render(); } catch (e) { console.error(e); } } // V 2.99.5
    if (aba === "notificacoes") { try { renderNotificacoes(); } catch (e) { console.error(e); } }
    if (aba === "dashboard") { try { montarDashboard(); mostrarDash(dashAtual); } catch (e) { console.error(e); } }
    if (aba === "benchmark" && window.BI.Benchmark) { try { window.BI.Benchmark.render(); } catch (e) { console.error(e); } }
    // V 1.80 (Alexandre - desempenho): as tabelas de cadastro (e a lista do Plano de Ação) não são
    // reconstruídas a cada filtro quando a aba delas está fechada. Ao ABRIR uma aba de cadastro,
    // renderiza o grupo dela com os filtros atuais (assim o filtro "vale" em todos os serviços).
    if (GRUPO_DA_ABA[aba]) { try { renderizarTodosCadastros(GRUPO_DA_ABA[aba]); } catch (e) { console.error(e); } }
    // V 1.35: a sub-aba atual de tela propria (AET, laudos, importacao) se atualiza ao abrir a aba
    const grupoAba = GRUPO_DA_ABA[aba]; const subAtual = grupoAba && estadoSubAbaCadastro[grupoAba];
    if (subAtual && SUBABAS_EXTRAS[subAtual] && SUBABAS_EXTRAS[subAtual].aoAbrir) { try { SUBABAS_EXTRAS[subAtual].aoAbrir(); } catch (e) { console.error(e); } }
  }

  function configurarAbas() {
    const nav = document.getElementById("nav-abas");
    const botoes = Array.from(nav.querySelectorAll("button[data-aba]"));
    botoes.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        const aba = btn.dataset.aba;
        const jaAtiva = btn.classList.contains("ativa");
        const grupoNav = btn.closest(".sidebar-nav-grupo");
        if (grupoNav && jaAtiva) {
          // Clicar de novo no mesmo item que ja tem arvore (Cadastro/
          // Registro) so alterna abrir/fechar a arvore - o gesto
          // "reclinavel" do Cockpit - sem mexer na aba, que ja esta ativa.
          expandirGrupoSidebar(aba, !grupoNav.classList.contains("expandido"));
        } else {
          ativarAba(aba);
        }
        fecharSidebarMobile();
      });
    });
  }

  function configurarToggleReferencia() {
    const btn = document.getElementById("btn-toggle-referencia");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const secReferencia = document.getElementById("aba-referencia");
      const estaAberta = !secReferencia.hidden;
      if (estaAberta) {
        secReferencia.hidden = true;
        btn.textContent = "Ver tabelas de referência";
        document.querySelectorAll('main > section[id^="aba-"]').forEach((sec) => {
          sec.hidden = sec.id !== abaVisivelAntesDeReferencia;
        });
      } else {
        const visivelAtual = Array.from(document.querySelectorAll('main > section[id^="aba-"]')).find((s) => !s.hidden && s.id !== "aba-referencia");
        abaVisivelAntesDeReferencia = visivelAtual ? visivelAtual.id : "aba-ergo";
        document.querySelectorAll('main > section[id^="aba-"]').forEach((sec) => {
          sec.hidden = sec.id !== "aba-referencia";
        });
        btn.textContent = "Fechar tabelas de referência";
        renderizarAbaReferencia();
      }
      atualizarEstadoExportacao();
    });
  }

  // ------------------------------------------------------------------
  // Exportar relatorio (PDF/Excel) da TELA ATUAL, respeitando os filtros
  // ativos (globais e, quando houver, os de pagina). PDF = KPIs + graficos
  // da aba aberta; Excel = tabela(s) de dados brutos filtrados dessa aba.
  // So disponivel nas 3 abas de dashboard (Ergo / Med Ocup / Compativeis).
  // ------------------------------------------------------------------
  // V 1.38: Gestao do Plano de Acao (registro) tambem exporta (antes o botao ficava desabilitado nessa aba)
  const TITULOS_ABA = { ergo: "Dashboard Ergo", registro: "Gestão do Plano de Ação", medocup: "Dashboard Med Ocup", compativeis: "Dashboard Compatíveis" };
  const TABELAS_POR_ABA = { ergo: ["riscoPosto", "fatorRisco", "planoAcao"], registro: ["planoAcao"], medocup: ["absenteismo", "diasUteis"], compativeis: ["compativeis"] };
  // V 1.38: planilha do Plano de Acao com colunas legiveis (rotulos e valores por extenso), igual em todos os botoes
  function linhasPlanoExcel(lista) {
    const C = window.BI.Calc, A = window.BI.Acoes, hoje = hojeMeiaNoite(); const br = (d) => (d ? window.BI.Datas.isoParaBR(String(d).slice(0, 10)) : "");
    const COMP = { Baixa: "Baixa", Media: "Média", Alta: "Alta" };
    return (lista || []).map((a) => ({
      "Nº": a["Nr Acao"] != null && a["Nr Acao"] !== "" ? (C.origemDe(a) === "Psicossocial" ? String(a["Nr Acao"]) : "A-" + String(a["Nr Acao"]).padStart(2, "0")) : "",
      Origem: C.origemDe(a), Cliente: a.Cliente || "", Unidade: a.Unidade || "", "Setor / GHE": a.Setor || "", "Posto de trabalho": a["Posto Trabalho"] || "", Cargo: a.Cargo || "", Atividade: a.Atividade || "",
      "Fator de risco": a["Fator Risco Nome"] || "", "Segmento": a["Segmento Corporal"] || "", "Risco do posto": a["Risco Global"] ? C.rotuloNivel(a["Risco Global"]) : "", "Risco atual do fator": a["Risco Atual Segmento"] ? C.rotuloNivel(a["Risco Atual Segmento"]) : "",
      "Tipo da ação": a["Tipo Acao"] && A ? A.rotuloTipo(a["Tipo Acao"]) : (a["Categoria Acao"] || ""), "Ação": a["Acao Recomendada"] || "", Complexidade: COMP[a.Complexidade] || a.Complexidade || "", "Gestão da ação": a["Gestao Acao"] || "",
      "Efeito no risco": A && A.reduzRisco(a) ? (a["Risco Apos Acao"] === "Eliminado" ? "Elimina o risco" : a["Risco Apos Acao"] ? "Reduz para " + C.rotuloNivel(a["Risco Apos Acao"]) : "Reduz") : "Organizacional / de controle",
      "Responsável": a["Responsavel Acao"] || "", "E-mail do responsável": a["E-mail Responsavel"] || "", "Prazo": br(a["Dt Programada"]), "Conclusão": br(a["Dt Conclusao"]),
      Status: T(C.statusDaLinhaAcao(a, hoje)), "Evidências": Array.isArray(a.Evidencias) ? a.Evidencias.length : 0, "Revisão do laudo": a["Revisao Laudo"] != null && a["Revisao Laudo"] !== "" ? "Rev. " + a["Revisao Laudo"] : "A emitir",
    }));
  }
  const NOMES_PLANILHA = { riscoPosto: "Risco por Posto", fatorRisco: "Inventário", mapaRisco: "Mapa Risco", planoAcao: "Plano Ação", absenteismo: "Absenteísmo", compativeis: "Compatíveis", diasUteis: "HHT Dias Úteis" };

  function abaAtualChave() {
    const btn = document.querySelector('#nav-abas button[data-aba].ativa');
    return btn ? btn.dataset.aba : null;
  }

  function resumoFiltrosAtivos() {
    const partes = [];
    ORDEM_FILTROS.forEach((campo) => {
      const vals = (window.BI.filtros || {})[campo];
      if (vals && vals.length) partes.push(`${T(LABELS_FILTRO[campo] || campo)}: ${vals.map(T).join(", ")}`);
    });
    const fp = window.BI.filtrosPagina || {};
    Object.keys(fp).forEach((campo) => {
      if (fp[campo] && fp[campo].length) partes.push(`${campo}: ${fp[campo].join(", ")}`);
    });
    return partes.length ? partes.join("  |  ") : "Nenhum filtro ativo (todos os dados)";
  }

  function atualizarEstadoExportacao() {
    const referenciaEl = document.getElementById("aba-referencia");
    const referenciaAberta = referenciaEl ? !referenciaEl.hidden : false;
    const chave = abaAtualChave();
    const habilitado = !referenciaAberta && !!TITULOS_ABA[chave];
    ["btn-exportar-pdf", "btn-exportar-excel"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.disabled = !habilitado;
    });
  }

  // Linhas de dados filtradas de um cadastro, aplicando os mesmos filtros
  // globais (e, no caso de Compativeis, os filtros de pagina) usados pelos
  // graficos - garante que a exportacao reflita exatamente o que esta na
  // tela.
  function linhasFiltradasParaExportar(chaveTabela, aba) {
    if (chaveTabela === "riscoPosto") return window.BI.Calc.filtrar(window.BI.riscoPostos || [], window.BI.filtros, ["Dt Avaliacao"]);
    if (chaveTabela === "planoAcao") { carimbarOrigens(); const l = porOrigemAba(window.BI.Calc.filtrar(window.BI.dados.planoAcao || [], window.BI.filtros, ["Dt Programada", "Dt Conclusao"]), aba === "ergo" ? "ergo" : "registro"); return aba === "registro" ? filtroListaPlano(l) : l; }
    carimbarOrigens();
    const cfg = CADASTROS_CONFIG[chaveTabela];
    let linhas = window.BI.Calc.filtrar(window.BI.dados[chaveTabela] || [], window.BI.filtros, cfg.camposData);
    if (chaveTabela === "compativeis") linhas = aplicarFiltrosPagina(linhas);
    return linhas;
  }

  function exportarExcel() {
    const chave = abaAtualChave();
    // V 2.37 (Alexandre): na Gestão de Riscos o Excel é a PLANILHA FORMATADA do inventário (aba única,
    // só as colunas pedidas, graduação pintada) — não mais as abas cruas "Risco por Posto"/"Plano Ação".
    if (chave === "ergo") { exportarResumoRiscosExcel().catch((e) => mostrarErro("Erro ao gerar a planilha: " + (e && e.message ? e.message : String(e)))); return; }
    const chavesTabela = TABELAS_POR_ABA[chave];
    if (!chavesTabela) return;
    if (typeof XLSX === "undefined") {
      mostrarErro("A biblioteca de exportação Excel não carregou (script externo bloqueado ou indisponível).");
      return;
    }
    const wb = XLSX.utils.book_new();
    chavesTabela.forEach((chaveTabela) => {
      if (chaveTabela === "planoAcao") { const lp = linhasPlanoExcel(linhasFiltradasParaExportar("planoAcao", chave)); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lp.length ? lp : [{ "Sem registros": "" }]), NOMES_PLANILHA.planoAcao); return; }
      const linhas = linhasFiltradasParaExportar(chaveTabela).map((l) => {
        const copia = {};
        const ROT_AUDIT = { _criadoEm: "Criado em", _criadoPor: "Criado por", _editadoEm: "Última edição em", _editadoPor: "Última edição por" };
        Object.keys(l).forEach((k) => {
          if (k === "_id" || k === "_notif" || k === "_historico" || k === "_origem") return;
          let v = l[k];
          if (ROT_AUDIT[k]) { copia[ROT_AUDIT[k]] = k.endsWith("Em") ? BI.Datas.dataHoraBR(v) : v; return; }
          if (typeof v === "string" && (/^\d{4}-\d{2}-\d{2}$/.test(v) || (k === "Ano/Mes Uteis" && /^\d{4}-\d{2}$/.test(v)))) v = BI.Datas.isoParaBR(v);
          copia[T(k)] = v;
        });
        return copia;
      });
      const ws = XLSX.utils.json_to_sheet(linhas);
      XLSX.utils.book_append_sheet(wb, ws, NOMES_PLANILHA[chaveTabela] || chaveTabela);
    });
    const dataArquivo = hojeMeiaNoite().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `bi-ergonomia-${chave}-${dataArquivo}.xlsx`);
  }

  // Reamostra um canvas (grafico Chart.js ja renderizado, ou diagrama SVG
  // rasterizado) para uma LARGURA FIXA em pixels antes de exportar como PNG
  // - o canvas de origem pode estar em qualquer resolucao (varia com a
  // largura da tela do usuario / devicePixelRatio), e sem esse teto o PDF
  // fica com dezenas de MB. 700px de largura e nitido o suficiente para
  // impressao no tamanho em que a imagem entra na pagina.
  function reamostrarCanvas(canvasOrigem, larguraMaximaPx, formato, qualidade) {
    // Nunca amplia (deixaria a imagem borrada e MAIOR em bytes) - so limita
    // o teto quando a origem for maior que o alvo.
    const larguraAlvoPx = Math.min(larguraMaximaPx, canvasOrigem.width);
    const escala = larguraAlvoPx / canvasOrigem.width;
    const alturaAlvoPx = Math.max(1, Math.round(canvasOrigem.height * escala));
    const tmp = document.createElement("canvas");
    tmp.width = larguraAlvoPx;
    tmp.height = alturaAlvoPx;
    const ctx = tmp.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, tmp.width, tmp.height);
    ctx.drawImage(canvasOrigem, 0, 0, tmp.width, tmp.height);
    return tmp.toDataURL(formato || "image/jpeg", qualidade);
  }

  // Graficos (Chart.js) exportam como JPEG - fundo solido, formas simples,
  // bem mais leve que PNG sem perda perceptivel de qualidade.
  function reamostrarCanvasParaJpeg(canvasOrigem, larguraMaximaPx) {
    return reamostrarCanvas(canvasOrigem, larguraMaximaPx, "image/jpeg", 0.88);
  }

  // Rasteriza um <svg> autocontido (diagrama corporal) para PNG, resolvendo
  // "currentColor" para uma cor fixa antes de serializar - fora do DOM da
  // pagina o navegador nao teria de onde herdar essa cor. Usa PNG (nao
  // JPEG) porque os diagramas tem texto pequeno em caixas solidas - JPEG
  // borraria esses rotulos a ponto de ficarem ilegiveis no PDF.
  function svgParaPngDataUrl(svgEl, larguraAlvoPx) {
    return new Promise((resolve, reject) => {
      try {
        const vb = svgEl.viewBox && svgEl.viewBox.baseVal && svgEl.viewBox.baseVal.width
          ? svgEl.viewBox.baseVal
          : { width: svgEl.clientWidth || 300, height: svgEl.clientHeight || 400 };
        const clone = svgEl.cloneNode(true);
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        clone.style.color = window.BI.Calc.resolverCorCSS("var(--texto)") || "#222222";
        const svgStr = new XMLSerializer().serializeToString(clone);
        const svgDataUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgStr);
        const img = new Image();
        img.onload = () => {
          const larguraOrigem = Math.max(1, Math.round(vb.width * 2.4));
          const alturaOrigem = Math.max(1, Math.round(vb.height * 2.4));
          const origem = document.createElement("canvas");
          origem.width = larguraOrigem;
          origem.height = alturaOrigem;
          const ctxOrigem = origem.getContext("2d");
          ctxOrigem.fillStyle = "#ffffff";
          ctxOrigem.fillRect(0, 0, larguraOrigem, alturaOrigem);
          ctxOrigem.drawImage(img, 0, 0, larguraOrigem, alturaOrigem);
          resolve(reamostrarCanvas(origem, Math.min(larguraAlvoPx || 600, larguraOrigem), "image/png"));
        };
        img.onerror = () => reject(new Error("Falha ao carregar SVG para rasterizacao"));
        img.src = svgDataUrl;
      } catch (e) {
        reject(e);
      }
    });
  }

  // Extrai um texto simples e legivel dos "tiles" de KPI (grade-status /
  // grade-totais), linha a linha, para reproduzir esses numeros no PDF sem
  // reimplementar o layout visual.
  function extrairTextoTiles(tilesEl) {
    return (tilesEl.innerText || "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  }

  async function exportarPDF() {
    const chave = abaAtualChave();
    if (!TITULOS_ABA[chave]) return;
    const jsPDFCtor = window.jspdf && window.jspdf.jsPDF;
    if (!jsPDFCtor) {
      mostrarErro("A biblioteca de exportação PDF não carregou (script externo bloqueado ou indisponível).");
      return;
    }
    const secao = document.getElementById("aba-" + chave);
    if (!secao) return;

    const doc = new jsPDFCtor({ unit: "pt", format: "a4" });
    if (window.BI && window.BI.registrarFontesPDF) window.BI.registrarFontesPDF(doc);
    const margem = 36;
    const larguraPagina = doc.internal.pageSize.getWidth();
    const alturaPagina = doc.internal.pageSize.getHeight();
    const larguraUtil = larguraPagina - margem * 2;
    let y = margem;

    function novaPagina() { doc.addPage(); y = margem; }
    function garantirEspaco(altura) { if (y + altura > alturaPagina - margem) novaPagina(); }

    doc.setFont("Montserrat", "bold");
    doc.setFontSize(16);
    doc.setTextColor(94, 42, 48);
    doc.text("S.I.G.E - ElevaLife", margem, y);
    y += 20;
    doc.setFont("Montserrat", "normal");
    doc.setFontSize(10);
    doc.setTextColor(90, 90, 90);
    doc.text(TITULOS_ABA[chave], margem, y);
    y += 14;
    doc.text("Gerado em " + new Date().toLocaleString("pt-BR"), margem, y);
    y += 14;
    doc.setFontSize(9);
    const linhasFiltro = doc.splitTextToSize("Filtros ativos: " + resumoFiltrosAtivos(), larguraUtil);
    doc.text(linhasFiltro, margem, y);
    y += linhasFiltro.length * 11 + 6;
    doc.setDrawColor(220, 220, 220);
    doc.line(margem, y, margem + larguraUtil, y);
    y += 16;

    const cartoes = Array.from(secao.querySelectorAll(".cartao"));
    for (const cartao of cartoes) {
      const tituloEl = cartao.querySelector(".cartao-titulo");
      const subEl = cartao.querySelector(".cartao-sub");
      const titulo = tituloEl ? tituloEl.textContent.trim() : "";
      const sub = subEl ? subEl.textContent.trim() : "";

      garantirEspaco(50);
      doc.setFont("Montserrat", "bold");
      doc.setFontSize(11);
      doc.setTextColor(30, 30, 30);
      doc.text(titulo, margem, y);
      y += 14;
      if (sub) {
        doc.setFont("Montserrat", "normal");
        doc.setFontSize(9);
        doc.setTextColor(120, 120, 120);
        doc.text(sub, margem, y);
        y += 12;
      }

      const tilesEl = cartao.querySelector(".grade-status, .grade-totais");
      if (tilesEl) {
        const linhasTexto = extrairTextoTiles(tilesEl);
        garantirEspaco(linhasTexto.length * 12 + 6);
        doc.setFont("Montserrat", "normal");
        doc.setFontSize(9);
        doc.setTextColor(50, 50, 50);
        linhasTexto.forEach((linha) => { doc.text(linha, margem + 8, y); y += 12; });
      }

      const canvas = cartao.querySelector("canvas");
      if (canvas && registroGraficos[canvas.id]) {
        const imgData = reamostrarCanvasParaJpeg(canvas, 700);
        const larguraImg = Math.min(larguraUtil, 380);
        const alturaImg = larguraImg * (canvas.height / canvas.width || 0.6);
        garantirEspaco(alturaImg + 10);
        doc.addImage(imgData, "JPEG", margem, y, larguraImg, alturaImg);
        y += alturaImg + 8;
        const legendaEl = cartao.querySelector(".legenda");
        if (legendaEl && legendaEl.textContent.trim()) {
          const linhasLeg = doc.splitTextToSize(legendaEl.textContent.trim().replace(/\s+/g, "  "), larguraUtil);
          garantirEspaco(linhasLeg.length * 11 + 4);
          doc.setFont("Montserrat", "normal");
          doc.setFontSize(8);
          doc.setTextColor(90, 90, 90);
          doc.text(linhasLeg, margem, y);
          y += linhasLeg.length * 11 + 4;
        }
      }

      const svgsDiagrama = Array.from(cartao.querySelectorAll(".figura-diagrama svg"));
      for (const svg of svgsDiagrama) {
        try {
          const imgData = await svgParaPngDataUrl(svg, 600);
          const vb = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.viewBox.baseVal : { width: 300, height: 420 };
          const larguraImg = Math.min(larguraUtil, 260);
          const alturaImg = larguraImg * (vb.height / vb.width);
          garantirEspaco(alturaImg + 8);
          doc.addImage(imgData, "PNG", margem, y, larguraImg, alturaImg);
          y += alturaImg + 8;
        } catch (e) {
          console.warn("BI Ergonomia - falha ao rasterizar diagrama para o PDF:", e);
        }
      }

      y += 10;
    }

    const dataArquivo = hojeMeiaNoite().toISOString().slice(0, 10);
    doc.save(`bi-ergonomia-${chave}-${dataArquivo}.pdf`);
  }

  // V 2.36 (Alexandre): baixa um Blob como arquivo (usado pela planilha ExcelJS do resumo de riscos).
  function baixarBlobArquivo(blob, nome) {
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) { /* */ } a.remove(); }, 1500);
  }
  // V 2.38 (Alexandre): alguns laudos AEP foram importados com "lixo" de PDF grudado no
  // fim do texto da ação / dos controles: depois do texto real vem o CABEÇALHO da seção
  // ("4.29. Setor ... - Cargo", às vezes com espaços entre as letras) e todo o contexto da
  // avaliação (Data da avaliação, Setor:, Cargo:, Jornada, Descrição da Atividade, Imagens...).
  // Aqui cortamos a partir do PRIMEIRO desses marcadores, deixando em cada campo só o texto
  // que é daquele campo. Texto sem marcador (a imensa maioria) passa intacto.
  function limparTextoLaudo(txt) {
    if (txt == null) return "";
    let s = String(txt);
    // V 2.41: tira a URL/paginação do rodapé do laudo antigo que grudava no meio do texto.
    if (window.BI.Calc && window.BI.Calc.limparUrlLaudo) s = window.BI.Calc.limparUrlLaudo(s);
    const marcadores = [
      /\n?\s*\d(?:\s*\d)*\s*\.\s*\d(?:\s*\d)*\s*\.\s*S\s*e\s*t\s*o\s*r\b/i, // "4.29. Setor ..." (cabeçalho da seção; dígitos podem vir espaçados: "4 . 2 9")
      /\n\s*Data da avalia[çc][ãa]o\s*:/i,
      /\n\s*Setor\s*:/i,
      /\n\s*Cargo\s*:/i,
      /\n\s*Posto de Trabalho\s*:/i,
      /\n\s*M[áa]quina\s*\/\s*Linha\s*\/\s*C[ée]lula/i,
      /\n\s*Jornada de Trabalho\s*:/i,
      /\n\s*Caracter[íi]sticas dos Trabalhadores/i,
      /\n\s*Tempo de Recupera[çc][ãa]o Fisiol[óo]gica/i,
      /\n\s*H[áa] hist[óo]rico de acidentes/i,
      /\n\s*Descri[çc][ãa]o da Atividade/i,
      /\n\s*Descri[çc][ãa]o do setor/i,
      /\n\s*Imagens da intera[çc][ãa]o/i,
    ];
    let corte = s.length;
    for (const re of marcadores) { const m = s.match(re); if (m && m.index < corte) corte = m.index; }
    s = s.slice(0, corte);
    return s.replace(/\s+/g, " ").trim(); // normaliza quebras/espaços sobrando
  }
  // Texto curto de uma ação para a coluna "Ação" da planilha (só tipo + recomendação, já limpa).
  function descreverAcaoResumo(a) {
    const AC = window.BI.Acoes;
    const tipo = AC && AC.rotuloTipo ? (AC.rotuloTipo(a["Tipo Acao"]) || a["Categoria Acao"] || "") : (a["Categoria Acao"] || "");
    const txt = limparTextoLaudo(a["Acao Recomendada"] || a.descricao || "");
    return (tipo ? tipo + ": " : "") + txt;
  }
  // V 2.36 (Alexandre): planilha Excel formatada (padrão ElevaLife) com o RESUMO DE RISCOS.
  // Uma linha por fator; se o fator tem várias ações, uma linha por ação (repetindo o resto).
  // A coluna "Graduação do risco" é pintada com a cor da graduação. Respeita os filtros atuais.
  async function exportarResumoRiscosExcel() {
    if (typeof ExcelJS === "undefined") { mostrarErro("A biblioteca Excel (ExcelJS) não carregou (script externo bloqueado ou indisponível)."); return; }
    const Calc = window.BI.Calc; const filtros = window.BI.filtros || {};
    const origemAba = estadoOrigemAba.ergo;
    // V 2.37 (Alexandre): inclui também os riscos ELIMINADOS (antes só os ativos). Fatores marcados
    // "Existe Fator de Risco = Não" continuam de fora (não são risco). As ações concluídas já entram
    // naturalmente (acoesDoFator traz todas) e saem marcadas "· concluída".
    let fatores = Calc.filtrar(window.BI.dados.fatorRisco || [], filtros, ["Dt Identificacao"]).filter((f) => f["Existe Fator Risco"] !== "Nao");
    if (origemAba) fatores = fatores.filter((f) => Calc.origemDe(f) === origemAba);
    fatores = fatores.slice().sort((a, b) => String(a.Cliente || "").localeCompare(String(b.Cliente || ""), "pt-BR") || String(a.Unidade || "").localeCompare(String(b.Unidade || ""), "pt-BR") || String(a.Setor || "").localeCompare(String(b.Setor || ""), "pt-BR"));
    // Nº da análise por posto (AEP e AET), casando por Cliente/Unidade/Setor/Posto/Cargo.
    // O fator NÃO guarda o nº da AEP/AET; ligamos pelo posto e usamos o MAIOR nº registrado
    // nesse posto (a avaliação mais recente), já formatado como "AEP-###"/"AET-###".
    const hoje = hojeMeiaNoite();
    const kPosto = (l) => ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"].map((d) => l[d] || "").join("||");
    const acumulaNr = (alvo, lista, campos) => (lista || []).forEach((a) => { let n = 0; for (const c of campos) { const v = Number(a[c]); if (v) { n = v; break; } } if (!n) return; const k = kPosto(a); if (n > (alvo[k] || 0)) alvo[k] = n; });
    const nrAEP = {}; acumulaNr(nrAEP, window.BI.dados.avaliacaoErgonomica, ["Nr Avaliacao"]);
    const nrAET = {}; acumulaNr(nrAET, window.BI.dados.aet, ["Nr AET", "Nr Avaliacao"]);
    const nrAnalise = (f) => {
      const o = Calc.origemDe(f); const k = kPosto(f);
      const n = o === "AET" ? nrAET[k] : o === "AEP" ? nrAEP[k] : 0;
      return n ? (o === "AET" ? "AET-" : "AEP-") + String(n).padStart(3, "0") : "";
    };
    // Criticidade (gravidade): usamos EXATAMENTE o que está gravado no fator (campo "Criticidade").
    // Não reconstruímos/estimamos — se o registro não tiver criticidade (ex.: fatores em que a
    // importação do laudo não conseguiu capturar a célula), a coluna fica em branco mesmo.
    // V 2.40 (Alexandre): a severidade e a probabilidade saem com os NOMES PRÓPRIOS da matriz do
    // fator (ex.: Gerdau — Brando/Moderado/Sério/Crítico/Muito Crítico), não o valor interno
    // (Muito Baixa/Baixa/…). O valor gravado continua o interno; aqui é só exibição.
    const rotuloSev = (f) => (f.Criticidade ? (Calc.rotuloEscala ? Calc.rotuloEscala(f.Matriz, f.Criticidade, "severidade") : f.Criticidade) : "");
    const rotuloProb = (f) => (f.Probabilidade ? (Calc.rotuloEscala ? Calc.rotuloEscala(f.Matriz, f.Probabilidade) : f.Probabilidade) : "");
    const T = (s) => (window.BI.Rotulos && window.BI.Rotulos.texto ? window.BI.Rotulos.texto(s) : s);
    const brData = (d) => (d ? (window.BI.Datas ? window.BI.Datas.isoParaBR(String(d).slice(0, 10)) : d) : "");

    const COLS = [
      ["Cliente", 20], ["Unidade", 18], ["Origem", 12], ["Nº da análise", 12], ["Setor", 18], ["Cargo", 20], ["Posto de trabalho", 22],
      ["Grupo do fator de risco", 22], ["Fator de risco", 24], ["Circunstância geradora", 30], ["Medida de controle existente", 30],
      ["Criticidade", 14], ["Probabilidade", 14], ["Graduação do risco", 16], ["Ação", 42], ["Controles administrativos e organizacionais", 30], ["Status", 16], ["Responsável", 20], ["Prazo", 12],
    ];
    // Uma linha por AÇÃO do fator (acao=null => fator sem ação registrada).
    // Status = status da AÇÃO. Responsável e Prazo ficam em branco nas ações "não iniciadas".
    const linhaDe = (f, acao) => {
      const eliminado = f["Risco Eliminado"] === "Sim";
      const grad = eliminado ? "Eliminado" : (f["Graduacao Risco"] || "");
      let acaoTxt = "", status = "", resp = "", prazo = "";
      if (acao) {
        acaoTxt = descreverAcaoResumo(acao);
        const sKey = Calc.statusDaLinhaAcao(acao, hoje);
        status = T(sKey);
        if (sKey !== "Nao Iniciado") { resp = acao["Responsavel Acao"] || ""; prazo = brData(acao["Dt Programada"]); }
      } else {
        status = eliminado ? "Eliminado" : "";
      }
      return [
        f.Cliente || "", f.Unidade || "", Calc.origemDe(f), nrAnalise(f), f.Setor || "", f.Cargo || "", f["Posto Trabalho"] || "",
        f.Grupo || "", f.Fator || "", limparTextoLaudo(f["Circunstancia Geradora"]), limparTextoLaudo(f["Medida Controle Existente"]),
        rotuloSev(f), rotuloProb(f), grad, acaoTxt, limparTextoLaudo(f["Controles Administrativos"]), status, resp, prazo,
      ];
    };
    const linhas = [];
    fatores.forEach((f) => {
      const acoes = (window.BI.Acoes && window.BI.Acoes.acoesDoFator) ? window.BI.Acoes.acoesDoFator(f._id || f.id) : [];
      if (acoes.length) acoes.forEach((a) => linhas.push(linhaDe(f, a)));
      else linhas.push(linhaDe(f, null));
    });

    const wb = new ExcelJS.Workbook(); wb.creator = "SIGE · ElevaLife";
    const ws = wb.addWorksheet("Resumo de Riscos", { views: [{ state: "frozen", ySplit: 2 }] });
    ws.columns = COLS.map(([h, w]) => ({ width: w }));
    const nCols = COLS.length;
    const VINHO = "FF8E1B3A", VINHO_ESC = "FF6B2F37";
    const borda = { top: { style: "thin", color: { argb: "FFD9CFC9" } }, left: { style: "thin", color: { argb: "FFD9CFC9" } }, bottom: { style: "thin", color: { argb: "FFD9CFC9" } }, right: { style: "thin", color: { argb: "FFD9CFC9" } } };
    // Linha 1: título
    const cliFiltro = filtros && filtros.cliente && filtros.cliente.length === 1 ? filtros.cliente[0] : (filtros && filtros.cl) || "";
    const titulo = "ElevaLife · Resumo de Gestão de Riscos" + (origemAba ? " — " + origemAba : "") + (cliFiltro ? " — " + cliFiltro : "") + "  ·  " + new Date().toLocaleDateString("pt-BR");
    ws.mergeCells(1, 1, 1, nCols);
    const tCell = ws.getCell(1, 1); tCell.value = titulo;
    tCell.font = { bold: true, size: 13, color: { argb: "FFFFFFFF" }, name: "Calibri" };
    tCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: VINHO_ESC } };
    tCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    ws.getRow(1).height = 26;
    // Linha 2: cabeçalho
    const hdr = ws.getRow(2); COLS.forEach(([h], i) => { const c = hdr.getCell(i + 1); c.value = h; });
    hdr.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: VINHO } }; c.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10.5, name: "Calibri" }; c.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; c.border = borda; });
    hdr.height = 30;
    // Dados
    const idxGrad = 14; // "Graduação do risco"
    const corTexto = (hex) => { const h = String(hex).replace("#", ""); const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); const lum = (0.299 * r + 0.587 * g + 0.114 * b); return lum > 150 ? "FF3A2B2B" : "FFFFFFFF"; };
    linhas.forEach((arr, i) => {
      const row = ws.addRow(arr);
      row.eachCell((c, col) => {
        c.border = borda; c.font = { size: 10, name: "Calibri" };
        c.alignment = { vertical: "top", wrapText: true, horizontal: (col === 3 || col === 4 || col === 12 || col === 13 || col === 19) ? "center" : "left" };
        if (i % 2 === 1) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF7F2EE" } };
      });
      const grad = arr[idxGrad - 1];
      // Eliminado → cinza-azulado (teal); demais → cor da graduação do risco.
      let fillHex = grad === "Eliminado" ? "3E7B7E" : (grad ? (Calc.corRiscoHex(grad) ? String(Calc.corRiscoHex(grad)).replace("#", "") : null) : null);
      if (fillHex) { const cell = row.getCell(idxGrad); cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + fillHex.toUpperCase() } }; cell.font = { bold: true, size: 10, name: "Calibri", color: { argb: corTexto(fillHex) } }; cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; }
    });
    if (!linhas.length) { ws.mergeCells(3, 1, 3, nCols); const v = ws.getCell(3, 1); v.value = "Nenhum risco para os filtros atuais."; v.alignment = { horizontal: "center" }; v.font = { italic: true, color: { argb: "FF8A7A78" } }; }
    ws.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: nCols } };

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const dataArq = new Date().toISOString().slice(0, 10);
    baixarBlobArquivo(blob, `sige-resumo-riscos-${dataArq}.xlsx`);
    if (window.BI.avisar) window.BI.avisar(`Planilha de riscos gerada (${linhas.length} linha${linhas.length === 1 ? "" : "s"}).`);
  }

  function configurarExportacao() {
    const btnPdf = document.getElementById("btn-exportar-pdf");
    const btnExcel = document.getElementById("btn-exportar-excel");
    const btnResumo = document.getElementById("btn-resumo-riscos-excel");
    if (btnResumo) btnResumo.addEventListener("click", () => {
      btnResumo.disabled = true;
      exportarResumoRiscosExcel().catch((e) => mostrarErro("Erro ao gerar a planilha: " + (e && e.message ? e.message : String(e)))).finally(() => { btnResumo.disabled = false; });
    });
    if (btnPdf) {
      btnPdf.addEventListener("click", () => {
        exportarPDF().catch((e) => mostrarErro("Erro ao gerar PDF: " + (e && e.message ? e.message : String(e))));
      });
    }
    if (btnExcel) {
      btnExcel.addEventListener("click", () => {
        try { exportarExcel(); } catch (e) { mostrarErro("Erro ao gerar Excel: " + (e && e.message ? e.message : String(e))); }
      });
    }
    atualizarEstadoExportacao();
  }

  // Botao "Atualizar" (re-renderiza tudo com os dados/filtros atuais) na
  // barra superior. O botao "Filtros" saiu daqui - agora mora no menu
  // lateral e abre o painel de filtros (ver configurarPainelFiltros).
  function configurarBarraSuperior() {
    const btnAtualizar = document.getElementById("btn-atualizar");
    if (btnAtualizar) {
      btnAtualizar.addEventListener("click", () => {
        try { renderizarTudo(); } catch (e) { mostrarErro("Erro ao atualizar: " + (e && e.message ? e.message : String(e))); }
      });
    }
  }

  // Sino de notificacoes do Plano de Acao (pedido do Leo 02/10/2026):
  // calcula, ao vivo e a partir de window.BI.dados.planoAcao (TODAS as
  // empresas visiveis, independente do filtro global atual - e um aviso
  // persistente, nao algo que devia sumir so porque o usuario filtrou por
  // outro cliente), quais acoes vencem em ate 30 dias ou ja estao em
  // atraso (sem Dt Conclusao). So leitura/visualizacao - sem estado de
  // lido/nao lido por enquanto. O envio por e-mail dos mesmos avisos e
  // feito pela API (ver api/src/functions/lembretesPlanoAcao.js).
  function atualizarSinoNotificacoes() {
    const badge = document.getElementById("badge-sino-notificacoes");
    const lista = document.getElementById("painel-sino-lista");
    if (!badge || !lista) return;
    try {
      const planos = window.BI.dados.planoAcao || [];
      const hoje = new Date();
      const hojeMs = Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());

      const itens = planos
        .filter((p) => p["Dt Programada"] && !p["Dt Conclusao"] && !acaoOrfaCad(p))
        .map((p) => {
          const partes = String(p["Dt Programada"]).slice(0, 10).split("-").map(Number);
          if (partes.length !== 3 || partes.some((n) => Number.isNaN(n))) return null;
          const dtMs = Date.UTC(partes[0], partes[1] - 1, partes[2]);
          const diffDias = Math.round((hojeMs - dtMs) / 86400000);
          if (diffDias < -30) return null; // falta mais de 30 dias - ainda nao e um aviso
          return { plano: p, diffDias, atrasada: diffDias >= 1 };
        })
        .filter(Boolean)
        .sort((a, b) => b.diffDias - a.diffDias);

      badge.hidden = itens.length === 0;
      badge.textContent = itens.length > 99 ? "99+" : String(itens.length);

      lista.innerHTML = "";
      if (itens.length === 0) {
        const vazio = document.createElement("div");
        vazio.className = "painel-sino-vazio";
        vazio.textContent = "Nenhuma ação vencendo em breve ou atrasada.";
        lista.appendChild(vazio);
        return;
      }
      itens.forEach(({ plano, diffDias, atrasada }) => {
        const item = document.createElement("div");
        item.className = "painel-sino-item" + (atrasada ? " painel-sino-item--atraso" : "");

        const acao = document.createElement("div");
        acao.className = "painel-sino-item-acao";
        acao.textContent = plano["Acao Recomendada"] || "Ação";

        const meta = document.createElement("div");
        meta.className = "painel-sino-item-meta";
        meta.textContent = [plano.Cliente, plano.Setor, plano["Responsavel Acao"] || "sem responsável"].filter(Boolean).join(" · ");

        const prazo = document.createElement("div");
        prazo.className = "painel-sino-item-prazo";
        prazo.textContent = atrasada
          ? (diffDias === 1 ? "Atrasada há 1 dia" : `Atrasada há ${diffDias} dias`)
          : (diffDias === 0 ? "Vence hoje" : `Vence em ${-diffDias} ${-diffDias === 1 ? "dia" : "dias"}`);

        item.appendChild(acao);
        item.appendChild(meta);
        item.appendChild(prazo);
        lista.appendChild(item);
      });
    } catch (e) {
      console.error("Sino de notificações (Plano de Ação) falhou:", e);
    }
  }

  // ------------------------------------------------------------------
  // V 1.46 (Alexandre): aba de Notificações (abre ao entrar no SIGE).
  // Mostra: ações não iniciadas, atrasadas e perto do vencimento (7 dias).
  // No login do ergonomista (Consultor) e do Administrador, lista também as
  // análises (AEP/AET) dos clientes visíveis que estão faltando informações ou fotos.
  // ------------------------------------------------------------------
  function ehEquipeNotif() { const i = window.BI.DB && window.BI.DB.estado.identidade; return !!(i && (i.papel === "Administrador" || i.papel === "Consultor")); }
  // V 2.56 (Alexandre): o ERGONOMISTA (papel Consultor) é quem vê as pendências de AJUSTE (fatores
  // sem graduação/criticidade/segmento, análises incompletas/fotos, avaliações sem fator, importações
  // pendentes). O ADMINISTRADOR NÃO vê essas — só vê o que precisa APROVAR (cases) e a cobrança do
  // Plano de Ação da carteira dele. O cliente (UsuarioCliente) não vê notificação nenhuma.
  function ehErgonomistaNotif() { const i = window.BI.DB && window.BI.DB.estado.identidade; return !!(i && i.papel === "Consultor"); }
  function casesAprovarNotif() { try { return (window.BI.Cases && window.BI.Cases.podeAprovar && window.BI.Cases.podeAprovar()) ? (window.BI.Cases.pendentesAprovacao() || []) : []; } catch (e) { return []; } }
  // V 2.72 (Alexandre): 1:1 e Feedback pendentes do MÊS — só para o coordenador (Administrador),
  // e só a partir do dia 15 (lembrete). Lista os liderados dele sem 1:1 e/ou feedback marcados.
  function umUmPendentesNotif() {
    try {
      const i = window.BI.DB && window.BI.DB.estado.identidade;
      if (!i || i.papel !== "Administrador") return [];
      if (new Date().getDate() < 15) return [];
      if (!(window.BI.UmUm && window.BI.UmUm.pendenciasDoCoordenador)) return [];
      const hoje = new Date();
      return window.BI.UmUm.pendenciasDoCoordenador(String(i.email || "").toLowerCase(), hoje.getFullYear(), hoje.getMonth());
    } catch (e) { return []; }
  }
  // V 2.75 (Alexandre - solicitação 2): avaliação de ergonomista obrigatória a cada 3 meses
  // (1º ciclo dez/2026). No MÊS DE FECHAMENTO, o coordenador vê aqui os ergonomistas vinculados a
  // ele ainda sem avaliação no ciclo (lembrete contínuo; o e-mail do job dispara a 1 mês, 15 dias
  // e no último dia). Só Administrador.
  function avalErgoPendentesNotif() {
    try {
      const i = window.BI.DB && window.BI.DB.estado.identidade;
      if (!i || i.papel !== "Administrador") return [];
      if (!(window.BI.AvalErgo && window.BI.AvalErgo.pendenciasAvalDoCoordenador)) return [];
      const hoje = new Date();
      const vig = window.BI.AvalErgo.cicloVigente(hoje);
      // só lembra dentro do mês de fechamento do ciclo (≈ a partir de 1 mês antes do prazo)
      if (!(hoje.getFullYear() === vig.ano && hoje.getMonth() === vig.mes0)) return [];
      return window.BI.AvalErgo.pendenciasAvalDoCoordenador(String(i.email || "").toLowerCase(), hoje).itens || [];
    } catch (e) { return []; }
  }
  // V 2.62 (Alexandre): para um fator de risco, devolve o Nº da avaliação (AEP-NNN / AET-NNN) com a
  // inconsistência e como ABRIR para editar o que falta: AET → editor da AET; AEP → checklist do
  // Inventário daquele posto; sem avaliação casada → detalhe do fator.
  function avaliacaoDoFator(f) {
    const C = window.BI.Calc; if (!f) return { num: "—", abrir: () => {} };
    const aetId = f["AET Id"];
    if (aetId || (C && C.origemDe && C.origemDe(f) === "AET")) {
      const aet = (window.BI.dados.aet || []).find((a) => (a._id || a.id) === aetId);
      // V 2.94: só abre o EDITOR da AET quando o fator ainda está nela (uid presente). Se a AET sumiu
      // ou o fator não está mais nela (órfão/stale), abre o DETALHE do fator — assim o botão "Abrir"
      // sempre faz algo útil, em vez de cair numa AET vazia ou não fazer nada.
      const uid = f["AET Fator"];
      const uidPresente = aet ? (!uid || (Array.isArray(aet.Atividades) && aet.Atividades.some((at) => Array.isArray(at.fatores) && at.fatores.some((fx) => fx && fx.uid === uid)))) : false;
      return { num: aet && aet["Nr AET"] ? "AET-" + String(aet["Nr AET"]).padStart(3, "0") : "AET",
        abrir: () => {
          if (aet && uidPresente && window.BI.AET && window.BI.AET.abrirEditor) {
            try { ativarAba("aet"); } catch (e) { /* */ }
            try { window.BI.AET.abrirEditor(aet); } catch (e) { console.error("abrir AET", e); abrirDetalheRisco(f); }
          } else { abrirDetalheRisco(f); }
        } };
    }
    const mk = (x) => ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"].map((k) => String((x && x[k]) || "").trim().toLowerCase()).join("¦");
    const chave = mk(f);
    const aep = (window.BI.dados.avaliacaoErgonomica || []).filter((a) => mk(a) === chave).sort((a, b) => (Number(b["Nr Avaliacao"]) || 0) - (Number(a["Nr Avaliacao"]) || 0))[0];
    return { num: aep ? nrAvaliacaoTexto(aep) : "—",
      abrir: () => { if (aep) { try { abrirInventarioChecklist(aep); } catch (e) { console.error("abrir checklist AEP", e); abrirDetalheRisco(f); } } else abrirDetalheRisco(f); } };
  }
  // V 2.50 (Alexandre - solicitação 5): carteira de cobrança do ADM. Se o usuário é Administrador
  // E definiu "Clientes sob gestão", as notificações (sininho/aba) mostram SÓ os clientes da carteira.
  // Carteira vazia, ou outro papel, = todos (o Consultor já recebe os dados filtrados pelo servidor).
  function filtrarCarteiraNotif(linhas) {
    const i = window.BI.DB && window.BI.DB.estado && window.BI.DB.estado.identidade;
    const carteira = (i && i.papel === "Administrador" && Array.isArray(i.clientesGestao)) ? i.clientesGestao.filter(Boolean) : [];
    if (!carteira.length) return linhas || [];
    const set = new Set(carteira);
    return (linhas || []).filter((l) => set.has(l.EmpresaId));
  }
  function contarNotificacoes() {
    const norma = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
    const hoje = new Date(); const hojeMs = Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    const prazoMs = (p) => { const m = String(p["Dt Programada"] || "").slice(0, 10).split("-").map(Number); if (m.length !== 3 || m.some(Number.isNaN)) return null; return Date.UTC(m[0], m[1] - 1, m[2]); };
    const planos = filtrarCarteiraNotif(window.BI.dados.planoAcao || []).filter((p) => !p["Dt Conclusao"] && String(p["Status Execucao"] || "").trim() !== "Cancelada" && !acaoOrfaCad(p));
    const naoIniciadas = planos.filter((p) => norma(p["Status Execucao"]) === "nao iniciada");
    const atrasadas = planos.filter((p) => { const d = prazoMs(p); return d != null && d < hojeMs; });
    const perto = planos.filter((p) => { const d = prazoMs(p); return d != null && d >= hojeMs && (d - hojeMs) <= 7 * 86400000; });
    return { naoIniciadas, atrasadas, perto };
  }
  function analisesIncompletasNotif() {
    const out = [];
    filtrarCarteiraNotif(window.BI.dados.avaliacaoErgonomica || []).forEach((a) => {
      const semFoto = !(Array.isArray(a.Fotos) && a.Fotos.length);
      const semInfo = !String(a["Descricao Atividade Observada"] || "").trim();
      if (semFoto || semInfo) out.push({ tipo: "AEP", id: a._id || a.id, nr: Number(a["Nr Avaliacao"]) || null, cliente: a.Cliente || "-", unidade: a.Unidade || "-", local: [a.Setor, a["Posto Trabalho"], window.BI.Calc.rotuloCargos(a)].filter(Boolean).join(" › "), faltas: [semFoto ? "sem fotos" : "", semInfo ? "sem descrição da atividade" : ""].filter(Boolean) });
    });
    filtrarCarteiraNotif(window.BI.dados.aet || []).forEach((a) => {
      const ats = a.Atividades || [];
      const semFotoGeral = !(Array.isArray(a["Foto Geral"]) && a["Foto Geral"].length);
      const semFotoAtiv = !ats.some((at) => Array.isArray(at.fotos) && at.fotos.length);
      const semFoto = semFotoGeral && semFotoAtiv;
      const semInfo = !ats.length || !String(a["Diagnostico Global"] || "").trim();
      if (semFoto || semInfo) out.push({ tipo: "AET", id: a._id || a.id, nr: Number(a["Nr AET"]) || null, cliente: a.Cliente || "-", unidade: a.Unidade || "-", local: [a.Setor, a["Posto Trabalho"], window.BI.Calc.rotuloCargos(a)].filter(Boolean).join(" › "), faltas: [semFoto ? "sem fotos" : "", !ats.length ? "sem atividades" : (!String(a["Diagnostico Global"] || "").trim() ? "sem diagnóstico" : "")].filter(Boolean) });
    });
    return out;
  }
  // V 1.52 (Alexandre): linhas importadas (Absenteísmo/Restritos) que ficaram
  // incompletas - aparecem aqui para o ergonomista corrigir; só contam no gráfico
  // depois de corrigidas (some a "Pendencia Importacao").
  function pendenciasImportacaoNotif() {
    const out = [];
    [["absenteismo", "Absenteísmo"], ["compativeis", "Restritos"]].forEach(([col, rot]) => {
      filtrarCarteiraNotif(window.BI.dados[col] || []).forEach((r) => {
        if (r && r["Pendencia Importacao"]) out.push({ colecao: col, tipo: rot, id: r._id || r.id, cliente: r.Cliente || "-", unidade: r.Unidade || "-", local: [r.Setor, r["Posto Trabalho"], r.Cargo].filter(Boolean).join(" › "), falta: r["Pendencia Importacao"] });
      });
    });
    return out;
  }
  // V 2.29 (Alexandre): avaliações (AEP/AET) SEM nenhum fator de risco ativo no seu posto. Ficam de
  // fora do gráfico "Riscos ergonômicos (por avaliação)" e viram aviso para o ergonomista corrigir.
  // Os dados já vêm filtrados pelos clientes de cada ergonomista, então cada um vê só os seus.
  function avaliacoesSemFatorNotif() {
    const C = window.BI.Calc; if (!C || !C.riscoDasAvaliacoes) return [];
    const fatores = filtrarCarteiraNotif(window.BI.dados.fatorRisco || []);
    const analises = filtrarCarteiraNotif(window.BI.dados.avaliacaoErgonomica || []).map((a) => Object.assign({ _org: "AEP", _tipo: "AEP" }, a))
      .concat(filtrarCarteiraNotif(window.BI.dados.aet || []).map((a) => Object.assign({ _org: "AET", _tipo: "AET" }, a)));
    const ra = C.riscoDasAvaliacoes(analises, fatores);
    return ra.semFator.map((a) => ({
      tipo: a._tipo, id: a._id || a.id, nr: Number(a["Nr Avaliacao"] || a["Nr AET"]) || null,
      cliente: a.Cliente || "-", unidade: a.Unidade || "-",
      local: [a.Setor, a["Posto Trabalho"], C.rotuloCargos ? C.rotuloCargos(a) : a.Cargo].filter(Boolean).join(" › "),
      ergonomista: a.Ergonomista || a["Ergonomista Responsavel"] || a.Autor || "",
    }));
  }
  // V 2.62 (Alexandre): um fator só entra nas notificações de AJUSTE quando está REALMENTE
  // SELECIONADO — tem um Fator escolhido (nome) E "Existe Fator Risco = Sim". Antes, registros
  // incompletos/lixo (sem fator escolhido, com "Existe Fator Risco" em branco) apareciam como
  // "sem graduação" mesmo sem o fator estar selecionado (caso relatado pela ergonomista Vivian).
  function fatorSelecionadoNotif(f) {
    const C = window.BI.Calc;
    return !!f && C.riscoAtivo(f)
      && String(f["Existe Fator Risco"] || "").trim().toLowerCase() === "sim"
      && !!String(f.Fator || f["Fator Risco Nome"] || "").trim()
      && !fatorAETorfao(f) && !fatorAEPorfao(f) // V 2.94: fatores órfãos/stale não entram nas revisões
      && !fatorForaCatalogoAEP(f); // V 2.99.1: nome de fator fora do catálogo do checklist (não abre lá)
  }
  // V 2.99.1 (Alexandre): fator de AEP cujo (Grupo, Fator) NÃO existe no catálogo do checklist. Esses
  // registros não são desenhados no Inventário de Riscos (o checklist lista 1 linha por fator do
  // catálogo e casa por NOME exato), então a ergonomista não os vê na AEP e o "Abrir" não acha nada —
  // mas eles ficavam na notificação "revisar". Caso relatado pela Vivian (Gerdau): 7 fatores
  // "Iluminação" (o nome correto no catálogo é "Condições visuais precárias (iluminação insuficiente)").
  // Só vale para AEP (AET e Psicossocial têm catálogos próprios de nomes).
  function fatorForaCatalogoAEP(f) {
    const C = window.BI.Calc;
    if (!f || !C || !C.fatoresDoGrupo || !Array.isArray(C.GRUPOS_FATOR_RISCO)) return false;
    if (C.origemDe && (C.origemDe(f) === "AET" || C.origemDe(f) === "Psicossocial")) return false;
    if (f["AET Id"]) return false;
    const grupo = String(f.Grupo || ""); const fator = String(f.Fator || f["Fator Risco Nome"] || "");
    if (!grupo || !fator) return false; // sem grupo/fator definidos — não afirma (já cai em outras regras)
    if (C.GRUPOS_FATOR_RISCO.indexOf(grupo) < 0) return true; // grupo nem existe no catálogo
    return (C.fatoresDoGrupo(grupo) || []).indexOf(fator) < 0; // fator não está no grupo do catálogo
  }
  // V 2.94: fator AEP ÓRFÃO — não é AET nem Psicossocial e NÃO existe nenhuma avaliação (AEP) para o
  // posto dele (Cliente+Unidade+Setor+Posto). Acontece quando a AEP foi excluída mas um registro de
  // fator ficou para trás. Conservador: só exclui quando o posto inteiro não tem AEP alguma.
  function fatorAEPorfao(f) {
    const C = window.BI.Calc;
    if (!f || !C || !C.origemDe) return false;
    if (f["Inclusao Manual"]) return false; // V 2.99.4: risco manual é avulso de propósito, não é "órfão"
    if (C.origemDe(f) === "AET" || C.origemDe(f) === "Psicossocial" || f["AET Id"]) return false;
    const chave = (x) => ["Cliente", "Unidade", "Setor", "Posto Trabalho"].map((k) => String((x && x[k]) || "").trim().toLowerCase()).join("¦");
    const k = chave(f);
    if (!k.replace(/¦/g, "")) return false; // sem posto definido — não afirma
    return !(window.BI.dados.avaliacaoErgonomica || []).some((a) => chave(a) === k);
  }
  // V 2.94 (Alexandre): fator AET ÓRFÃO/STALE — tem "AET Id" que não existe mais, OU existe mas o
  // fator ("AET Fator" = uid) não está mais em nenhuma atividade daquela AET (ex.: a análise foi
  // alterada e o fator saiu, mas um registro antigo ficou para trás). Esses não devem aparecer nas
  // notificações de "revisar" (a ergonomista não consegue corrigi-los na AET — eles não estão nela).
  // Caso relatado pela Vivian: 11 fatores "sem graduação" que não existiam nas análises revisadas.
  function fatorAETorfao(f) {
    const C = window.BI.Calc;
    if (!f || !C || !C.origemDe || C.origemDe(f) !== "AET") return false;
    if (f["Inclusao Manual"]) return false; // V 2.99.4: risco manual AET é avulso, não é "órfão/stale"
    const aetId = f["AET Id"];
    if (!aetId) return false; // sem vínculo explícito — não dá pra afirmar que é órfão
    const aet = (window.BI.dados.aet || []).find((a) => (a._id || a.id) === aetId);
    if (!aet) return true; // a AET não existe mais → órfão
    const uid = f["AET Fator"];
    if (!uid) return false; // sem uid do fator — não afirma
    return !(Array.isArray(aet.Atividades) && aet.Atividades.some((at) => Array.isArray(at.fatores) && at.fatores.some((fx) => fx && fx.uid === uid)));
  }
  // V 2.97 (Alexandre): dedup das notificações de AJUSTE por posto+grupo+fator(+segmento). Fatores
  // DUPLICADOS no banco (mesmo posto/fator repetido — ex.: importação que gerou cópias) deixavam o
  // contador inflado e "não diminuía" quando o ergonomista preenchia o que a tela mostra (as cópias
  // continuavam pendentes). Agora cada posto+fator é cobrado UMA vez e, se QUALQUER cópia já estiver
  // preenchida, o grupo sai da lista. Assim o número cai de verdade ao preencher.
  function _normNotif(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim(); }
  function _chaveFatorNotif(f, incluiSegmento) {
    return [_normNotif(f.Cliente), _normNotif(f.Unidade), _normNotif(f.Setor), _normNotif(f["Posto Trabalho"]), _normNotif(f.Cargo), _normNotif(f.Grupo), _normNotif(f.Fator || f["Fator Risco Nome"]), incluiSegmento ? _normNotif(f["Segmento Corporal"]) : ""].join("¦");
  }
  function dedupFatorNotif(faltaList, resolvido, incluiSegmento, mapear) {
    // chaves que já têm ALGUMA cópia resolvida (preenchida) — essas não são cobradas
    const resolvidas = new Set();
    filtrarCarteiraNotif(window.BI.dados.fatorRisco || []).forEach((f) => { if (fatorSelecionadoNotif(f) && resolvido(f)) resolvidas.add(_chaveFatorNotif(f, incluiSegmento)); });
    const vistos = new Set(); const out = [];
    faltaList.forEach((f) => { const k = _chaveFatorNotif(f, incluiSegmento); if (resolvidas.has(k) || vistos.has(k)) return; vistos.add(k); out.push(mapear(f)); });
    return out;
  }
  // V 2.30 (Alexandre): fatores ATIVOS sem graduação — não entram em "Fatores vigentes" nem nos
  // gráficos; o ergonomista precisa lançar a graduação. (Dados já vêm filtrados por cliente.)
  function fatoresSemGraduacaoNotif() {
    const C = window.BI.Calc; if (!C || !C.temGraduacao) return [];
    const falta = filtrarCarteiraNotif(window.BI.dados.fatorRisco || []).filter((f) => fatorSelecionadoNotif(f) && !C.temGraduacao(f));
    return dedupFatorNotif(falta, (f) => C.temGraduacao(f), true, (f) => ({
      id: f._id || f.id, cliente: f.Cliente || "-", unidade: f.Unidade || "-",
      local: [f.Setor, f["Posto Trabalho"], C.rotuloCargos ? C.rotuloCargos(f) : f.Cargo].filter(Boolean).join(" › "),
      fator: f.Fator || f["Fator Risco Nome"] || "-", origem: C.origemDe(f),
      ergonomista: f.Ergonomista || f["Ergonomista Responsavel"] || f.Autor || "",
    }));
  }
  // V 2.38 (Alexandre): fatores ATIVOS com graduação mas SEM criticidade (severidade). Acontece,
  // por exemplo, quando a importação de um laudo antigo (PDF) não conseguiu capturar a célula da
  // severidade — a graduação veio do texto, mas a criticidade ficou vazia. Vira notificação para o
  // ergonomista preencher. (Quem não tem nem graduação já cai em "Fatores sem graduação".)
  // V 2.46 (Alexandre): um fator só "precisa" de criticidade (severidade) quando foi avaliado pela
  // MATRIZ DE RISCO (severidade × probabilidade). AET avaliada por FERRAMENTA ergonômica (OCRA, REBA,
  // RULA, etc.) tira a graduação do resultado da ferramenta — então NÃO cruza severidade × probabilidade
  // e, por isso, legitimamente não tem criticidade. Esses não entram na notificação "sem criticidade".
  function fatorPrecisaCriticidade(f) {
    const C = window.BI.Calc;
    if (C && C.origemDe && C.origemDe(f) === "Psicossocial") return false; // psico: graduação vem do HSE, não de severidade × probabilidade
    const metodo = String((f && f["Metodologia AET"]) || "").trim();
    if (metodo && !/matriz/i.test(metodo)) return false; // ferramenta (não é matriz)
    return true;
  }
  function fatoresSemCriticidadeNotif() {
    const C = window.BI.Calc; if (!C || !C.temGraduacao) return [];
    const falta = filtrarCarteiraNotif(window.BI.dados.fatorRisco || []).filter((f) => fatorSelecionadoNotif(f) && C.temGraduacao(f) && !f.Criticidade && fatorPrecisaCriticidade(f));
    return dedupFatorNotif(falta, (f) => !!String(f.Criticidade || "").trim(), true, (f) => ({
      id: f._id || f.id, cliente: f.Cliente || "-", unidade: f.Unidade || "-",
      local: [f.Setor, f["Posto Trabalho"], C.rotuloCargos ? C.rotuloCargos(f) : f.Cargo].filter(Boolean).join(" › "),
      fator: f.Fator || f["Fator Risco Nome"] || "-", origem: C.origemDe(f),
      graduacao: f["Graduacao Risco"] || "", probabilidade: f.Probabilidade || "",
      ergonomista: f.Ergonomista || f["Ergonomista Responsavel"] || f.Autor || "",
    }));
  }
  // V 2.53 (Alexandre): fatores ATIVOS sem o SEGMENTO CORPORAL acometido — vira notificação para o
  // ergonomista preencher. Psicossocial fica de fora (não tem segmento corporal).
  function fatoresSemSegmentoNotif() {
    const C = window.BI.Calc; if (!C || !C.riscoAtivo) return [];
    const ehPsico = (f) => C.origemDe && C.origemDe(f) === "Psicossocial";
    const falta = filtrarCarteiraNotif(window.BI.dados.fatorRisco || []).filter((f) => fatorSelecionadoNotif(f) && !ehPsico(f) && !String(f["Segmento Corporal"] || "").trim());
    return dedupFatorNotif(falta, (f) => !ehPsico(f) && !!String(f["Segmento Corporal"] || "").trim(), false, (f) => ({
      id: f._id || f.id, cliente: f.Cliente || "-", unidade: f.Unidade || "-",
      local: [f.Setor, f["Posto Trabalho"], C.rotuloCargos ? C.rotuloCargos(f) : f.Cargo].filter(Boolean).join(" › "),
      fator: f.Fator || f["Fator Risco Nome"] || "-", origem: C.origemDe ? C.origemDe(f) : "",
      graduacao: f["Graduacao Risco"] || "",
      ergonomista: f.Ergonomista || f["Ergonomista Responsavel"] || f.Autor || "",
    }));
  }
  function atualizarBadgeAbaNotificacoes() {
    const badge = document.getElementById("badge-aba-notificacoes");
    if (!badge) return;
    try {
      if (ehUsuarioCliente()) { badge.hidden = true; return; } // V 2.56: cliente não vê notificações
      const c = contarNotificacoes();
      const ergo = ehErgonomistaNotif();
      const n = c.atrasadas.length + c.perto.length + casesAprovarNotif().length + umUmPendentesNotif().length + avalErgoPendentesNotif().length
        + (ergo ? analisesIncompletasNotif().length + pendenciasImportacaoNotif().length + avaliacoesSemFatorNotif().length + fatoresSemGraduacaoNotif().length + fatoresSemCriticidadeNotif().length + fatoresSemSegmentoNotif().length : 0);
      badge.hidden = n === 0; badge.textContent = n > 99 ? "99+" : String(n);
    } catch (e) { badge.hidden = true; }
  }
  function renderNotificacoes() {
    const el = document.getElementById("painel-notificacoes");
    if (!el) return;
    el.innerHTML = "";
    const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const c = contarNotificacoes();
    el.appendChild(h("h2", "notif-titulo", "Notificações"));
    // V 2.56 (Alexandre): o cliente (UsuarioCliente) NÃO vê notificações.
    if (ehUsuarioCliente()) { el.appendChild(h("p", "aet-nota", "Você não tem notificações.")); return; }
    // V 2.56 (Alexandre): cases pendentes de aprovação — para quem pode aprovar (Administrador/aprovador).
    const casesAprovar = casesAprovarNotif();
    if (window.BI.Cases && window.BI.Cases.podeAprovar && window.BI.Cases.podeAprovar()) {
      el.appendChild(h("h3", "notif-sub", `Cases aguardando sua aprovação (${casesAprovar.length})`));
      if (!casesAprovar.length) {
        el.appendChild(h("p", "aet-nota", "Nenhum case aguardando aprovação. 👍"));
      } else {
        el.appendChild(h("p", "aet-nota", "Estes cases foram reportados e aguardam sua aprovação para entrar no KPI (coluna “Cases reportados”). Clique para abrir os Cases e aprovar."));
        const wrapK = h("div", "tabela-scroll"); const tbK = h("table", "tabela-dados");
        const thK = h("thead"); const trK0 = h("tr"); ["Cliente", "Unidade", "Data do case", "Impacto", "Reportado por", ""].forEach((t) => trK0.appendChild(h("th", null, t))); thK.appendChild(trK0); tbK.appendChild(thK);
        const tbodyK = h("tbody");
        casesAprovar.slice(0, 300).forEach((x) => {
          const tr = h("tr");
          tr.appendChild(h("td", null, x.Cliente || "-"));
          tr.appendChild(h("td", null, x.Unidade || "-"));
          tr.appendChild(h("td", null, x.DataCase ? (window.BI.Datas ? window.BI.Datas.isoParaBR(x.DataCase) : x.DataCase) : "-"));
          tr.appendChild(h("td", null, x.ImpactoTipo || "-"));
          tr.appendChild(h("td", null, x.EmailErgonomista || "-"));
          const td = h("td"); const b = h("button", "btn-cad-primario", "Abrir"); b.type = "button";
          b.addEventListener("click", () => { try { ativarAba("cases"); } catch (e) { /* */ } });
          td.appendChild(b); tr.appendChild(td);
          tbodyK.appendChild(tr);
        });
        tbK.appendChild(tbodyK); wrapK.appendChild(tbK); el.appendChild(wrapK);
      }
    }
    // V 2.72 (Alexandre): 1:1 e Feedback pendentes do mês (a partir do dia 15) — coordenador (Administrador).
    { const ident = window.BI.DB && window.BI.DB.estado.identidade;
      if (ident && ident.papel === "Administrador" && new Date().getDate() >= 15) {
        const umPend = umUmPendentesNotif();
        el.appendChild(h("h3", "notif-sub", `1:1 e Feedback pendentes este mês (${umPend.length})`));
        if (!umPend.length) { el.appendChild(h("p", "aet-nota", "Todos os seus liderados já têm o 1:1 e o Feedback marcados neste mês. 👍")); }
        else {
          el.appendChild(h("p", "aet-nota", "Estes liderados ainda estão sem o 1:1 e/ou o Feedback marcados neste mês. Clique em Abrir para registrar."));
          const wrapU = h("div", "tabela-scroll"); const tbU = h("table", "tabela-dados");
          const thU = h("thead"); const trU0 = h("tr"); ["Liderado", "Pendente", ""].forEach((t) => trU0.appendChild(h("th", null, t))); thU.appendChild(trU0); tbU.appendChild(thU);
          const tbodyU = h("tbody");
          umPend.forEach((x) => {
            const tr = h("tr");
            tr.appendChild(h("td", null, x.nome));
            tr.appendChild(h("td", null, [x.falta1a1 ? "1:1" : "", x.faltaFb ? "Feedback" : ""].filter(Boolean).join(" e ")));
            const td = h("td"); const b = h("button", "btn-cad-primario", "Abrir"); b.type = "button";
            b.addEventListener("click", () => { try { const hj = new Date(); window.BI.UmUm && window.BI.UmUm.abrirPreenchimento(String(ident.email || "").toLowerCase(), hj.getFullYear(), hj.getMonth()); ativarAba("coordenacao"); } catch (e) { console.error(e); } });
            td.appendChild(b); tr.appendChild(td); tbodyU.appendChild(tr);
          });
          tbU.appendChild(tbodyU); wrapU.appendChild(tbU); el.appendChild(wrapU);
        }
      }
    }
    // V 2.75 (Alexandre): avaliações de ergonomista do ciclo (obrigatória a cada 3 meses) — coordenador.
    { const ident = window.BI.DB && window.BI.DB.estado.identidade;
      if (ident && ident.papel === "Administrador") {
        const avPend = avalErgoPendentesNotif();
        if (avPend.length || (window.BI.AvalErgo && (function () { const v = window.BI.AvalErgo.cicloVigente(new Date()); const hj = new Date(); return hj.getFullYear() === v.ano && hj.getMonth() === v.mes0; })())) {
          let rotCiclo = ""; try { rotCiclo = window.BI.AvalErgo.cicloVigente(new Date()).rotulo; } catch (e) {}
          el.appendChild(h("h3", "notif-sub", `Avaliações de ergonomista do ciclo ${rotCiclo} (${avPend.length} pendente${avPend.length === 1 ? "" : "s"})`));
          if (!avPend.length) { el.appendChild(h("p", "aet-nota", "Todos os ergonomistas vinculados a você já têm avaliação neste ciclo. 👍")); }
          else {
            el.appendChild(h("p", "aet-nota", "A avaliação é obrigatória a cada 3 meses (fecha no último dia do mês). Estes ergonomistas vinculados a você ainda não têm avaliação no ciclo atual. Clique em Abrir para avaliar."));
            const wrapA = h("div", "tabela-scroll"); const tbA = h("table", "tabela-dados");
            const thA = h("thead"); const trA0 = h("tr"); ["Ergonomista", ""].forEach((t) => trA0.appendChild(h("th", null, t))); thA.appendChild(trA0); tbA.appendChild(thA);
            const tbodyA = h("tbody");
            avPend.forEach((x) => {
              const tr = h("tr");
              tr.appendChild(h("td", null, x.nome || x.email));
              const td = h("td"); const b = h("button", "btn-cad-primario", "Abrir"); b.type = "button";
              b.addEventListener("click", () => { try { ativarAba("coordenacao"); } catch (e) { console.error(e); } });
              td.appendChild(b); tr.appendChild(td); tbodyA.appendChild(tr);
            });
            tbA.appendChild(tbodyA); wrapA.appendChild(tbA); el.appendChild(wrapA);
          }
        }
      }
    }
    el.appendChild(h("p", "aet-nota", "Resumo do Plano de Ação das empresas que você acompanha. Clique num cartão para abrir o Plano de Ação."));
    const cards = h("div", "notif-cards");
    [["Ações não iniciadas", c.naoIniciadas.length, "#8a6d3b", "nao"], ["Ações atrasadas", c.atrasadas.length, "#b02a37", "atraso"], ["Perto do vencimento (7 dias)", c.perto.length, "#1f6f8b", "perto"]].forEach(([rot, n, cor, key]) => {
      const card = h("button", "notif-card"); card.type = "button";
      card.style.cssText = "flex:1;min-width:150px;text-align:left;border:1px solid #e3dcd6;border-left:5px solid " + cor + ";border-radius:10px;padding:14px 16px;background:#fff;cursor:pointer";
      const num = h("div", null, String(n)); num.style.cssText = "font-size:30px;font-weight:700;color:" + cor;
      card.appendChild(num); card.appendChild(h("div", null, rot));
      card.addEventListener("click", () => { ativarAba("registro"); });
      cards.appendChild(card);
    });
    cards.style.cssText = "display:flex;gap:12px;flex-wrap:wrap;margin:10px 0 18px";
    el.appendChild(cards);

    // V 2.56 (Alexandre): as pendências de AJUSTE são do ergonomista (Consultor). O Administrador
    // não vê essas — só cobrança (acima) e cases a aprovar.
    if (ehErgonomistaNotif()) {
      const inc = analisesIncompletasNotif();
      el.appendChild(h("h3", "notif-sub", `Análises faltando informações ou fotos (${inc.length})`));
      if (!inc.length) {
        el.appendChild(h("p", "aet-nota", "Nenhuma AEP/AET dos seus clientes está com informações ou fotos faltando. 👍"));
      } else {
        const wrap = h("div", "tabela-scroll"); const tb = h("table", "tabela-dados");
        const thead = h("thead"); const tr0 = h("tr"); ["Tipo", "Nº", "Empresa", "Unidade", "Setor › posto › cargo", "O que falta", ""].forEach((t) => tr0.appendChild(h("th", null, t))); thead.appendChild(tr0); tb.appendChild(thead);
        const tbody = h("tbody");
        // V 1.49 (Alexandre): mostra o Nº da AEP e o botão "Abrir" leva direto ao
        // registro exato que precisa de ajuste (não só à aba).
        const nrTexto = (x) => x.nr ? `${x.tipo}-${String(x.nr).padStart(3, "0")}` : "—";
        const abrirRegistro = (x) => {
          if (x.tipo === "AEP") {
            try { window.BI.abrirAba("aep", "avaliacaoErgonomica"); } catch (e) { ativarAba("aep"); }
            try { abrirFormEditar("avaliacaoErgonomica", x.id); } catch (e) { console.error("abrir AEP", e); }
          } else {
            ativarAba("aet");
            const rec = (window.BI.dados.aet || []).find((r) => (r._id || r.id) === x.id);
            if (rec && window.BI.AET && window.BI.AET.abrirEditor) { try { window.BI.AET.abrirEditor(rec); } catch (e) { console.error("abrir AET", e); } }
          }
        };
        inc.slice(0, 200).forEach((x) => {
          const tr = h("tr");
          tr.appendChild(h("td", null, x.tipo));
          tr.appendChild(h("td", null, nrTexto(x)));
          tr.appendChild(h("td", null, x.cliente));
          tr.appendChild(h("td", null, x.unidade || "-"));
          tr.appendChild(h("td", null, x.local || "-"));
          tr.appendChild(h("td", null, x.faltas.join(" · ")));
          const td = h("td"); const b = h("button", "btn-cad-secundario", "Abrir"); b.type = "button";
          b.addEventListener("click", () => abrirRegistro(x));
          td.appendChild(b); tr.appendChild(td);
          tbody.appendChild(tr);
        });
        tb.appendChild(tbody); wrap.appendChild(tb); el.appendChild(wrap);
      }

      // V 1.52 (Alexandre): linhas de importação (Absenteísmo/Restritos) pendentes.
      const pend = pendenciasImportacaoNotif();
      el.appendChild(h("h3", "notif-sub", `Importações com pendência para corrigir (${pend.length})`));
      if (!pend.length) {
        el.appendChild(h("p", "aet-nota", "Nenhuma linha importada está pendente de correção. 👍"));
      } else {
        const wrapP = h("div", "tabela-scroll"); const tbP = h("table", "tabela-dados");
        const thP = h("thead"); const trP0 = h("tr"); ["Tipo", "Empresa", "Unidade", "Setor › posto › cargo", "O que falta", ""].forEach((t) => trP0.appendChild(h("th", null, t))); thP.appendChild(trP0); tbP.appendChild(thP);
        const tbodyP = h("tbody");
        pend.slice(0, 300).forEach((x) => {
          const tr = h("tr");
          tr.appendChild(h("td", null, x.tipo));
          tr.appendChild(h("td", null, x.cliente));
          tr.appendChild(h("td", null, x.unidade || "-"));
          tr.appendChild(h("td", null, x.local || "-"));
          tr.appendChild(h("td", null, x.falta || "-"));
          const td = h("td"); const b = h("button", "btn-cad-secundario", "Abrir"); b.type = "button";
          b.addEventListener("click", () => {
            try { window.BI.abrirAba("cadastro", x.colecao); } catch (e) { ativarAba("cadastro"); }
            try { abrirFormEditar(x.colecao, x.id); } catch (e) { console.error("abrir pendência", e); }
          });
          td.appendChild(b); tr.appendChild(td);
          tbodyP.appendChild(tr);
        });
        tbP.appendChild(tbodyP); wrapP.appendChild(tbP); el.appendChild(wrapP);
      }

      // V 2.29 (Alexandre): avaliações sem fator de risco — o ergonomista precisa revisar/lançar.
      const semFat = avaliacoesSemFatorNotif();
      el.appendChild(h("h3", "notif-sub", `Avaliações sem fator de risco — revisar (${semFat.length})`));
      if (!semFat.length) {
        el.appendChild(h("p", "aet-nota", "Toda AEP/AET dos seus clientes tem ao menos um fator de risco lançado. 👍"));
      } else {
        el.appendChild(h("p", "aet-nota", "Estas avaliações não têm nenhum fator de risco lançado, então ficam de fora do gráfico “Riscos ergonômicos (por avaliação)”. Abra e lance os fatores (ou confirme que realmente não há risco)."));
        const wrapS = h("div", "tabela-scroll"); const tbS = h("table", "tabela-dados");
        const thS = h("thead"); const trS0 = h("tr"); ["Tipo", "Nº", "Empresa", "Unidade", "Setor › posto › cargo", "Ergonomista", ""].forEach((t) => trS0.appendChild(h("th", null, t))); thS.appendChild(trS0); tbS.appendChild(thS);
        const tbodyS = h("tbody");
        const nrTxtS = (x) => x.nr ? `${x.tipo}-${String(x.nr).padStart(3, "0")}` : "—";
        const abrirAval = (x) => {
          if (x.tipo === "AEP") {
            try { window.BI.abrirAba("aep", "avaliacaoErgonomica"); } catch (e) { ativarAba("aep"); }
            try { abrirFormEditar("avaliacaoErgonomica", x.id); } catch (e) { console.error("abrir AEP", e); }
          } else {
            ativarAba("aet");
            const rec = (window.BI.dados.aet || []).find((r) => (r._id || r.id) === x.id);
            if (rec && window.BI.AET && window.BI.AET.abrirEditor) { try { window.BI.AET.abrirEditor(rec); } catch (e) { console.error("abrir AET", e); } }
          }
        };
        semFat.slice(0, 300).forEach((x) => {
          const tr = h("tr");
          tr.appendChild(h("td", null, x.tipo));
          tr.appendChild(h("td", null, nrTxtS(x)));
          tr.appendChild(h("td", null, x.cliente));
          tr.appendChild(h("td", null, x.unidade || "-"));
          tr.appendChild(h("td", null, x.local || "-"));
          tr.appendChild(h("td", null, x.ergonomista || "-"));
          const td = h("td"); const b = h("button", "btn-cad-secundario", "Abrir"); b.type = "button";
          b.addEventListener("click", () => abrirAval(x));
          td.appendChild(b); tr.appendChild(td);
          tbodyS.appendChild(tr);
        });
        tbS.appendChild(tbodyS); wrapS.appendChild(tbS); el.appendChild(wrapS);
      }

      // V 2.30 (Alexandre): fatores ativos sem graduação — o ergonomista precisa definir a graduação.
      const semGrad = fatoresSemGraduacaoNotif();
      el.appendChild(h("h3", "notif-sub", `Fatores sem graduação — revisar (${semGrad.length})`));
      if (!semGrad.length) {
        el.appendChild(h("p", "aet-nota", "Todo fator de risco ativo dos seus clientes tem graduação. 👍"));
      } else {
        el.appendChild(h("p", "aet-nota", "Estes fatores estão ativos mas sem graduação, então não entram em “Fatores vigentes” nem nos gráficos. Abra e defina a graduação."));
        const wrapG = h("div", "tabela-scroll"); const tbG = h("table", "tabela-dados");
        const thG = h("thead"); const trG0 = h("tr"); ["Nº (AEP/AET)", "Origem", "Empresa", "Unidade", "Setor › posto › cargo", "Fator", "Ergonomista", ""].forEach((t) => trG0.appendChild(h("th", null, t))); thG.appendChild(trG0); tbG.appendChild(thG);
        const tbodyG = h("tbody");
        semGrad.slice(0, 300).forEach((x) => {
          const f = (window.BI.dados.fatorRisco || []).find((r) => (r._id || r.id) === x.id); const info = avaliacaoDoFator(f);
          const tr = h("tr");
          tr.appendChild(h("td", null, info.num));
          tr.appendChild(h("td", null, x.origem));
          tr.appendChild(h("td", null, x.cliente));
          tr.appendChild(h("td", null, x.unidade || "-"));
          tr.appendChild(h("td", null, x.local || "-"));
          tr.appendChild(h("td", null, x.fator || "-"));
          tr.appendChild(h("td", null, x.ergonomista || "-"));
          const td = h("td"); const b = h("button", "btn-cad-secundario", "Abrir"); b.type = "button";
          b.addEventListener("click", () => { if (f) info.abrir(); });
          td.appendChild(b); tr.appendChild(td);
          tbodyG.appendChild(tr);
        });
        tbG.appendChild(tbodyG); wrapG.appendChild(tbG); el.appendChild(wrapG);
      }

      // V 2.38 (Alexandre): fatores ativos COM graduação mas SEM criticidade (severidade).
      const semCrit = fatoresSemCriticidadeNotif();
      el.appendChild(h("h3", "notif-sub", `Fatores sem criticidade (severidade) — revisar (${semCrit.length})`));
      if (!semCrit.length) {
        el.appendChild(h("p", "aet-nota", "Todo fator de risco ativo com graduação dos seus clientes tem a criticidade (severidade) preenchida. 👍"));
      } else {
        el.appendChild(h("p", "aet-nota", "Estes fatores têm graduação mas estão sem a criticidade (severidade) — normalmente porque vieram de um laudo antigo importado em que a severidade não foi capturada. Abra e informe a severidade."));
        const wrapC = h("div", "tabela-scroll"); const tbC = h("table", "tabela-dados");
        const thC = h("thead"); const trC0 = h("tr"); ["Nº (AEP/AET)", "Origem", "Empresa", "Unidade", "Setor › posto › cargo", "Fator", "Graduação", "Probabilidade", "Ergonomista", ""].forEach((t) => trC0.appendChild(h("th", null, t))); thC.appendChild(trC0); tbC.appendChild(thC);
        const tbodyC = h("tbody");
        semCrit.slice(0, 300).forEach((x) => {
          const f = (window.BI.dados.fatorRisco || []).find((r) => (r._id || r.id) === x.id); const info = avaliacaoDoFator(f);
          const tr = h("tr");
          tr.appendChild(h("td", null, info.num));
          tr.appendChild(h("td", null, x.origem));
          tr.appendChild(h("td", null, x.cliente));
          tr.appendChild(h("td", null, x.unidade || "-"));
          tr.appendChild(h("td", null, x.local || "-"));
          tr.appendChild(h("td", null, x.fator || "-"));
          tr.appendChild(h("td", null, x.graduacao ? (window.BI.Rotulos ? window.BI.Rotulos.texto(x.graduacao) : x.graduacao) : "-"));
          tr.appendChild(h("td", null, x.probabilidade || "-"));
          tr.appendChild(h("td", null, x.ergonomista || "-"));
          const td = h("td"); const b = h("button", "btn-cad-secundario", "Abrir"); b.type = "button";
          b.addEventListener("click", () => { if (f) info.abrir(); });
          td.appendChild(b); tr.appendChild(td);
          tbodyC.appendChild(tr);
        });
        tbC.appendChild(tbodyC); wrapC.appendChild(tbC); el.appendChild(wrapC);
      }

      // V 2.53 (Alexandre): fatores ativos SEM o segmento corporal acometido — o ergonomista precisa preencher.
      const semSeg = fatoresSemSegmentoNotif();
      el.appendChild(h("h3", "notif-sub", `Fatores sem segmento corporal — revisar (${semSeg.length})`));
      if (!semSeg.length) {
        el.appendChild(h("p", "aet-nota", "Todo fator de risco ativo dos seus clientes tem o segmento corporal acometido preenchido. 👍"));
      } else {
        el.appendChild(h("p", "aet-nota", "Estes fatores estão ativos mas sem o segmento corporal acometido. Abra e informe o segmento (ex.: Coluna, Ombro, Punho, Membros Superiores) para completar a análise."));
        const wrapSe = h("div", "tabela-scroll"); const tbSe = h("table", "tabela-dados");
        const thSe = h("thead"); const trSe0 = h("tr"); ["Nº (AEP/AET)", "Origem", "Empresa", "Unidade", "Setor › posto › cargo", "Fator", "Graduação", "Ergonomista", ""].forEach((t) => trSe0.appendChild(h("th", null, t))); thSe.appendChild(trSe0); tbSe.appendChild(thSe);
        const tbodySe = h("tbody");
        semSeg.slice(0, 300).forEach((x) => {
          const f = (window.BI.dados.fatorRisco || []).find((r) => (r._id || r.id) === x.id); const info = avaliacaoDoFator(f);
          const tr = h("tr");
          tr.appendChild(h("td", null, info.num));
          tr.appendChild(h("td", null, x.origem));
          tr.appendChild(h("td", null, x.cliente));
          tr.appendChild(h("td", null, x.unidade || "-"));
          tr.appendChild(h("td", null, x.local || "-"));
          tr.appendChild(h("td", null, x.fator || "-"));
          tr.appendChild(h("td", null, x.graduacao ? (window.BI.Rotulos ? window.BI.Rotulos.texto(x.graduacao) : x.graduacao) : "-"));
          tr.appendChild(h("td", null, x.ergonomista || "-"));
          const td = h("td"); const b = h("button", "btn-cad-secundario", "Abrir"); b.type = "button";
          b.addEventListener("click", () => { if (f) info.abrir(); });
          td.appendChild(b); tr.appendChild(td);
          tbodySe.appendChild(tr);
        });
        tbSe.appendChild(tbodySe); wrapSe.appendChild(tbSe); el.appendChild(wrapSe);
      }
    }
  }

  // ====================================================================
  // V 1.58 (Alexandre): Laudo Psicossocial importado (Word .docx).
  // Lê o laudo, transcreve por Unidade/Grupo os 7 fatores HSE-IT + média,
  // mostra prévia editável, grava na coleção "psicoLaudo" (dashboard próprio)
  // e, opcionalmente, leva as ações do "Plano de ação" ao Plano (Origem
  // "Riscos Psicossociais"). Não mexe no questionário HSE-IT padrão (iframe).
  // ====================================================================
  const PSICO_CORES = { BAIXO: "#2e7d32", MODERADO: "#b8860b", ALTO: "#c0392b", CRITICO: "#7b1fa2" };
  function psicoCor(classe) { return PSICO_CORES[String(classe || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "")] || "#8A7A78"; }
  const PSICO_DIMS = (window.BI.PsicoLaudoImport && window.BI.PsicoLaudoImport.DIMENSOES) || ["Demandas", "Controle", "Apoio da chefia", "Apoio dos colegas", "Relacionamentos", "Cargo", "Comunicação e mudanças"];

  function renderPsicoLaudo() {
    const el = document.getElementById("painel-psico-laudo");
    if (!el) return;
    el.innerHTML = "";
    const h = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    el.appendChild(h("h2", "notif-titulo", "Laudo Psicossocial (importado)"));
    el.appendChild(h("p", "aet-nota", "Importe um laudo psicossocial em Word (.docx): o sistema transcreve, por Unidade e Grupo Ocupacional, os 7 fatores do HSE-IT (score + classificação) e a média, para você conferir antes de gravar. As ações do “Plano de ação” podem entrar no Plano de Ação. Isto é separado do questionário HSE-IT padrão."));

    if (ehEquipeNotif()) {
      const box = h("div"); box.style.cssText = "border:1px solid #e3dcd6;border-radius:10px;padding:14px 16px;margin:10px 0 18px;background:#fff";
      const linha = h("div"); linha.style.cssText = "display:flex;gap:10px;flex-wrap:wrap;align-items:center";
      linha.appendChild(h("label", null, "Empresa:"));
      const selEmp = h("select"); selEmp.style.cssText = "min-width:240px;padding:6px;border:1px solid #d8cfc8;border-radius:6px";
      selEmp.appendChild(new Option("Selecione…", ""));
      (window.BI.dados.cliente || []).slice().sort((a, b) => String(a.Cliente || "").localeCompare(String(b.Cliente || ""), "pt-BR")).forEach((c) => selEmp.appendChild(new Option(c.Cliente, c.id || c._id)));
      linha.appendChild(selEmp);
      const lbl = h("label", "btn-cad-primario", "Escolher laudo (.docx)"); lbl.style.cursor = "pointer";
      const inp = h("input"); inp.type = "file"; inp.accept = ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"; inp.style.display = "none"; lbl.appendChild(inp);
      linha.appendChild(lbl);
      box.appendChild(linha);
      const status = h("div", "aet-nota"); status.style.marginTop = "8px"; box.appendChild(status);
      const previa = h("div"); box.appendChild(previa);
      inp.addEventListener("change", async () => {
        const f = inp.files && inp.files[0];
        if (!f) return;
        if (!selEmp.value) { status.textContent = "Selecione a empresa antes de escolher o arquivo."; inp.value = ""; return; }
        if (!window.BI.PsicoLaudoImport) { status.textContent = "Leitor de laudo não carregou. Atualize a página (Ctrl+F5)."; return; }
        status.textContent = "Lendo o laudo…"; previa.innerHTML = "";
        try {
          const ab = await f.arrayBuffer();
          const r = await window.BI.PsicoLaudoImport.lerLaudo(ab);
          if (!r.areas.length) { status.textContent = "Não encontrei áreas (Unidade × Grupo) neste arquivo. Confirme que é o laudo psicossocial em Word."; return; }
          status.textContent = `Laudo lido: ${r.areas.length} áreas (Unidade × Grupo Ocupacional). Confira e grave.`;
          montarPreviaPsico(previa, selEmp.value, selEmp.options[selEmp.selectedIndex].text, r, status);
        } catch (e) { status.textContent = "Falha ao ler o laudo: " + (e && e.message ? e.message : e); console.error("psico laudo", e); }
        inp.value = "";
      });
      el.appendChild(box);
    }
    // V 1.59: a dashboard do laudo importado foi para a aba Dashboard (seletor "Laudo Psicossocial").
  }

  function montarPreviaPsico(cont, empresaId, nomeCliente, laudo, status) {
    const h = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    cont.innerHTML = "";
    cont.appendChild(h("h3", "notif-sub", `Conferência — ${laudo.areas.length} áreas`));
    const optCriar = h("label"); optCriar.style.cssText = "display:block;margin:6px 0 10px";
    const cbAcoes = h("input"); cbAcoes.type = "checkbox"; cbAcoes.checked = true; optCriar.appendChild(cbAcoes);
    optCriar.appendChild(document.createTextNode(" Também criar as ações do “Plano de ação” no Plano de Ação (origem Psicossocial), sem repetir ações idênticas."));
    cont.appendChild(optCriar);
    const wrap = h("div", "tabela-scroll"); wrap.style.maxHeight = "460px"; const tb = h("table", "tabela-dados");
    const thead = h("thead"); const tr0 = h("tr");
    ["Unidade", "Grupo Ocupacional"].concat(PSICO_DIMS.map((d) => d)).concat(["Média"]).forEach((t) => tr0.appendChild(h("th", null, t)));
    thead.appendChild(tr0); tb.appendChild(thead);
    const tbody = h("tbody");
    const estado = laudo.areas.map((a) => ({ a, campos: {} }));
    estado.forEach((linhaE) => {
      const a = linhaE.a; const tr = h("tr");
      tr.appendChild(h("td", null, a.unidade || "-"));
      tr.appendChild(h("td", null, a.grupo || "-"));
      PSICO_DIMS.forEach((d) => {
        const td = h("td"); const dd = a.dimensoes[d] || { score: "", classe: "" };
        const i = h("input"); i.type = "text"; i.value = dd.score || ""; i.size = 4; i.style.cssText = "width:3.2em;text-align:center;border:1px solid #d8cfc8;border-radius:4px;background:" + (dd.classe ? psicoCor(dd.classe) + "22" : "#fff");
        i.title = dd.classe || ""; linhaE.campos[d] = () => i.value.trim();
        td.appendChild(i); tr.appendChild(td);
      });
      const tdM = h("td"); const mi = h("input"); mi.type = "text"; mi.value = (a.media && a.media.score) || ""; mi.size = 4; mi.style.cssText = "width:3.4em;text-align:center;font-weight:700;border:1px solid #d8cfc8;border-radius:4px;background:" + (a.media && a.media.classe ? psicoCor(a.media.classe) + "33" : "#fff");
      mi.title = (a.media && a.media.classe) || ""; linhaE.campoMedia = () => mi.value.trim();
      tdM.appendChild(mi); tr.appendChild(tdM);
      tbody.appendChild(tr);
    });
    tb.appendChild(tbody); wrap.appendChild(tb); cont.appendChild(wrap);
    const barra = h("div"); barra.style.marginTop = "12px";
    const btn = h("button", "btn-cad-primario", "Confirmar e gravar laudo"); btn.type = "button";
    barra.appendChild(btn); cont.appendChild(barra);
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      try { await gravarPsicoLaudo(empresaId, nomeCliente, laudo, estado, cbAcoes.checked, status); }
      catch (e) { status.textContent = "Falha ao gravar: " + (e && e.message ? e.message : e); console.error(e); btn.disabled = false; return; }
      cont.innerHTML = ""; renderPsicoLaudo();
    });
  }

  async function gravarPsicoLaudo(empresaId, nomeCliente, laudo, estado, criarAcoes, status) {
    const DB = window.BI.DB;
    // 1) grava um registro por área (Unidade × Grupo) na coleção psicoLaudo — em lote (4 em paralelo)
    const quando = hojeMeiaNoite().toISOString().slice(0, 10);
    const itensAreas = estado.map((le) => {
      const a = le.a;
      const dimensoes = PSICO_DIMS.map((d) => ({ nome: d, score: le.campos[d](), classe: (a.dimensoes[d] && a.dimensoes[d].classe) || "" }));
      const idDet = "psicolaudo-" + slug((a.unidade || "") + "-" + (a.grupo || ""));
      return {
        id: idDet, criar: true,
        dados: { EmpresaId: empresaId, Cliente: nomeCliente, Unidade: a.unidade || "", Grupo: a.grupo || "", Dimensoes: dimensoes, MediaScore: le.campoMedia(), MediaClasse: (a.media && a.media.classe) || "", Origem: "Psicossocial", Fonte: "Laudo importado", ImportadoEm: quando },
      };
    });
    status.textContent = `Gravando laudo… 0 de ${itensAreas.length}`;
    const r1 = await DB.salvarEmLote("psicoLaudo", itensAreas, (feitos) => { status.textContent = `Gravando laudo… ${feitos} de ${itensAreas.length}`; });
    // 2) ações do "Plano de ação" -> Plano de Ação (origem Psicossocial), sem repetir idênticas
    let criadas = 0;
    if (criarAcoes) {
      const normTxt = (s) => String(s || "").replace(/\s+/g, " ").trim().toLowerCase();
      const vistas = new Set((window.BI.dados.planoAcao || []).filter((p) => p.EmpresaId === empresaId && p.Origem === "Riscos Psicossociais").map((p) => normTxt(p["Acao Recomendada"])));
      let maxNr = Math.max(0, ...(window.BI.dados.planoAcao || []).filter((p) => p.EmpresaId === empresaId).map((p) => Number(p["Nr Acao"]) || 0));
      const itensAcoes = [];
      for (const le of estado) {
        const a = le.a;
        const bullets = String(a.plano || "").split(/\n|•|·/).map((s) => s.trim()).filter((s) => s.length > 8);
        for (const b of bullets) {
          const chave = normTxt(b);
          if (vistas.has(chave)) continue;
          vistas.add(chave);
          maxNr += 1;
          itensAcoes.push({
            id: null, criar: true,
            dados: {
              EmpresaId: empresaId, Cliente: nomeCliente, Unidade: a.unidade || "", Setor: a.grupo || "",
              "Nr Acao": maxNr, "Acao Recomendada": b, "Status Execucao": "Nao iniciada",
              "Gestao Acao": "ElevaLife", "Reduz Risco": "Nao", Origem: "Riscos Psicossociais",
              Psico: { fator: "Psicossocial — " + (a.grupo || a.unidade || ""), risco: (a.media && a.media.classe) || "" },
            },
          });
        }
      }
      criadas = itensAcoes.length;
      if (itensAcoes.length) {
        status.textContent = `Criando ações no Plano… 0 de ${itensAcoes.length}`;
        await DB.salvarEmLote("planoAcao", itensAcoes, (feitos) => { status.textContent = `Criando ações no Plano… ${feitos} de ${itensAcoes.length}`; });
      }
      status.textContent = `Laudo gravado: ${estado.length} áreas e ${criadas} ação(ões) nova(s) no Plano de Ação.`;
    } else {
      status.textContent = `Laudo gravado: ${estado.length} áreas.`;
    }
    if (r1 && r1.falhas && r1.falhas.length) status.textContent += ` (${r1.falhas.length} área(s) falharam ao gravar)`;
  }

  function renderPsicoDashboard(el) {
    const h = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    const todos = (window.BI.dados.psicoLaudo || []).slice();
    el.appendChild(h("h3", "notif-sub", `Dashboard dos laudos importados (${todos.length} áreas)`));
    if (!todos.length) { el.appendChild(h("p", "aet-nota", "Nenhum laudo psicossocial importado ainda.")); return; }
    // agrupa por Cliente > Unidade > (áreas/grupos)
    const porCliente = {};
    todos.forEach((r) => { (porCliente[r.Cliente] = porCliente[r.Cliente] || []).push(r); });
    Object.keys(porCliente).sort((a, b) => a.localeCompare(b, "pt-BR")).forEach((cli) => {
      el.appendChild(h("h4", null, cli));
      const porUnidade = {};
      porCliente[cli].forEach((r) => { (porUnidade[r.Unidade || "—"] = porUnidade[r.Unidade || "—"] || []).push(r); });
      Object.keys(porUnidade).sort((a, b) => a.localeCompare(b, "pt-BR")).forEach((uni) => {
        const cardU = h("div"); cardU.style.cssText = "border:1px solid #e3dcd6;border-radius:10px;padding:10px 12px;margin:8px 0;background:#fff";
        cardU.appendChild(h("div", null, "🏢 " + uni)).style.cssText = "font-weight:700;margin-bottom:6px";
        const wrap = h("div", "tabela-scroll"); const tb = h("table", "tabela-dados");
        const thead = h("thead"); const tr0 = h("tr");
        ["Grupo Ocupacional"].concat(PSICO_DIMS).concat(["Média"]).forEach((t) => tr0.appendChild(h("th", null, t)));
        thead.appendChild(tr0); tb.appendChild(thead);
        const tbody = h("tbody");
        porUnidade[uni].sort((a, b) => String(a.Grupo || "").localeCompare(String(b.Grupo || ""), "pt-BR")).forEach((r) => {
          const tr = h("tr"); tr.appendChild(h("td", null, r.Grupo || "—"));
          const porNome = {}; (r.Dimensoes || []).forEach((d) => { porNome[d.nome] = d; });
          PSICO_DIMS.forEach((dn) => {
            const d = porNome[dn] || { score: "", classe: "" };
            const td = h("td", null, d.score || "—"); td.style.cssText = "text-align:center;font-weight:600;color:#fff;background:" + (d.classe ? psicoCor(d.classe) : "#cfc6bf");
            td.title = d.classe || ""; tr.appendChild(td);
          });
          const tdM = h("td", null, r.MediaScore || "—"); tdM.style.cssText = "text-align:center;font-weight:800;color:#fff;background:" + (r.MediaClasse ? psicoCor(r.MediaClasse) : "#cfc6bf");
          tdM.title = r.MediaClasse || ""; tr.appendChild(tdM);
          tbody.appendChild(tr);
        });
        tb.appendChild(tbody); wrap.appendChild(tb); cardU.appendChild(wrap);
        el.appendChild(cardU);
      });
    });
    // legenda
    const leg = h("div"); leg.style.cssText = "display:flex;gap:14px;flex-wrap:wrap;margin-top:8px;font-size:12px";
    [["BAIXO", "Baixo"], ["MODERADO", "Moderado"], ["ALTO", "Alto"], ["CRITICO", "Crítico"]].forEach(([k, r]) => {
      const s = h("span"); s.style.cssText = "display:inline-flex;align-items:center;gap:5px";
      const c = h("span"); c.style.cssText = "width:12px;height:12px;border-radius:3px;display:inline-block;background:" + psicoCor(k);
      s.appendChild(c); s.appendChild(document.createTextNode(r)); leg.appendChild(s);
    });
    el.appendChild(leg);
  }

  // ------------------------------------------------------------------
  // V 1.59 (Alexandre): aba Dashboard - tela inicial do sistema.
  // Reúne os dashboards (gráficos) de cada serviço num só lugar, com um
  // seletor (um por serviço + "Geral"). Os gráficos são REALOCADOS das
  // abas de serviço para cá (uma única vez, montarDashboard); as tabelas
  // e telas operacionais ficam nas abas de serviço. "Geral" é um resumo
  // de KPIs de todos os serviços.
  // ------------------------------------------------------------------
  const DASH_SERVICOS = [
    { chave: "geral", rotulo: "Geral" },
    { chave: "ergo", rotulo: "Gestão de Riscos", aba: "ergo", manterIds: ["cartao-inventario-tabela"], origemClone: "ergo" },
    { chave: "registro", rotulo: "Plano de Ação", aba: "registro", moverGradeId: "painel-plano", origemClone: "registro" },
    { chave: "medocup", rotulo: "Absenteísmo", aba: "medocup", manterIds: ["cartao-plano-absenteismo"], manterClasses: ["medocup-cab-cartao"] },
    { chave: "compativeis", rotulo: "Restritos", aba: "compativeis", moverTudo: true, esconderNav: true },
  ];
  let dashMontado = false;
  let dashAtual = "geral";

  function montarDashboard() {
    if (dashMontado) return;
    const paineis = document.getElementById("dash-paineis");
    if (!paineis) return;
    DASH_SERVICOS.forEach((cfg) => {
      if (cfg.chave === "geral") return; // painel geral já existe no HTML
      const painel = document.createElement("div");
      painel.className = "dash-painel"; painel.dataset.dash = cfg.chave; painel.hidden = true;
      const sec = document.getElementById("aba-" + cfg.aba);
      if (!sec) { paineis.appendChild(painel); return; }
      // 1) barra de origem / filtros de página: move a original para o painel do serviço.
      // V 1.81 (Alexandre): com a navegação por serviço (um dashboard por vez), a barra de
      // ORIGEM volta a ficar DENTRO do painel do serviço (só aparece quando aquele serviço
      // está selecionado) - não faz sentido no topo da Visão Geral nem dos outros serviços.
      const barra = sec.querySelector(".barra-origem-aba, .barra-filtros-pagina");
      if (barra) {
        painel.appendChild(barra);
        // se algo fica na aba de serviço e depende do filtro de origem, deixa um clone lá
        if (cfg.origemClone) {
          const clone = document.createElement("div");
          clone.className = "barra-origem-aba"; clone.dataset.abaOrigem = cfg.origemClone;
          sec.insertBefore(clone, sec.firstChild);
        }
      }
      // 2) a grade de gráficos
      if (cfg.moverGradeId) {
        const g = document.getElementById(cfg.moverGradeId);
        if (g) painel.appendChild(g);
      } else {
        const srcGrade = sec.querySelector(".grade");
        if (srcGrade) {
          const nova = document.createElement("div"); nova.className = "grade";
          const manter = new Set(cfg.manterIds || []);
          const manterCls = cfg.manterClasses || [];
          Array.from(srcGrade.children).forEach((ch) => {
            const fica = !cfg.moverTudo && ((ch.id && manter.has(ch.id)) || manterCls.some((c) => ch.classList && ch.classList.contains(c)));
            if (!fica) nova.appendChild(ch);
          });
          painel.appendChild(nova);
        }
      }
      // V 1.75 (Alexandre): cabeçalho do serviço (os painéis agora aparecem empilhados, todos de uma vez).
      const hdr = document.createElement("div"); hdr.className = "dash-painel-titulo titulo-secao-grade"; hdr.textContent = cfg.rotulo;
      painel.insertBefore(hdr, painel.firstChild);
      paineis.appendChild(painel);
      if (cfg.esconderNav) {
        const btn = document.querySelector('#nav-abas button[data-aba="' + cfg.aba + '"]');
        if (btn) btn.hidden = true;
      }
    });
    montarSeletorDashboard();
    dashMontado = true;
  }

  // V 1.81 (Alexandre): voltam os botões de navegação por serviço no topo do Dashboard.
  // "Visão Geral" (resumo de todos os serviços) + um botão por serviço contratado. Clicar
  // troca a visão (um dashboard por vez). Reconstruído a cada render para refletir o filtro
  // (um serviço só aparece quando o(s) cliente(s) filtrado(s) o contratam).
  function montarSeletorDashboard() {
    const sel = document.getElementById("dash-seletor");
    if (!sel) return;
    sel.hidden = false; sel.style.display = "";
    sel.innerHTML = "";
    DASH_SERVICOS.forEach((cfg) => {
      if (cfg.chave !== "geral" && !servicoNoDashboard(cfg.chave)) return;
      const b = document.createElement("button");
      b.type = "button"; b.dataset.dash = cfg.chave; b.setAttribute("role", "tab");
      b.textContent = cfg.chave === "geral" ? "Visão Geral" : cfg.rotulo;
      b.classList.toggle("ativa", cfg.chave === dashAtual);
      b.setAttribute("aria-selected", cfg.chave === dashAtual ? "true" : "false");
      b.addEventListener("click", () => mostrarDash(cfg.chave));
      sel.appendChild(b);
    });
  }

  // Um serviço aparece no Dashboard quando o(s) cliente(s) do filtro o contratam (Gestão de Riscos e
  // Plano de Ação valem para todos). Sem cliente no filtro, mostra todos os que existem.
  function servicoNoDashboard(chave) {
    if (chave === "geral" || chave === "ergo" || chave === "registro") return true;
    const clientes = (window.BI.dados && window.BI.dados.cliente) || [];
    const fc = (window.BI.filtros && window.BI.filtros.Cliente) || [];
    const esc = fc.length ? clientes.filter((c) => fc.indexOf(c.Cliente) >= 0) : clientes;
    return !esc.length || esc.some((c) => empresaTemServico(c, chave));
  }

  // V 1.81 (Alexandre): navegação por serviço (um dashboard por vez). 'geral' é a Visão Geral
  // (resumo de cada serviço); os demais mostram o dashboard completo daquele serviço.
  function mostrarDash(chave) {
    chave = chave || "geral";
    // serviço não contratado/indisponível no filtro atual: cai na Visão Geral
    if (chave !== "geral" && !servicoNoDashboard(chave)) chave = "geral";
    dashAtual = chave;
    montarSeletorDashboard();
    document.querySelectorAll("#dash-paineis .dash-painel").forEach((p) => { p.hidden = p.dataset.dash !== chave; });
    if (chave === "geral") { try { renderDashGeral(); } catch (e) { console.error(e); } }
    else { try { renderizarTudo(); } catch (e) { console.error(e); } }
    // V 1.98 (Alexandre): no quadro seguinte, redimensiona os gráficos já com o painel
    // exibido e o layout assentado — evita gráfico "em branco" (ex.: Risco por Setor/GHE)
    // quando o canvas foi medido antes de o painel ganhar tamanho.
    try { requestAnimationFrame(() => { desenharPendentes(); Object.keys(registroGraficos).forEach((id) => { try { const g = registroGraficos[id]; if (g && g.canvas && g.canvas.offsetParent) g.resize(); } catch (e) {} }); }); } catch (e) {}
    try { const sec = document.getElementById("aba-dashboard"); if (sec && sec.scrollIntoView) sec.scrollIntoView({ block: "start" }); } catch (e) {}
  }

  function mostrarDashLegado(chave) {
    dashAtual = chave;
    document.querySelectorAll("#dash-seletor button").forEach((b) => b.classList.toggle("ativa", b.dataset.dash === chave));
    document.querySelectorAll("#dash-paineis .dash-painel").forEach((p) => { p.hidden = p.dataset.dash !== chave; });
    if (chave === "geral") {
      renderDashGeral();
    } else {
      // gráficos realocados: re-renderiza para desenhar no tamanho do painel visível
      try { renderizarTudo(); } catch (e) { console.error(e); }
    }
  }

  function renderDashGeral() {
    const grade = document.getElementById("dash-geral-grade");
    if (!grade) return;
    grade.innerHTML = "";
    const Calc = window.BI.Calc;
    const filtros = window.BI.filtros || {};
    const dados = window.BI.dados || {};
    const hoje = hojeMeiaNoite();
    const F = (arr, campos) => { try { return Calc.filtrar(arr || [], filtros, campos || []); } catch (e) { return arr || []; } };

    // ---- cálculos (reaproveitam BI.Calc; tolerantes a erro) ----
    let postos = [], postosCriticos = 0, fatoresArr = [];
    try {
      postos = Calc.riscoDosPostos(dados.fatorRisco || [], dados.avaliacaoErgonomica || []);
      postos = F(postos, ["Dt Avaliacao"]);
      postosCriticos = postos.filter((p) => p["Risco Global"] === "Alto" || p["Risco Global"] === "Muito Alto").length;
    } catch (e) { /* */ }
    // V 2.30 (Alexandre): "Fatores vigentes" = ativos COM graduação (bate com o gráfico). Os ativos
    // sem graduação viram pendência/notificação (ver avaliacoesSemGraduacaoNotif), não entram aqui.
    try { fatoresArr = F(dados.fatorRisco || [], ["Dt Identificacao"]).filter((l) => Calc.riscoAtivo(l) && Calc.temGraduacao(l)); } catch (e) { /* */ }
    // V 2.82 (Alexandre): no gráfico/KPI "Fatores de risco", a AET gerada da AEP supera a AEP no
    // mesmo posto (conta o fator da AET). fatoresArr segue inteiro para o cálculo por avaliação.
    const fatoresDedup = Calc.semFatoresSupersedidos ? Calc.semFatoresSupersedidos(fatoresArr) : fatoresArr;
    const fatores = fatoresDedup.length;

    const avaliacaoArr = F(dados.avaliacaoErgonomica || [], ["Data Avaliacao"]);
    const aeps = avaliacaoArr.length;
    const aetArr = F(dados.aet || [], ["Data Analise"]);
    const aets = aetArr.length;

    const planos = F(dados.planoAcao || [], ["Dt Programada", "Dt Conclusao"]);
    const planoConcl = planos.filter((a) => a["Dt Conclusao"] || a["Status Execucao"] === "Concluida").length;
    const planoAbertas = planos.length - planoConcl;
    const pctConcl = planos.length ? Math.round((planoConcl / planos.length) * 100) : 0;

    const atest = F(dados.absenteismo || [], ["Dt Afastamento"]);
    const diasPerdidos = atest.reduce((s, a) => s + (Number(a["Qtd Dias"]) || 0), 0);

    const compativeisArr = F(dados.compativeis || [], ["Inicio Restricao"]);
    const restritos = compativeisArr.length;

    // ---------------------------------------------------------------
    // V 1.81 (Alexandre): Visão Geral = um CARTÃO-RESUMO por serviço (números-chave em
    // destaque + um mini-gráfico), estilo executivo. Cada cartão tem "Abrir →" que leva ao
    // dashboard completo daquele serviço. Reaproveita os renderizadores de gráfico de sempre.
    // ---------------------------------------------------------------
    const hc = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    const nBR = (n) => (typeof n === "number" ? n.toLocaleString("pt-BR") : n);

    // monta um cartão-resumo (cabeçalho + "Abrir →" + KPIs + mini-gráfico) e devolve a função
    // que desenha o gráfico (chamada depois que o canvas já está no DOM).
    // V 2.23 (Alexandre): soma mensal de um campo numérico (ex.: dias perdidos = soma de "Qtd Dias").
    const serieMensalSoma = (linhas, campoData, campoValor) => {
      const base = Calc.serieMensal(linhas, campoData); const soma = {};
      (linhas || []).forEach((l) => { const m = String(l[campoData] || "").slice(0, 7); if (m) soma[m] = (soma[m] || 0) + (Number(l[campoValor]) || 0); });
      return base.map((p) => ({ mes: p.mes, qtd: soma[p.mes] || 0 }));
    };

    const pendentes = [];
    function cardServico(cfg) {
      const card = hc("div", "cartao " + (cfg.larga ? "col-12" : "col-6") + " vg-card");
      const cab = hc("div", "vg-card-cab");
      cab.appendChild(hc("h3", "vg-card-titulo", cfg.titulo));
      if (cfg.abrir) {
        const bt = hc("button", "vg-abrir", "Abrir dashboard →"); bt.type = "button";
        bt.addEventListener("click", () => mostrarDash(cfg.abrir));
        cab.appendChild(bt);
      }
      card.appendChild(cab);
      const kps = hc("div", "vg-kpis");
      (cfg.kpis || []).forEach((k) => {
        const d = hc("div", "vg-kpi" + (k.alerta ? " vg-kpi--alerta" : ""));
        d.appendChild(hc("div", "vg-kpi-num", nBR(k.num)));
        d.appendChild(hc("div", "vg-kpi-rot", k.rot));
        kps.appendChild(d);
      });
      card.appendChild(kps);
      // gráfico(s): 1 ou 2 lado a lado (canvas2Id)
      const mkChart = (id, legId, titulo) => {
        const wrap = hc("div"); wrap.style.flex = "1 1 0"; wrap.style.minWidth = "0";
        if (titulo) wrap.appendChild(hc("div", "vg-chart-sub", titulo));
        const box = hc("div", "vg-chart"); const cv = document.createElement("canvas"); cv.id = id; box.appendChild(cv); wrap.appendChild(box);
        if (legId) { const lg = hc("div", "legenda vg-legenda"); lg.id = legId; wrap.appendChild(lg); }
        return wrap;
      };
      if (cfg.canvasId) {
        if (cfg.canvas2Id) {
          const row = hc("div"); row.style.cssText = "display:flex;gap:16px;flex-wrap:wrap";
          row.appendChild(mkChart(cfg.canvasId, cfg.legendaId, cfg.canvasTitulo));
          row.appendChild(mkChart(cfg.canvas2Id, cfg.legenda2Id, cfg.canvas2Titulo));
          card.appendChild(row);
        } else {
          const box = hc("div", "vg-chart");
          const cv = document.createElement("canvas"); cv.id = cfg.canvasId; box.appendChild(cv);
          card.appendChild(box);
          if (cfg.legendaId) { const lg = hc("div", "legenda vg-legenda"); lg.id = cfg.legendaId; card.appendChild(lg); }
        }
      }
      grade.appendChild(card);
      if (cfg.render) pendentes.push(cfg.render);
    }

    const temDados = (postos.length || fatoresArr.length || planos.length || avaliacaoArr.length || atest.length || restritos);
    if (temDados) {
      const teal = Calc.resolverCorCSS("var(--teal)");
      const vinho = Calc.resolverCorCSS("var(--vinho-medio)");

      // 1) Riscos ergonômicos (POR AVALIAÇÃO) — V 2.29 (Alexandre): cada AEP/AET conta pela MAIOR
      // graduação dos fatores do seu posto (casando pela origem). Avaliações SEM fator ficam de fora
      // (viram pendência/notificação). O total = avaliações com risco.
      const analisesVG = avaliacaoArr.map((a) => Object.assign({ _org: "AEP" }, a)).concat(aetArr.map((a) => Object.assign({ _org: "AET" }, a)));
      const mzVG = Calc.matrizUnicaLinhas ? Calc.matrizUnicaLinhas(fatoresArr, window.BI.dados.cliente) : null;
      const raVG = Calc.riscoDasAvaliacoes(analisesVG, fatoresArr, mzVG);
      const critVG = raVG.niveis.reduce((s, n) => s + ((Calc.ordemNivel(n.nivel) >= 3) ? n.qtd : 0), 0);
      cardServico({
        titulo: "Riscos ergonômicos (por avaliação)", abrir: "ergo",
        kpis: [{ num: raVG.total, rot: "Avaliações com risco" }, { num: critVG, rot: "Alto / Muito Alto", alerta: critVG > 0 }, { num: raVG.semFator.length, rot: "Sem fator (pendente)", alerta: raVG.semFator.length > 0 }],
        canvasId: "vg-risco-aval", legendaId: "vg-risco-aval-leg",
        render: () => renderDonutNiveis("vg-risco-aval", "vg-risco-aval-leg", raVG.niveis, "avaliações", "avaliação(ões)",
          (n) => ({ titulo: `Risco ${Calc.rotuloNivel(n.nivel)} — avaliações`, subtitulo: `${n.qtd} avaliação(ões)`, chave: "riscoPosto", linhas: analisesVG.filter((a) => Calc.nivelDaAvaliacao(a, fatoresArr, analisesVG, mzVG) === n.nivel) }), mzVG),
      });

      // 1b) Fatores de risco (inventário) — V 2.29 (Alexandre): voltou à Visão Geral. Pizza dos
      // fatores vigentes por graduação (quantos Alto, Moderado, Baixo, Muito Alto).
      const fatCritVG = fatoresDedup.reduce((s, l) => s + ((Calc.ordemNivel(l["Graduacao Risco"]) >= 3) ? 1 : 0), 0);
      cardServico({
        titulo: "Fatores de risco (inventário)", abrir: "ergo",
        kpis: [{ num: fatores, rot: "Fatores vigentes" }, { num: fatCritVG, rot: "Alto / Muito Alto", alerta: fatCritVG > 0 }],
        canvasId: "vg-fatores", legendaId: "vg-fatores-leg",
        render: () => { const mzVG = Calc.matrizUnicaLinhas ? Calc.matrizUnicaLinhas(fatoresDedup, window.BI.dados.cliente) : null; const distVG = mzVG ? Calc.distribuicaoPorNivelMatriz(fatoresDedup, "Graduacao Risco", mzVG) : Calc.distribuicaoPorNivelRisco(fatoresDedup, "Graduacao Risco"); return renderDonutNiveis("vg-fatores", "vg-fatores-leg", distVG, "fatores", "fator(es)",
          (n) => ({ titulo: `Inventário de Riscos - ${Calc.rotuloNivel(n.nivel)}`, subtitulo: `${n.qtd} fator(es)`, chave: "fatorRisco", linhas: fatoresDedup.filter((l) => mzVG ? l["Graduacao Risco"] === n.nivel : Calc.nivelCanonico(l["Graduacao Risco"]) === n.nivel) }), mzVG); },
      });

      // 2) Plano de Ação
      cardServico({
        titulo: "Plano de Ação", abrir: "registro",
        kpis: [{ num: planoAbertas, rot: "Ações abertas" }, { num: planoConcl, rot: "Concluídas" }, { num: pctConcl + "%", rot: "Conclusão" }],
        canvasId: "vg-acoes", legendaId: "vg-acoes-leg",
        render: () => renderDonutStatus("vg-acoes", "vg-acoes-leg", Calc.statusPlanoAcao(planos, hoje), planos, hoje),
      });

      // 3) Avaliações (AEP / AET)
      // V 2.02 (Alexandre): indicador por status — criada / a validar / concluída
      // (criada = a validar + concluída). "A validar" é o estado inicial; registros
      // antigos sem status contam como "a validar". Concluída = Status Avaliacao "Concluída".
      const statusAval = (arr) => { let c = 0; (arr || []).forEach((a) => { if (String(a["Status Avaliacao"] || "") === "Concluída") c++; }); return { criada: arr.length, aValidar: arr.length - c, concluida: c }; };
      const sAEP = statusAval(avaliacaoArr), sAET = statusAval(aetArr);
      cardServico({
        titulo: "Avaliações (AEP / AET)", abrir: "ergo",
        kpis: [
          { num: sAEP.criada, rot: "AEP criadas" }, { num: sAEP.aValidar, rot: "AEP a validar" }, { num: sAEP.concluida, rot: "AEP concluídas" },
          { num: sAET.criada, rot: "AET criadas" }, { num: sAET.aValidar, rot: "AET a validar" }, { num: sAET.concluida, rot: "AET concluídas" },
        ],
        canvasId: "vg-aval", canvasTitulo: "AEPs criadas mês a mês",
        canvas2Id: "vg-aval-aet", canvas2Titulo: "AETs criadas mês a mês",
        render: () => {
          renderLinhaMensal("vg-aval", Calc.serieMensal(avaliacaoArr, "Data Avaliacao"), "AEPs criadas", teal, avaliacaoArr, "Data Avaliacao", "avaliacaoErgonomica", true);
          renderLinhaMensal("vg-aval-aet", Calc.serieMensal(aetArr, "Data Analise"), "AETs criadas", vinho, aetArr, "Data Analise", "aet", true);
        },
      });

      // 4) Restritos — V 2.23 (Alexandre): ocupa uma linha inteira (card largo).
      if (servicoNoDashboard("compativeis")) cardServico({
        titulo: "Restritos", abrir: "compativeis", larga: true,
        kpis: [{ num: restritos, rot: "Em restrição / acompanhamento" }],
        canvasId: "vg-restr",
        render: () => renderLinhaMensal("vg-restr", Calc.serieMensal(compativeisArr, "Inicio Restricao"), "Restrições iniciadas", teal, compativeisArr, "Inicio Restricao", "compativeis"),
      });

      // 5) Absenteísmo — V 2.23: atestados mês a mês + dias perdidos mês a mês (lado a lado).
      if (servicoNoDashboard("medocup")) cardServico({
        titulo: "Absenteísmo", abrir: "medocup", larga: true,
        kpis: [{ num: atest.length, rot: "Atestados" }, { num: diasPerdidos, rot: "Dias perdidos" }],
        canvasId: "vg-absent", canvasTitulo: "Atestados mês a mês",
        canvas2Id: "vg-absent-dias", canvas2Titulo: "Dias perdidos mês a mês",
        render: () => {
          renderLinhaMensal("vg-absent", Calc.serieMensal(atest, "Dt Afastamento"), "Atestados", vinho, atest, "Dt Afastamento", "absenteismo");
          renderLinhaMensal("vg-absent-dias", serieMensalSoma(atest, "Dt Afastamento", "Qtd Dias"), "Dias perdidos", teal, atest, "Dt Afastamento", "absenteismo");
        },
      });

      // desenha os mini-gráficos (canvas já no DOM)
      pendentes.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
    }

    if (!grade.children.length) {
      const vazio = document.createElement("p"); vazio.className = "aet-nota";
      vazio.textContent = "Sem dados para o filtro atual.";
      grade.appendChild(vazio);
    }
  }

  // V 2.34 (Alexandre): ao entrar no sistema, abre uma tela (modal) com as pendências de AJUSTE do
  // usuário logado — tudo num lugar só. Reaproveita as mesmas fontes da aba Notificações. Mostra
  // uma vez por carregamento; se não houver nada pendente, não aparece.
  let _notifEntradaMostrada = false;
  function mostrarNotificacoesAoEntrar() {
    if (_notifEntradaMostrada || !ehEquipeNotif()) return;
    if (document.getElementById("sige-notif-entrada")) return;
    // V 2.56 (Alexandre): o ADM vê só cobrança + cases a aprovar; as pendências de ajuste (sem-X)
    // são do ergonomista (Consultor). Cliente não entra aqui (gate ehEquipeNotif acima).
    const ergo = ehErgonomistaNotif();
    let c, inc = [], semFat = [], semGrad = [], semCrit = [], semSeg = [], pend = [], casesAp = [];
    try { c = contarNotificacoes(); } catch (e) { c = { atrasadas: [], perto: [], naoIniciadas: [] }; }
    try { casesAp = casesAprovarNotif(); } catch (e) { /* */ }
    if (ergo) {
      try { inc = analisesIncompletasNotif(); } catch (e) { /* */ }
      try { semFat = avaliacoesSemFatorNotif(); } catch (e) { /* */ }
      try { semGrad = fatoresSemGraduacaoNotif(); } catch (e) { /* */ }
      try { semCrit = fatoresSemCriticidadeNotif(); } catch (e) { /* */ }
      try { semSeg = fatoresSemSegmentoNotif(); } catch (e) { /* */ }
      try { pend = pendenciasImportacaoNotif(); } catch (e) { /* */ }
    }
    const grupos = [
      { rot: "Cases aguardando sua aprovação", n: casesAp.length, cor: "#1E6B44" },
      { rot: "Ações atrasadas", n: c.atrasadas.length, cor: "#b02a37" },
      { rot: "Ações perto do vencimento (7 dias)", n: c.perto.length, cor: "#1f6f8b" },
      { rot: "Análises faltando informações ou fotos", n: inc.length, cor: "#8a6d3b" },
      { rot: "Avaliações sem fator de risco", n: semFat.length, cor: "#8a6d3b" },
      { rot: "Fatores sem graduação", n: semGrad.length, cor: "#8a6d3b" },
      { rot: "Fatores sem criticidade (severidade)", n: semCrit.length, cor: "#8a6d3b" },
      { rot: "Fatores sem segmento corporal", n: semSeg.length, cor: "#8a6d3b" },
      { rot: "Importações com pendência", n: pend.length, cor: "#8a6d3b" },
    ].filter((g) => g.n > 0);
    const total = grupos.reduce((s, g) => s + g.n, 0);
    _notifEntradaMostrada = true;
    if (!total) return; // nada pendente: não incomoda
    const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const ov = document.createElement("div"); ov.id = "sige-notif-entrada";
    ov.style.cssText = "position:fixed;inset:0;z-index:99990;background:rgba(40,20,24,.5);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif";
    const card = document.createElement("div");
    card.style.cssText = "background:#fff;border-radius:14px;max-width:520px;width:100%;padding:22px 24px;box-shadow:0 18px 50px rgba(0,0,0,.3);max-height:85vh;overflow:auto";
    const tt = h("div", null, "Você tem pendências de ajuste"); tt.style.cssText = "font-size:18px;font-weight:700;color:#6b2f37;margin-bottom:4px";
    const sub = h("p", null, "Itens que precisam da sua atenção. Clique para abrir a lista completa em Notificações."); sub.style.cssText = "font-size:13px;color:#666;margin:0 0 14px";
    card.appendChild(tt); card.appendChild(sub);
    const lista = document.createElement("div"); lista.style.cssText = "display:flex;flex-direction:column;gap:8px;margin-bottom:18px";
    grupos.forEach((g) => {
      const row = document.createElement("button"); row.type = "button";
      row.style.cssText = "display:flex;align-items:center;gap:12px;text-align:left;border:1px solid #e3dcd6;border-left:5px solid " + g.cor + ";border-radius:10px;padding:10px 14px;background:#fff;cursor:pointer;width:100%";
      const num = h("div", null, String(g.n)); num.style.cssText = "font-size:22px;font-weight:700;color:" + g.cor + ";min-width:36px";
      row.appendChild(num); row.appendChild(h("div", null, g.rot));
      row.addEventListener("click", () => { ov.remove(); try { ativarAba("notificacoes"); } catch (e) { /* */ } });
      lista.appendChild(row);
    });
    card.appendChild(lista);
    const acoes = document.createElement("div"); acoes.style.cssText = "display:flex;gap:10px;justify-content:flex-end";
    const bVer = h("button", null, "Ver notificações"); bVer.type = "button";
    bVer.style.cssText = "background:#6b2f37;color:#fff;border:0;border-radius:8px;padding:9px 14px;font-weight:600;cursor:pointer";
    bVer.addEventListener("click", () => { ov.remove(); try { ativarAba("notificacoes"); } catch (e) { /* */ } });
    const bFechar = h("button", null, "Agora não"); bFechar.type = "button";
    bFechar.style.cssText = "background:#eee;color:#444;border:0;border-radius:8px;padding:9px 14px;font-weight:600;cursor:pointer";
    bFechar.addEventListener("click", () => ov.remove());
    acoes.appendChild(bFechar); acoes.appendChild(bVer);
    card.appendChild(acoes); ov.appendChild(card);
    ov.addEventListener("click", (e) => { if (e.target === ov) ov.remove(); });
    (document.body || document.documentElement).appendChild(ov);
  }

  function configurarSinoNotificacoes() {
    const btn = document.getElementById("btn-sino-notificacoes");
    const painel = document.getElementById("painel-sino-notificacoes");
    if (!btn || !painel) return;

    function abrir() {
      painel.hidden = false;
      btn.setAttribute("aria-expanded", "true");
    }
    function fechar() {
      painel.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    }
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (painel.hidden) abrir(); else fechar();
    });
    painel.addEventListener("click", (ev) => ev.stopPropagation());
    document.addEventListener("click", () => { if (!painel.hidden) fechar(); });
    document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && !painel.hidden) fechar(); });

    atualizarSinoNotificacoes();
  }

  // Painel de Filtros: aberto pelo botao "Filtros" do menu lateral (pedido
  // do Leo, igual ao padrao mais novo do menu do Cockpit Comercial) - um
  // overlay escurece o resto da tela pra focar a atencao no painel, em vez
  // da barra fixa/recolhivel de antes.
  function configurarPainelFiltros() {
    const btnAbrir = document.getElementById("btn-abrir-filtros");
    const btnFechar = document.getElementById("btn-fechar-filtros");
    const overlay = document.getElementById("overlay-filtros");
    const painel = document.getElementById("painel-filtros");
    if (!painel) return;

    function abrirPainelFiltros() {
      painel.classList.add("aberto");
      painel.setAttribute("aria-hidden", "false");
      if (overlay) overlay.hidden = false;
      if (btnAbrir) btnAbrir.setAttribute("aria-expanded", "true");
    }
    function fecharPainelFiltros() {
      painel.classList.remove("aberto");
      painel.setAttribute("aria-hidden", "true");
      if (overlay) overlay.hidden = true;
      if (btnAbrir) btnAbrir.setAttribute("aria-expanded", "false");
    }
    if (btnAbrir) btnAbrir.addEventListener("click", abrirPainelFiltros);
    if (btnFechar) btnFechar.addEventListener("click", fecharPainelFiltros);
    if (overlay) overlay.addEventListener("click", fecharPainelFiltros);
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && painel.classList.contains("aberto")) fecharPainelFiltros();
    });
  }

  // Numero de filtros globais com alguma selecao ativa (!= "Todos") -
  // mostrado como badge no botao "Filtros" do menu, ja que os campos
  // ficam escondidos dentro do painel agora.
  function contarFiltrosAtivos() {
    return ORDEM_FILTROS.filter((campo) => (window.BI.filtros[campo] || []).length > 0).length;
  }
  function atualizarBadgeFiltros() {
    const badge = document.getElementById("badge-filtros");
    if (!badge) return;
    const n = contarFiltrosAtivos();
    badge.textContent = String(n);
    badge.hidden = n === 0;
  }

  // ------------------------------------------------------------------
  // Erros visiveis (em vez de pagina em branco silenciosa)
  // ------------------------------------------------------------------
  function mostrarErro(mensagem) {
    let el = document.getElementById("aviso-erro");
    if (!el) {
      el = document.createElement("div");
      el.id = "aviso-erro";
      el.className = "aviso-erro";
      const main = document.querySelector("main");
      main.parentNode.insertBefore(el, main);
    }
    el.innerHTML = "";
    const forte = document.createElement("strong");
    forte.textContent = "Não foi possível carregar o S.I.G.E:";
    const texto = document.createElement("span");
    texto.textContent = mensagem;
    el.appendChild(forte);
    el.appendChild(texto);
  }

  // V 1.64 (Alexandre): aviso de sessão expirada - banner fixo no topo com botão de entrar de novo.
  // Disparado por js/db.js (BI.DB.aoSessaoExpirada) quando o servidor responde 401.
  function mostrarAvisoSessaoExpirada() {
    if (document.getElementById("aviso-sessao")) return;
    const el = document.createElement("div");
    el.id = "aviso-sessao";
    el.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:9999;background:#8B3A42;color:#fff;padding:12px 18px;display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap;box-shadow:0 2px 8px rgba(0,0,0,.25);font-size:14px";
    const txt = document.createElement("span");
    txt.textContent = "Sua sessão expirou. Entre novamente (e-mail e senha) para continuar — seus lançamentos pendentes serão enviados após o login.";
    const btn = document.createElement("button");
    btn.type = "button"; btn.textContent = "Entrar novamente";
    btn.style.cssText = "background:#fff;color:#8B3A42;border:none;border-radius:999px;padding:7px 16px;font:inherit;font-weight:700;cursor:pointer";
    btn.addEventListener("click", () => { try { window.BI.DB.sairDaConta(); } catch (e) { window.location.href = window.location.pathname; } });
    el.appendChild(txt); el.appendChild(btn);
    document.body.appendChild(el);
  }

  // ------------------------------------------------------------------
  // Orquestracao
  // ------------------------------------------------------------------
  // V 1.27 - servicos contratados (campo "Servicos" do Cliente). A aba de um
  // servico continua no menu; se nenhuma empresa do filtro (ou das empresas do
  // usuario) tem o servico, o conteudo da aba da lugar a um aviso. Cliente
  // antigo, sem o campo, conta como tendo todos os servicos.
  function empresaTemServico(c, servico) {
    // V 1.41: Gestão de Riscos (ergo) e Gestão do Plano de Ação (registro) são a
    // etapa final de QUALQUER serviço - toda empresa tem acesso, independe do contrato.
    if (servico === "ergo" || servico === "registro") return true;
    if (!Array.isArray(c.Servicos)) return true;
    if (c.Servicos.indexOf(servico) >= 0) return true;
    // cadastro anterior a V 1.35: "Gestao de Risco" (ergo) incluia AEP, AET e Plano de Acao
    const antigo = !c.Servicos.some((x) => ["aep", "aet", "registro"].includes(x));
    return antigo && ["aep", "aet", "registro"].includes(servico) && c.Servicos.indexOf("ergo") >= 0;
  }
  // V 1.38: aviso em todas as abas de servico (inclusive Psicossocial e Restritos) quando a empresa filtrada nao
  // tem o servico contratado/ativo: "procure o gestor do contrato ElevaLife". Com varias empresas, as que tem o
  // servico continuam aparecendo e uma faixa lista as que nao tem.
  function aplicarServicosContratados() {
    const clientes = (window.BI.dados && window.BI.dados.cliente) || [];
    const filtroCli = (window.BI.filtros && window.BI.filtros.Cliente) || [];
    const escopo = filtroCli.length ? clientes.filter((c) => filtroCli.indexOf(c.Cliente) >= 0) : clientes;
    // V 1.42: o bloqueio de "serviço não contratado" é SÓ para o Cliente (UsuarioCliente).
    // A equipe (Administrador e Consultor/ergonomista) vê o conteúdo de todas as abas,
    // independentemente do serviço contratado - senão o Administrador "não vê tudo".
    if (!ehUsuarioCliente()) {
      SERVICOS_SIGE.forEach((sv) => {
        const sec = document.getElementById("aba-" + sv.valor);
        if (!sec) return;
        sec.classList.remove("sem-servico");
        const a = sec.querySelector(":scope > .aviso-servico"); if (a) a.remove();
        const f = sec.querySelector(":scope > .aviso-servico-parcial"); if (f) f.remove();
      });
      return;
    }
    SERVICOS_SIGE.forEach((sv) => {
      const sec = document.getElementById("aba-" + sv.valor);
      if (!sec) return;
      const sem = escopo.filter((c) => !empresaTemServico(c, sv.valor));
      const semServico = escopo.length > 0 && sem.length === escopo.length;
      sec.classList.toggle("sem-servico", semServico);
      let aviso = sec.querySelector(":scope > .aviso-servico");
      let faixa = sec.querySelector(":scope > .aviso-servico-parcial");
      const lista = (arr) => arr.map((c) => c.Cliente).slice(0, 4).join(", ") + (arr.length > 4 ? "…" : "");
      // faixa: so quando ha filtro de empresa e parte delas nao tem o servico
      if (!semServico && filtroCli.length && sem.length) {
        if (!faixa) { faixa = document.createElement("div"); faixa.className = "aviso-servico-parcial"; sec.insertBefore(faixa, sec.firstChild); }
        faixa.textContent = `${sem.length === 1 ? "A empresa" : "As empresas"} ${lista(sem)} não ${sem.length === 1 ? "tem" : "têm"} o serviço ${sv.label} contratado ou ativo. Para contratar ou ativar, procure o gestor do contrato ElevaLife.`;
      } else if (faixa) faixa.remove();
      if (!semServico) { if (aviso) aviso.remove(); return; }
      if (!aviso) { aviso = document.createElement("div"); aviso.className = "aviso-servico"; sec.insertBefore(aviso, sec.firstChild); }
      aviso.innerHTML = "";
      const h = document.createElement("h3"); h.textContent = sv.label + " – serviço não contratado";
      const p1 = document.createElement("p");
      const b = document.createElement("span"); b.className = "empresas"; b.textContent = lista(escopo);
      p1.appendChild(document.createTextNode(escopo.length === 1 ? "A empresa " : "As empresas selecionadas ("));
      p1.appendChild(b);
      p1.appendChild(document.createTextNode(escopo.length === 1 ? " não possui o serviço " + sv.label + " contratado ou ativo." : ") não possuem o serviço " + sv.label + " contratado ou ativo."));
      const p2 = document.createElement("p"); p2.textContent = "Procure o gestor do contrato ElevaLife.";
      aviso.appendChild(h); aviso.appendChild(p1); aviso.appendChild(p2);
    });
  }

  // V 1.28: o modulo Riscos Psicossociais acompanha o filtro global - com 1 cliente filtrado,
  // abre a pagina daquela empresa; sem cliente filtrado, volta ao painel geral.
  function clienteUnicoDoFiltro() {
    const sel = (window.BI.filtros && window.BI.filtros.Cliente) || [];
    if (sel.length !== 1) return null;
    const c = (window.BI.dados.cliente || []).find((x) => x.Cliente === sel[0]);
    return c ? (c.id || c._id) : null;
  }
  let ultimoClientePsico;
  function sincronizarFiltroPsico(forcar) {
    const frame = document.getElementById("frame-psicossocial");
    if (!frame || !frame.contentWindow) return;
    const id = clienteUnicoDoFiltro();
    if (!forcar && id === ultimoClientePsico) return;
    ultimoClientePsico = id;
    try { frame.contentWindow.postMessage({ tipo: "psico-cliente", clienteId: id }, location.origin); } catch (e) { /* modulo ainda carregando */ }
  }
  window.BI.sincronizarFiltroPsico = sincronizarFiltroPsico;
  // V 1.35: cria no Cadastro Empresa o que ainda nao existe (empresa, unidade, setor, posto, cargo) - usado pela
  // importacao de AET (Word/PDF). Empresa nova so o Administrador cria (mesma regra do importador de planilhas).
  window.BI.garantirHierarquia = async (v, extrasCliente, extrasUnidade) => {
    const niveis = ["Cliente", "Unidade", "Setor", "Posto Trabalho", "Cargo"]; const criados = [];
    for (let i = 0; i < niveis.length; i++) {
      const n = niveis[i]; if (!v[n]) break;
      const col = COLECAO_DO_NIVEL[n]; const chaves = niveis.slice(0, i + 1);
      if ((window.BI.dados[col] || []).some((l) => chaves.every((x) => l[x] === v[x]))) continue;
      const dados = {}; chaves.forEach((x) => { dados[x] = v[x]; });
      if (n === "Cliente") {
        const ident = window.BI.DB.estado.identidade;
        // V 1.42: Administrador e Consultor (ergonomista) criam empresa; UsuarioCliente não.
        if (ident && !["Administrador", "Consultor"].includes(ident.papel)) throw new Error("A empresa “" + v.Cliente + "” não está cadastrada. Peça à equipe ElevaLife para cadastrá-la (ou escolha uma empresa existente).");
        Object.assign(dados, { "Matriz Risco": window.BI.Calc.MATRIZ_PADRAO || "Matriz 5x5" }, extrasCliente || {});
      }
      // V 1.63 (Alexandre): os dados cadastrais (CNPJ etc.) vão para a UNIDADE, não para o cliente.
      if (n === "Unidade") Object.assign(dados, extrasUnidade || {});
      const id = window.BI.DB.idCadastroMestre[col](dados);
      if (n === "Cliente") dados.EmpresaId = id;
      await window.BI.DB.salvar(col, id, dados, true);
      criados.push(`${n === "Posto Trabalho" ? "Posto" : n}: ${v[n]}`);
    }
    if (criados.length && window.BI.recarregar) await window.BI.recarregar();
    return criados;
  };
  // V 1.41: ao criar empresa (cadastro OU ao subir AET/AEP) abre o Cadastro Empresa
  // já preenchido para o usuário completar os dados e escolher os serviços. As
  // importações chamam isto quando a empresa do arquivo ainda não existe e então
  // pedem para repetir a importação depois do cadastro salvo.
  window.BI.pedirCadastroEmpresa = (nome, extras) => {
    const ident = window.BI.DB.estado.identidade;
    if (ident && !["Administrador", "Consultor"].includes(ident.papel)) {
      window.alert("A empresa “" + (nome || "") + "” não está cadastrada. Peça à equipe ElevaLife para cadastrá-la antes de importar.");
      return false;
    }
    ativarAba("cadastro");
    try { selecionarSubAbaCadastro("mestre", "cliente"); } catch (e) { /* ainda montando */ }
    const est = estadoCadastro.cliente;
    est.editandoId = null; est.formAberto = true;
    est.valoresForm = Object.assign({ Cliente: nome || "" }, extras || {});
    if (window.BI.Tempo) window.BI.Tempo.iniciar("cad:cliente", { Categoria: "Cadastro", Tipo: "cliente", Acao: "criar" });
    renderizarFormCadastro("cliente");
    const bloco = document.getElementById("bloco-cadastro-cliente");
    if (bloco && bloco.scrollIntoView) bloco.scrollIntoView({ behavior: "smooth", block: "start" });
    if (window.BI.avisar) window.BI.avisar("Cadastre a empresa “" + (nome || "") + "” e escolha os serviços. Depois, repita a importação.");
    return true;
  };
  // V 1.38: aviso rapido (toast) no canto da tela
  window.BI.avisar = (msg) => { let t = document.getElementById("sige-toast"); if (!t) { t = document.createElement("div"); t.id = "sige-toast"; t.className = "sige-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); } t.textContent = msg; t.classList.add("visivel"); clearTimeout(window.BI.avisar._t); window.BI.avisar._t = setTimeout(() => t.classList.remove("visivel"), 5000); };

  // V 2.03 (Alexandre): confirmação do "Cliente no KPI" ao FINALIZAR a análise (AEP/AET).
  // É um painel NA PRÓPRIA PÁGINA (não uma janela do navegador), aberto no Salvar. Vem
  // sugerido com o nome do cliente do cadastro; o ergonomista confirma, edita (quando o nome
  // no KPI é diferente) ou deixa em branco para não abastecer. Resolve com o texto confirmado,
  // ou false se o usuário cancelar (volta a editar).
  window.BI.confirmarKpiCliente = function (opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      const ov = document.createElement("div"); ov.className = "kpi-conf-overlay";
      const card = document.createElement("div"); card.className = "kpi-conf-card";
      const tit = document.createElement("div"); tit.className = "kpi-conf-titulo"; tit.textContent = "Fim da " + (opts.tipo || "análise") + " — cliente do KPI";
      const txt = document.createElement("p"); txt.className = "kpi-conf-texto"; txt.textContent = "Confirme qual cliente do KPI operacional esta " + (opts.tipo || "análise") + " vai abastecer. Já veio sugerido pelo cadastro — edite se o nome no KPI for diferente. Se esta análise não entra no KPI recorrente (ex.: time de pontuais), use “Não vincular a nenhum KPI”.";
      const lab = document.createElement("label"); lab.className = "kpi-conf-label"; lab.textContent = "Cliente no KPI";
      const inp = document.createElement("input"); inp.type = "text"; inp.className = "kpi-conf-input"; inp.value = opts.sugestao || ""; inp.setAttribute("list", "kpi-conf-datalist");
      // sugestões: nomes já usados nas linhas do KPI (quando o coordenador; para os demais, os clientes do cadastro)
      const dl = document.createElement("datalist"); dl.id = "kpi-conf-datalist";
      const nomes = new Set();
      (window.BI.dados.cliente || []).forEach((c) => { if (c.Cliente) nomes.add(c.Cliente); });
      (window.BI.dados.kpiOperacional || []).forEach((d) => (d.Linhas || []).forEach((l) => { if (l.Cliente) nomes.add(l.Cliente); }));
      Array.from(nomes).sort().forEach((n) => { const o = document.createElement("option"); o.value = n; dl.appendChild(o); });
      lab.appendChild(inp); lab.appendChild(dl);
      const linha = document.createElement("div"); linha.className = "kpi-conf-acoes";
      const bOk = document.createElement("button"); bOk.type = "button"; bOk.className = "btn-cad-principal"; bOk.textContent = "Confirmar e salvar";
      const bCancel = document.createElement("button"); bCancel.type = "button"; bCancel.className = "btn-cad-secundario"; bCancel.textContent = "Voltar a editar";
      // V 2.11 (Alexandre): salvar SEM abastecer nenhum KPI — o time de pontuais não alimenta
      // o KPI recorrente. Resolve com "" (string vazia), que os chamadores salvam como "sem KPI".
      const bNenhum = document.createElement("button"); bNenhum.type = "button"; bNenhum.className = "btn-cad-secundario"; bNenhum.textContent = "Não vincular a nenhum KPI";
      linha.appendChild(bCancel); linha.appendChild(bNenhum); linha.appendChild(bOk);
      card.appendChild(tit); card.appendChild(txt); card.appendChild(lab); card.appendChild(linha);
      ov.appendChild(card); document.body.appendChild(ov);
      const fechar = (v) => { try { document.body.removeChild(ov); } catch (e) { /* */ } document.removeEventListener("keydown", onKey); resolve(v); };
      const onKey = (ev) => { if (ev.key === "Escape") { ev.preventDefault(); fechar(false); } else if (ev.key === "Enter" && document.activeElement === inp) { ev.preventDefault(); fechar(inp.value.trim()); } };
      bOk.addEventListener("click", () => fechar(inp.value.trim()));
      bNenhum.addEventListener("click", () => fechar(""));
      bCancel.addEventListener("click", () => fechar(false));
      ov.addEventListener("click", (ev) => { if (ev.target === ov) fechar(false); });
      document.addEventListener("keydown", onKey);
      setTimeout(() => { inp.focus(); inp.select(); }, 30);
    });
  };
  window.BI.abrirAba = (aba, sub) => { ativarAba(aba); if (GRUPO_DA_ABA[aba]) selecionarSubAbaCadastro(GRUPO_DA_ABA[aba], sub || chavesDoGrupo(GRUPO_DA_ABA[aba], true)[0]); };
  // V 1.46: o Chart.js pode chegar pelo CDN (fallback) depois da inicialização;
  // quando isso acontece, o index.html chama isto para redesenhar os gráficos.
  window.BI.reRenderizar = () => { try { if (typeof configurarChartDefaults === "function") configurarChartDefaults(); renderizarTudo(); } catch (e) { console.error(e); } };

  // ------------------------------------------------------------------
  // V 1.33 - Plano de Acao no formato do antigo plano do Psicossocial: filtros (Unidade, Setor / GHE,
  // Origem, Status, Buscar), resumo por status e a lista de TODAS as acoes (AEP, AET e Psicossocial),
  // com prazo, responsavel e e-mail editaveis na propria linha. O e-mail so e liberado depois da
  // previsao de conclusao (prazo); ao informar o e-mail, o responsavel recebe o aviso automaticamente;
  // sem e-mail, o responsavel nao recebe mais nada. Concluir (com evidencia e, na AEP/AET, reavaliacao
  // do risco) abre o formulario da acao.
  // ------------------------------------------------------------------
  // V 2.90 (Alexandre): "ord" = ordenação da lista do Plano de Ação. Padrão: por NÚMERO da ação,
  // crescente (menor→maior). Opções: num_asc, num_desc e "grupo" (agrupado por cliente/setor, o
  // comportamento antigo). A lista SEMPRE sai ordenada por número, a não ser que troquem para grupo.
  const estadoPlanoLista = { cl: "", u: "", g: "", o: "", st: "", q: "", ord: "num_asc", _limite: 0 };
  // V 2.43 (Alexandre): ação ÓRFÃ = tem vínculo com um fator de risco que não existe mais (o fator/
  // a avaliação foi excluído). Some das listas/indicadores do Plano de Ação. Ações sem "Fator Risco Id"
  // (ex.: psicossocial) nunca são consideradas órfãs.
  // V 2.73 (Alexandre - desempenho): acaoOrfaCad era O(n²) — varria TODO o fatorRisco para CADA
  // ação (no filtro do Plano de Ação e na contagem de notificações, a cada render). Com muitos
  // dados isso travava o navegador. Agora usa um Set de ids, reconstruído só quando a coleção
  // fatorRisco muda (a referência do array troca ao recarregar). O(n²) → O(n).
  let _idsFatorCache = null, _idsFatorRef = null;
  function idsFatorRisco() {
    const arr = (window.BI.dados && window.BI.dados.fatorRisco) || [];
    if (_idsFatorRef !== arr) { _idsFatorRef = arr; _idsFatorCache = new Set(arr.map((f) => f._id || f.id)); }
    return _idsFatorCache;
  }
  function acaoOrfaCad(a) {
    if (!a || a.Origem === "Riscos Psicossociais") return false;
    const fid = a["Fator Risco Id"]; if (!fid) return false;
    return !idsFatorRisco().has(fid);
  }
  function filtroListaPlano(lista) {
    const f = estadoPlanoLista; const hoje = hojeMeiaNoite();
    return (lista || []).filter((a) => !acaoOrfaCad(a) && (!f.cl || a.Cliente === f.cl) && (!f.u || a.Unidade === f.u) && (!f.g || a.Setor === f.g) && (!f.st || window.BI.Calc.statusDaLinhaAcao(a, hoje) === f.st)
      && (!f.q || [a["Nr Acao"], a["Acao Recomendada"], a["Fator Risco Nome"], a["Responsavel Acao"], a["E-mail Responsavel"], a["Posto Trabalho"], a.Setor].join(" ").toLowerCase().includes(f.q.toLowerCase())));
  }
  const EMAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  function renderPlanoLista(forcar) {
    const bloco = document.getElementById("bloco-cadastro-planoAcao");
    if (!bloco) return;
    const Calc = window.BI.Calc;
    const T = (t) => (window.BI.Rotulos && window.BI.Rotulos.texto ? window.BI.Rotulos.texto(t) : t);
    bloco.classList.add("plano-v2");
    let raiz = document.getElementById("plano-lista");
    if (!raiz) {
      raiz = document.createElement("div"); raiz.id = "plano-lista"; raiz.className = "plano-lista";
      const fc = document.getElementById("form-container-planoAcao");
      if (fc && fc.nextSibling) bloco.insertBefore(raiz, fc.nextSibling); else bloco.appendChild(raiz);
    }
    const foco = document.activeElement && raiz.contains(document.activeElement) ? document.activeElement : null;
    if (!forcar && foco && foco.dataset && foco.dataset.pl) return; // nao redesenha no meio da digitacao
    carimbarOrigens();
    const hoje = hojeMeiaNoite();
    const cfg = CADASTROS_CONFIG.planoAcao;
    // V 1.35: filtro geral, depois o filtro de origem do topo da aba (o mesmo dos graficos)
    const todas = porOrigemAba(Calc.filtrar(window.BI.dados.planoAcao || [], window.BI.filtros, cfg.camposData || []), "registro");
    const f = estadoPlanoLista;
    const stDe = (a) => Calc.statusDaLinhaAcao(a, hoje);
    // V 1.75 (Alexandre): filtro por Cliente no Plano de Ação (igual ao filtro geral). Unidade e
    // Setor passam a respeitar o cliente escolhido.
    const clientes = Array.from(new Set(todas.map((a) => a.Cliente).filter(Boolean))).sort((a, b) => a.localeCompare(b, "pt-BR"));
    const baseCl = todas.filter((a) => !f.cl || a.Cliente === f.cl);
    const unidades = Array.from(new Set(baseCl.map((a) => a.Unidade).filter(Boolean))).sort((a, b) => a.localeCompare(b, "pt-BR"));
    const setores = Array.from(new Set(baseCl.filter((a) => !f.u || a.Unidade === f.u).map((a) => a.Setor).filter(Boolean))).sort((a, b) => a.localeCompare(b, "pt-BR"));
    // V 2.90 (Alexandre): número da ação como chave de ordenação. Ações sem número vão para o fim.
    const nrDe = (a) => { const n = parseInt(a["Nr Acao"], 10); return Number.isNaN(n) ? null : n; };
    const cmpAgrupado = (a, b) => (a.Cliente || "").localeCompare(b.Cliente || "", "pt-BR") || (a.Unidade || "").localeCompare(b.Unidade || "", "pt-BR") || (a.Setor || "").localeCompare(b.Setor || "", "pt-BR") || (a["Posto Trabalho"] || "").localeCompare(b["Posto Trabalho"] || "", "pt-BR") || String(a["Dt Programada"] || "9").localeCompare(String(b["Dt Programada"] || "9"));
    const cmpNumero = (a, b, asc) => {
      const na = nrDe(a), nb = nrDe(b);
      if (na == null && nb == null) return cmpAgrupado(a, b); // sem número: cai na ordem agrupada
      if (na == null) return 1;  // sem número sempre por último
      if (nb == null) return -1;
      return asc ? na - nb : nb - na;
    };
    const ordenar = (a, b) => f.ord === "grupo" ? cmpAgrupado(a, b) : cmpNumero(a, b, f.ord !== "num_desc");
    const vis = todas.filter((a) => (!f.cl || a.Cliente === f.cl) && (!f.u || a.Unidade === f.u) && (!f.g || a.Setor === f.g) && (!f.st || stDe(a) === f.st)
      && (!f.q || [a["Nr Acao"], a["Acao Recomendada"], a["Fator Risco Nome"], a["Responsavel Acao"], a["E-mail Responsavel"], a["Posto Trabalho"], a.Setor].join(" ").toLowerCase().includes(f.q.toLowerCase())))
      .sort(ordenar);
    const somenteLeitura = ehUsuarioCliente() || !!window.BI.DB.estado.somenteLeitura;
    const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    raiz.innerHTML = "";

    // filtros
    const barra = h("div", "plano-filtros");
    const sel = (rot, chave, opcoes, todosTxt) => {
      const l = h("label", "plano-filtro"); l.appendChild(h("span", null, rot));
      const s = document.createElement("select"); s.dataset.plf = chave;
      const o0 = document.createElement("option"); o0.value = ""; o0.textContent = todosTxt; s.appendChild(o0);
      opcoes.forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; s.appendChild(o); });
      s.value = f[chave]; s.addEventListener("change", () => { f[chave] = s.value; if (chave === "cl") { f.u = ""; f.g = ""; } if (chave === "u") f.g = ""; f._limite = 0; renderPlanoLista(true); });
      l.appendChild(s); barra.appendChild(l);
    };
    if (clientes.length > 1) sel("Cliente", "cl", clientes.map((c) => [c, c]), "Todos");
    sel("Unidade", "u", unidades.map((u) => [u, u]), "Todas");
    sel("Setor / GHE", "g", setores.map((x) => [x, x]), "Todos");
    sel("Status", "st", Calc.STATUS_ACAO_ORDEM.map((x) => [x, T(x)]), "Todos");
    // V 2.90 (Alexandre): ordenar por NÚMERO da ação (crescente/decrescente) ou agrupado. Sem opção
    // "Todos": a ordenação é sempre uma das três (padrão = número crescente).
    {
      const l = h("label", "plano-filtro"); l.appendChild(h("span", null, "Ordenar"));
      const s = document.createElement("select"); s.dataset.plf = "ord";
      [["num_asc", "Nº ↑ (menor → maior)"], ["num_desc", "Nº ↓ (maior → menor)"], ["grupo", "Agrupado (cliente · setor)"]].forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; s.appendChild(o); });
      s.value = f.ord || "num_asc";
      s.addEventListener("change", () => { f.ord = s.value; renderPlanoLista(true); });
      l.appendChild(s); barra.appendChild(l);
    }
    const lb = h("label", "plano-filtro plano-filtro--busca"); lb.appendChild(h("span", null, "Buscar"));
    const busca = document.createElement("input"); busca.type = "search"; busca.placeholder = "nº, ação, fator ou responsável"; busca.value = f.q; busca.dataset.plf = "q";
    let tm = null; busca.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => { f.q = busca.value; f._limite = 0; const p = busca.selectionStart; renderPlanoLista(true); const n = raiz.querySelector('input[data-plf="q"]'); if (n) { n.focus(); n.setSelectionRange(p, p); } }, 300); });
    lb.appendChild(busca); barra.appendChild(lb);
    raiz.appendChild(barra);

    // V 2.82 (Alexandre): lançar AÇÃO MANUAL (ex.: ações antigas já concluídas). Abre o formulário
    // completo do Plano de Ação SEM exigir vínculo com fator — o ergonomista preenche todos os campos
    // (posto, ação, responsável, prazo, conclusão e evidência, inclusive evidência digitada).
    if (!somenteLeitura) {
      const bNova = h("button", "btn-novo-registro", "+ Nova ação (manual)"); bNova.type = "button";
      bNova.title = "Lançar uma ação manualmente — útil para registrar ações antigas já concluídas. Preencha todos os campos; não precisa estar ligada a um fator.";
      bNova.style.cssText = "margin:4px 0 10px";
      bNova.addEventListener("click", () => {
        abrirFormNovo("planoAcao");
        try { const fc = document.getElementById("form-container-planoAcao"); if (fc && fc.scrollIntoView) fc.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
      });
      raiz.appendChild(bNova);
    }

    // resumo por status
    // V 2.99.19 (Alexandre): DESEMPENHO. Antes contava `vis.filter(stDe === st)` para CADA status
    // (7 status) — ou seja, 7×N chamadas de statusDaLinhaAcao (com N na casa dos milhares, após incluir
    // as canceladas). Agora conta em UMA passada: calcula o status de cada ação uma vez e tabula.
    const _contaStatus = {};
    for (let i = 0; i < vis.length; i++) { const s = stDe(vis[i]); _contaStatus[s] = (_contaStatus[s] || 0) + 1; }
    const resumo = h("div", "plano-resumo");
    Calc.STATUS_ACAO_ORDEM.forEach((st) => {
      const n = _contaStatus[st] || 0; const hx = Calc.corStatusAcaoHex(st);
      const k = h("button", "plano-kpi" + (f.st === st ? " ativo" : "")); k.type = "button";
      k.style.setProperty("--cor", hx ? "#" + hx : "var(--linha)");
      k.appendChild(h("span", "plano-kpi-rot", T(st))); k.appendChild(h("strong", null, String(n)));
      k.addEventListener("click", () => { f.st = f.st === st ? "" : st; f._limite = 0; renderPlanoLista(true); });
      resumo.appendChild(k);
    });
    raiz.appendChild(resumo);
    raiz.appendChild(h("p", "plano-nota", "Defina o prazo (previsão de conclusão), o responsável e o e-mail de cada ação. O e-mail só é liberado depois do prazo e, ao ser informado, o responsável recebe o aviso automaticamente, além dos lembretes do prazo; apagando o e-mail, o responsável deixa de receber. Ação com prazo vencido e não concluída aparece como Atrasada. Para concluir, use “Concluir”: anexe a evidência (se o ergonomista concluir sem evidência, a ação fica “Aguardando aprovação” de um Administrador) e, nas ações da AEP e da AET marcadas para reduzir o risco, anexe a nova foto do fator e faça a reavaliação do risco (a análise é atualizada automaticamente)."));

    if (!vis.length) { raiz.appendChild(h("div", "plano-vazio", todas.length ? "Nenhuma ação neste filtro." : "Nenhuma ação no plano. As ações nascem no Inventário de Riscos da AEP, na Análise de risco do Psicossocial e na AET — ou use “+ Nova ação (manual)” acima para lançar uma ação (ex.: antiga, já concluída).")); return; }
    raiz.appendChild(h("div", "plano-contagem", `${vis.length} ação(ões)` + (vis.length !== todas.length ? ` de ${todas.length}` : "")));
    const wrap = h("div", "tabela-scroll");
    const tb = document.createElement("table"); tb.className = "tabela-dados plano-tabela";
    const thead = document.createElement("thead"); const trh = document.createElement("tr");
    ["Origem", "Unidade / setor · posto", "Ação", "Prazo", "Responsável", "E-mail", "Status"].forEach((c) => trh.appendChild(h("th", null, c)));
    thead.appendChild(trh); tb.appendChild(thead);
    const tbody = document.createElement("tbody");
    // V 2.99 (Alexandre): desempenho — a lista tinha milhares de ações e desenhava TODAS de uma vez
    // (com campos de edição), o que travava a aba a cada abertura/edição. Agora desenha um lote e
    // oferece "Mostrar mais"/"Mostrar todas". Os contadores/resumos continuam sobre o total filtrado.
    // V 2.99.18 (Alexandre): lote inicial menor (era 150). Cada linha tem vários campos de INPUT — 150
    // linhas = centenas de inputs no DOM, o que deixa a aba pesada em máquina mais fraca (o Chrome
    // aponta "Optimize DOM size"). 60 por vez, com "Mostrar mais (+60)" e "Mostrar todas" logo abaixo.
    const LOTE_PLANO = 60;
    const _lim = (f._limite && f._limite > 0) ? f._limite : LOTE_PLANO;
    vis.slice(0, _lim).forEach((a) => {
      const tr = document.createElement("tr"); tr.dataset.id = a._id;
      const st = stDe(a); const concluida = st === "Concluida" || st === "Concluida com atraso";
      // V 2.92 (Alexandre): ação cancelada e ação incluída manualmente (pode ser excluída aqui).
      const cancelada = st === "Cancelada";
      const ehManual = !a["Fator Risco Id"] && !/psicoss|aet/i.test(String(a.Origem || ""));
      const td1 = h("td"); td1.appendChild(h("span", "plano-origem plano-origem--" + Calc.origemDe(a).toLowerCase(), Calc.origemDe(a))); tr.appendChild(td1);
      const td2 = h("td", "plano-onde");
      td2.appendChild(h("strong", "plano-onde-setor", a.Setor || "-"));
      if (a["Posto Trabalho"]) td2.appendChild(h("div", "plano-onde-posto", a["Posto Trabalho"] + (a.Cargo ? " (" + a.Cargo + ")" : "")));
      td2.appendChild(h("div", "plano-onde-un", [a.Cliente, a.Unidade].filter(Boolean).join(" · ")));
      if (a["Risco Global"]) { const mzA = a.Matriz || (Calc.matrizDoCliente ? Calc.matrizDoCliente(window.BI.dados.cliente, a.Cliente) : null); const hx = Calc.corRiscoHex(a["Risco Global"], mzA); const p = h("span", "plano-pilula", Calc.rotuloNivel(a["Risco Global"])); if (hx) { p.style.background = "#" + hx; p.style.color = "#" + Calc.textoSobreHex(hx); } td2.appendChild(p); }
      tr.appendChild(td2);
      const td3 = h("td", "plano-acao");
      const meta = [a["Nr Acao"] != null && a["Nr Acao"] !== "" ? (Calc.origemDe(a) === "Psicossocial" ? String(a["Nr Acao"]) : "A-" + String(a["Nr Acao"]).padStart(2, "0")) : "", a["Fator Risco Nome"] || "", a["Tipo Acao"] && window.BI.Acoes ? window.BI.Acoes.rotuloTipo(a["Tipo Acao"]) : "", a["Revisao Laudo"] != null && a["Revisao Laudo"] !== "" ? "Rev. " + a["Revisao Laudo"] : "A emitir"].filter(Boolean).join(" · ");
      td3.appendChild(h("div", "plano-acao-meta", meta));
      td3.appendChild(h("div", "plano-acao-txt", a["Acao Recomendada"] || "-"));
      if (window.BI.Acoes && window.BI.Acoes.reduzRisco(a) && a["Risco Apos Acao"]) td3.appendChild(h("div", "plano-acao-efeito", a["Risco Apos Acao"] === "Eliminado" ? "Vai eliminar o risco" : "Vai reduzir o risco para " + Calc.rotuloNivel(a["Risco Apos Acao"])));
      tr.appendChild(td3);
      const bloqueado = somenteLeitura || concluida;
      const inp = (tipo, campo, valor, ph) => { const i = document.createElement("input"); i.type = tipo; i.value = valor || ""; if (ph) i.placeholder = ph; i.dataset.pl = campo; i.disabled = bloqueado; return i; };
      const tdP = h("td"); const iP = inp("date", "Dt Programada", a["Dt Programada"]); iP.setAttribute("aria-label", "Prazo (previsão de conclusão)"); tdP.appendChild(iP); tr.appendChild(tdP);
      const tdR = h("td"); const iR = inp("text", "Responsavel Acao", a["Responsavel Acao"], "Nome"); iR.setAttribute("aria-label", "Responsável"); tdR.appendChild(iR);
      // V 1.37: botao para excluir o responsavel e o prazo da acao (volta a "Nao iniciada", sem e-mail)
      if (!bloqueado && (a["Responsavel Acao"] || a["Dt Programada"] || a["E-mail Responsavel"])) {
        const bl = h("button", "plano-limpar-resp", "✕ Excluir responsável e prazo"); bl.type = "button";
        bl.title = "Apaga o prazo, o responsável e o e-mail desta ação";
        bl.addEventListener("click", () => {
          if (!window.confirm("Excluir o responsável, o e-mail e o prazo desta ação? Ela volta para “Não iniciada” e o responsável deixa de receber os avisos.")) return;
          salvarCampoPlano(a, "_limparResp", true);
        });
        tdR.appendChild(bl);
      }
      tr.appendChild(tdR);
      const tdE = h("td"); const iE = inp("email", "E-mail Responsavel", a["E-mail Responsavel"], a["Dt Programada"] ? "email@empresa.com.br" : "informe o prazo antes");
      iE.setAttribute("aria-label", "E-mail do responsável");
      if (!a["Dt Programada"]) { iE.disabled = true; iE.title = "Informe a previsão de conclusão (prazo) para liberar o e-mail"; }
      tdE.appendChild(iE);
      const n = a._notifAtrib || a._notifPsico;
      const info = h("div", "plano-email-info");
      if (concluida) info.textContent = "";
      else if (n && n.em && a["E-mail Responsavel"]) {
        info.appendChild(document.createTextNode("✉ enviado em " + window.BI.Datas.isoParaBR(String(n.em).slice(0, 10)) + " · "));
        const re = h("a", null, "reenviar"); re.href = "#"; if (!somenteLeitura) re.addEventListener("click", (ev) => { ev.preventDefault(); salvarCampoPlano(a, "_reenviarAcao", Date.now()); }); info.appendChild(re);
      } else info.textContent = a["Dt Programada"] ? (a["E-mail Responsavel"] ? "e-mail cadastrado" : "o aviso sai ao informar o e-mail") : "liberado após o prazo";
      tdE.appendChild(info); tr.appendChild(tdE);
      const tdS = h("td", "plano-status");
      const hx = Calc.corStatusAcaoHex(st); const pS = h("span", "plano-pilula", T(st)); if (hx) { pS.style.background = "#" + hx; pS.style.color = "#" + Calc.textoSobreHex(hx); } tdS.appendChild(pS);
      if (concluida && a["Dt Conclusao"]) tdS.appendChild(h("div", "plano-status-data", "em " + window.BI.Datas.isoParaBR(a["Dt Conclusao"])));
      // V 1.78 (Alexandre): acao concluida pelo ergonomista sem evidencia -> aguarda aprovacao do ADM.
      if (a["Aprovacao Pendente"] === "Sim") {
        const pA = h("span", "plano-pilula plano-pilula--pendente", "Aguardando aprovação"); pA.style.background = "#c77700"; pA.style.color = "#fff"; pA.title = "Concluída sem evidência" + (a["Aprovacao Solicitada Por"] ? " por " + a["Aprovacao Solicitada Por"] : "") + " — precisa da aprovação de um Administrador.";
        tdS.appendChild(pA);
        if (ehAdministradorAtual() && !somenteLeitura) {
          const bA = h("button", "btn-cad-primario plano-btn", "Aprovar"); bA.type = "button";
          bA.title = "Aprovar a conclusão desta ação (concluída sem evidência).";
          bA.addEventListener("click", () => { if (window.confirm("Aprovar a conclusão desta ação, mesmo sem evidência anexada?")) aprovarConclusaoAcao(a); });
          tdS.appendChild(bA);
        }
      }
      const bt = h("button", "btn-cad-secundario plano-btn", (concluida || cancelada || somenteLeitura) ? "Ver" : "Concluir"); bt.type = "button";
      bt.addEventListener("click", () => { abrirFormEditar("planoAcao", a._id); const fc = document.getElementById("form-container-planoAcao"); if (fc && fc.scrollIntoView) fc.scrollIntoView({ behavior: "smooth", block: "start" }); });
      if (!ehUsuarioCliente()) tdS.appendChild(bt);
      // V 2.92 (Alexandre): cancelamento da ação (com justificativa escrita) e reativação.
      if (cancelada) {
        if (a["Justificativa Cancelamento"]) { const jc = h("div", "plano-status-data"); jc.textContent = "✖ " + a["Justificativa Cancelamento"]; jc.title = "Cancelada" + (a["Cancelada Por"] ? " por " + a["Cancelada Por"] : "") + (a["Cancelada Em"] ? " em " + window.BI.Datas.isoParaBR(String(a["Cancelada Em"]).slice(0, 10)) : "") + ": " + a["Justificativa Cancelamento"]; tdS.appendChild(jc); }
        if (!somenteLeitura) { const bReat = h("button", "btn-cad-secundario plano-btn", "Reativar"); bReat.type = "button"; bReat.title = "Reativar a ação (volta para Não iniciada / Em andamento)."; bReat.addEventListener("click", () => reativarAcao(a)); tdS.appendChild(bReat); }
      } else if (!concluida && !somenteLeitura) {
        const bCanc = h("button", "btn-cad-secundario plano-btn", "Cancelar"); bCanc.type = "button";
        bCanc.title = "Cancelar esta ação (exige justificativa por escrito). Entra como “Cancelada” nos gráficos.";
        bCanc.addEventListener("click", () => cancelarAcao(a));
        tdS.appendChild(bCanc);
      }
      // V 2.92 (Alexandre): excluir ação APENAS quando foi incluída manualmente (não vem de avaliação).
      if (ehManual && !somenteLeitura) {
        // V 2.99.4 (Alexandre): editar a ação manual pelo formulário completo (texto, posto, tipo,
        // responsável, prazo, etc.). Ações de AEP/AET/Psicossocial seguem sendo editadas na análise.
        const bEd = h("button", "btn-cad-secundario plano-btn", "Editar"); bEd.type = "button";
        bEd.title = "Editar esta ação manual (formulário completo).";
        bEd.addEventListener("click", () => { abrirFormEditar("planoAcao", a._id); try { const fc = document.getElementById("form-container-planoAcao"); if (fc && fc.scrollIntoView) fc.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* */ } });
        tdS.appendChild(bEd);
        const bDel = h("button", "btn-acao-linha excluir btn-acao-excluir plano-btn", "Excluir"); bDel.type = "button";
        bDel.title = "Excluir esta ação manual do Plano de Ação. Só vale para ações incluídas manualmente.";
        bDel.addEventListener("click", () => excluirAcaoManual(a));
        tdS.appendChild(bDel);
      }
      tr.appendChild(tdS);
      [iP, iR, iE].forEach((el) => el.addEventListener("change", () => {
        let v = el.value.trim();
        if (el.dataset.pl === "E-mail Responsavel" && v && !EMAIL_OK.test(v)) { mostrarAvisoPlano("E-mail inválido."); el.value = a["E-mail Responsavel"] || ""; return; }
        salvarCampoPlano(a, el.dataset.pl, v);
      }));
      tbody.appendChild(tr);
    });
    tb.appendChild(tbody); wrap.appendChild(tb); raiz.appendChild(wrap);
    if (vis.length > _lim) {
      const mais = h("div", "plano-mostrar-mais"); mais.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:center;margin:12px 0";
      mais.appendChild(h("span", "plano-nota", `Mostrando ${_lim} de ${vis.length}. Use os filtros e a busca para encontrar mais rápido.`));
      const bMais = h("button", "btn-cad-secundario", `Mostrar mais (+${LOTE_PLANO})`); bMais.type = "button";
      bMais.addEventListener("click", () => { f._limite = _lim + LOTE_PLANO; renderPlanoLista(true); });
      mais.appendChild(bMais);
      const bTodas = h("button", "btn-cad-secundario", "Mostrar todas"); bTodas.type = "button";
      bTodas.addEventListener("click", () => { f._limite = vis.length; renderPlanoLista(true); });
      mais.appendChild(bTodas);
      raiz.appendChild(mais);
    }
  }
  function mostrarAvisoPlano(msg) {
    const raiz = document.getElementById("plano-lista"); if (!raiz) return;
    let el = raiz.querySelector(".plano-aviso");
    if (!el) { el = document.createElement("div"); el.className = "plano-aviso"; el.setAttribute("role", "status"); raiz.insertBefore(el, raiz.firstChild); }
    el.textContent = msg; clearTimeout(mostrarAvisoPlano._t); mostrarAvisoPlano._t = setTimeout(() => { if (el.parentNode) el.remove(); }, 6000);
  }
  // V 1.78 (Alexandre): o Administrador aprova a conclusao de uma acao concluida sem
  // evidencia pelo ergonomista (tira o "Aguardando aprovacao" e registra quem/quando).
  async function aprovarConclusaoAcao(a) {
    if (!ehAdministradorAtual()) return;
    const dados = semInternos(a);
    dados["Aprovacao Pendente"] = null;
    dados["Aprovado Por"] = (window.BI.DB.estado.identidade && window.BI.DB.estado.identidade.email) || null;
    dados["Aprovado Em"] = new Date().toISOString();
    let msg;
    try { await window.BI.DB.salvar("planoAcao", a._id, dados); msg = "Conclusão aprovada."; }
    catch (e) { msg = "Não foi possível aprovar: " + (e && e.message ? e.message : String(e)); }
    agendarRerender(); renderPlanoLista(true); mostrarAvisoPlano(msg);
  }
  // V 2.92 (Alexandre): cancelar uma ação — exige justificativa por escrito (mín. 10 caracteres).
  async function cancelarAcao(a) {
    if (ehUsuarioCliente() || window.BI.DB.estado.somenteLeitura) return;
    const just = window.prompt("Cancelar esta ação. Descreva a justificativa do cancelamento (mínimo de 10 caracteres):", "");
    if (just == null) return;
    if (String(just).trim().length < 10) { mostrarAvisoPlano("Informe a justificativa do cancelamento (mínimo de 10 caracteres)."); return; }
    const dados = semInternos(a);
    dados["Status Execucao"] = "Cancelada";
    dados["Justificativa Cancelamento"] = String(just).trim();
    dados["Dt Conclusao"] = null;
    let msg;
    try { await window.BI.DB.salvar("planoAcao", a._id, dados); msg = "Ação cancelada."; }
    catch (e) { msg = "Não foi possível cancelar: " + (e && e.message ? e.message : String(e)); }
    agendarRerender(); renderPlanoLista(true); mostrarAvisoPlano(msg);
  }
  // V 2.92: reativar uma ação cancelada — volta para Não iniciada (ou Em andamento, se tiver prazo).
  async function reativarAcao(a) {
    if (ehUsuarioCliente() || window.BI.DB.estado.somenteLeitura) return;
    if (!window.confirm("Reativar esta ação cancelada?")) return;
    const dados = semInternos(a);
    dados["Status Execucao"] = a["Dt Programada"] ? "Em andamento" : "Nao iniciada";
    dados["Justificativa Cancelamento"] = null; dados["Cancelada Em"] = null; dados["Cancelada Por"] = null;
    let msg;
    try { await window.BI.DB.salvar("planoAcao", a._id, dados); msg = "Ação reativada."; }
    catch (e) { msg = "Não foi possível reativar: " + (e && e.message ? e.message : String(e)); }
    agendarRerender(); renderPlanoLista(true); mostrarAvisoPlano(msg);
  }
  // V 2.92: excluir uma ação INCLUÍDA MANUALMENTE (o backend recusa ações vindas de avaliação).
  async function excluirAcaoManual(a) {
    if (ehUsuarioCliente() || window.BI.DB.estado.somenteLeitura) return;
    const ehManual = !a["Fator Risco Id"] && !/psicoss|aet/i.test(String(a.Origem || ""));
    if (!ehManual) { mostrarAvisoPlano("Só é possível excluir ações incluídas manualmente."); return; }
    const nr = a["Nr Acao"] != null && a["Nr Acao"] !== "" ? "A-" + String(a["Nr Acao"]).padStart(2, "0") + " " : "";
    if (!window.confirm("Excluir definitivamente a ação manual " + nr + "“" + String(a["Acao Recomendada"] || "").slice(0, 80) + "”? Esta ação não pode ser desfeita.")) return;
    let msg;
    try { await window.BI.DB.excluir("planoAcao", a._id); msg = "Ação excluída."; }
    catch (e) { msg = "Não foi possível excluir: " + (e && e.message ? e.message : String(e)); }
    agendarRerender(); renderPlanoLista(true); mostrarAvisoPlano(msg);
  }
  async function salvarCampoPlano(a, campo, valor) {
    const dados = semInternos(a);
    if (campo === "_reenviarAcao") dados._reenviarAcao = valor;
    else if (campo === "_limparResp") { dados["Responsavel Acao"] = null; dados["E-mail Responsavel"] = null; dados["Dt Programada"] = null; if (!dados["Dt Conclusao"] && dados["Status Execucao"] !== "Concluida") dados["Status Execucao"] = "Nao iniciada"; }
    else dados[campo] = valor || null;
    // Sem prazo, o e-mail sai (nao ha aviso sem previsao de conclusao).
    if (campo === "Dt Programada" && !valor) dados["E-mail Responsavel"] = null;
    // Status automatico: com prazo, Em andamento; sem prazo (e nao concluida), Nao iniciada.
    if (campo === "Dt Programada" && !dados["Dt Conclusao"] && dados["Status Execucao"] !== "Concluida") dados["Status Execucao"] = valor ? "Em andamento" : "Nao iniciada";
    let msg;
    try {
      await window.BI.DB.salvar("planoAcao", a._id, dados);
      const email = dados["E-mail Responsavel"];
      msg = campo === "_limparResp" ? "Responsável, e-mail e prazo excluídos. A ação voltou para “Não iniciada”." : campo === "_reenviarAcao" ? `E-mail reenviado para ${email}.` : campo === "E-mail Responsavel" && email ? `Salvo · e-mail enviado para ${email}.` : campo === "E-mail Responsavel" ? "Salvo · o responsável deixa de receber e-mails desta ação." : campo === "Dt Programada" && !valor && a["E-mail Responsavel"] ? "Salvo · sem prazo, o e-mail foi retirado." : "Salvo.";
    } catch (e) { msg = "Não foi possível salvar: " + (e && e.message ? e.message : String(e)); }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    agendarRerender();
    renderPlanoLista(true);
    mostrarAvisoPlano(msg);
  }

  // V 2.99.21 (Alexandre): re-render das ABAS ABERTAS (sem o dashboard pesado do renderizarTudoInterno).
  // Usado pelo sinal "leve" ao fim da carga das ADIÁVEIS no boot: as coleções adiáveis (Coordenação/KPI,
  // Contratos, Documentos, Cases) não alimentam o dashboard, então basta atualizar a aba aberta — se for
  // uma delas — sem pagar o custo de redesenhar o dashboard inteiro. Também é chamado dentro do
  // renderizarTudo completo (abaixo), para não duplicar essa lista.
  function renderizarAbasAbertas() {
    // V 1.42: a Coordenação (e a aba de Absenteísmo) também respondem ao filtro -
    // se estiverem abertas, re-renderiza; ao limpar o filtro as páginas voltam.
    const secCoord = document.getElementById("aba-coordenacao");
    if (secCoord && !secCoord.hidden && window.BI.Coordenacao) { try { window.BI.Coordenacao.render(); } catch (e) { console.error(e); } }
    // V 2.01: a aba Ergonomista (agenda diária) também re-renderiza ao vivo.
    const secErgo = document.getElementById("aba-ergonomista");
    if (secErgo && !secErgo.hidden && window.BI.AgendaErgo) { try { window.BI.AgendaErgo.render(); } catch (e) { console.error(e); } }
    // V 2.05: aba Contratos & Budget — atualiza visibilidade (allowlist) e re-renderiza se aberta.
    try { if (window.BI.atualizarAbaContratos) window.BI.atualizarAbaContratos(); } catch (e) { /* */ }
    // V 2.86: botão "Demonstrativo" (só Administrador) — ajusta visibilidade após o login.
    try { if (window.BI.atualizarBotaoDemo) window.BI.atualizarBotaoDemo(); } catch (e) { /* */ }
    const secCtt = document.getElementById("aba-contratos");
    if (secCtt && !secCtt.hidden && window.BI.Contratos) { try { window.BI.Contratos.render(); } catch (e) { console.error(e); } }
    // V 2.99.21: aba Documentos e aba Cases também acompanham a carga das adiáveis.
    const secDocs = document.getElementById("aba-documentos");
    if (secDocs && !secDocs.hidden && window.BI.Documentos) { try { window.BI.Documentos.render(); } catch (e) { console.error(e); } }
    const secCases = document.getElementById("aba-cases");
    if (secCases && !secCases.hidden && window.BI.Cases) { try { window.BI.Cases.render(); } catch (e) { console.error(e); } }
    // V 1.46: badge e conteúdo da aba de Notificações acompanham os dados.
    try { atualizarBadgeAbaNotificacoes(); } catch (e) { /* */ }
    const secNotif = document.getElementById("aba-notificacoes");
    if (secNotif && !secNotif.hidden) { try { renderNotificacoes(); } catch (e) { console.error(e); } }
  }

  function renderizarTudo() {
    try {
      // V 2.99.26 (Alexandre): só reconstrói o DASHBOARD pesado (renderizarTudoInterno — ~20-30 gráficos
      // + inventário + Calc sobre milhares de fatores/ações) quando a aba do Dashboard está VISÍVEL.
      // Antes ele rodava a CADA save, filtro e clique de aba, mesmo com o dashboard escondido (a
      // ergonomista num formulário/outra aba) — na máquina fraca isso bloqueava a thread por segundos
      // e dava "Página sem resposta" repetido a cada edição/clique, além de deixar o clique cair na
      // subaba errada pela lentidão. Ao abrir a aba Dashboard, ativarAba→montarDashboard→mostrarDash
      // re-renderiza com os dados atuais, então nada fica desatualizado.
      const secDash = document.getElementById("aba-dashboard");
      const dashVisivel = !!(secDash && !secDash.hidden);
      if (dashVisivel) renderizarTudoInterno();
      aplicarServicosContratados();
      sincronizarFiltroPsico(false);
      renderizarAbasAbertas();
      // V 1.81 (Alexandre): com o Dashboard aberto, o filtro atualiza também os botões de
      // serviço (um serviço pode entrar/sair conforme o cliente) e a Visão Geral (resumo).
      if (dashVisivel) {
        try { montarSeletorDashboard(); } catch (e) { console.error(e); }
        if (dashAtual === "geral") { try { renderDashGeral(); } catch (e) { console.error(e); } }
      }
    } catch (erro) {
      console.error("BI Ergonomia - erro ao renderizar:", erro);
      mostrarErro(erro && erro.message ? erro.message : String(erro));
    }
    try { if (window.BI.Apresenta && window.BI.Apresenta.ativo()) window.BI.Apresenta.reaplicar(); } catch (e) { /* */ }
  }

  // V 2.99.21 (Alexandre): render "leve" agendado — só as abas abertas, sem o dashboard pesado.
  function agendarRerenderLeve() {
    if (_rerenderLevePendente) return;
    _rerenderLevePendente = setTimeout(() => {
      _rerenderLevePendente = null;
      // Se um render completo já está agendado, ele cobre tudo — não precisa do leve.
      if (_rerenderPendente) return;
      try { renderizarAbasAbertas(); } catch (e) { console.error(e); }
    }, 50);
  }

  function renderizarTudoInterno() {
    const hoje = hojeMeiaNoite();
    const filtros = window.BI.filtros;
    const Calc = window.BI.Calc;

    // V 1.29: o risco de cada posto vem do Inventario (AEP, Psicossocial e, quando existir, AET):
    // e a maior graduacao entre os fatores do posto. O Mapa de Risco manual nao entra mais.
    carimbarOrigens();
    const riscoPostosTodos = Calc.riscoDosPostos(window.BI.dados.fatorRisco || [], window.BI.dados.avaliacaoErgonomica || []);
    window.BI.riscoPostos = riscoPostosTodos;
    // V 1.35: primeiro o filtro geral, depois o filtro de origem de cada aba (Gestao de Riscos / Plano de Acao).
    montarBarrasOrigem();
    const mapaRiscoF = porOrigemAba(Calc.filtrar(riscoPostosTodos, filtros, ["Dt Avaliacao"]), "ergo");
    // V 1.38: os graficos do Plano respondem tambem aos filtros da lista (Unidade, Setor / GHE, Status, Buscar)
    const planoAcaoF = filtroListaPlano(porOrigemAba(Calc.filtrar(window.BI.dados.planoAcao, filtros, ["Dt Programada", "Dt Conclusao"]), "registro"));
    const planoAcaoFPrevistas = filtroListaPlano(porOrigemAba(Calc.filtrar(window.BI.dados.planoAcao, filtros, ["Dt Programada"]), "registro"));
    const planoAcaoFConcluidas = filtroListaPlano(porOrigemAba(Calc.filtrar(window.BI.dados.planoAcao, filtros, ["Dt Conclusao"]).filter((a) => a["Dt Conclusao"]), "registro"));

    const chip = document.getElementById("chip-contagem-postos");
    if (chip) chip.innerHTML = `<strong>${mapaRiscoF.length}</strong> de ${riscoPostosTodos.length} postos`;

    // V 1.29: "posto critico" pelo risco ATUAL do posto (maior graduacao dos fatores), nao pelo gravado na acao.
    const riscoPorChave = {};
    riscoPostosTodos.forEach((p) => { riscoPorChave[[p.Cliente, p.Unidade, p.Setor, p["Posto Trabalho"], p.Cargo, p.Origem].join("||")] = p["Risco Global"]; });
    const comRiscoAtual = (lista) => lista.map((a) => {
      const r = riscoPorChave[[a.Cliente, a.Unidade, a.Setor, a["Posto Trabalho"] || "", a.Cargo || "", Calc.origemDe(a)].join("||")];
      return r && r !== a["Risco Global"] ? Object.assign({}, a, { "Risco Global": r }) : a;
    });
    const planoAcaoFComRisco = comRiscoAtual(planoAcaoF);
    const planoAcaoFCriticos = planoAcaoFComRisco.filter((a) => a["Risco Global"] === "Alto" || a["Risco Global"] === "Muito Alto");

    renderCoberturaPostos(estadoOrigemAba.ergo, filtros);
    // V 2.29 (Alexandre): "chart-risco-global" passou a ser RISCO POR AVALIAÇÃO (substitui o antigo
    // "Risco Global dos Postos"). Ver render mais abaixo, depois que as avaliações/fatores por origem
    // (avaliacaoMesF / aetF / fatorRiscoF) já estão calculados.
    renderTopSetores(Calc.topSetores(mapaRiscoF, 3), mapaRiscoF);
    renderDonutStatus("chart-plano-global", "legenda-plano-global", Calc.statusPlanoAcao(planoAcaoF, hoje), planoAcaoF, hoje);
    renderDonutStatus("chart-plano-criticos", "legenda-plano-criticos", Calc.planoAcaoPostosCriticos(planoAcaoFComRisco, hoje), planoAcaoFCriticos, hoje);
    renderLinhaMensal("chart-acoes-previstas", Calc.serieMensal(planoAcaoFPrevistas, "Dt Programada"), "Ações previstas", Calc.resolverCorCSS("var(--teal)"), planoAcaoFPrevistas, "Dt Programada");
    renderLinhaMensal("chart-acoes-concluidas", Calc.serieMensal(planoAcaoFConcluidas, "Dt Conclusao"), "Ações concluídas", Calc.resolverCorCSS("var(--vinho-medio)"), planoAcaoFConcluidas, "Dt Conclusao");
    renderPorResponsavel(Calc.planoAcaoPorResponsavel(planoAcaoF, hoje), planoAcaoF, hoje);
    renderStatusPorSetor(Calc.statusPlanoAcaoPorSetor(planoAcaoF, hoje), planoAcaoF, hoje);
    renderRiscoPorSetor(Calc.mapaRiscoPorSetor(mapaRiscoF), mapaRiscoF, Calc.matrizUnicaLinhas ? Calc.matrizUnicaLinhas(mapaRiscoF, window.BI.dados.cliente) : null);

    // Sistema de Gestao Integrada: mesmos filtros globais. Ano/Mes so traz
    // registro que tem a data lancada (V 1.1).
    const avaliacaoF = Calc.filtrar(window.BI.dados.avaliacaoErgonomica || [], filtros, ["Data Avaliacao"]);
    // Fator marcado "Nao" no checklist nao e' risco: fica fora de todas as contagens.
    // V 1.31: risco eliminado sai das contagens (fica so na evolucao)
    const fatorRiscoGeralTodosF = Calc.filtrar(window.BI.dados.fatorRisco || [], filtros, []).filter((l) => l["Existe Fator Risco"] !== "Nao");
    const fatorRiscoGeralF = Calc.filtrar(window.BI.dados.fatorRisco || [], filtros, ["Dt Identificacao"]).filter((l) => Calc.riscoAtivo(l));
    const fatorRiscoTodosF = porOrigemAba(fatorRiscoGeralTodosF, "ergo");
    const fatorRiscoF = porOrigemAba(fatorRiscoGeralF, "ergo");
    const origemErgo = estadoOrigemAba.ergo;
    const aetF = origemErgo && origemErgo !== "AET" ? [] : Calc.filtrar(window.BI.dados.aet || [], filtros, ["Data Analise"]);
    const avaliacaoMesF = origemErgo && origemErgo !== "AEP" ? [] : avaliacaoF;

    // V 2.29 (Alexandre): RISCO POR AVALIAÇÃO (chart-risco-global). Cada AEP/AET conta pela maior
    // graduação dos fatores do seu posto (no Psicossocial, cada GHE avaliado). Avaliações sem fator
    // ficam de fora (viram notificação). Respeita o filtro de origem (Todas/AEP/AET/Psicossocial).
    const ehPsicoErgoR = origemErgo === "Psicossocial";
    const analisesRiscoR = ehPsicoErgoR
      ? Calc.filtrar(window.BI.dados.setor || [], filtros, []).filter((s) => s["Tipo Setor"] === "GHE").map((g) => Object.assign({ _org: "Psicossocial" }, g))
      : avaliacaoMesF.map((a) => Object.assign({ _org: "AEP" }, a)).concat(aetF.map((a) => Object.assign({ _org: "AET" }, a)));
    // V 2.99.8: escala própria da matriz (ex.: Gerdau) só na trilha ergonômica e num único cliente dessa
    // matriz; no Psicossocial e no ADM misturando clientes, segue a escala geral + de-para.
    const mzGR = ehPsicoErgoR ? null : (Calc.matrizUnicaLinhas ? Calc.matrizUnicaLinhas(fatorRiscoF, window.BI.dados.cliente) : null);
    const raGR = Calc.riscoDasAvaliacoes(analisesRiscoR, fatorRiscoF, mzGR);
    const unidRiscoR = ehPsicoErgoR ? "GHE(s)" : "avaliação(ões)";
    renderDonutNiveis("chart-risco-global", "legenda-risco-global", raGR.niveis, ehPsicoErgoR ? "GHEs avaliados" : "avaliações", unidRiscoR, (n) => ({
      titulo: `Risco ${Calc.rotuloNivel(n.nivel)} — ${ehPsicoErgoR ? "GHEs" : "avaliações"}`, subtitulo: `${n.qtd} ${unidRiscoR}`, chave: "riscoPosto",
      linhas: analisesRiscoR.filter((a) => Calc.nivelDaAvaliacao(a, fatorRiscoF, analisesRiscoR, mzGR) === n.nivel).map((a) => Object.assign({}, a, { "Risco Global": Calc.nivelDaAvaliacao(a, fatorRiscoF, analisesRiscoR, mzGR) })),
    }), mzGR);

    // V 1.35: Inventario em rosca (total no centro) e em tabela; sairam os Prazos e as AETs anexadas.
    // V 2.82 (Alexandre): na origem "Todos", o fator da AET supera o da AEP no mesmo posto (conta 1).
    // Nas abas "Riscos AEP"/"Riscos AET" a lista já vem de uma origem só, então nada é removido.
    const fatorRiscoGrad = Calc.semFatoresSupersedidos ? Calc.semFatoresSupersedidos(fatorRiscoF) : fatorRiscoF;
    // V 2.99.8: num único cliente de matriz com escala própria (ex.: Gerdau), a rosca usa os níveis e as
    // cores REAIS da matriz (Tolerável/Moderado/Alto/Intolerável); senão, a escala geral + de-para.
    const mzGrad = Calc.matrizUnicaLinhas ? Calc.matrizUnicaLinhas(fatorRiscoGrad, window.BI.dados.cliente) : null;
    const distGrad = mzGrad ? Calc.distribuicaoPorNivelMatriz(fatorRiscoGrad, "Graduacao Risco", mzGrad) : Calc.distribuicaoPorNivelRisco(fatorRiscoGrad, "Graduacao Risco");
    renderDonutNiveis("chart-fatorrisco-graduacao", "legenda-fatorrisco-graduacao", distGrad, "fatores", "fator(es)", (n) => ({
      titulo: `Inventário de Riscos - ${Calc.rotuloNivel(n.nivel)}`, subtitulo: `${n.qtd} fator(es) de risco`, chave: "fatorRisco", linhas: fatorRiscoGrad.filter((l) => mzGrad ? l["Graduacao Risco"] === n.nivel : Calc.nivelCanonico(l["Graduacao Risco"]) === n.nivel) }), mzGrad);
    renderTabelaInventario(fatorRiscoF);
    renderEvolucaoRiscos(Calc.evolucaoMensalRiscos(fatorRiscoTodosF, hoje, 24), Calc.matrizUnicaLinhas ? Calc.matrizUnicaLinhas(fatorRiscoTodosF, window.BI.dados.cliente) : null);
    // V 2.27 (Alexandre): evolução da QUANTIDADE de fatores identificados por mês (linha simples).
    renderLinhaMensal("chart-evolucao-fatores", Calc.serieMensal(fatorRiscoTodosF, "Dt Identificacao"), "Fatores identificados", Calc.resolverCorCSS("var(--vinho-medio)"), fatorRiscoTodosF, "Dt Identificacao", "fatorRisco");
    // Status do Inventario fica no Plano de Acao (com o filtro de origem daquela aba)
    const fatorRiscoPlanoF = porOrigemAba(fatorRiscoGeralF, "registro");
    renderDonutFatorRiscoStatus(Calc.distribuicaoPorStatus(fatorRiscoPlanoF, "Status", STATUS_FATOR_RISCO_POOL), fatorRiscoPlanoF);
    // V 2.45 (Alexandre): na aba "Todas", um posto com AEP OU AET conta como avaliado (antes só AEP).
    // avaliacaoMesF já é só-AEP/vazio e aetF só-AET/vazio conforme a origem, então a união cobre os 3 casos
    // (Todas = AEP+AET, AEP = só AEP, AET = só AET).
    renderTilesAvaliacaoCobertura(Calc.coberturaAvaliacao(avaliacaoMesF.concat(aetF), Calc.filtrar(window.BI.dados.cargo || [], filtros, [])));
    renderLinhaMensal("chart-aep-mensal", Calc.serieMensal(avaliacaoMesF, "Data Avaliacao"), "AEPs realizadas", Calc.resolverCorCSS("var(--teal)"), avaliacaoMesF, "Data Avaliacao", "avaliacaoErgonomica", true);
    renderLinhaMensal("chart-aet-mensal", Calc.serieMensal(aetF, "Data Analise"), "AETs realizadas", Calc.resolverCorCSS("var(--vinho-medio)"), aetF, "Data Analise", "aet", true);

    try { if (window.BI.AET) window.BI.AET.renderPainel(); } catch (e) { console.error("AET", e); }
    // V 1.80 (Alexandre - desempenho): a lista do Plano de Ação (pesada) é reconstruída só
    // quando a aba Plano de Ação está aberta - pelo renderizarTodosCadastros do grupo "registro"
    // (mais abaixo), que chama renderPlanoLista. No Dashboard e nas demais abas ela é pulada.
    // (Antes ela era renderizada DUAS vezes por filtro: aqui e no renderizarTodosCadastros.)
    if (estadoSubAbaCadastro.aep === "modeloLaudo") abrirEditorTextoDireto();

    const diasUteisF = Calc.filtrar(window.BI.dados.diasUteis, filtros, ["Ano/Mes Uteis"]);
    // V 1.52 (Alexandre): registros importados com pendência (faltando CID/data/dias)
    // não entram nos gráficos até serem corrigidos (some a pendência).
    const absenteismoF = Calc.filtrar(window.BI.dados.absenteismo, filtros, ["Dt Afastamento"]).filter((l) => !l["Pendencia Importacao"]);
    renderTotaisMedOcup(Calc.totaisMedOcup(absenteismoF, diasUteisF));
    const evoAbs = Calc.evolucaoTaxaFrequencia(absenteismoF, diasUteisF);
    renderEvolucaoTaxa(evoAbs, absenteismoF);
    renderAbsenteismoMensal(evoAbs, absenteismoF);
    renderTaxaPorSetor(Calc.taxaFrequenciaPorSetor(absenteismoF, diasUteisF), absenteismoF);
    renderDiagramasMedOcup(absenteismoF);
    try { renderPlanoAbsenteismo(); } catch (e) { console.error("plano absenteismo", e); }

    const compativeisGlobalF = Calc.filtrar(window.BI.dados.compativeis, filtros, ["Inicio Restricao"]);
    const compativeisF = aplicarFiltrosPagina(compativeisGlobalF);
    renderCompatGenero(compativeisF);
    renderCompatIdade(Calc.distribuicaoIdade(compativeisF), compativeisF);
    renderCompatStatusPorSetor(Calc.statusRestricaoPorSetor(compativeisF), compativeisF);
    renderCompatRestricaoPorTurno(Calc.statusRestricaoPorTurno(compativeisF), compativeisF);
    renderDiagramasCompativeis(compativeisF);
    renderCompatAtividade(compativeisF);
    renderCompatCompativelPorSetor(Calc.compativelPorSetor(compativeisF), compativeisF);

    renderizarTodosCadastros();
    renderizarAbaReferencia();
  }

  // ------------------------------------------------------------------
  // Usuarios (quem tem acesso ao BI e a quais empresas-cliente esta
  // vinculado) - Administrador e Consultor veem essa aba e podem convidar
  // gente nova; so Administrador pode editar papel/empresas ou excluir o
  // acesso de alguem (pedido do Leo, 28-29/09/2026: "eu crio o usuario...
  // ou o administrador, ou o consultor" - ver api/src/functions/usuarios.js,
  // que aplica essa mesma regra no backend; o frontend so espelha pra nao
  // mostrar botao que ia dar 403). Desde 29/09/2026 nao existe mais "criar
  // usuario sem senha" - toda criacao dispara um convite por e-mail com
  // link de primeiro acesso (ver api/src/functions/auth.js).
  // Tela separada do sistema generico de Cadastro (CADASTROS_CONFIG/
  // estado.colecoes) porque "usuarios" tem sua propria rota dedicada (nao e
  // uma das colecoes de negocio por EmpresaId, ver js/db.js/COLECOES) - mas
  // reaproveita montarFormulario/lerValoresFormulario (que so precisam de
  // um "cfg" com "campos", sem exigir que a colecao esteja em
  // CADASTROS_CONFIG).
  // ------------------------------------------------------------------
  const PAPEIS_USUARIO = ["Administrador", "Consultor", "UsuarioCliente"];
  const estadoUsuarios = { lista: [], formAberto: false, editandoId: null, valoresForm: null, carregando: false, erro: null };

  function souAdministrador() {
    const identidade = window.BI.DB.estado.identidade;
    return !!(identidade && identidade.papel === "Administrador");
  }

  function limparAvisoConvite() {
    const el = document.getElementById("aviso-convite-usuario");
    if (el) { el.hidden = true; el.innerHTML = ""; }
  }

  // Mostra o link de convite/primeiro-acesso depois de criar um usuario ou
  // reenviar um convite - sempre (nao so quando o e-mail falha), pra dar ao
  // Administrador/Consultor um jeito manual de repassar o acesso mesmo se o
  // envio automatico (Microsoft Graph) ainda nao estiver 100% configurado.
  function mostrarAvisoConvite({ email, linkConvite, avisoEmail }) {
    const el = document.getElementById("aviso-convite-usuario");
    if (!el) return;
    el.innerHTML = "";
    el.hidden = false;
    const titulo = document.createElement("strong");
    titulo.textContent = avisoEmail
      ? `Convite criado para ${email}, mas o e-mail automático falhou:`
      : `Convite enviado por e-mail para ${email}. Link de primeiro acesso (caso precise repassar manualmente):`;
    el.appendChild(titulo);
    if (avisoEmail) {
      const pAviso = document.createElement("p");
      pAviso.className = "aviso-convite-erro";
      pAviso.textContent = avisoEmail;
      el.appendChild(pAviso);
    }
    const pLink = document.createElement("p");
    const link = document.createElement("a");
    link.href = linkConvite; link.textContent = linkConvite; link.target = "_blank"; link.rel = "noopener";
    pLink.appendChild(link);
    el.appendChild(pLink);
    const btnFechar = document.createElement("button");
    btnFechar.type = "button"; btnFechar.className = "btn-fechar-aviso-convite"; btnFechar.textContent = "Fechar";
    btnFechar.addEventListener("click", limparAvisoConvite);
    el.appendChild(btnFechar);
  }

  function camposUsuario() {
    return [
      // V 2.10 (Alexandre): "Nome" para identificar o usuário nas telas (lista, agenda, etc.).
      { campo: "Nome", rotulo: "Nome", tipo: "texto", obrigatorio: true },
      { campo: "Email", rotulo: "E-mail", tipo: "texto", obrigatorio: true },
      { campo: "Papel", rotulo: "Papel", tipo: "select", obrigatorio: true, opcoes: PAPEIS_USUARIO },
      // V 1.27: lista unica de empresas (vale para o SIGE inteiro, inclusive
      // Riscos Psicossociais) - caixas de marcar com busca.
      {
        campo: "EmpresasVinculadas",
        rotulo: "Empresas vinculadas",
        tipo: "checklist", busca: true, placeholderBusca: "Buscar empresa…",
        opcoes: () => (window.BI.dados.cliente || []).map((c) => ({ valor: c.id || c._id, label: c.Cliente, sub: c.CNPJ || "" }))
          .sort((a, b) => String(a.label).localeCompare(String(b.label), "pt-BR")),
        nota: "Ergonomista (Consultor) e cliente só acessam as empresas marcadas. O Administrador vê todas, independente desta lista.",
      },
      // V 1.55 (Alexandre): vínculo por UNIDADE. Ergonomista e cliente só veem as unidades
      // marcadas aqui. V 1.73: se marcar a empresa e NENHUMA unidade dela, o usuário vê a
      // empresa inteira (todas as unidades). V 1.92: a lista só mostra as unidades das empresas
      // marcadas em "Empresas vinculadas". O Administrador vê tudo.
      {
        campo: "UnidadesVinculadas",
        rotulo: "Unidades vinculadas",
        tipo: "checklist", busca: true, placeholderBusca: "Buscar unidade…",
        // V 1.92 (Alexandre): a lista mostra só as unidades das EMPRESAS marcadas acima.
        dependeDe: "EmpresasVinculadas",
        vazio: "Marque uma ou mais empresas acima para listar as unidades.",
        opcoes: (empresasSel) => {
          const sel = Array.isArray(empresasSel) ? empresasSel : [];
          if (!sel.length) return [];
          const nomeEmp = {}; (window.BI.dados.cliente || []).forEach((c) => { nomeEmp[c.id || c._id] = c.Cliente; });
          const eidDe = (u) => u.EmpresaId || (window.BI.DB.idCliente ? window.BI.DB.idCliente(u) : "");
          return (window.BI.dados.unidade || [])
            .filter((u) => sel.indexOf(eidDe(u)) >= 0)
            .map((u) => { const eid = eidDe(u); return { valor: eid + "::" + u.Unidade, label: u.Unidade, sub: nomeEmp[eid] || u.Cliente || eid }; })
            .sort((a, b) => String(a.sub).localeCompare(String(b.sub), "pt-BR") || String(a.label).localeCompare(String(b.label), "pt-BR"));
        },
        nota: "Mostra só as unidades das empresas marcadas acima. Se você marcar a empresa mas NENHUMA unidade dela, o usuário vê a empresa inteira (todas as unidades). Se marcar unidades, ele vê só essas. O Administrador vê tudo, independente desta lista.",
      },
      // V 2.50 (Alexandre - solicitação 4): nível 2 de acesso = vínculo por SETOR. A lista mostra
      // só os setores das UNIDADES marcadas acima. Se marcar setores, o usuário vê SÓ esses setores
      // (da unidade). Nível automático: só empresa = vê tudo; unidade(s) = só elas; setor(es) = só eles.
      {
        campo: "SetoresVinculados",
        rotulo: "Setores vinculados (nível 2)",
        tipo: "checklist", busca: true, placeholderBusca: "Buscar setor…",
        dependeDe: "UnidadesVinculadas",
        vazio: "Marque uma ou mais unidades acima para listar os setores. Deixe em branco para o usuário ver a unidade inteira.",
        opcoes: (unidadesSel) => {
          const sel = Array.isArray(unidadesSel) ? unidadesSel : [];
          if (!sel.length) return [];
          const selSet = new Set(sel);
          const nomeEmp = {}; (window.BI.dados.cliente || []).forEach((c) => { nomeEmp[c.id || c._id] = c.Cliente; });
          const eidDe = (r) => r.EmpresaId || (window.BI.DB.idSetor ? "" : "");
          return (window.BI.dados.setor || [])
            .filter((s) => selSet.has((s.EmpresaId || "") + "::" + s.Unidade))
            .map((s) => { const eid = s.EmpresaId || ""; return { valor: eid + "::" + s.Unidade + "::" + s.Setor, label: s.Setor, sub: (s.Unidade || "") + " · " + (nomeEmp[eid] || s.Cliente || eid) }; })
            .sort((a, b) => String(a.sub).localeCompare(String(b.sub), "pt-BR") || String(a.label).localeCompare(String(b.label), "pt-BR"));
        },
        nota: "Nível de acesso automático: só empresa marcada → vê tudo dela (nível 0); unidade(s) sem setor → vê as unidades inteiras (nível 1); setor(es) aqui → vê SÓ esses setores da unidade (nível 2). O Administrador vê tudo.",
      },
      // V 2.50 (Alexandre - solicitação 5): carteira de cobrança do Administrador. Ele continua
      // vendo TUDO; isto só limita de quais clientes ele recebe notificações/e-mails de cobrança.
      {
        campo: "ClientesGestao",
        rotulo: "Clientes sob gestão (carteira de cobrança — só Administrador)",
        tipo: "checklist", busca: true, placeholderBusca: "Buscar empresa…",
        dependeDe: "Papel",
        vazio: "Disponível apenas para o papel Administrador.",
        opcoes: (papelSel) => {
          if (papelSel !== "Administrador") return [];
          return (window.BI.dados.cliente || []).map((c) => ({ valor: c.id || c._id, label: c.Cliente, sub: c.CNPJ || "" }))
            .sort((a, b) => String(a.label).localeCompare(String(b.label), "pt-BR"));
        },
        nota: "Só para o Administrador: ele continua vendo tudo, mas só recebe notificações e e-mails de cobrança dos clientes marcados aqui. Em branco = recebe de todos.",
      },
      // V 2.76 (Alexandre - solicitação 3): login DEMONSTRATIVO. Marcado, o usuário só enxerga a
      // Empresa Demonstrativa (visão cliente e ergonomista) e os dados dele NÃO aparecem em nenhuma
      // dashboard/visão do SIG normal. Use um login só para apresentações comerciais.
      {
        campo: "Demo",
        rotulo: "Login demonstrativo (só vê a Empresa Demonstrativa)",
        tipo: "booleano",
        nota: "Marque para um login de APRESENTAÇÃO: ele só acessa a “Empresa Demonstrativa” (visão cliente e ergonomista) e fica totalmente isolado — não polui nenhuma dashboard do SIG normal. Para o restante da equipe, a empresa demo some de todas as telas.",
      },
    ];
  }
  const CFG_USUARIOS = { campos: camposUsuario() };

  async function carregarUsuarios() {
    estadoUsuarios.carregando = true;
    estadoUsuarios.erro = null;
    renderizarListaUsuarios();
    try {
      const resp = await fetch("/api/usuarios", { credentials: "same-origin" });
      if (!resp.ok) {
        // V 1.71 (Alexandre): mostra o motivo real que o backend devolve (campo "detalhe"),
        // para diagnosticar o HTTP 500 em vez de só "tente novamente".
        let detalhe = ""; try { const j = await resp.json(); detalhe = j && (j.detalhe || j.erro) ? " – " + (j.detalhe || j.erro) : ""; } catch (e2) { /* corpo não-JSON */ }
        throw new Error("Falha ao carregar usuários (HTTP " + resp.status + ")" + detalhe + ".");
      }
      estadoUsuarios.lista = await resp.json();
    } catch (e) {
      // V 1.60 (Alexandre): falha ao listar usuários é de um recurso só do
      // Administrador e NÃO deve derrubar o sistema inteiro (antes um 500 aqui
      // mostrava o banner "Não foi possível carregar o S.I.G.E" cobrindo tudo).
      // Agora o erro aparece só dentro da aba Usuários; o resto do SIGE abre normal.
      // Sem internet (coleta offline em campo) não é erro do sistema.
      const semRede = window.BI.DB.estado.offlineAgora || (navigator && navigator.onLine === false) || e instanceof TypeError;
      estadoUsuarios.erro = semRede ? null : (e && e.message ? e.message : String(e));
      estadoUsuarios.lista = [];
    } finally {
      estadoUsuarios.carregando = false;
      renderizarListaUsuarios();
    }
  }

  function nomesClientesPorId(ids) {
    const mapa = {};
    (window.BI.dados.cliente || []).forEach((c) => { mapa[c.id || c._id] = c.Cliente; });
    return (ids || []).map((id) => mapa[id] || id).join(", ");
  }

  function abrirFormNovoUsuario() {
    limparAvisoConvite();
    estadoUsuarios.editandoId = null;
    estadoUsuarios.formAberto = true;
    estadoUsuarios.valoresForm = {};
    renderizarFormUsuario();
  }
  function abrirFormEditarUsuario(id) {
    const linha = estadoUsuarios.lista.find((u) => u.id === id);
    if (!linha) return;
    estadoUsuarios.editandoId = id;
    estadoUsuarios.formAberto = true;
    estadoUsuarios.valoresForm = linha;
    renderizarFormUsuario();
  }
  function fecharFormUsuario() {
    estadoUsuarios.formAberto = false;
    estadoUsuarios.editandoId = null;
    renderizarFormUsuario();
  }

  function renderizarFormUsuario() {
    const container = document.getElementById("form-container-usuarios");
    if (!container) return;
    container.innerHTML = "";
    if (!estadoUsuarios.formAberto) return;
    const form = montarFormulario(CFG_USUARIOS, "usuarios", estadoUsuarios.valoresForm || {});
    // E-mail e a chave de login (identifica a sessao) - so pode ser
    // definido na criacao (convite); editar um usuario existente nunca
    // muda o e-mail (o backend ignora esse campo no PUT, ver usuarios.js).
    if (estadoUsuarios.editandoId && form._campos && form._campos["Email"]) {
      form._campos["Email"].disabled = true;
    }
    form._btnCancelar.addEventListener("click", () => fecharFormUsuario());
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const { dados, erro } = lerValoresFormulario(CFG_USUARIOS, form);
      if (erro) {
        form._erroEl.hidden = false;
        form._erroEl.textContent = erro;
        return;
      }

      dados.Email = String(dados.Email || "").trim().toLowerCase();
      dados.Nome = String(dados.Nome || "").trim();
      try {
        if (estadoUsuarios.editandoId) {
          const idEd = estadoUsuarios.editandoId;
          await window.BI.DB.salvar("usuarios", idEd, dados);
          fecharFormUsuario();
          // V 2.10 (Alexandre): atualização otimista — o registro editado aparece
          // com os novos valores IMEDIATAMENTE, sem precisar recarregar a página.
          mesclarUsuarioNaLista(Object.assign({ id: idEd }, dados));
        } else {
          // Criar (POST) sempre dispara o convite por e-mail - ver
          // js/db.js/criarUsuario e api/src/functions/usuarios.js.
          const resultado = await window.BI.DB.criarUsuario(dados);
          fecharFormUsuario();
          // V 2.10: o usuário recém-criado entra na lista na hora (antes o campo
          // ficava em branco até recarregar), com os dados que já temos do form + resposta.
          mesclarUsuarioNaLista(Object.assign({ StatusConta: "Convidado" }, dados, resultado || {}));
          mostrarAvisoConvite({ email: resultado.Email, linkConvite: resultado.linkConvite, avisoEmail: resultado.avisoEmail });
        }
        await carregarUsuarios();
      } catch (e) {
        form._erroEl.hidden = false;
        form._erroEl.textContent = "Erro ao salvar: " + (e && e.message ? e.message : String(e));
      }
    });
    container.appendChild(form);
  }

  function excluirUsuario(id, email) {
    if (!window.confirm(`Remover DEFINITIVAMENTE o acesso de "${email}" ao S.I.G.E?\n\nTudo que ele cadastrou e analisou (AEP, AET, laudos, agenda, etc.) CONTINUA no sistema — só o login é removido.\n\nPara apenas tirar o acesso de forma reversível, use “Desligar”. Esta exclusão não pode ser desfeita.`)) return;
    window.BI.DB.excluir("usuarios", id).then(() => carregarUsuarios()).catch((e) => {
      mostrarErro("Erro ao excluir usuário: " + (e && e.message ? e.message : String(e)));
    });
  }

  // V 2.08 (Alexandre): desligar/reativar o acesso de um usuário (ex.: ergonomista que saiu).
  // Desligar bloqueia o login mas PRESERVA o cadastro e tudo que a pessoa criou; é reversível.
  function definirStatusUsuario(id, email, status) {
    const msg = status === "Desligado"
      ? `Desligar o acesso de "${email}"?\n\nEle não conseguirá mais entrar no sistema, MAS tudo que cadastrou/analisou continua normal. Você pode Reativar depois.`
      : `Reativar o acesso de "${email}"?`;
    if (!window.confirm(msg)) return;
    fetch("/api/usuarios/" + encodeURIComponent(id), { method: "PUT", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ StatusConta: status }) })
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(() => { if (window.BI.avisar) window.BI.avisar(status === "Desligado" ? "Usuário desligado — sem acesso; dados preservados." : "Usuário reativado."); carregarUsuarios(); })
      .catch((e) => mostrarErro("Erro ao atualizar o usuário: " + (e && e.message ? e.message : String(e))));
  }

  function reenviarConviteUsuario(email, botao) {
    botao.disabled = true;
    botao.textContent = "Reenviando...";
    window.BI.DB.reenviarConvite(email).then((resultado) => {
      mostrarAvisoConvite({ email, linkConvite: resultado.linkConvite, avisoEmail: resultado.avisoEmail });
    }).catch((e) => {
      mostrarErro("Erro ao reenviar convite: " + (e && e.message ? e.message : String(e)));
    }).finally(() => {
      botao.disabled = false;
      botao.textContent = "Reenviar convite";
    });
  }

  // V 2.10 (Alexandre): insere/atualiza um usuário na lista em memória e redesenha,
  // para a tela refletir a criação/edição na hora (o carregarUsuarios() em seguida
  // confirma com os dados oficiais do servidor).
  function mesclarUsuarioNaLista(u) {
    if (!u) return;
    if (!Array.isArray(estadoUsuarios.lista)) estadoUsuarios.lista = [];
    const chaveEmail = String(u.Email || "").trim().toLowerCase();
    const i = estadoUsuarios.lista.findIndex((x) => (u.id && x.id === u.id) || String(x.Email || "").trim().toLowerCase() === chaveEmail);
    if (i >= 0) estadoUsuarios.lista[i] = Object.assign({}, estadoUsuarios.lista[i], u);
    else estadoUsuarios.lista.push(u);
    renderizarListaUsuarios();
  }

  function renderizarListaUsuarios() {
    const tabela = document.getElementById("tabela-usuarios");
    if (!tabela) return;
    const ehAdmin = souAdministrador();
    const thead = tabela.querySelector("thead");
    const tbody = tabela.querySelector("tbody");
    thead.innerHTML = "";
    tbody.innerHTML = "";
    const trHead = document.createElement("tr");
    ["Nome", "E-mail", "Papel", "Empresas Vinculadas", "Status", "Ações"].forEach((c) => {
      const th = document.createElement("th");
      th.textContent = c;
      if (c === "Ações") th.className = "col-acoes";
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);

    const contagemEl = document.getElementById("contagem-usuarios");
    if (contagemEl) contagemEl.textContent = estadoUsuarios.lista.length ? ` (${estadoUsuarios.lista.length})` : "";

    if (estadoUsuarios.carregando) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 6; td.className = "sem-dados"; td.textContent = "Carregando...";
      tr.appendChild(td); tbody.appendChild(tr);
      return;
    }
    if (estadoUsuarios.erro) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 6; td.className = "sem-dados";
      td.textContent = "Não foi possível carregar a lista de usuários: " + estadoUsuarios.erro + " — tente novamente mais tarde. (O restante do sistema funciona normalmente.)";
      tr.appendChild(td); tbody.appendChild(tr);
      return;
    }
    if (!estadoUsuarios.lista.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 6; td.className = "sem-dados"; td.textContent = "Nenhum usuário cadastrado ainda.";
      tr.appendChild(td); tbody.appendChild(tr);
      return;
    }
    estadoUsuarios.lista.forEach((u) => {
      const tr = document.createElement("tr");
      const tdNome = document.createElement("td"); tdNome.textContent = u.Nome || "—";
      const tdEmail = document.createElement("td"); tdEmail.textContent = u.Email || "-";
      const tdPapel = document.createElement("td"); tdPapel.textContent = u.Papel || "-";
      const tdEmpresas = document.createElement("td");
      tdEmpresas.textContent = u.Papel === "Administrador" ? "Todas" : (nomesClientesPorId(u.EmpresasVinculadas) || "-");
      const statusConta = u.StatusConta || "Convidado";
      const desligado = statusConta === "Desligado";
      const tdStatus = document.createElement("td");
      const badgeStatus = document.createElement("span");
      badgeStatus.className = "badge-status-conta " + (desligado ? "badge-status-desligado" : (statusConta === "Ativo" ? "badge-status-ativo" : "badge-status-convidado"));
      badgeStatus.textContent = desligado ? "Desligado" : (statusConta === "Ativo" ? "Ativo" : "Convite pendente");
      tdStatus.appendChild(badgeStatus);
      const tdAcoes = document.createElement("td"); tdAcoes.className = "col-acoes";
      if (statusConta !== "Ativo" && !desligado) {
        const btnReenviar = document.createElement("button");
        btnReenviar.type = "button"; btnReenviar.className = "btn-acao-linha"; btnReenviar.textContent = "Reenviar convite";
        btnReenviar.addEventListener("click", () => reenviarConviteUsuario(u.Email, btnReenviar));
        tdAcoes.appendChild(btnReenviar);
      }
      if (ehAdmin) {
        const btnEditar = document.createElement("button");
        btnEditar.type = "button"; btnEditar.className = "btn-acao-linha btn-acao-editar"; btnEditar.textContent = "Editar";
        btnEditar.addEventListener("click", () => abrirFormEditarUsuario(u.id));
        tdAcoes.appendChild(btnEditar);
        // Desligar (reversível) / Reativar — revoga/retoma o acesso sem apagar os dados.
        const btnStatus = document.createElement("button");
        btnStatus.type = "button"; btnStatus.className = "btn-acao-linha";
        btnStatus.textContent = desligado ? "Reativar" : "Desligar";
        btnStatus.addEventListener("click", () => definirStatusUsuario(u.id, u.Email, desligado ? "Ativo" : "Desligado"));
        tdAcoes.appendChild(btnStatus);
        const btnExcluir = document.createElement("button");
        btnExcluir.type = "button"; btnExcluir.className = "btn-acao-linha excluir btn-acao-excluir"; btnExcluir.textContent = "Excluir";
        btnExcluir.addEventListener("click", () => excluirUsuario(u.id, u.Email));
        tdAcoes.appendChild(btnExcluir);
      }
      tr.appendChild(tdNome); tr.appendChild(tdEmail); tr.appendChild(tdPapel); tr.appendChild(tdEmpresas); tr.appendChild(tdStatus); tr.appendChild(tdAcoes);
      tbody.appendChild(tr);
    });
  }

  // Helpers de DOM compartilhados pelas 3 telas abaixo (login, primeiro
  // acesso/redefinicao de senha, bloqueado).
  function criarBotaoAcesso(id, texto, classe, aoClicar) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = id;
    btn.className = classe;
    btn.textContent = texto;
    btn.addEventListener("click", aoClicar);
    return btn;
  }

  function criarCampoAcesso(id, rotulo, tipo) {
    const wrap = document.createElement("div");
    wrap.className = "campo-acesso";
    const label = document.createElement("label");
    label.setAttribute("for", id);
    label.textContent = rotulo;
    const input = document.createElement("input");
    input.type = tipo;
    input.id = id;
    input.name = id;
    input.required = true;
    input.autocomplete = tipo === "password" ? "new-password" : tipo === "email" ? "email" : "off";
    wrap.append(label, input);
    return { wrap, input };
  }

  function criarErroAcesso() {
    const p = document.createElement("p");
    p.className = "erro-acesso";
    p.hidden = true;
    return p;
  }

  function mostrarErroAcesso(elErro, mensagem) {
    elErro.textContent = mensagem;
    elErro.hidden = false;
  }

  // Formulario de login (e-mail + senha) - substitui o antigo "Entrar com
  // Microsoft" (pedido do Leo, 28-29/09/2026: "nao sei se o cliente usa
  // Microsoft... e login e senha, tem que ter"). Inclui o link "Esqueci
  // minha senha", que troca pra um mini-formulario de recuperacao no lugar.
  function renderizarFormLogin(conteudo) {
    const h2 = document.createElement("h2");
    h2.textContent = "Bem-vindo(a)";
    const p = document.createElement("p");
    p.textContent = "Entre com seu e-mail e senha para acessar o S.I.G.E.";

    const form = document.createElement("form");
    form.className = "form-acesso";
    form.noValidate = true;
    const campoEmail = criarCampoAcesso("login-email", "E-mail", "email");
    const campoSenha = criarCampoAcesso("login-senha", "Senha", "password");
    const erro = criarErroAcesso();
    const btnEntrar = document.createElement("button");
    btnEntrar.type = "submit";
    btnEntrar.className = "btn-entrar-microsoft";
    btnEntrar.textContent = "Entrar";
    form.append(campoEmail.wrap, campoSenha.wrap, erro, btnEntrar);

    const btnEsqueci = criarBotaoAcesso("btn-esqueci-senha", "Esqueci minha senha", "link-esqueci-senha", () => {
      conteudo.innerHTML = "";
      renderizarFormRecuperacao(conteudo);
    });

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      erro.hidden = true;
      btnEntrar.disabled = true;
      btnEntrar.textContent = "Entrando...";
      try {
        await window.BI.DB.fazerLogin(campoEmail.input.value.trim(), campoSenha.input.value);
        window.location.reload();
      } catch (e) {
        mostrarErroAcesso(erro, (e && e.message) || "Falha ao entrar.");
        btnEntrar.disabled = false;
        btnEntrar.textContent = "Entrar";
      }
    });

    conteudo.append(h2, p, form, btnEsqueci);
  }

  // Mini-formulario "Esqueci minha senha" - sempre responde com a mesma
  // mensagem de confirmacao (o backend nunca revela se o e-mail existe ou
  // nao, ver api/src/functions/auth.js/esqueci-senha).
  function renderizarFormRecuperacao(conteudo) {
    const h2 = document.createElement("h2");
    h2.textContent = "Esqueci minha senha";
    const p = document.createElement("p");
    p.textContent = "Informe seu e-mail. Se ele estiver cadastrado, você vai receber um link para redefinir a senha.";

    const form = document.createElement("form");
    form.className = "form-acesso";
    form.noValidate = true;
    const campoEmail = criarCampoAcesso("recuperar-email", "E-mail", "email");
    const erro = criarErroAcesso();
    const btnEnviar = document.createElement("button");
    btnEnviar.type = "submit";
    btnEnviar.className = "btn-entrar-microsoft";
    btnEnviar.textContent = "Enviar link";
    form.append(campoEmail.wrap, erro, btnEnviar);

    const btnVoltar = criarBotaoAcesso("btn-voltar-login", "Voltar para o login", "btn-trocar-conta", () => {
      conteudo.innerHTML = "";
      renderizarFormLogin(conteudo);
    });

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      erro.hidden = true;
      btnEnviar.disabled = true;
      btnEnviar.textContent = "Enviando...";
      try {
        await window.BI.DB.pedirRecuperacaoSenha(campoEmail.input.value.trim());
        conteudo.innerHTML = "";
        const h2ok = document.createElement("h2");
        h2ok.textContent = "Verifique seu e-mail";
        const pok = document.createElement("p");
        pok.textContent = "Se o e-mail informado estiver cadastrado, um link para redefinir a senha foi enviado.";
        conteudo.append(h2ok, pok, criarBotaoAcesso("btn-voltar-login-2", "Voltar para o login", "btn-trocar-conta", () => {
          conteudo.innerHTML = "";
          renderizarFormLogin(conteudo);
        }));
      } catch (e) {
        mostrarErroAcesso(erro, (e && e.message) || "Falha ao enviar o link.");
        btnEnviar.disabled = false;
        btnEnviar.textContent = "Enviar link";
      }
    });

    conteudo.append(h2, p, form, btnVoltar);
  }

  // Tela de "primeiro acesso" (link do e-mail de convite) ou "redefinir
  // senha" (link do e-mail de recuperacao) - mesmo formulario (nova senha +
  // confirmacao), so muda o titulo/texto e qual acao da API e chamada.
  function renderizarFormDefinirSenha(conteudo, { tipo, email, token }) {
    const ehPrimeiroAcesso = tipo === "primeiro-acesso";
    const h2 = document.createElement("h2");
    h2.textContent = ehPrimeiroAcesso ? "Defina sua senha" : "Redefinir senha";
    const p = document.createElement("p");
    p.appendChild(document.createTextNode(ehPrimeiroAcesso ? "Crie uma senha para acessar o S.I.G.E. com o e-mail " : "Crie uma nova senha para o e-mail "));
    const spanEmail = document.createElement("span");
    spanEmail.className = "tela-acesso-email";
    spanEmail.textContent = email;
    p.appendChild(spanEmail);
    p.appendChild(document.createTextNode("."));

    const form = document.createElement("form");
    form.className = "form-acesso";
    form.noValidate = true;
    const campoSenha = criarCampoAcesso("nova-senha", "Nova senha (mínimo 8 caracteres)", "password");
    const campoConfirma = criarCampoAcesso("confirma-senha", "Confirmar senha", "password");
    const erro = criarErroAcesso();
    const btnSalvar = document.createElement("button");
    btnSalvar.type = "submit";
    btnSalvar.className = "btn-entrar-microsoft";
    btnSalvar.textContent = ehPrimeiroAcesso ? "Criar senha e entrar" : "Redefinir senha e entrar";
    form.append(campoSenha.wrap, campoConfirma.wrap, erro, btnSalvar);

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      erro.hidden = true;
      if (campoSenha.input.value.length < 8) {
        mostrarErroAcesso(erro, "A senha precisa ter de 8 a 72 caracteres.");
        return;
      }
      if (campoSenha.input.value !== campoConfirma.input.value) {
        mostrarErroAcesso(erro, "As senhas não conferem.");
        return;
      }
      btnSalvar.disabled = true;
      btnSalvar.textContent = "Salvando...";
      try {
        if (ehPrimeiroAcesso) {
          await window.BI.DB.concluirPrimeiroAcesso(email, token, campoSenha.input.value);
        } else {
          await window.BI.DB.concluirRedefinicaoSenha(email, token, campoSenha.input.value);
        }
        // Limpa o token da URL antes de recarregar - o link do e-mail so
        // deve funcionar uma vez, e nao queremos deixar o token visivel no
        // historico do navegador depois de usado.
        window.location.href = window.location.pathname;
      } catch (e) {
        mostrarErroAcesso(erro, (e && e.message) || "Falha ao salvar a senha.");
        btnSalvar.disabled = false;
        btnSalvar.textContent = ehPrimeiroAcesso ? "Criar senha e entrar" : "Redefinir senha e entrar";
      }
    });

    const btnVoltar = criarBotaoAcesso("btn-voltar-login-3", "Link inválido ou expirado? Voltar para o login", "btn-trocar-conta", () => {
      window.location.href = window.location.pathname;
    });

    conteudo.append(h2, p, form, btnVoltar);
  }

  // So chamado depois de window.BI.DB.iniciar() resolver - mostra a tela de
  // acesso (login, primeiro acesso/redefinicao de senha, ou aviso de acesso
  // ainda nao liberado) no lugar do app inteiro, conforme
  // window.BI.DB.estado.telaAcesso ("login" / "bloqueado" / null) e a
  // querystring da URL (link de convite/recuperacao clicado no e-mail). So
  // acontece na versao publicada (producao); no preview/mock (Cowork ou
  // index.html aberto direto) telaAcesso fica null e a querystring nunca
  // traz "token", entao esta funcao nao faz nada.
  function configurarTelaAcesso() {
    const tela = document.getElementById("tela-acesso");
    const shell = document.getElementById("app-shell");
    const conteudo = document.getElementById("tela-acesso-conteudo");
    if (!tela || !shell || !conteudo) return;

    // Link de e-mail (primeiro acesso / redefinicao de senha) tem
    // prioridade sobre qualquer outro estado - a pessoa pode estar clicando
    // o link sem nenhuma sessao (ou com uma sessao antiga de outra conta).
    const parametros = new URLSearchParams(window.location.search);
    const telaParam = parametros.get("tela");
    const emailParam = parametros.get("email");
    const tokenParam = parametros.get("token");
    if ((telaParam === "primeiro-acesso" || telaParam === "redefinir-senha") && emailParam && tokenParam) {
      shell.hidden = true;
      tela.hidden = false;
      conteudo.innerHTML = "";
      renderizarFormDefinirSenha(conteudo, { tipo: telaParam, email: emailParam, token: tokenParam });
      return;
    }

    const modo = window.BI.DB.estado.telaAcesso;
    if (!modo) {
      tela.hidden = true;
      shell.hidden = false;
      return;
    }

    shell.hidden = true;
    tela.hidden = false;
    conteudo.innerHTML = "";

    if (modo === "login") {
      renderizarFormLogin(conteudo);
      return;
    }

    // Sem internet (ex.: tablet em campo sem sinal). O app abre (PWA, ver
    // sw.js), mas os dados vêm da API - então avisa em vez de mostrar dados
    // de exemplo. Coleta offline de verdade é o passo 2 do app.
    if (modo === "offline") {
      const h2 = document.createElement("h2");
      h2.textContent = "Sem conexão com a internet";
      const p = document.createElement("p");
      p.textContent = "O S.I.G.E. precisa de internet para carregar e salvar os dados. Verifique o Wi-Fi ou os dados móveis e tente novamente.";
      const btnNovamente = criarBotaoAcesso("btn-tentar-novamente-conexao", "Tentar novamente", "btn-entrar-microsoft", () => window.location.reload());
      conteudo.append(h2, p, btnNovamente);
      window.addEventListener("online", () => window.location.reload(), { once: true });
      return;
    }

    if (modo === "bloqueado") {
      const identidade = window.BI.DB.estado.identidade;
      const email = (identidade && identidade.email) || "";
      const h2 = document.createElement("h2");
      h2.textContent = "Acesso ainda não liberado";
      const p = document.createElement("p");
      p.appendChild(document.createTextNode("Você entrou como "));
      const spanEmail = document.createElement("span");
      spanEmail.className = "tela-acesso-email";
      spanEmail.textContent = email;
      p.appendChild(spanEmail);
      p.appendChild(document.createTextNode(", mas ainda não foi vinculado a nenhuma empresa. Peça a um Administrador do S.I.G.E para liberar o seu acesso."));
      const btnNovamente = criarBotaoAcesso("btn-tentar-novamente-acesso", "Já fui liberado, tentar novamente", "btn-entrar-microsoft", () => window.location.reload());
      const btnTrocar = criarBotaoAcesso("btn-trocar-conta", "Trocar de conta", "btn-trocar-conta", () => window.BI.DB.sairDaConta());
      conteudo.append(h2, p, btnNovamente, btnTrocar);
    }
  }

  // So chamado depois de window.BI.DB.iniciar() resolver (e so entao
  // estado.identidade existe de verdade) - mostra o item de menu
  // "Usuarios" so pra quem e Administrador, e carrega a lista se for o
  // caso.
  function configurarUsuarios() {
    const identidade = window.BI.DB.estado.identidade;
    // Administrador e Consultor podem convidar gente nova (ver comentario
    // no topo desta secao); so Administrador ve Editar/Excluir por linha
    // (renderizarListaUsuarios/souAdministrador).
    const podeGerenciar = !!(identidade && (identidade.papel === "Administrador" || identidade.papel === "Consultor"));
    const btnNav = document.getElementById("nav-btn-usuarios");
    if (btnNav) btnNav.hidden = !podeGerenciar;
    if (!podeGerenciar) return;

    const btnNovo = document.getElementById("btn-novo-usuario");
    if (btnNovo && !btnNovo._ligado) {
      btnNovo._ligado = true;
      btnNovo.addEventListener("click", abrirFormNovoUsuario);
    }
    carregarUsuarios();
  }

  // Botao "Sair" do menu lateral - so aparece em producao (modoApi), depois
  // de confirmado que ha sessao de verdade (login por e-mail/senha, ver
  // js/db.js/sairDaConta). Antes disso o sistema so tinha "Trocar de
  // conta" na tela de bloqueio; agora que login e senha sao de verdade,
  // faz sentido ter um jeito explicito de encerrar a sessao no app inteiro.
  function configurarBotaoSair() {
    const btn = document.getElementById("btn-sair");
    if (!btn) return;
    const ativo = !!(window.BI.DB.estado.modoApi && window.BI.DB.estado.identidade);
    btn.hidden = !ativo;
    if (ativo && !btn._ligado) {
      btn._ligado = true;
      btn.addEventListener("click", () => window.BI.DB.sairDaConta());
    }
  }

  // ------------------------------------------------------------------
  // Banco de dados (js/db.js) - callback chamado a cada snapshot de uma
  // colecao (mapaRisco/planoAcao/absenteismo/compativeis)
  // ------------------------------------------------------------------
  // V 2.10 (Alexandre): desempenho. Antes, cada coleção atualizada disparava
  // atualizarOpcoesFiltros()+renderizarTudo() na hora — no boot (ou num salvamento que
  // recarrega várias coleções) isso rodava dezenas de vezes seguidas e travava a tela.
  // Agora a atualização dos dados é imediata (barata) e o re-render pesado é AGRUPADO
  // num único quadro, coalescendo rajadas de updates em uma renderização só.
  let _rerenderPendente = null;
  let _rerenderLevePendente = null; // V 2.99.21: debounce do render "leve" (só abas abertas)
  function agendarRerender() {
    if (_rerenderPendente) return;
    _rerenderPendente = setTimeout(() => {
      _rerenderPendente = null;
      try { atualizarOpcoesFiltros(); } catch (e) { console.error(e); }
      try { renderizarTudo(); } catch (e) { console.error(e); }
    }, 50);
  }
  function aoAtualizarColecaoDB(chave) {
    // V 2.99.11 (Alexandre): sinal de fim de carga em lote (boot/refresh). Faz UM render único
    // depois que TODAS as coleções já entraram, em vez de um render por coleção.
    if (chave === "__lote_fim__") { agendarRerender(); return; }
    // V 2.99.21 (Alexandre): fim da carga das ADIÁVEIS — render "leve" (só abas abertas, sem dashboard).
    if (chave === "__lote_fim_leve__") { agendarRerenderLeve(); return; }
    window.BI.dados[chave] = window.BI.DB.estado.colecoes[chave];
    if (chave === "planoAcao") {
      // V 2.90 (Alexandre): o índice de ações por fator (BI.Acoes) é memoizado por referência+tamanho
      // do array. Editar uma ação EXISTENTE atualiza o registro no lugar (mesma referência e tamanho),
      // então o índice continuava com a versão ANTIGA e a edição "sumia" ao reabrir o Inventário. Aqui
      // invalidamos o índice sempre que a coleção planoAcao muda, para refletir a edição na hora.
      try { if (window.BI.Acoes && window.BI.Acoes.invalidarIndice) window.BI.Acoes.invalidarIndice(); } catch (e) { /* */ }
      try { atualizarSinoNotificacoes(); } catch (e) { console.error("Sino de notificações (Plano de Ação) falhou:", e); }
    }
    // V 2.99.11 (Alexandre): durante a carga em lote (boot/refresh), apenas atualiza os dados;
    // o render único acontece no sinal "__lote_fim__". Evita 4-5 renders completos em sequência
    // (cada ~1,2s), que no Chrome somavam segundos de travamento ("Página sem resposta").
    try { if (window.BI.DB && window.BI.DB.estado && window.BI.DB.estado.carregandoLote) return; } catch (e) { /* */ }
    agendarRerender();
  }

  // ------------------------------------------------------------------
  // Boot
  // ------------------------------------------------------------------
  // Esconde a tela de carregamento (splash) - chamada no fim de iniciar(),
  // tanto no caminho de sucesso quanto no catch de erro, pra nunca deixar o
  // usuario preso nela. Ver comentario em index.html/.carregando-app no CSS.
  function esconderCarregamento() {
    const carregando = document.getElementById("carregando-app");
    if (carregando) carregando.hidden = true;
  }

  async function iniciar() {
    try {
      // V 1.43.1: o Chart.js NÃO é mais pré-requisito para abrir o sistema. Se
      // ele não carregar (CDN bloqueado, cache antigo, etc.), o SIGE continua
      // abrindo - a tela de login e todos os cadastros funcionam; apenas os
      // gráficos ficam indisponíveis, com um aviso discreto. Antes, um erro aqui
      // impedia até a tela de login de aparecer.
      if (typeof Chart === "undefined") {
        console.warn("SIGE: Chart.js não carregou; o sistema abre sem os gráficos.");
        try { window.BI = window.BI || {}; } catch (e) { /* */ }
      }

      const resp = await fetch("data/mock_data.json");
      if (!resp.ok) throw new Error(`Falha ao buscar data/mock_data.json (HTTP ${resp.status}).`);
      const dados = await resp.json();

      window.BI.dados = dados;
      // Cada campo guarda um ARRAY de valores selecionados (multi-selecao);
      // array vazio = "Todos". Este objeto e compartilhado por Ergo/Med
      // Ocup/Compativeis - o filtro selecionado vale para todas as telas.
      window.BI.filtros = {
        Cliente: [], Unidade: [], Setor: [],
        "Posto Trabalho": [], Cargo: [], Atividade: [], Ano: [], Mes: [], Origem: [],
      };
      window.BI.filtrosPagina = { "Status Restricao": [], "Turno Trabalho": [] };

      const spanData = document.getElementById("data-geracao");
      if (spanData) spanData.textContent = formatarDataBR(dados._meta.gerado_em) + ` (referência de calculo: ${formatarDataBR(hojeMeiaNoite().toISOString().slice(0, 10))})`;

      configurarChartDefaults();
      montarBarraFiltros();
      atualizarOpcoesFiltros();
      montarFiltrosPagina();
      montarAbaReferencia();
      montarCadastros();
      montarSidebarSubnav();
      try { montarSidebarCoordenacao(); } catch (e) { /* Coordenação pode não estar disponível */ }
      try { montarSidebarErgonomista(); } catch (e) { /* aba Ergonomista pode não estar disponível */ }
      try { if (window.BI.atualizarAbaContratos) window.BI.atualizarAbaContratos(); } catch (e) { /* aba Contratos pode não estar disponível */ }
      try { configurarModoApresentacao(); } catch (e) { /* modo apresentação pode não estar disponível */ }
      try { configurarModoDemonstrativo(); } catch (e) { /* modo demonstrativo pode não estar disponível */ }
      configurarSidebar();
      configurarAbas();
      configurarToggleReferencia();
      iniciarCorretorOrtograficoGlobal();
      if (window.BI.Indicadores) window.BI.Indicadores.instalarBotoesInfo();
      if (window.BI.Ajuda) window.BI.Ajuda.montar();
      const spanVersao = document.getElementById("versao-sistema");
      // V 2.90 (Alexandre): 2.90 é o lançamento oficial. O rótulo "· Lançamento oficial" fica no
      // rodapé em toda a linha 2.9x (status do sistema lançado); as atualizações seguem numerando.
      if (spanVersao && window.BI.VERSAO) spanVersao.textContent = "V " + window.BI.VERSAO + (/^2\.9/.test(String(window.BI.VERSAO)) ? " · Lançamento oficial" : "");
      configurarExportacao();
      configurarBarraSuperior();
      configurarPainelFiltros();
      configurarSinoNotificacoes();
      configurarAbsenteismo();
      renderizarTudo();

      // V 1.64 (Alexandre): quando a sessão expira (servidor responde 401 "Não autenticado",
      // ex.: ao enviar foto na AET), mostra um aviso claro no topo com o botão de entrar de novo,
      // em vez do erro cru. Os lançamentos pendentes ficam guardados e sobem após o novo login.
      try { window.BI.DB.aoSessaoExpirada(mostrarAvisoSessaoExpirada); } catch (e) { /* */ }
      const disponivel = await window.BI.DB.iniciar(aoAtualizarColecaoDB);
      atualizarBotoesSomenteLeitura();
      if (!disponivel) {
        console.warn("BI Ergonomia - capacidade 'db' indisponível nesta visualização; cadastros em modo somente leitura (dados fictícios de exemplo).");
      }
      // So depois do iniciar() acima e que window.BI.DB.estado.identidade/
      // telaAcesso existem de verdade (preenchidos so no modo API - ver
      // js/db.js) - decide aqui se mostra a tela de login/bloqueio (cobrindo
      // o app inteiro) e/ou o item de menu "Usuarios".
      configurarTelaAcesso();
      configurarUsuarios();
      configurarPerfilCliente();
      // V 1.35: as sub-abas dependem do perfil (Usuarios, Importar, Editor de texto) - remonta depois do login.
      remontarSubAbas();
      configurarBotaoSair();
      esconderCarregamento();
      // V 1.46 (Alexandre): ao entrar no SIGE (logado e com acesso liberado), abre a aba de Notificações.
      try {
        // V 1.59: Dashboard é a tela inicial (modo API liberado, demo ou offline).
        const ident = window.BI.DB.estado.identidade;
        const bloqueado = window.BI.DB.estado.modoApi && ident && ident.acessoLiberado === false;
        if (!bloqueado) { try { montarDashboard(); } catch (e) { /* */ } ativarAba("dashboard"); }
        // V 1.63 (Alexandre): liga a contabilidade de tempo GERAL do sistema (ativo x ocioso),
        // do login até sair — independente de abrir AEP/AET. Ver js/tempo.js e Coordenação.
        if (!bloqueado && window.BI.Tempo && window.BI.Tempo.iniciarSistema) { try { window.BI.Tempo.iniciarSistema(); } catch (e) { /* */ } }
        // V 2.34 (Alexandre): ao entrar, abre a tela de notificações com as pendências do usuário.
        if (!bloqueado) { try { mostrarNotificacoesAoEntrar(); } catch (e) { /* */ } }
      } catch (e) { /* mantém a aba padrão */ }
      // V 1.63: migra os dados cadastrais do cliente para a unidade (clientes com 1 unidade), em segundo plano.
      try { migrarCadastralParaUnidade(); } catch (e) { /* */ }
    } catch (erro) {
      console.error("BI Ergonomia - erro na inicialização:", erro);
      mostrarErro(erro && erro.message ? erro.message : String(erro));
      esconderCarregamento();
    }
  }

  document.addEventListener("DOMContentLoaded", iniciar);
})();
