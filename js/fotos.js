/* ==========================================================================
   S.I.G.E - ElevaLife · V 1.38
   Preparo das fotos antes do envio (AET, AEP, imagens de exemplo das acoes e
   evidencias do Plano de Acao) - pedido do Alexandre, 09/10/2026:
   "Durante a inclusao das imagens realizar a identificacao dos rostos e
   desfocar/cobrir para manter anonimo a identificacao das pessoas".

     BI.Fotos.preparar(arquivo)  -> File pronto (ou null se o usuario cancelar)
     BI.Fotos.prepararLista(arquivos) -> [File]

   1) reduz a foto (ate 1920 px no maior lado, JPEG 85%);
   2) detecta os rostos no proprio navegador (face-api / SSD MobileNet v1,
      arquivos em vendor/face-api - nada sai do aparelho);
   3) mostra a conferencia: os rostos encontrados aparecem marcados; o usuario
      remove marcacoes erradas (clique), marca rostos que nao foram achados
      (arrastar) e escolhe desfocar (mosaico) ou cobrir (tarja). Sem modelo
      (sem internet na primeira vez), a conferencia abre so com a marcacao manual;
   4) aplica o desfoque/tarja nos pixels da imagem enviada (o original nao e guardado).
   ========================================================================== */
(function (g) {
  "use strict";
  const BI = (g.BI = g.BI || {});
  const BASE = "vendor/face-api/";
  const LADO_MAX = 1920;
  let carregando = null; // Promise do modelo
  let automatico = false; // "aplicar automaticamente nas proximas" (vale na selecao atual)

  function carregarModelo() {
    if (carregando) return carregando;
    carregando = new Promise((ok, falha) => {
      const pronto = async () => {
        try {
          const fa = g.faceapi;
          let okB = false; for (const be of ["webgl", "wasm", "cpu"]) { try { if (await fa.tf.setBackend(be)) { okB = true; break; } } catch (e) { /* tenta o proximo */ } }
          if (!okB) throw new Error("sem backend de cálculo");
          await fa.tf.ready();
          await fa.nets.ssdMobilenetv1.loadFromUri(BASE);
          ok(fa);
        } catch (e) { carregando = null; falha(e); }
      };
      if (g.faceapi) { pronto(); return; }
      const s = document.createElement("script"); s.src = BASE + "face-api.js"; s.async = true;
      s.onload = pronto; s.onerror = () => { carregando = null; falha(new Error("não foi possível carregar o detector de rostos")); };
      document.head.appendChild(s);
    });
    return carregando;
  }

  // V 1.96 (Alexandre): gira um canvas 90° no sentido horário (devolve um novo canvas).
  function rotacionar90(cv) {
    const r = document.createElement("canvas");
    r.width = cv.height; r.height = cv.width;
    const cx = r.getContext("2d");
    // V 2.68 (Alexandre): save/restore ZERA a transformação ao final. Sem isso, o contexto
    // do canvas girado ficava com a rotação de 90° ativa; depois, ao GRAVAR, o aplicar()
    // desenhava o desfoque nesse mesmo contexto e ele saía girado/fora do lugar (na
    // conferência o preview usava uma cópia limpa, por isso aparecia certo e só "fugia" ao salvar).
    cx.save(); cx.translate(r.width, 0); cx.rotate(Math.PI / 2); cx.drawImage(cv, 0, 0); cx.restore();
    return r;
  }
  // Transforma as caixas (rostos marcados) junto com um giro de 90° horário.
  // alturaAntiga = altura do canvas ANTES do giro.
  function girarCaixas90(caixas, alturaAntiga) {
    return (caixas || []).map((c) => ({ x: alturaAntiga - (c.y + c.h), y: c.x, w: c.h, h: c.w, auto: c.auto }));
  }
  // V 1.96 (Alexandre): toda foto inserida no sistema fica na HORIZONTAL (paisagem).
  // Se vier em pé (retrato), gira 90° para deitar. O usuário pode ajustar depois com o
  // botão "Girar" na conferência (ao criar/editar as análises).
  function autoParaHorizontal(cv) { return cv.height > cv.width ? rotacionar90(cv) : cv; }

  async function imagemDe(arquivo) {
    const url = URL.createObjectURL(arquivo);
    try {
      const im = await new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => falha(new Error("imagem inválida")); i.src = url; });
      const k = Math.min(1, LADO_MAX / Math.max(im.naturalWidth, im.naturalHeight));
      const cv = document.createElement("canvas"); cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
      const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
      return autoParaHorizontal(cv);
    } finally { URL.revokeObjectURL(url); }
  }

  async function detectar(cv) {
    const fa = await carregarModelo();
    const r = await fa.detectAllFaces(cv, new fa.SsdMobilenetv1Options({ minConfidence: 0.35, maxResults: 50 }));
    // amplia a caixa para cobrir a cabeca (cabelo, orelhas, queixo)
    return (r || []).map((d) => { const b = d.box; const mx = b.width * 0.25, my = b.height * 0.3; return { x: Math.max(0, b.x - mx), y: Math.max(0, b.y - my * 1.2), w: Math.min(cv.width, b.width + 2 * mx), h: Math.min(cv.height, b.height + my * 2), auto: true }; });
  }

  // Desfoque em mosaico (funciona em todos os navegadores, inclusive iPad) ou tarja solida.
  function aplicar(cv, caixas, modo) {
    const cx = cv.getContext("2d");
    // V 2.68 (Alexandre): GARANTE transformação neutra antes de desenhar o desfoque. Blindagem
    // extra: se o canvas chegar com qualquer transform residual (ex.: de um giro), o desfoque
    // sairia girado/fora do lugar ao gravar a foto. Com isto, ele é sempre gravado no lugar certo.
    try { cx.setTransform(1, 0, 0, 1, 0, 0); } catch (e) { /* navegadores muito antigos */ }
    caixas.forEach((c) => {
      const x = Math.max(0, Math.floor(c.x)), y = Math.max(0, Math.floor(c.y)), w = Math.min(cv.width - x, Math.ceil(c.w)), h = Math.min(cv.height - y, Math.ceil(c.h));
      if (w < 2 || h < 2) return;
      cx.save(); cx.beginPath(); cx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); cx.clip();
      if (modo === "tarja") { cx.fillStyle = "#2b2b2b"; cx.fillRect(x, y, w, h); }
      else {
        const bloco = Math.max(6, Math.round(Math.max(w, h) / 9));
        const pw = Math.max(1, Math.round(w / bloco)), ph = Math.max(1, Math.round(h / bloco));
        const t = document.createElement("canvas"); t.width = pw; t.height = ph; const tx = t.getContext("2d"); tx.imageSmoothingEnabled = true; tx.drawImage(cv, x, y, w, h, 0, 0, pw, ph);
        cx.imageSmoothingEnabled = false; cx.drawImage(t, 0, 0, pw, ph, x, y, w, h);
        if ("filter" in cx) { cx.filter = `blur(${Math.max(4, Math.round(bloco / 2))}px)`; cx.drawImage(cv, x, y, w, h, x, y, w, h); cx.filter = "none"; }
      }
      cx.restore();
    });
  }

  // Conferencia: devolve { caixas, modo } ou null (cancelado)
  function conferir(cv, caixas, nome, aviso, restantes) {
    return new Promise((resolver) => {
      const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
      const fundo = h("div", "aet-modal-fundo fotos-anon-fundo"); const cx0 = h("div", "aet-modal fotos-anon"); fundo.appendChild(cx0);
      cx0.appendChild(h("div", "aet-modal-titulo", "Anonimizar rostos – " + nome));
      cx0.appendChild(h("div", "aet-nota", (aviso ? aviso + " " : "") + "Os rostos encontrados já estão marcados. Para desfocar outro rosto, TOQUE (ou clique) em cima dele — o desfoque aparece ali; para uma área maior, arraste sobre a foto. Para APAGAR um desfoque, toque no botão vermelho ✕ da marcação (ou use “Desfazer último” / “Limpar marcações”). A foto é enviada já com os rostos desfocados ou cobertos."));
      let modo = "desfocar";
      const barraModo = h("div", "fotos-anon-modo");
      [["desfocar", "Desfocar"], ["tarja", "Cobrir com tarja"]].forEach(([v, t]) => { const l = h("label", "aet-radio"); const r = h("input"); r.type = "radio"; r.name = "anon-modo"; r.value = v; r.checked = v === modo; r.addEventListener("change", () => { modo = v; desenhar(); }); l.appendChild(r); l.appendChild(h("span", null, t)); barraModo.appendChild(l); });
      // V 1.96 (Alexandre): botão para girar a foto 90° (as fotos entram na horizontal;
      // aqui o usuário ajusta a orientação ao criar/editar a análise).
      const bGirar = h("button", "btn-cad-secundario fotos-anon-girar", "⟳ Girar 90°"); bGirar.type = "button";
      bGirar.addEventListener("click", () => {
        const altura = trabalho.height;
        trabalho = rotacionar90(trabalho);
        for (let i = 0; i < lista.length; i++) lista[i] = girarCaixas90([lista[i]], altura)[0];
        tela.width = trabalho.width; tela.height = trabalho.height;
        desenhar();
      });
      barraModo.appendChild(bGirar);
      // V 2.60 (Alexandre): remover desfoque/marcação feito errado — desfazer o último ou limpar todos.
      // (Além de clicar numa marcação para retirá-la.)
      const bDesfazer = h("button", "btn-cad-secundario fotos-anon-undo", "↶ Desfazer último"); bDesfazer.type = "button";
      bDesfazer.title = "Remove a última marcação (desfoque/tarja) que você adicionou.";
      bDesfazer.addEventListener("click", () => { if (lista.length) { lista.pop(); desenhar(); } });
      barraModo.appendChild(bDesfazer);
      const bLimpar = h("button", "btn-cad-secundario fotos-anon-limpar", "🗑 Limpar marcações"); bLimpar.type = "button";
      bLimpar.title = "Remove TODAS as marcações (desfoque/tarja) desta foto.";
      bLimpar.addEventListener("click", () => { if (lista.length && window.confirm("Remover todas as marcações de desfoque/tarja desta foto?")) { lista.length = 0; desenhar(); } });
      barraModo.appendChild(bLimpar);
      const cont = h("span", "fotos-anon-cont"); barraModo.appendChild(cont); cx0.appendChild(barraModo);
      let trabalho = cv; // canvas de trabalho (pode ser girado pelo usuário)
      const tela = h("canvas", "fotos-anon-tela"); tela.width = cv.width; tela.height = cv.height; cx0.appendChild(tela);
      const ctx = tela.getContext("2d");
      const lista = caixas.slice();
      // V 2.63 (Alexandre): cada marcação ganha um botão ✕ bem visível para APAGAR aquele
      // desfoque com um toque (antes dependia de tocar exatamente dentro da marcação; quando
      // o detector automático marcava um "rosto" errado - p.ex. no meio da foto do veículo -
      // o ergonomista não conseguia remover e esse desfoque sobrava no meio da imagem).
      const raioH = () => Math.max(20, Math.round(Math.max(trabalho.width, trabalho.height) * 0.032));
      const handleDe = (c) => { const r = raioH(); return { hx: Math.min(trabalho.width - r - 2, c.x + c.w), hy: Math.max(r + 2, c.y), r }; };
      const noHandle = (p) => lista.findIndex((c) => { const H = handleDe(c); return Math.hypot(p.x - H.hx, p.y - H.hy) <= H.r * 1.35; });
      function desenhar(arrasto) {
        ctx.drawImage(trabalho, 0, 0);
        const tmp = document.createElement("canvas"); tmp.width = trabalho.width; tmp.height = trabalho.height; tmp.getContext("2d").drawImage(trabalho, 0, 0); aplicar(tmp, lista, modo); ctx.drawImage(tmp, 0, 0);
        ctx.lineWidth = Math.max(3, trabalho.width / 300); lista.forEach((c) => { ctx.strokeStyle = c.auto ? "#00c853" : "#ffab00"; ctx.strokeRect(c.x, c.y, c.w, c.h); });
        if (arrasto) { ctx.strokeStyle = "#ffab00"; ctx.setLineDash([10, 6]); ctx.strokeRect(arrasto.x, arrasto.y, arrasto.w, arrasto.h); ctx.setLineDash([]); }
        // botão ✕ (apagar) em cada marcação
        lista.forEach((c) => {
          const H = handleDe(c);
          ctx.beginPath(); ctx.arc(H.hx, H.hy, H.r, 0, Math.PI * 2);
          ctx.fillStyle = "#d32f2f"; ctx.fill();
          ctx.lineWidth = Math.max(2, H.r * 0.16); ctx.strokeStyle = "#fff"; ctx.stroke();
          const d = H.r * 0.42; ctx.beginPath(); ctx.lineWidth = Math.max(2.5, H.r * 0.22); ctx.lineCap = "round";
          ctx.moveTo(H.hx - d, H.hy - d); ctx.lineTo(H.hx + d, H.hy + d);
          ctx.moveTo(H.hx + d, H.hy - d); ctx.lineTo(H.hx - d, H.hy + d); ctx.stroke(); ctx.lineCap = "butt";
        });
        cont.textContent = lista.length ? `${lista.length} rosto(s) marcado(s)` : "Nenhum rosto marcado";
        bDesfazer.disabled = bLimpar.disabled = !lista.length;
      }
      const pos = (ev) => { const r = tela.getBoundingClientRect(); const p = ev.touches ? ev.touches[0] : ev; return { x: (p.clientX - r.left) * tela.width / r.width, y: (p.clientY - r.top) * tela.height / r.height }; };
      let ini = null, atual = null;
      const comeca = (ev) => { ev.preventDefault(); ini = pos(ev); atual = null; };
      const move = (ev) => { if (!ini) return; ev.preventDefault(); const p = pos(ev); atual = { x: Math.min(ini.x, p.x), y: Math.min(ini.y, p.y), w: Math.abs(p.x - ini.x), h: Math.abs(p.y - ini.y) }; desenhar(atual); };
      const fim = (ev) => {
        if (!ini) return; ev.preventDefault();
        const arrastou = atual && atual.w > 8 && atual.h > 8;
        // V 2.63: toque no botão ✕ de uma marcação apaga aquela marcação (prioridade sobre tudo)
        if (!arrastou) { const ih = noHandle(ini); if (ih >= 0) { lista.splice(ih, 1); ini = null; atual = null; desenhar(); return; } }
        if (arrastou) {
          // arraste: marca a área desenhada
          lista.push(Object.assign({ auto: false }, atual));
        } else {
          // V 2.61 (Alexandre): toque/clique simples. Se caiu EM CIMA de uma marcação, remove-a;
          // se caiu numa área livre, ADICIONA um desfoque ali (antes só o arraste adicionava, então
          // quem tocava no rosto não conseguia desfocar e sobrava só o rosto detectado no centro).
          const i = lista.findIndex((c) => ini.x >= c.x && ini.x <= c.x + c.w && ini.y >= c.y && ini.y <= c.y + c.h);
          if (i >= 0) lista.splice(i, 1);
          else { const lado = Math.round(Math.min(trabalho.width, trabalho.height) * 0.18); lista.push({ auto: false, x: Math.max(0, ini.x - lado / 2), y: Math.max(0, ini.y - lado / 2), w: lado, h: lado }); }
        }
        ini = null; atual = null; desenhar();
      };
      tela.addEventListener("mousedown", comeca); tela.addEventListener("mousemove", move); g.addEventListener("mouseup", fim);
      tela.addEventListener("touchstart", comeca, { passive: false }); tela.addEventListener("touchmove", move, { passive: false }); tela.addEventListener("touchend", fim);
      const barra = h("div", "reav-barra");
      const fechar = (r) => { g.removeEventListener("mouseup", fim); fundo.remove(); resolver(r); };
      const bC = h("button", "btn-cad-secundario", "Não enviar esta foto"); bC.type = "button"; bC.addEventListener("click", () => fechar(null));
      const bA = h("button", "btn-cad-secundario", `Confirmar esta e anonimizar as próximas (${restantes}) automaticamente`); bA.type = "button"; bA.hidden = !restantes; bA.addEventListener("click", () => { automatico = true; fechar({ caixas: lista, modo, cv: trabalho }); });
      const bO = h("button", "btn-cad-primario", "Confirmar e enviar"); bO.type = "button"; bO.addEventListener("click", () => fechar({ caixas: lista, modo, cv: trabalho }));
      barra.appendChild(bC); barra.appendChild(bA); barra.appendChild(bO); cx0.appendChild(barra);
      document.body.appendChild(fundo); desenhar();
    });
  }

  function paraArquivo(cv, nome) {
    return new Promise((ok) => cv.toBlob((b) => ok(new File([b], String(nome || "foto").replace(/\.(png|jpe?g)$/i, "") + ".jpg", { type: "image/jpeg" })), "image/jpeg", 0.85));
  }

  let modoAuto = "desfocar";
  async function preparar(arquivo, restantes) {
    if (!arquivo || !/^image\/(jpeg|png)$/.test(arquivo.type)) return arquivo;
    let cv; try { cv = await imagemDe(arquivo); } catch (e) { return arquivo; }
    let caixas = [], aviso = "";
    try { caixas = await detectar(cv); } catch (e) { aviso = "O detector automático de rostos não está disponível agora (" + (e && e.message ? e.message : e) + "): marque os rostos manualmente."; }
    let r;
    if (automatico && !aviso) r = { caixas, modo: modoAuto };
    else { r = await conferir(cv, caixas, arquivo.name, aviso, restantes || 0); if (r) modoAuto = r.modo; }
    if (!r) return null;
    const cvFinal = r.cv || cv; // o usuário pode ter girado a foto na conferência
    aplicar(cvFinal, r.caixas, r.modo);
    return paraArquivo(cvFinal, arquivo.name);
  }
  async function prepararLista(arquivos) {
    automatico = false; const out = []; const l = Array.from(arquivos || []);
    for (let i = 0; i < l.length; i++) { const f = await preparar(l[i], l.length - 1 - i); if (f) out.push(f); }
    automatico = false; return out;
  }

  // V 1.44: anonimização AUTOMÁTICA (sem a janela de conferência) - para lotes de
  // importação (AET Word/PDF e laudo da AEP), onde abrir uma conferência por foto
  // seria inviável. Detecta os rostos e desfoca; sem modelo disponível, devolve a
  // foto reduzida (não dá para borrar sem detectar, mas segue reduzida).
  async function prepararAuto(arquivo) {
    if (!arquivo || !/^image\/(jpeg|png)$/.test(arquivo.type)) return arquivo;
    let cv; try { cv = await imagemDe(arquivo); } catch (e) { return arquivo; }
    let caixas = []; try { caixas = await detectar(cv); } catch (e) { caixas = []; }
    if (caixas.length) aplicar(cv, caixas, "desfocar");
    return paraArquivo(cv, arquivo.name);
  }
  async function prepararListaAuto(arquivos) {
    const out = []; for (const a of Array.from(arquivos || [])) out.push(await prepararAuto(a)); return out;
  }
  BI.Fotos = { preparar: (a) => prepararLista([a]).then((l) => l[0] || null), prepararLista, prepararAuto, prepararListaAuto, carregarModelo, _aplicar: aplicar, _detectar: detectar, _imagemDe: imagemDe };
})(window);
