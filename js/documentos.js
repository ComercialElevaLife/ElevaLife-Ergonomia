/* ==========================================================================
   S.I.G.E - ElevaLife
   V 2.99.5 (Alexandre): aba DOCUMENTOS.
   Banco de arquivos Word/PDF por cliente, para consulta.
   - Todos veem a aba. O servidor já filtra por permissão:
       • Administrador: todos os clientes.
       • Consultor (ergonomista): só os clientes/unidades a que está vinculado;
         e só pode SUBIR documento nos clientes dele.
       • UsuarioCliente: só os documentos do seu cliente (ou unidade) — somente
         consulta/baixa, não sobe arquivo.
   Coleção "documento": { EmpresaId, Cliente, Unidade?, Nome, Descricao?,
     ArquivoChave, ArquivoNome, ArquivoTipo, _criadoPor, _criadoEm }.
   ========================================================================== */
(function (global) {
  "use strict";
  const BI = (global.BI = global.BI || {});
  const DB = () => BI.DB;
  function h(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  // V 2.99.30 (Alexandre): blinda uma promessa contra travamento — se não resolver em `ms`, rejeita com
  // uma mensagem clara (o botão volta ao normal) em vez de girar "Enviando…" pra sempre. A requisição
  // de fundo pode até completar depois (o doc aparece no próximo carregamento), mas a tela nunca prende.
  function comTimeout(promessa, ms, oque) {
    let t; const limite = new Promise((_, rej) => { t = setTimeout(() => rej(new Error("Tempo esgotado ao " + (oque || "salvar") + ". Verifique a conexão e tente novamente.")), ms); });
    return Promise.race([promessa, limite]).finally(() => clearTimeout(t));
  }

  function ident() { const d = DB(); return (d && d.estado && d.estado.identidade) || null; }
  function papel() { const i = ident(); return i ? i.papel : null; }
  function email() { const i = ident(); return String((i && i.email) || "").toLowerCase(); }
  function ehAdmin() { return papel() === "Administrador"; }
  function ehEquipe() { return papel() === "Administrador" || papel() === "Consultor"; }
  function ehCliente() { return papel() === "UsuarioCliente"; }
  function podeGravar() { const e = DB() && DB().estado; return ehEquipe() && !!(e && e.disponivel && !e.somenteLeitura && e.modoApi); }
  function norm(s) { return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim(); }

  function clientes() {
    return ((BI.dados && BI.dados.cliente) || []).map((c) => ({ id: c.id || c._id, nome: c.Cliente })).filter((c) => c.nome)
      .sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR"));
  }
  function idDoCliente(nome) { const nc = norm(nome); const c = clientes().find((x) => norm(x.nome) === nc); return c ? c.id : ""; }
  function unidadesDoCliente(nome) {
    const nc = norm(nome);
    const set = new Set();
    ((BI.dados && BI.dados.unidade) || []).forEach((u) => { if (norm(u.Cliente) === nc && u.Unidade) set.add(u.Unidade); });
    ((BI.dados && BI.dados.cargo) || []).forEach((c) => { if (norm(c.Cliente) === nc && c.Unidade) set.add(c.Unidade); });
    return Array.from(set).sort((a, b) => String(a).localeCompare(String(b), "pt-BR"));
  }
  function docs() { return (BI.dados && BI.dados.documento) || []; }
  function dataBR(iso) { try { return BI.Datas && BI.Datas.formatarData ? BI.Datas.formatarData(iso) : (iso ? String(iso).slice(0, 10).split("-").reverse().join("/") : ""); } catch (e) { return iso || ""; } }

  const estado = { formAberto: false, filtroCli: "", cli: "", uni: "", nome: "", desc: "", arq: null, enviando: false };

  function render() {
    const host = document.getElementById("aba-documentos");
    if (!host) return;
    host.innerHTML = "";
    if (ehCliente() === false && !ident()) { host.appendChild(cartaoVazio("Entre no sistema para ver os documentos.")); return; }

    const box = h("div", "cartao col-12");
    const cab = h("div", "cadastro-cabecalho");
    cab.appendChild(h("div", "cartao-titulo", "Documentos"));
    if (podeGravar()) {
      const b = h("button", "btn-novo-registro", estado.formAberto ? "Fechar" : "+ Novo documento"); b.type = "button";
      b.addEventListener("click", () => { estado.formAberto = !estado.formAberto; render(); });
      cab.appendChild(b);
    }
    box.appendChild(cab);
    box.appendChild(h("p", "aet-nota", ehEquipe()
      ? "Banco de documentos (Word e PDF) por cliente, para consulta. Você vê e sobe arquivos apenas dos seus clientes."
      : "Documentos disponibilizados pela equipe ElevaLife para o seu acesso. Clique em “Baixar” para abrir."));
    host.appendChild(box);

    if (estado.formAberto && podeGravar()) host.appendChild(formNovo());

    // filtro por cliente (quando há mais de um)
    const todos = docs().slice().sort((a, b) => String(b._criadoEm || "").localeCompare(String(a._criadoEm || "")));
    const clientesDos = Array.from(new Set(todos.map((d) => d.Cliente).filter(Boolean))).sort((a, b) => a.localeCompare(b, "pt-BR"));
    const fbox = h("div", "cartao col-12");
    if (clientesDos.length > 1) {
      const fb = h("div", "contratos-filtros");
      const lab = h("label", "contratos-filtro"); lab.appendChild(h("span", "contratos-filtro-rot", "Cliente"));
      const sel = h("select", "kpi-inp"); const o0 = h("option", null, "Todos"); o0.value = ""; sel.appendChild(o0);
      clientesDos.forEach((c) => { const o = h("option", null, c); o.value = c; if (c === estado.filtroCli) o.selected = true; sel.appendChild(o); });
      sel.addEventListener("change", () => { estado.filtroCli = sel.value; render(); });
      lab.appendChild(sel); fb.appendChild(lab); fbox.appendChild(fb);
    }
    const lista = todos.filter((d) => !estado.filtroCli || d.Cliente === estado.filtroCli);
    if (!lista.length) { fbox.appendChild(h("div", "coord-vazio", "Nenhum documento disponível.")); host.appendChild(fbox); return; }

    const wrap = h("div", "tabela-scroll"); const tb = h("table", "tabela-dados");
    const thead = h("thead"); const tr0 = h("tr");
    ["Cliente", "Unidade", "Documento", "Descrição", "Enviado", ""].forEach((t) => tr0.appendChild(h("th", null, t)));
    thead.appendChild(tr0); tb.appendChild(thead);
    const tbody = h("tbody");
    lista.forEach((d) => {
      const id = d._id || d.id;
      const tr = h("tr");
      tr.appendChild(h("td", null, d.Cliente || "—"));
      tr.appendChild(h("td", null, d.Unidade || "—"));
      const tdNome = h("td"); tdNome.appendChild(h("strong", null, d.Nome || d.ArquivoNome || "Documento"));
      if (d.ArquivoNome) tdNome.appendChild(h("div", "aet-nota", d.ArquivoNome));
      tr.appendChild(tdNome);
      tr.appendChild(h("td", null, d.Descricao || "—"));
      tr.appendChild(h("td", null, dataBR(d._criadoEm) + (d._criadoPor ? " · " + d._criadoPor : "")));
      const tdA = h("td", "aet-acoes-linha");
      if (d.ArquivoChave) {
        const bBaixar = h("button", "btn-cad-secundario", "⬇ Baixar"); bBaixar.type = "button";
        bBaixar.addEventListener("click", () => baixar(d));
        tdA.appendChild(bBaixar);
      }
      if (podeGravar() && (ehAdmin() || norm(d._criadoPor) === norm(email()))) {
        const bX = h("button", "btn-excluir", "Excluir"); bX.type = "button";
        bX.addEventListener("click", () => excluir(d));
        tdA.appendChild(bX);
      }
      tr.appendChild(tdA);
      tbody.appendChild(tr);
    });
    tb.appendChild(tbody); wrap.appendChild(tb); fbox.appendChild(wrap);
    host.appendChild(fbox);
  }

  function cartaoVazio(txt) { const c = h("div", "cartao col-12"); c.appendChild(h("div", "coord-vazio", txt)); return c; }

  function formNovo() {
    const box = h("div", "cartao col-12");
    box.appendChild(h("div", "cartao-titulo", "Novo documento"));
    const grade = h("div", "aet-grade");
    // Cliente
    const campoCli = h("label", "aet-campo"); campoCli.appendChild(h("span", "aet-rot", "Cliente *"));
    const selCli = h("select"); const o0 = h("option", null, "Selecione…"); o0.value = ""; selCli.appendChild(o0);
    clientes().forEach((c) => { const o = h("option", null, c.nome); o.value = c.nome; if (c.nome === estado.cli) o.selected = true; selCli.appendChild(o); });
    selCli.value = estado.cli || "";
    selCli.addEventListener("change", () => { estado.cli = selCli.value; estado.uni = ""; encherUni(); });
    campoCli.appendChild(selCli); grade.appendChild(campoCli);
    // Unidade (opcional)
    const campoUni = h("label", "aet-campo"); campoUni.appendChild(h("span", "aet-rot", "Unidade (opcional — deixe vazio p/ o cliente todo)"));
    const selUni = h("select"); campoUni.appendChild(selUni); grade.appendChild(campoUni);
    function encherUni() {
      selUni.innerHTML = ""; const u0 = h("option", null, "Cliente todo"); u0.value = ""; selUni.appendChild(u0);
      unidadesDoCliente(estado.cli).forEach((u) => { const o = h("option", null, u); o.value = u; if (u === estado.uni) o.selected = true; selUni.appendChild(o); });
      selUni.value = estado.uni || "";
    }
    encherUni();
    selUni.addEventListener("change", () => { estado.uni = selUni.value; });
    // Nome
    const campoNome = h("label", "aet-campo aet-campo--largo"); campoNome.appendChild(h("span", "aet-rot", "Nome do documento *"));
    const iNome = h("input"); iNome.type = "text"; iNome.value = estado.nome || ""; iNome.placeholder = "Ex.: Procedimento de movimentação manual de cargas";
    iNome.addEventListener("input", () => { estado.nome = iNome.value; }); campoNome.appendChild(iNome); grade.appendChild(campoNome);
    // Descrição
    const campoDesc = h("label", "aet-campo aet-campo--largo"); campoDesc.appendChild(h("span", "aet-rot", "Descrição (opcional)"));
    const ta = h("textarea"); ta.rows = 2; ta.value = estado.desc || ""; ta.placeholder = "Breve descrição para quem for consultar";
    ta.style.cssText = "width:100%;padding:6px 8px;border:1px solid var(--linha,#e5d8d8);border-radius:6px;font:inherit";
    ta.addEventListener("input", () => { estado.desc = ta.value; }); campoDesc.appendChild(ta); grade.appendChild(campoDesc);
    box.appendChild(grade);
    // Arquivo
    const campoArq = h("div", "case-up"); campoArq.appendChild(h("div", "aet-rot", "Arquivo Word (.doc/.docx) ou PDF *"));
    const inp = h("input"); inp.type = "file"; inp.accept = ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    inp.addEventListener("change", () => { estado.arq = (inp.files && inp.files[0]) || null; });
    campoArq.appendChild(inp); box.appendChild(campoArq);
    // salvar
    const rod = h("div", "case-acoes"); const msg = h("span", "aet-nota"); msg.style.margin = "0";
    const bSalvar = h("button", "btn-cad-primario", estado.enviando ? "Enviando…" : "Enviar documento"); bSalvar.type = "button"; bSalvar.disabled = estado.enviando;
    bSalvar.addEventListener("click", async () => {
      if (!podeGravar()) { msg.textContent = "Sem permissão para enviar."; msg.style.color = "#C62828"; return; }
      if (!String(estado.cli || "").trim()) { msg.textContent = "Escolha o cliente."; msg.style.color = "#C62828"; return; }
      const cid = idDoCliente(estado.cli);
      if (!cid) { msg.textContent = "Cliente não encontrado no cadastro."; msg.style.color = "#C62828"; return; }
      if (!String(estado.nome || "").trim()) { msg.textContent = "Dê um nome ao documento."; msg.style.color = "#C62828"; return; }
      const f = estado.arq;
      if (!f) { msg.textContent = "Anexe o arquivo (Word ou PDF)."; msg.style.color = "#C62828"; return; }
      const nomeL = String(f.name || "").toLowerCase();
      if (!/\.(pdf|docx?|)$/.test(nomeL) || /\.(exe|js|html?|zip)$/.test(nomeL)) { /* checagem leve; o servidor valida o tipo */ }
      estado.enviando = true; bSalvar.disabled = true; msg.style.color = "#1E6B44"; msg.textContent = "Enviando… (pode levar alguns segundos)";
      try {
        // V 2.99.30 (Alexandre): upload e gravação com timeout — nunca ficam "Enviando…" pra sempre.
        const r = await comTimeout(DB().enviarArquivo("documento", cid, f), 150000, "enviar o arquivo");
        const chave = (r && r.chave) ? r.chave : r;
        const doc = {
          EmpresaId: cid, Cliente: String(estado.cli).trim(), Unidade: estado.uni || "",
          Nome: String(estado.nome).trim(), Descricao: String(estado.desc || "").trim(),
          ArquivoChave: chave, ArquivoNome: f.name || "", ArquivoTipo: f.type || "",
        };
        await comTimeout(DB().salvar("documento", null, doc, true), 45000, "salvar o documento");
        // V 2.99.23 (Alexandre): NÃO recarregar a coleção aqui. O salvar() já inseriu o documento
        // recém-criado no cache local (atualizarRegistroLocal, com o id retornado pelo servidor).
        // O recarregar lia a coleção inteira do Cosmos logo depois e, por consistência de sessão
        // entre instâncias da Function, podia cair numa réplica SEM o doc recém-gravado, sobrescrevendo
        // o cache bom — o documento "salvava e sumia". Mesmo bug/solução da agenda (ver agenda-ergo.js).
        estado.formAberto = false; estado.nome = ""; estado.desc = ""; estado.arq = null; estado.enviando = false;
        if (BI.avisar) BI.avisar("Documento enviado.");
        render();
      } catch (e) { console.error("documento salvar", e); estado.enviando = false; msg.textContent = "Erro ao enviar: " + (e && e.message ? e.message : e); msg.style.color = "#C62828"; bSalvar.disabled = false; }
    });
    const bCanc = h("button", "btn-cad-secundario", "Cancelar"); bCanc.type = "button"; bCanc.addEventListener("click", () => { estado.formAberto = false; render(); });
    rod.appendChild(bSalvar); rod.appendChild(bCanc); rod.appendChild(msg); box.appendChild(rod);
    return box;
  }

  function baixar(d) {
    try {
      const url = DB().urlArquivo(d.ArquivoChave);
      const a = document.createElement("a"); a.href = url; a.download = d.ArquivoNome || d.Nome || ""; a.target = "_blank"; a.rel = "noopener";
      document.body.appendChild(a); a.click(); a.remove();
    } catch (e) { window.alert("Não foi possível abrir o documento: " + (e && e.message ? e.message : e)); }
  }

  async function excluir(d) {
    if (!podeGravar()) return;
    if (!(ehAdmin() || norm(d._criadoPor) === norm(email()))) return;
    if (!window.confirm(`Excluir o documento "${d.Nome || d.ArquivoNome || ""}"? Esta ação não pode ser desfeita.`)) return;
    // V 2.99.23 (Alexandre): sem recarregar — excluir() já remove do cache local (removerRegistroLocal).
    // O recarregar podia re-ler réplica stale que ainda tinha o doc e "ressuscitá-lo" na tela.
    try { await DB().excluir("documento", d._id || d.id); render(); }
    catch (e) { window.alert("Não foi possível excluir: " + (e && e.message ? e.message : e)); }
  }

  BI.Documentos = { render };
})(window);
