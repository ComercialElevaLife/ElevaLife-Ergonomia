/* ==========================================================================
   S.I.G.E - ElevaLife · V 1.34
   Laudo da AET (modelo AET ElevaLife 2026) no padrao de laudo ElevaLife
   (mesma capa, sumario, cabecalho/rodape, cores, assinaturas e QR Code dos
   demais laudos). PDF por BI.LaudoBlocos e Word por BI.LaudoDocx.deBlocos.

   Abrangencia pelo filtro geral (empresa toda, unidade, setor/GHE, cargo ou
   posto): uma secao "Setor – Posto – Cargo" por AET, com foto geral e fotos de
   cada atividade, fatores (risco atual do Inventario), ferramentas (memorial
   de calculo), recomendacoes e diagnostico global. Os textos fixos ficam no
   Editor de Texto (campos "AET ...").
   ========================================================================== */
(function (g) {
  "use strict";
  const BI = (g.BI = g.BI || {});
  const Calc = () => BI.Calc;

  // ------------------------------------------------------------------ textos padrao (Editor de Texto)
  const PADRAO = {
    "AET Apresentacao": "Este documento foi desenvolvido pela ElevaLife, devido à necessidade de um estudo das condições ergonômicas do trabalho das atividades desenvolvidas na empresa **{cliente}** – {unidade}, contemplando {escopo}.",
    "AET Fundamentacao": "O termo ergonomia, formado pelas palavras do grego ergon (trabalho) e nomos (regras, leis), foi proposto em 1857 pelo naturalista polonês Wojciech Jastrzebowski, usado pela primeira vez em 1949 pelo inglês Murrell e adotado oficialmente nesse mesmo ano pela Ergonomics Research Society, da Inglaterra.\n\nA Análise Ergonômica do Trabalho (AET) orienta modificações ou adaptações que possam garantir o exercício do trabalho em condições de conforto e qualidade, sem comprometimento da saúde e da segurança do trabalhador.\n\nDentro do contexto, é importante saber que a intervenção ergonômica depende da problemática a ser estudada, ou seja, ela é orientada pelos fatores de risco existentes nos postos de trabalho. Citamos aqui alguns dos aspectos que a ergonomia engloba enquanto intervenção:",
    "AET Aspectos": "Posturas e movimentos\nAntropometria\nDispositivos, equipamentos, controles e mostradores\nLevantamento e carregamento de peso\nDistúrbios osteomusculares relacionados ao trabalho (DORT)\nArranjo físico (layout)\nOrganização do trabalho\nFatores de exposições ambientais\nTrabalho em turnos e noturno",
    "AET Fatores Intro": "Devemos considerar os fatores e as características que podem interferir para que a atividade desempenhada num determinado posto de trabalho provoque maior ou menor intensidade de desgaste ao trabalhador, em função das cargas exigidas por aquela atividade: a organização do trabalho, o posto de trabalho, a população trabalhadora e o ambiente físico.",
    "AET Demanda": "Este documento, intitulado Análise Ergonômica do Trabalho, tem por finalidade não só atender às exigências legais (NR-17), como também identificar as condições de trabalho nas dependências da **{cliente}** de modo a estabelecer parâmetros que permitam a adaptação dessas condições às características psicofisiológicas dos trabalhadores, proporcionando o máximo de conforto, segurança e desempenho eficiente.\n\nAs condições de trabalho incluem aspectos relacionados ao levantamento, transporte e descarga de materiais, aos movimentos repetitivos, ao mobiliário, aos equipamentos e às condições ambientais dos postos de trabalho e à própria organização do trabalho.\n\nPortanto, este documento está embasado, principalmente, na Norma Regulamentadora NR-17 – Ergonomia.",
    "AET Demanda Topicos": "Atender ao prescrito pela Norma Regulamentadora 17 (NR-17 – Ergonomia), atualizada pela Portaria MTP nº 423, de 7 de outubro de 2021, que no item 17.1 preconiza: “Esta Norma Regulamentadora visa estabelecer as diretrizes e os requisitos que permitam a adaptação das condições de trabalho às características psicofisiológicas dos trabalhadores, de modo a proporcionar conforto, segurança, saúde e desempenho eficiente no trabalho”.\nIdentificar possíveis fatores de risco para a saúde dos trabalhadores, buscando melhorar a qualidade de vida, o conforto e a eficiência dos trabalhadores e diminuir a possibilidade de adoecimento.",
    "AET Metodos Intro": "O trabalho foi realizado por {executor}{executorDados}{responsavelTxt}.\n\nAbaixo são relatados os métodos e as metodologias utilizados para a Análise Ergonômica do Trabalho das atividades desenvolvidas, enfatizando os quatro focos da ergonomia: organização do trabalho, posto de trabalho, população trabalhadora e ambiente físico.",
    "AET Organizacao": "**Métodos utilizados:** entrevista formal e informal e observação.\n\n**Metodologia:** a análise da organização do trabalho teve como objetivo conhecer o sistema de funcionamento, a jornada de trabalho das funções, o ritmo de trabalho, as pausas utilizadas, as necessidades fisiológicas, o enriquecimento da tarefa e as necessidades referidas pelos empregados. Entrevistas informais foram realizadas junto aos trabalhadores, que relataram o funcionamento da sua atividade e seus relatos pessoais e específicos quanto às atividades em análise.",
    "AET Posto": "**Métodos utilizados:** observação, medições, entrevista informal, fotos e filmagens.\n\n**Metodologia:** a análise do posto de trabalho foi realizada estudando as ferramentas de trabalho, o mobiliário, as dimensões e o posicionamento do trabalhador frente ao posto de trabalho ou à atividade realizada.",
    "AET Populacao": "**Métodos utilizados:** entrevista informal, questionário, observação, consulta dos dados de saúde, motivos de afastamento e absenteísmo, fotos, filmagens, avaliação biomecânica e aplicação de metodologias reconhecidas internacionalmente em ergonomia.\n\n**Metodologia:** a análise da população trabalhadora foi realizada por meio de uma avaliação biomecânica que considera os grupos musculares utilizados, o ângulo dos movimentos realizados e a repetitividade das tarefas; o ciclo de trabalho foi verificado, assim como o uso de força muscular durante as atividades. As ferramentas aplicadas apresentam o resultado em pontuação, identificando os riscos analisados.",
    "AET Ambiente": "**Métodos utilizados:** observação, medições ambientais e entrevista informal.\n\n**Metodologia:** a análise do ambiente físico foi realizada de modo qualitativo e quantitativo, observando a disposição e o tipo de iluminação, o tipo de piso e paredes, a higienização, a ventilação, as cores e as medições ambientais por uso de aparelhos.",
    "AET Iluminacao": "17.8.1 Em todos os locais e situações de trabalho deve haver iluminação, natural ou artificial, geral ou suplementar, apropriada à natureza da atividade.\n17.8.2 A iluminação deve ser projetada e instalada de forma a evitar ofuscamento, reflexos incômodos, sombras e contrastes excessivos.\n17.8.3 Em todos os locais e situações de trabalho internos, deve haver iluminação em conformidade com os níveis mínimos de iluminamento estabelecidos na Norma de Higiene Ocupacional nº 11 (NHO 11) da Fundacentro – Avaliação dos Níveis de Iluminamento em Ambientes Internos de Trabalho, versão 2018.",
    "AET Acustico": "17.8.4 Nos locais de trabalho em ambientes internos onde são executadas atividades que exijam manutenção da solicitação intelectual e atenção constantes, devem ser adotadas medidas de conforto acústico e de conforto térmico.\n17.8.4.1 A organização deve adotar medidas de controle do ruído nos ambientes internos com a finalidade de proporcionar conforto acústico nas situações de trabalho.\n17.8.4.1.2 Para os demais casos, o nível de ruído de fundo aceitável para efeito de conforto acústico será de até 65 dB(A), nível de pressão sonora contínuo equivalente ponderado em A e no circuito de resposta Slow (S).",
    "AET Termico": "17.8.4.2 A organização deve adotar medidas de controle da temperatura, da velocidade do ar e da umidade com a finalidade de proporcionar conforto térmico nas situações de trabalho, observando-se o parâmetro de faixa de temperatura do ar entre 18 e 25 °C para ambientes climatizados.\n17.8.4.2.1 Devem ser adotadas medidas de controle da ventilação ambiental para minimizar a ocorrência de correntes de ar aplicadas diretamente sobre os trabalhadores.",
    "AET Ambiente Fecho": "Os resultados obtidos nas medições encontram-se no item “Análise do ambiente” de cada análise; os parâmetros seguidos estão em conformidade com a NR-17, item 17.8, e com a NHO 11. Os certificados de calibração dos instrumentos estão em anexo ao término do presente documento.",
    "AET Risco Intro": "Ao final da análise de cada função ou grupo homogêneo é estabelecido o risco de cada atividade por meio da aplicação de metodologias específicas para as características das atividades (descritas no item “Métodos aplicados”). A classificação do risco leva em consideração os parâmetros estabelecidos na legislação e nas metodologias de análise de risco ergonômico; nas situações em que não for aplicável a metodologia em sua integralidade, são usados parâmetros isolados como referência para a estimativa do risco.\n\nAlém da classificação pelas metodologias, são utilizados parâmetros de exposição aos fatores ergonômicos para determinar o risco final, com base na AIHA (2015) e na ISO 45001. Quando a métrica da ferramenta já considera o tempo de exposição, o resultado da ferramenta define o risco; quando não considera, o resultado da ferramenta define a severidade, que é cruzada com a probabilidade (categoria de exposição) na matriz de risco do cliente ({matriz}).",
    "AET Recomendacoes": "Ao final da análise de cada função ou grupo homogêneo, as recomendações e sugestões são apontadas com o objetivo de melhorias para a prevenção à saúde do trabalhador, buscando alcançar o conforto, a segurança e a eficiência. As recomendações específicas de cada atividade estão no Plano de Ação do S.I.G.E, onde são definidos o responsável, o prazo e a situação de cada uma.",
    "AET Conduta": "Trivial | Nenhuma ação é requerida e nenhum registro documental precisa ser mantido.\nBaixo | Pode-se estudar a implantação de ações preventivas e o monitoramento do risco para assegurar que os controles sejam mantidos.\nModerado | Devem ser feitos estudos sistemáticos para reduzir o risco e as ações devem ser implantadas em médio prazo, definido pela empresa. Caso apareçam queixas ou ocorrências deste risco, o prazo deve ser reduzido.\nAlto | Além do estudo sistemático da atividade, deve haver um plano de melhoria de curto prazo aprovado pela alta direção da empresa, para eliminar ou minimizar o risco. A execução do plano deve ser monitorada e avaliada até a eliminação ou minimização do risco.\nAltíssimo | Além do estudo sistemático da atividade, deve haver um plano de melhoria, de prazo imediato, aprovado pela alta direção da empresa, para eliminar o risco. A execução do plano deve ser monitorada e avaliada até a eliminação ou minimização do risco.",
    "AET Conclusao": "A presente Análise Ergonômica do Trabalho (AET) foi conduzida em conformidade com a NR-17 e com a metodologia de avaliação de risco adotada, contemplando a identificação dos fatores de risco ergonômico, a caracterização das atividades e a graduação dos riscos a partir do cruzamento entre a severidade e a probabilidade de ocorrência.\n\nAo longo deste documento, cada atividade/posto de trabalho analisado foi apresentado com a descrição da tarefa, os fatores de risco identificados, suas fontes geradoras e consequências, as medidas de controle existentes e as recomendações específicas, acompanhadas da respectiva conclusão individual.\n\nDe forma consolidada, os riscos identificados foram graduados segundo a matriz de risco adotada e, para cada situação, foram indicadas as medidas de controle e os prazos de intervenção correspondentes ao seu nível de criticidade, conforme a conduta administrativa estabelecida neste laudo.\n\nRecomenda-se a implementação das medidas propostas, priorizando-se as atividades de maior graduação de risco, bem como o acompanhamento contínuo por meio do plano de ação e a reavaliação periódica dos postos de trabalho. A adoção dessas recomendações contribui para a redução dos riscos ergonômicos, a preservação da saúde e da integridade física dos trabalhadores e a melhoria das condições de trabalho e da produtividade.\n\nPor fim, destaca-se que a eficácia das ações depende do comprometimento conjunto da empresa, das lideranças e dos trabalhadores, e que esta análise deve ser revisada sempre que ocorrerem alterações significativas nas atividades, nos postos de trabalho ou na organização do trabalho.",
    "AET Encerramento": "O principal objetivo desta análise foi fornecer dados sobre as condições de trabalho a que estão sujeitos os trabalhadores da empresa, devendo, contudo, ser dada atenção especial ao atendimento das recomendações contidas no corpo do presente documento, com o objetivo de manter e assegurar as boas condições durante o desenvolvimento de suas atividades laborais.\n\nA empresa deve organizar cronograma para estudos e atendimento às recomendações contidas nesta AET (Análise Ergonômica do Trabalho).\n\nA análise foi realizada em {mesAno}, contendo {totalPaginas} folhas, sendo todas as páginas preenchidas no seu anverso, não contendo nada no verso.",
  };
  const CAMPOS = [
    ["AET Apresentacao", "AET · 1. Apresentação (marcadores {cliente}, {unidade}, {escopo})"],
    ["AET Fundamentacao", "AET · 2. Fundamentação"], ["AET Aspectos", "AET · 2. Aspectos da intervenção ergonômica (um por linha)"], ["AET Fatores Intro", "AET · 2. Fatores que interferem no desgaste"],
    ["AET Demanda", "AET · 3. Demanda do trabalho (marcador {cliente})"], ["AET Demanda Topicos", "AET · 3. Demanda do trabalho em tópicos (um por linha)"],
    ["AET Metodos Intro", "AET · 5. Métodos – abertura (marcadores {executor}, {executorDados}, {responsavelTxt})"],
    ["AET Organizacao", "AET · 5.1 Análise da organização do trabalho"], ["AET Posto", "AET · 5.2 Análise do posto de trabalho"], ["AET Populacao", "AET · 5.3 Análise da população trabalhadora"],
    ["AET Ambiente", "AET · 5.4 Análise do ambiente"], ["AET Iluminacao", "AET · 5.4.1 Iluminação (itens da NR-17, um por linha)"], ["AET Acustico", "AET · 5.4.2 Conforto acústico (um por linha)"], ["AET Termico", "AET · 5.4.3 Conforto térmico (um por linha)"], ["AET Ambiente Fecho", "AET · 5.4 Fecho"],
    ["AET Risco Intro", "AET · 5.5 Análise de risco (marcador {matriz})"], ["AET Recomendacoes", "AET · 6. Recomendações e sugestões"],
    ["AET Conduta", "AET · 6.1 Conduta administrativa (uma por linha: graduação | conduta; Trivial, Baixo, Moderado, Alto, Altíssimo)"],
    ["AET Conclusao", "AET · Conclusão"], ["AET Encerramento", "AET · Encerramento (marcadores {mesAno} e {totalPaginas})"],
  ];
  if (BI.LaudoTextos) { Object.assign(BI.LaudoTextos.PADRAO, PADRAO); CAMPOS.forEach((c) => { if (!BI.LaudoTextos.CAMPOS_EDITAVEIS.some((x) => x[0] === c[0])) BI.LaudoTextos.CAMPOS_EDITAVEIS.push(c); }); }

  // ------------------------------------------------------------------ util
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const dataBR = (iso) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : iso || "");
  const hex = (h) => String(h || "").replace("#", "");
  function runsDe(txt, base) { const out = []; String(txt || "").split(/(\*\*[^*]+\*\*)/).forEach((p) => { if (!p) return; if (/^\*\*[^*]+\*\*$/.test(p)) out.push(Object.assign({ x: p.slice(2, -2), b: true }, base || {})); else out.push(Object.assign({ x: p }, base || {})); }); return out; }
  async function dataUrl(url) { try { const r = await fetch(url, { credentials: "same-origin" }); if (!r.ok) return null; const b = await r.blob(); if (!/^image\/(png|jpe?g)/.test(b.type)) return null; return await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result || "") || null); f.onerror = () => ok(null); f.readAsDataURL(b); }); } catch (e) { return null; } }
  const cacheImg = {};
  async function imagem(chave) { if (!chave) return null; if (cacheImg[chave] !== undefined) return cacheImg[chave]; cacheImg[chave] = await dataUrl(BI.DB.urlArquivo(chave)); return cacheImg[chave]; }
  async function sha256(blob) { const d = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()); return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join(""); }
  function baixar(blob, nome) { const u = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }

  // ------------------------------------------------------------------ montagem dos blocos
  async function montar(op) {
    const C = Calc(); const LB = BI.LaudoBlocos; const COR = LB.COR; const CW = LB.CW;
    const modelo = (BI.dados.modeloLaudo || [])[0] || {};
    const T = BI.LaudoTextos; const mz = op.matriz;
    const texto = (campo) => T.textoEfetivo(modelo, T.campoDaMatriz ? T.campoDaMatriz(campo, mz) : campo);
    const subst = (t, vars) => String(t || "").replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    const vars = op.vars;
    // V 1.85 (Alexandre): modelo Unimed (SOU) — só OCRA, cliente sem matriz; o risco de
    // cada atividade vem do print do resultado OCRA, escolhido pelo ergonomista.
    const uni = !!op.unimed;
    const ordemUni = (n) => { const i = (C.NIVEIS_OCRA_UNIMED || []).indexOf(n); return i < 0 ? -1 : i; };
    // V 1.85: cores de destaque das tabelas no modelo Unimed (verde SOU) — "assadas" aqui no
    // montar(); a faixa da capa/títulos/bordas vêm da troca de paleta feita no gerar().
    // V 2.52 (Alexandre): no modelo Unimed, as tabelas usam cabeçalho CINZA com texto preto (igual
    // ao modelo enviado), em vez do cabeçalho colorido do padrão ElevaLife.
    const ACC = uni ? "D9D9D9" : COR.wine; const ACCd = uni ? "1A1A1A" : COR.deep; const ACCt = uni ? "EDEDED" : COR.tint;
    const blocos = []; const TOC = []; const tocN = [0, 0, 0];
    // V 2.69 (Alexandre): sumário funcional com 3 níveis (como o modelo). o.noToc deixa o título
    // fora do sumário (ex.: subitem interno de cada atividade, que polui a lista). O número leva
    // ponto só no nível 1 (ex.: "1.", "5.1", "5.4.1").
    const H = (t, l, o) => { l = l || 0; o = o || {}; tocN[l]++; for (let k = l + 1; k < 3; k++) tocN[k] = 0; const x = `${tocN.slice(0, l + 1).join(".")}${l === 0 ? "." : ""} ${t}`; const noToc = !!o.noToc; const entra = l <= 2 && !noToc; if (entra) TOC.push({ title: x, level: l + 1 }); blocos.push({ t: "h", l, x, toc: entra, pb: !!o.pb }); };
    const P = (txt, o) => { o = o || {}; blocos.push({ t: "p", runs: Array.isArray(txt) ? txt : runsDe(subst(txt, vars)), al: o.al || "j", s: o.s, sa: o.sa, sb: o.sb, keep: !!o.keep, keepNext: !!o.keepNext, keepNextH: o.keepNextH, ind: o.ind, mark: o.mark, markW: o.markW, lh: o.lh }); };
    const paras = (campo) => String(subst(texto(campo), vars)).split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).forEach((x) => P(x));
    const bullets = (campo) => String(subst(texto(campo), vars)).split("\n").map((x) => x.trim()).filter(Boolean).forEach((x) => P(x, { ind: 16, mark: "•", markW: 11, sa: 3 }));
    const cell = (t, o) => { o = o || {}; return { p: [{ runs: Array.isArray(t) ? t : runsDe(String(t == null ? "" : t), o.bold ? { b: true } : null), s: o.size || 8.5, al: o.align || "l", c: o.color }], f: o.fill, span: o.span, c: o.color }; };
    const hdr = (labels, fill) => labels.map((l) => cell(l, { fill: fill || ACC, bold: true, color: uni ? "1A1A1A" : "FFFFFF", align: uni ? "c" : "l" }));
    const table = (rows, w, o) => { o = o || {}; blocos.push({ t: "tb", w, rows, hdr: o.header !== false, keep: !!o.keep, va: o.va, zebra: o.zebra }); blocos.push({ t: "esp", h: 4 }); };
    const kv = (pares, w) => table(pares.filter((p) => p[1] != null && String(p[1]).trim() !== "").map(([k, v]) => [cell(k, { fill: ACCt, bold: true, color: ACCd }), cell(v)]), w || [2700, 6654], { header: false, va: "t" });
    // V 2.52 (Alexandre): seções no estilo do modelo Unimed — faixa-título CINZA + conteúdo na MESMA
    // tabela (bordas contínuas). No padrão ElevaLife, caem nos títulos/kv/tabela de sempre.
    const faixa = (t, span) => cell(t, { fill: "D9D9D9", bold: true, color: "1A1A1A", align: "c", span: span || 1 });
    const secTxt = (titulo, txt, lvl) => { if (txt == null || String(txt).trim() === "") return; if (uni) table([[faixa(titulo, 1)], [cell(txt)]], [9354], { header: false, va: "t" }); else { H(titulo, lvl || 2); P(txt); } };
    const secBul = (titulo, itens, lvl) => { itens = (itens || []).filter(Boolean); if (!itens.length) return; if (uni) table([[faixa(titulo, 1)], [{ p: itens.map((x) => ({ runs: runsDe("•  " + x), s: 8.5, al: "l" })) }]], [9354], { header: false, va: "t" }); else { H(titulo, lvl || 2); itens.forEach((x) => P(x, { ind: 16, mark: "•", markW: 11, sa: 3 })); } };
    const secKV = (titulo, pares, w) => { const ps = (pares || []).filter((p) => p[1] != null && String(p[1]).trim() !== ""); if (!ps.length) return; if (uni) table([[faixa(titulo, 2)]].concat(ps.map(([k, v]) => [cell(k, { bold: true }), cell(v)])), w || [2700, 6654], { header: false, va: "t" }); else { H(titulo, 2); kv(ps, w); } };
    const secTab = (titulo, cabs, linhas, w) => { if (!linhas.length) return; if (uni) table([[faixa(titulo, cabs.length)], cabs.map((c) => cell(c, { bold: true, fill: "EDEDED", align: "c" }))].concat(linhas), w, { header: false, va: "t" }); else { H(titulo, 2); table([hdr(cabs)].concat(linhas), w); } };
    const faixaTitulo = (titulo) => { if (uni) table([[faixa(titulo, 1)]], [9354], { header: false, keep: true }); else H(titulo, 1); };
    // V 2.52 (Alexandre): o modelo Unimed passou a usar a metodologia ElevaLife (matriz),
    // então as cores de risco são sempre as da matriz (Trivial/Baixo/Moderado/Alto/Altíssimo).
    const corRisco = (n) => C.corRiscoHex(n, mz);
    const pill = (n) => { const hx = n ? corRisco(n) : null; return cell(n || "-", { fill: hx || undefined, bold: true, align: "c", color: hx ? C.textoSobreHex(hx) : COR.ink }); };
    const corNivel = (n) => corRisco(n) || "EADDE0";
    // V 1.66 (Alexandre): não imprimir no laudo textos de placeholder ("Aguardando",
    // "ATUALIZAR INFORMAÇÕES", "A definir"...) que ficaram no cadastro da AET — some com a seção.
    const limpoCampo = (v) => { const s = String(v == null ? "" : v).trim(); return /^(aguardando|atualizar informac|a[\s-]*definir|n[aã]o informad|pendente)/i.test(s) ? "" : s; };

    blocos.push({ t: "toc" }); blocos.push({ t: "pb" });
    // 1-4
    H("Apresentação");
    if (uni) P(subst("Este documento foi desenvolvido pela **UNIMED – Saúde Ocupacional (SOU)**, devido à necessidade de um estudo das condições ergonômicas do trabalho das atividades desenvolvidas na empresa **{cliente}** ({unidade}), contemplando {escopo}.", vars));
    else paras("AET Apresentacao");
    H("Fundamentação"); paras("AET Fundamentacao"); bullets("AET Aspectos"); paras("AET Fatores Intro");
    H("Demanda do trabalho"); paras("AET Demanda"); P("**Demanda do trabalho em tópicos:**", { keep: true }); bullets("AET Demanda Topicos");
    H("Informações cadastrais");
    // V 1.63 (Alexandre): dados cadastrais vêm da UNIDADE (cai para o cliente quando faltar).
    const dc = op.docCliente;
    const CAMPOS_CAD = ["CNPJ", "Inscricao Estadual", "CNAE", "Grau Risco NR4", "Telefone", "CEP", "Logradouro", "Numero", "Complemento", "Bairro", "Cidade", "Estado"];
    const unidadesDoc = (BI.dados.unidade || []).filter((u) => u.Cliente === op.cliente);
    const cadDe = (nomeU) => { const u = nomeU ? unidadesDoc.find((x) => x.Unidade === nomeU) : null; const o = {}; CAMPOS_CAD.forEach((k) => { o[k] = (u && String(u[k] || "").trim()) ? u[k] : (dc[k] || ""); }); return o; };
    const unsAET = Array.from(new Set((op.aets || []).map((a) => a.Unidade).filter(Boolean)));
    const endDe = (cad) => [cad.Logradouro, cad.Numero, cad.Complemento, cad.Bairro, cad.Cidade && cad.Estado ? `${cad.Cidade}/${cad.Estado}` : cad.Cidade, cad.CEP ? "CEP " + cad.CEP : ""].filter(Boolean).join(", ");
    if (unsAET.length === 1) {
      const cad = cadDe(unsAET[0]);
      // V 1.66: o campo "Abrangência" saiu (a pedido do Alexandre).
      kv([["Nome do cliente", op.cliente], ["Unidade", unsAET[0]], ["Endereço", endDe(cad) || "-"], ["CNPJ", cad.CNPJ || "-"], ["CNAE", cad.CNAE || "-"], ["Grau de risco (NR-4)", cad["Grau Risco NR4"] || "-"]]);
    } else {
      kv([["Nome do cliente", op.cliente], ["Unidades", String(unsAET.length)]]);
      const uns = (unsAET.length ? unsAET : unidadesDoc.map((u) => u.Unidade)).slice().sort((a, b) => String(a).localeCompare(String(b), "pt-BR"));
      if (uns.length && typeof table === "function" && typeof hdr === "function" && typeof cell === "function") {
        table([hdr(["Unidade", "CNPJ", "Cidade/UF", "CNAE", "Grau NR-4"])].concat(uns.map((nu) => { const cad = cadDe(nu); return [cell(nu), cell(cad.CNPJ || "-"), cell([cad.Cidade, cad.Estado].filter(Boolean).join("/") || "-"), cell(cad.CNAE || "-"), cell(cad["Grau Risco NR4"] || "-")]; })), [3000, 2200, 1800, 1500, 1354], { keep: true });
      }
    }
    // 5 metodos
    H("Métodos e metodologia utilizada", 0, { pb: true }); paras("AET Metodos Intro");
    H("Análise da organização do trabalho", 1); paras("AET Organizacao");
    H("Análise do posto de trabalho", 1); paras("AET Posto");
    H("Análise da população trabalhadora", 1); paras("AET Populacao");
    H("Análise do ambiente – condições de conforto no ambiente de trabalho", 1); paras("AET Ambiente");
    const inst = op.instrumentos.map((c) => c.Nome).join("; ");
    H("Iluminação", 2); bullets("AET Iluminacao"); if (inst) P(`**Aparelhos de medição:** ${inst}.`);
    H("Conforto acústico", 2); bullets("AET Acustico");
    H("Conforto térmico", 2); bullets("AET Termico"); paras("AET Ambiente Fecho");
    H("Análise de risco", 1);
    const ferrUsadas = op.ferramentasUsadas;
    const esc = C.escalaDaMatriz(mz); const n = esc.length;
    {
      // V 2.52 (Alexandre): o modelo Unimed usa a MESMA metodologia da ElevaLife (matriz:
      // ferramenta + severidade + probabilidade + graduação). Sem caminho OCRA-only.
      paras("AET Risco Intro");
      if (ferrUsadas.length) { P("Metodologias aplicadas nas atividades analisadas:", { keep: true }); ferrUsadas.forEach((f) => P([{ x: f.nome + ": ", b: true }, { x: (f.descricao || "").split(". ")[0] + "." }], { ind: 16, mark: "•", markW: 11, sa: 3 })); }
      // severidade / probabilidade / matriz
      const defS = {}; T.textoEfetivo(modelo, T.campoDaMatriz ? T.campoDaMatriz("Gravidade", mz) : "Gravidade").split("\n").forEach((l) => { const [k, ...r] = l.split("|"); if (k && r.length) defS[k.trim()] = r.join("|").trim(); });
      P(`**Severidade** (consequência da exposição) – escala da ${mz}:`, { keep: true });
      table([hdr(["Severidade", "Descrição"])].concat(esc.map((v, i) => [cell(`${C.rotuloEscala(mz, v, "severidade")} (${i + 1})`, { bold: true }), cell(defS[C.rotuloEscala(mz, v, "severidade")] || defS[v] || "")])), [2600, 6754], { keep: true });
      P("**Probabilidade** (categoria de exposição efetiva na jornada):", { keep: true });
      const expo = BI.AET.exposicaoDe(mz);
      table([hdr(["Probabilidade", "Categoria de exposição"])].concat(esc.map((v, i) => [cell(`${C.rotuloEscala(mz, v)} (${i + 1})`, { bold: true }), cell(expo[i] || "")])), [2600, 6754], { keep: true });
      const soNum = C.matrizGridNumero && C.matrizGridNumero(mz);
      P(`**Matriz de risco (${mz})** – severidade × probabilidade; em cada célula, ${soNum ? "a pontuação (prioridade de 1 a 25) e a cor da graduação" : "a pontuação e a cor da graduação"}:`, { keep: true });
      const rotSev = (v) => (C.rotuloSeveridadeMatriz ? C.rotuloSeveridadeMatriz(mz, v) : C.rotuloEscala(mz, v, "severidade"));
      const linhasM = [[cell("Probabilidade \\ Severidade", { fill: COR.wine, bold: true, color: "FFFFFF", size: 7.5 })].concat(esc.map((v) => cell(rotSev(v), { fill: COR.wine, bold: true, color: "FFFFFF", align: "c", size: 7.5 })))];
      esc.slice().reverse().forEach((p) => linhasM.push([cell(C.rotuloEscala(mz, p), { bold: true, fill: COR.tint, color: COR.deep, size: 7.5 })].concat(esc.map((s) => { const nv = C.nivelDaMatriz(mz, p, s); const hx = corNivel(nv); return cell(soNum ? `${C.pontuacaoDaMatriz(mz, p, s)}` : `${C.pontuacaoDaMatriz(mz, p, s)} · ${nv}`, { fill: hx, bold: true, align: "c", color: C.textoSobreHex(hx), size: 7.5 }); }))));
      table(linhasM, [1900].concat(esc.map(() => Math.floor(7454 / n))), { keep: true, header: false });
      const niveisLeg = C.niveisDaMatriz(mz).slice().sort((a, b) => C.ordemNivel(b) - C.ordemNivel(a));
      P("**Graduações de risco e seus impactos:**", { keepNext: true, keepNextH: 60, sa: 3, sb: 4 });
      table([hdr(["Graduação", "Impacto"])].concat(niveisLeg.map((nv) => { const hx = corNivel(nv); return [cell(nv, { fill: hx, bold: true, color: C.textoSobreHex(hx), size: 8, align: "c" }), cell(C.impactoRisco(nv), { size: 8 })]; })), [2600, 6754], { keep: true });
    }
    // 6 recomendacoes e conduta
    H("Recomendações e sugestões", 0, { pb: true }); paras("AET Recomendacoes");
    if (!uni) {
      const gradeNum = C.matrizGridNumero && C.matrizGridNumero(mz);
      H("Conduta administrativa para a gestão dos riscos ergonômicos", 1);
      const cond = {}; texto("AET Conduta").split("\n").forEach((l) => { const [k, ...r] = l.split("|"); if (k && r.length) cond[C.ordemNivel(k.trim())] = r.join("|").trim(); });
      const niveis = C.niveisDaMatriz(mz).slice().sort((a, b) => C.ordemNivel(a) - C.ordemNivel(b));
      if (gradeNum) {
        // V 2.99.6: Gerdau — item 6.1 no formato "Nível de risco (faixa de pontuação) × ações de controle".
        // A faixa de cada graduação é o menor–maior rank das células daquele nível na matriz.
        const faixaDe = (nv) => { const ps = []; esc.forEach((p) => esc.forEach((s) => { if (C.nivelDaMatriz(mz, p, s) === nv) ps.push(C.pontuacaoDaMatriz(mz, p, s)); })); if (!ps.length) return nv; const mn = Math.min.apply(null, ps), mx = Math.max.apply(null, ps); return `${nv} (${mn === mx ? mn : mn + " a " + mx})`; };
        const pillFaixa = (nv) => { const hx = corNivel(nv); return cell(faixaDe(nv), { fill: hx, bold: true, align: "c", color: C.textoSobreHex(hx) }); };
        table([hdr(["Nível de risco", "Ações de controle"])].concat(niveis.map((nv) => [pillFaixa(nv), cell(cond[C.ordemNivel(nv)] || "")])), [2200, 7154], { keep: true });
      } else {
        table([hdr(["Graduação", "Conduta administrativa"])].concat(niveis.map((nv) => [pill(nv), cell(cond[C.ordemNivel(nv)] || "")])), [2200, 7154], { keep: true });
      }
    }

    // 7 analises por posto
    const aets = op.aets; let nFig = 0;
    for (const a of aets) {
      H(`${a.Setor || "-"} – ${a["Posto Trabalho"] || "-"} – ${C.rotuloCargos(a) || "-"}`, 0, { pb: true });
      kv([["AET", a["Nr AET"] ? "AET-" + String(a["Nr AET"]).padStart(3, "0") : "-"], ["Unidade", a.Unidade], ["Setor / GHE", a.Setor], ["Posto de trabalho", a["Posto Trabalho"]], [C.cargosDe(a).length > 1 ? "Funções / cargos" : "Função / cargo", C.rotuloCargos(a)], ["Data da análise", dataBR(a["Data Analise"])], ["Ergonomista", a.Ergonomista], ["Risco do posto (maior graduação dos fatores)", op.riscoPosto(a) || "-"]]);
      secTxt("Descrição do Setor", limpoCampo(a["Descricao Setor"]));
      const pop = [a["Populacao Total"] ? `População de ${a["Populacao Total"]} colaboradores` : "", a["Populacao Masculina"] != null && a["Populacao Masculina"] !== "" ? `${a["Populacao Masculina"]} do sexo masculino` : "", a["Populacao Feminina"] != null && a["Populacao Feminina"] !== "" ? `${a["Populacao Feminina"]} do sexo feminino` : ""].filter(Boolean);
      if (pop.length) secTxt("Descrição da população trabalhadora", pop.join("; ") + ".");
      if (limpoCampo(a["Descricao Cargo"])) secBul("Descrição do cargo / atividades", String(limpoCampo(a["Descricao Cargo"])).split("\n").map((x) => x.replace(/^[-•\s]+/, "").trim()).filter(Boolean));
      secKV("Análise da Organização do Trabalho", BI.AET.ORGANIZACAO.filter(([k]) => a[k]).map(([k, r]) => [r, a[k]]));
      secKV("Demandas Cognitivas e psicossociais", BI.AET.DEMANDAS.filter(([k]) => a.Demandas && a.Demandas[k]).map(([k, r]) => [r, a.Demandas[k]]));
      secTxt("Análise do Posto de Trabalho", limpoCampo(a["Descricao Posto"]) || " ");
      const fg = []; for (const f of a["Foto Geral"] || []) { const d = await imagem(f.chave); if (d) fg.push({ d, leg: `Figura ${++nFig} – ${f.legenda || "visão geral do posto de trabalho"}` }); }
      if (fg.length) blocos.push({ t: "fotos", itens: fg, alt: 170 });
      secKV("Visão Geral do Posto de Trabalho", BI.AET.AMBIENTE.filter(([k]) => a[k]).map(([k, r]) => [r, a[k]]));
      const med = (a.Medicoes || []).filter((m) => m.medicao || m.condicao || m.local);
      if (med.length) secTab("Medições ambientais", ["Fator", "Local / medição", "Medição", "Parâmetro", "Condição"], med.map((m) => [cell(m.fator, { bold: true }), cell(m.local || "-"), cell(m.medicao || "-"), cell(m.parametro || "-"), cell(m.condicao || "-", { bold: /n[aã]o conforme/i.test(m.condicao || ""), color: /n[aã]o conforme/i.test(m.condicao || "") ? "C62828" : undefined })]), [1500, 2300, 1600, 2200, 1754]);
      if (a["Consideracoes Ambiente"]) secTxt("Considerações sobre o ambiente", a["Consideracoes Ambiente"]);
      if (a.Manifestacoes) secTxt("Manifestações dos trabalhadores", a.Manifestacoes);
      const ciclos = (a.Ciclos || []).filter((c) => c.atividade || c.tempo);
      if (ciclos.length) secTab("Ciclo de Trabalho", ["Atividade", "Tempo do ciclo", "Nº de ciclos por turno"], ciclos.map((c) => [cell(c.atividade), cell(c.tempo), cell(c.ciclos)]), [4000, 2600, 2754]);
      const cargas = (a.Cargas || []).filter((c) => c.carga || c.peso);
      if (cargas.length) secTab("Movimentação manual de carga", ["Carga movimentada", "Peso da carga", "Padrão da movimentação", "Nº na jornada"], cargas.map((c) => [cell(c.carga), cell(c.peso), cell(c.padrao), cell(c.vezes)]), [2800, 1900, 2800, 1854]);
      // atividades
      faixaTitulo("Análise Sistemática – Fatores de Riscos Ergonômicos");
      for (let ai = 0; ai < (a.Atividades || []).length; ai++) {
        const at = a.Atividades[ai];
        // V 1.66: evita "Atividade 01: Atividade 01" quando a atividade não recebeu um nome próprio.
        const numAtiv = String(ai + 1).padStart(2, "0");
        const nomeAtiv = limpoCampo(at.nome);
        const tituloAtiv = (!nomeAtiv || new RegExp("^atividade\\s*0*" + (ai + 1) + "$", "i").test(nomeAtiv)) ? `Atividade ${numAtiv}` : `Atividade ${numAtiv}: ${nomeAtiv}`;
        if (uni) faixaTitulo(tituloAtiv); else H(tituloAtiv, 2, { noToc: true });
        if (limpoCampo(at.descricao)) { if (uni) secTxt("Descrição da atividade", String(limpoCampo(at.descricao)).replace(/\n\s*\n/g, "\n")); else { P("**Descrição da atividade:**", { keepNext: true, keepNextH: 45, sa: 2 }); String(limpoCampo(at.descricao)).split(/\n\s*\n/).forEach((x) => P(x)); } }
        const fts = []; for (const f of at.fotos || []) { const d = await imagem(f.chave); if (d) fts.push({ d, leg: `Figura ${++nFig} – ${f.legenda || nomeAtiv || tituloAtiv}` }); }
        if (fts.length) { P("**Registro fotográfico**", { keepNext: true, sa: 3 }); blocos.push({ t: "fotos", itens: fts, alt: 140 }); }
        const linhasF = (at.fatores || []).map((fa) => ({ fa, row: op.linhaFator(a, fa) }));
        if (linhasF.length) {
          if (uni) {
            // V 2.52 (Alexandre): modelo Unimed (SOU) — tabela de 6 colunas igual ao modelo enviado:
            // Fator de Risco | Demanda | Metodologia de estudo | Criticidade | Probabilidade | Grau de Risco.
            // Usa a metodologia ElevaLife (matriz): Criticidade = severidade; Probabilidade = categoria de exposição.
            const expoU = BI.AET.exposicaoDe(mz);
            table([hdr(["Fator de Risco", "Demanda", "Metodologia de estudo", "Criticidade", "Probabilidade", "Grau de Risco"])].concat(linhasF.map(({ fa, row }) => {
              const nome = (row && row.Fator) || (fa.fator === "__outro" ? fa.outro : fa.fator);
              const demanda = fa.demanda || (Array.isArray(fa.segmento) ? fa.segmento.join(", ") : fa.segmento) || "-";
              const metod = (row && row["Metodologia AET"]) || "-";
              const crit = row && row.Criticidade ? C.rotuloEscala(mz, row.Criticidade, "severidade") : (row && row["Graduacao Risco"] ? "Pela ferramenta" : "-");
              const prob = row && row.Probabilidade ? (expoU[esc.indexOf(row.Probabilidade)] || C.rotuloEscala(mz, row.Probabilidade)) : (row && row["Graduacao Risco"] ? "Pela ferramenta" : "-");
              const gr = row ? (row["Risco Eliminado"] === "Sim" ? "Eliminado" : row["Graduacao Risco"]) : (fa.riscoManual || "");
              return [cell(nome, { bold: true, size: 7.6 }), cell(demanda, { size: 7.6 }), cell(metod, { size: 7.6, align: "c" }), cell(crit, { size: 7.6, align: "c" }), cell(prob, { size: 7.6, align: "c" }), pill(gr)];
            })), [1650, 1500, 1500, 1150, 2250, 1304], { va: "t" });
          } else {
          // V 1.83 (Alexandre): colunas distintas "Fonte geradora" (fa.fonte → Circunstância Geradora)
          // e "Consequências" (fa.consequencia). Antes a consequência saía sob o rótulo "Fonte geradora".
          table([hdr(["Fator de risco", "Fonte geradora", "Consequências", "Segmento", "Metodologia de estudo", "Severidade", "Probabilidade", "Grau de risco"])].concat(linhasF.map(({ fa, row }) => {
            const nome = (row && row.Fator) || (fa.fator === "__outro" ? fa.outro : fa.fator);
            // V 2.99.6: no modelo Gerdau, a severidade e a probabilidade saem só com o nome (sem o "(n)"),
            // conforme solicitado (a numeração de nível fica apenas na tabela de definição de 8.1).
            const semNum = C.matrizGridNumero && C.matrizGridNumero(mz);
            const sev = row && row.Criticidade ? (semNum ? C.rotuloEscala(mz, row.Criticidade, "severidade") : `${C.rotuloEscala(mz, row.Criticidade, "severidade")} (${esc.indexOf(row.Criticidade) + 1})`) : row && row["Graduacao Risco"] ? "Pela ferramenta" : "—";
            const prob = row && row.Probabilidade ? (semNum ? C.rotuloEscala(mz, row.Probabilidade) : `${C.rotuloEscala(mz, row.Probabilidade)} (${esc.indexOf(row.Probabilidade) + 1})`) : row && row["Graduacao Risco"] ? "Pela ferramenta" : "—";
            const gr = row ? (row["Risco Eliminado"] === "Sim" ? "Eliminado" : row["Graduacao Risco"]) : "";
            return [cell(nome, { bold: true, size: 7.8 }), cell(fa.fonte || "-", { size: 7.8 }), cell(fa.consequencia || "-", { size: 7.8 }), cell((Array.isArray(fa.segmento) ? fa.segmento.join(", ") : fa.segmento) || "-", { size: 7.8 }), cell((row && row["Metodologia AET"]) || "-", { size: 7.8 }), cell(sev, { size: 7.8, align: "c" }), cell(prob, { size: 7.8, align: "c" }), pill(gr)];
          })), [1400, 1300, 1300, 900, 1150, 1050, 1050, 1204], { va: "t" });
          }
          // V 2.85 (Alexandre): histórico/evolução do risco é controle interno (gráficos), não sai no laudo da AET.
          // V 1.85 (Alexandre): no modelo Unimed, o print do resultado OCRA (que vale como o
          // risco da atividade) sai logo após a tabela de fatores.
          if (uni) {
            for (const fa of (at.fatores || [])) {
              const prints = Array.isArray(fa.printsOcra) ? fa.printsOcra : [];
              if (!prints.length) continue;
              P(`**Resultado OCRA – ${(fa.fator === "__outro" ? fa.outro : fa.fator) || "fator de risco"}:**`, { keepNext: true, sa: 3 });
              const ims = [];
              for (const pr of prints) { const d = await imagem(pr.chave); if (d) ims.push({ d, leg: `Figura ${++nFig} – resultado OCRA${fa.demanda ? " (" + fa.demanda + ")" : ""}` }); }
              if (ims.length) blocos.push({ t: "fotos", itens: ims, alt: 240 });
            }
          }
        }
        // recomendacoes
        const acoes = linhasF.flatMap(({ row }) => (row ? (BI.dados.planoAcao || []).filter((p) => p["Fator Risco Id"] === row._id) : []));
        if (acoes.length || at.recomendacoes) {
          if (uni) table([[faixa("Recomendações específicas", 1)]], [9354], { header: false, keep: true }); else P("**Recomendações específicas**", { keepNext: true, sa: 3, sb: 4 });
          // V 1.97 (Alexandre): o número da ação (A-NNNN) saiu do laudo da AET.
          if (acoes.length) table([hdr(["Tipo", "Recomendação", "Efeito no risco"])].concat(acoes.map((ac) => [cell(BI.Acoes ? BI.Acoes.rotuloTipo(ac["Tipo Acao"]) : ac["Tipo Acao"] || "-"), cell(ac["Acao Recomendada"] || "-"), cell(ac["Reduz Risco"] === "Sim" || ac["Risco Apos Acao"] ? (ac["Risco Apos Acao"] === "Eliminado" ? "Elimina o risco" : "Reduz para " + C.rotuloNivel(ac["Risco Apos Acao"])) : "Organizacional / de controle")])), [2000, 5100, 2254], { va: "t" });
          if (at.recomendacoes) P(at.recomendacoes);
        }
        // memorial de calculo
        const usos = (at.fatores || []).flatMap((fa) => (fa.ferramentas || []).map((it) => ({ fa, it })));
        if (usos.length) {
          P("**Memorial de cálculo**", { keepNext: true, keepNextH: 70, sa: 3, sb: 4 });
          usos.forEach(({ fa, it }) => {
            const def = BI.Ferramentas.porId(it.id); if (!def) return; const r = BI.Ferramentas.calcular(it.id, it.valores || {});
            const nv = r.ok && r.nivel != null ? r.nivel : (it.nivelManual !== "" && it.nivelManual != null ? Number(it.nivelManual) : null);
            const linhas = [[cell(`${def.nome} – ${(fa.fator === "__outro" ? fa.outro : fa.fator) || ""}`, { fill: COR.tint, bold: true, color: COR.deep, span: 2 })]];
            // V 1.37: dados preenchidos na ferramenta (entradas), depois o calculo (memorial) e o resultado
            const ent = BI.Ferramentas.entradas ? BI.Ferramentas.entradas(it.id, it.valores || {}) : [];
            if (ent.length) {
              linhas.push([cell("Dados preenchidos na ferramenta", { bold: true, size: 7.8, color: COR.deep, fill: "F6EEEF", span: 2 })]);
              let sec = null;
              ent.forEach(([k, v, sc]) => { if (sc && sc !== sec) { sec = sc; linhas.push([cell(sc, { bold: true, size: 7.4, color: COR.mut, span: 2 })]); } linhas.push([cell(k, { size: 7.6 }), cell(v, { size: 7.6 })]); });
            } else linhas.push([cell("Dados preenchidos na ferramenta", { bold: true, size: 7.8 }), cell("Ferramenta aplicada sem dados de entrada preenchidos.", { size: 7.8 })]);
            if ((r.memorial || []).length) linhas.push([cell("Cálculo", { bold: true, size: 7.8, color: COR.deep, fill: "F6EEEF", span: 2 })]);
            (r.memorial || []).forEach(([k, v]) => linhas.push([cell(k, { bold: true, size: 7.8 }), cell(v, { size: 7.8 })]));
            // V 1.50 (Alexandre): quando a ferramenta não foi concluída, não imprimir
            // o texto de interface "Preencha os campos da ferramenta" no laudo. Mostra
            // o resultado quando há pontuação; senão, o nível atribuído pelo ergonomista
            // ou uma frase apropriada para o documento.
            const resultadoFerr = r.ok
              ? `${r.pontuacao} – ${r.classe}${nv != null ? " (nível " + BI.Ferramentas.NIVEIS[nv].toLowerCase() + ")" : ""} · ${BI.AET.comExposicao(it) ? "considera o tempo de exposição: define o risco" : "cruzado com a probabilidade (exposição)"}`
              : (nv != null ? `Nível ${BI.Ferramentas.NIVEIS[nv].toLowerCase()} atribuído pelo ergonomista` : "Ferramenta não concluída — faltam dados para calcular a pontuação.");
            linhas.push([cell("Resultado", { bold: true, size: 7.8 }), cell(resultadoFerr, { size: 7.8 })]);
            // V 1.67: tabela de memorial só "fica junta" quando é curta; a alta (ex.: NIOSH com todos os
            // dados) flui na página em vez de pular inteira para a próxima e deixar um vão em branco.
            // header:true faz a 1ª linha (título "Equação de NIOSH…") se repetir no topo quando a tabela quebra.
            table(linhas, [4300, 5054], { header: true, va: "t", keep: linhas.length <= 8 });
          });
        }
      }
      // Diagnóstico Global: usa o campo preenchido; no modelo Unimed, se vazio, sintetiza do risco do posto.
      const rpDiag = op.riscoPosto(a);
      const diagAuto = rpDiag ? `A função de ${C.rotuloCargos(a) || a["Posto Trabalho"] || "-"} apresenta risco ergonômico ${String(rpDiag).toLowerCase()} nas atividades analisadas, conforme avaliação pela matriz de risco (severidade × probabilidade).` : "";
      const diag = limpoCampo(a["Diagnostico Global"]) || (uni ? diagAuto : "");
      if (uni) secTxt("Diagnóstico Global", diag); else if (limpoCampo(a["Diagnostico Global"])) { H("Diagnóstico global", 1); P(limpoCampo(a["Diagnostico Global"])); }
    }
    // conclusao e encerramento
    // V 1.66 (Alexandre): conclusão parecida com a da AEP - traz os números do laudo, o quadro-resumo
    // dos postos (fatores determinantes e risco) e a distribuição dos fatores por graduação.
    H("Conclusão", 0, { pb: true });
    if (uni) {
      // V 2.52 (Alexandre): Conclusão no modelo Unimed (SOU) — intro + 11.1 a 11.4, textos do modelo.
      P("A presente Análise Ergonômica do Trabalho (AET) foi desenvolvida em conformidade com as diretrizes estabelecidas pela Norma Regulamentadora nº 17 (NR-17) – Ergonomia, com o objetivo de analisar as condições de trabalho, identificar e caracterizar os fatores de risco ergonômicos e estabelecer recomendações técnicas para adequação das atividades às características psicofisiológicas dos trabalhadores.");
      P("A avaliação contemplou a análise das condições reais de execução das atividades, considerando as exigências físicas, posturais, cognitivas e organizacionais do trabalho, conforme aplicável, bem como as características dos postos, os equipamentos e ferramentas utilizados e os demais aspectos relevantes para a caracterização das situações de trabalho.");
      P("Para subsidiar tecnicamente as análises, foram aplicadas ferramentas específicas de avaliação ergonômica, selecionadas conforme as características e exigências das atividades, permitindo a identificação, a análise e a interpretação dos fatores de risco presentes nas situações avaliadas.");
      H("Síntese dos Resultados", 1);
      P("Com base nas observações realizadas e nos resultados das ferramentas ergonômicas aplicadas, foram identificados e caracterizados os fatores de risco presentes nas atividades avaliadas. Os resultados foram interpretados conforme os critérios técnicos de cada ferramenta, permitindo identificar situações com diferentes níveis de exigência ergonômica e necessidade de intervenção.");
    } else paras("AET Conclusao");
    {
      // V 2.52 (Alexandre): sempre pela matriz ElevaLife (o modelo Unimed agora usa a mesma metodologia).
      const niveisMz = C.niveisDaMatriz(mz).slice().sort((x, y) => C.ordemNivel(x) - C.ordemNivel(y));
      const canon = (x) => C.nivelCanonico(x);
      const postosR = aets.map((a) => {
        const fatRows = (a.Atividades || []).flatMap((at) => (at.fatores || []).map((fa) => op.linhaFator(a, fa))).filter(Boolean).filter((r) => r["Existe Fator Risco"] !== "Nao" && r["Risco Eliminado"] !== "Sim");
        const r = op.riscoPosto(a);
        const determinantes = Array.from(new Set(fatRows.filter((f) => r && canon(f["Graduacao Risco"]) === canon(r)).map((f) => f.Fator).filter(Boolean)));
        return { a, risco: r, determinantes, fatRows };
      });
      const vigentes = postosR.flatMap((p) => p.fatRows);
      const idsFat = new Set(vigentes.map((f) => f._id));
      const totalAcoes = (BI.dados.planoAcao || []).filter((p) => idsFat.has(p["Fator Risco Id"])).length;
      const nAtivTot = aets.reduce((s, a) => s + (a.Atividades || []).length, 0);
      const lista = (arr) => arr.length > 1 ? arr.slice(0, -1).join(", ") + " e " + arr[arr.length - 1] : (arr[0] || "");
      const dist = niveisMz.map((n) => [n, postosR.filter((p) => p.risco && canon(p.risco) === canon(n)).length]).filter(([, q]) => q).map(([n, q]) => `${q} com risco ${String(n).toLowerCase()}`);
      const semRisco = postosR.filter((p) => !p.risco).length;
      if (postosR.length) {
        P(`Foram analisados ${postosR.length} posto(s) de trabalho e ${nAtivTot} atividade(s), com ${vigentes.length} fator(es) de risco ergonômico vigente(s) e ${totalAcoes} ação(ões) no plano${dist.length ? ": " + lista(dist) : ""}${semRisco ? `; ${semRisco} posto(s) sem fator de risco identificado` : ""}. O risco de cada posto é a maior graduação entre os seus fatores. O quadro a seguir resume cada posto e os fatores que determinaram a graduação:`);
        table([hdr(["Unidade", "Setor", "Posto (cargo)", "Fatores determinantes", "Risco do posto"])].concat(postosR.map((p) => [cell(p.a.Unidade || "-", { size: 7.6 }), cell(p.a.Setor || "-", { size: 7.6 }), cell(`${p.a["Posto Trabalho"] || "-"}${C.rotuloCargos(p.a) ? ` (${C.rotuloCargos(p.a)})` : ""}`, { size: 7.6 }), cell(p.determinantes.join("; ") || "Sem fator de risco identificado", { size: 7.6 }), pill(p.risco || "")])), [1500, 1400, 2100, 3100, 1254], { va: "t" });
        if (vigentes.length) {
          P("Distribuição dos fatores de risco vigentes por graduação (todos os postos deste documento):", { keepNext: true });
          // V 1.66: conta pela graduação exata da matriz (evita somar o mesmo fator em dois níveis vizinhos).
          const contaN = (n) => vigentes.filter((f) => String(f["Graduacao Risco"] || "").trim() === n).length;
          const w = Math.floor(9354 / niveisMz.length);
          table([niveisMz.map((n) => pill(n))].concat([niveisMz.map((n) => cell(String(contaN(n)), { align: "c", bold: true }))]), niveisMz.map(() => w), { header: false });
        }
      }
    }
    if (uni) {
      H("Recomendações e Prioridades das Ações", 1);
      P("As recomendações apresentadas neste documento foram estabelecidas conforme os fatores de risco identificados e as características operacionais de cada atividade, visando à melhoria das condições de trabalho.");
      P("A implementação das ações deverá considerar os resultados das avaliações e a prioridade técnica das intervenções, buscando, sempre que viável, atuar diretamente sobre as circunstâncias geradoras dos riscos. As situações de maior criticidade deverão receber tratamento prioritário, com adoção de medidas técnicas, administrativas e/ou organizacionais adequadas às condições identificadas.");
      H("Integração ao Gerenciamento de Riscos Ocupacionais", 1);
      P("Os fatores de risco ergonômicos identificados e as medidas recomendadas nesta AET deverão subsidiar o Gerenciamento de Riscos Ocupacionais (GRO), conforme as disposições da NR-01. As informações pertinentes deverão ser consideradas na atualização do Inventário de Riscos Ocupacionais e do Plano de Ação do Programa de Gerenciamento de Riscos (PGR). Compete à organização estabelecer os responsáveis, os prazos de implementação e acompanhar a eficácia das medidas adotadas.");
      H("Acompanhamento e Revisão", 1);
      P("As condições de trabalho deverão ser acompanhadas periodicamente, especialmente após a implementação das melhorias propostas, visando verificar a eficácia das medidas de controle. A AET deverá ser revisitada quando ocorrerem alterações relevantes nos processos, equipamentos, postos de trabalho ou organização das atividades, bem como diante de informações relacionadas à saúde dos trabalhadores que indiquem necessidade de reavaliação.");
      P("A implementação das recomendações e o acompanhamento de sua eficácia são fundamentais para a redução da exposição aos fatores de risco ergonômicos, a prevenção de agravos à saúde e a melhoria contínua das condições de trabalho.");
      H("Encerramento", 0);
      P("A presente Análise Ergonômica do Trabalho (AET) foi elaborada com o propósito de fornecer subsídios técnicos para o conhecimento das condições de trabalho e o aprimoramento das medidas de prevenção dos fatores de risco ergonômicos identificados nas atividades avaliadas.");
      P("Cabe à organização estabelecer um cronograma para implementação das recomendações apresentadas neste documento, considerando as prioridades de intervenção, os recursos necessários e os responsáveis pela execução das ações, visando à melhoria contínua das condições de trabalho e à preservação da saúde e segurança dos trabalhadores.");
      P("Ressalta-se que os resultados apresentados refletem as condições observadas no período da avaliação, devendo ser consideradas eventuais alterações nos processos, equipamentos, postos de trabalho ou na organização das atividades que possam modificar as condições ergonômicas analisadas.");
    } else { H("Encerramento e validação do documento", 0); paras("AET Encerramento"); }
    blocos.push({ t: "fech", assinantes: op.assinantes, cliente: op.cliente, tituloCliente: `Cliente – ${op.cliente}`, codigo: op.codigo, tituloValidacao: "Validação do documento", textoValidacao: BI.LaudoPadrao.TEXTO_VALIDACAO.replace("{nomes}", op.assinantes.map((a) => a.nome).join(" e ") || "o responsável técnico").replace("{emissao}", dataBR(op.emissao)).replace("{codigo}", op.codigo).replace("{revisao}", op.revisao) });
    // certificados
    if (op.instrumentos.length) {
      H("Certificados de calibração dos instrumentos", 0, { pb: true });
      for (let i = 0; i < op.instrumentos.length; i++) {
        const c = op.instrumentos[i]; H(`${c.Nome}`, 1); // V 1.68 (Alexandre): no laudo final sai só o nome do certificado (sem a validade)
        const arq = Array.isArray(c["Arquivo Imagem"]) ? c["Arquivo Imagem"][0] : c["Arquivo Imagem"];
        const pags = arq && arq.chave ? await BI.LaudoPadrao.paginasDoArquivo(arq.chave) : []; // V 1.35: imagem ou PDF (uma pagina cada)
        for (let k = 0; k < pags.length; k++) { const d = pags[k]; if (k > 0) blocos.push({ t: "pb" }); const im = await new Promise((ok) => { const i2 = new Image(); i2.onload = () => ok([i2.naturalWidth, i2.naturalHeight]); i2.onerror = () => ok([1000, 1414]); i2.src = d; }); const w = 480, hh = Math.min(640, w * im[1] / im[0]); blocos.push({ t: "img", d, w: hh < 640 ? w : 640 * im[0] / im[1], h: hh }); }
        if (!pags.length) P("Certificado cadastrado sem arquivo (imagem ou PDF) no Cadastro Interno › Certificado de calibração.");
      }
    }
    // metodos aplicados
    if (ferrUsadas.length) {
      H("Métodos aplicados (ferramentas ergonômicas) – descritivo", 0, { pb: true });
      ferrUsadas.forEach((f) => { H(f.nome, 1); P(f.descricao); P([{ x: "Referência: ", b: true }, { x: f.ref }], { s: 8 }); P([{ x: "Graduação no laudo: ", b: true }, { x: f.exposicao ? "a métrica considera o tempo de exposição; o resultado define o risco do fator na matriz do cliente." : "a métrica não considera o tempo de exposição; o resultado define a severidade, cruzada com a probabilidade (exposição) na matriz do cliente." }], { s: 8 }); });
    }
    // V 1.66 (Alexandre): página de Referências (normas, ISO e metodologias), como na AEP.
    H("Referências", 0, { pb: true });
    String(texto("Referencias")).split("\n").map((r) => r.trim()).filter(Boolean).forEach((r, i) => P([{ x: `${i + 1}. `, b: true }].concat(runsDe(subst(r, vars))), { s: 8, sa: 2 }));
    return { blocos, TOC };
  }

  // ------------------------------------------------------------------ V 1.35: sub-aba AET › Laudos
  // Emissao pelo recorte em cascata (sem unidade = empresa toda; unidade; unidade + setor; ... posto) e historico
  // dos laudos da AET ja emitidos (filtro geral de Cliente).
  const hEl = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const NIVEIS_RECORTE = [["Unidade", "Unidade", "Todas as unidades (empresa toda)"], ["Setor", "Setor / GHE", "Todos os setores / GHE"], ["Cargo", "Cargo", "Todos os cargos"], ["Posto Trabalho", "Posto de trabalho", "Todos os postos"]];
  const estadoAba = { cliente: "", recorte: {}, executor: "", rt: "", certs: new Set(), msg: "", erro: false, gerando: false };
  function descreverRecorte(r) {
    const partes = NIVEIS_RECORTE.filter(([k]) => r[k]).map(([k, rot]) => `${rot}: ${r[k]}`);
    return partes.length ? partes.join(" › ") : "Empresa toda";
  }
  function podeEmitir() { const i = BI.DB && BI.DB.estado.identidade; return !(i && i.papel === "UsuarioCliente") && !(BI.DB && BI.DB.estado.somenteLeitura); }
  function arqDe(v) { return Array.isArray(v) ? v[0] : v; }
  function renderAba(el) {
    if (!el) return;
    el.innerHTML = "";
    const clientesFiltro = (BI.filtros && BI.filtros.Cliente) || [];
    const todas = BI.AET.aetsNativas();
    const clientes = Array.from(new Set(todas.map((a) => a.Cliente).filter(Boolean))).sort((a, b) => a.localeCompare(b, "pt-BR"));
    if (clientesFiltro.length === 1) estadoAba.cliente = clientesFiltro[0];
    if (!clientes.includes(estadoAba.cliente)) estadoAba.cliente = clientes.length === 1 ? clientes[0] : (clientes.includes(estadoAba.cliente) ? estadoAba.cliente : "");
    // ---- emissao
    if (podeEmitir()) {
      const card = hEl("div", "cartao bloco-cadastro aet-laudo-emissao"); el.appendChild(card);
      const cab = hEl("div", "cadastro-cabecalho"); cab.appendChild(hEl("div", "cartao-titulo", "Emitir laudo da AET")); card.appendChild(cab);
      card.appendChild(hEl("p", "aet-ajuda", "Escolha o recorte: sem unidade, sai o laudo da empresa toda; só a unidade, a unidade toda; unidade e setor, todas as análises daquele setor; e assim por diante (cargo e posto). O laudo usa sempre o risco atual do Inventário de Riscos."));
      const gr = hEl("div", "aet-grade"); card.appendChild(gr);
      const sel = (rot, opcs, valor, aoMudar, larga) => { const l = hEl("label", "aet-campo" + (larga ? " aet-campo--largo" : "")); l.appendChild(hEl("span", "aet-rot", rot)); const s = hEl("select"); opcs.forEach(([v, t]) => { const o = hEl("option", null, t); o.value = v; s.appendChild(o); }); s.value = valor || ""; s.addEventListener("change", () => aoMudar(s.value)); l.appendChild(s); gr.appendChild(l); return s; };
      sel("Cliente *", [["", clientes.length ? "Escolha o cliente…" : "Nenhum cliente com AET"]].concat(clientes.map((c) => [c, c])), estadoAba.cliente, (v) => { estadoAba.cliente = v; estadoAba.recorte = {}; renderAba(el); });
      const daEmpresa = todas.filter((a) => a.Cliente === estadoAba.cliente);
      NIVEIS_RECORTE.forEach(([k, rot, todosTxt], idx) => {
        const anteriores = NIVEIS_RECORTE.slice(0, idx).map(([x]) => x);
        const base = daEmpresa.filter((a) => anteriores.every((x) => !estadoAba.recorte[x] || a[x] === estadoAba.recorte[x]));
        const valores = Array.from(new Set(base.map((a) => a[k]).filter(Boolean))).sort((a, b) => a.localeCompare(b, "pt-BR"));
        if (estadoAba.recorte[k] && !valores.includes(estadoAba.recorte[k])) delete estadoAba.recorte[k];
        const s = sel(rot, [["", todosTxt]].concat(valores.map((v) => [v, v])), estadoAba.recorte[k] || "", (v) => { if (v) estadoAba.recorte[k] = v; else delete estadoAba.recorte[k]; NIVEIS_RECORTE.slice(idx + 1).forEach(([x]) => delete estadoAba.recorte[x]); renderAba(el); });
        s.disabled = !estadoAba.cliente;
      });
      const ergs = (BI.dados.ergonomista || []).map((e) => [e._id, e.Nome]);
      const selecionadas = daEmpresa.filter((a) => NIVEIS_RECORTE.every(([k]) => !estadoAba.recorte[k] || a[k] === estadoAba.recorte[k]));
      if (!estadoAba.executor) { const n = selecionadas.map((a) => a.Ergonomista).find(Boolean); const e = (BI.dados.ergonomista || []).find((x) => x.Nome === n); if (e) estadoAba.executor = e._id; }
      sel("Ergonomista executor", [["", "-"]].concat(ergs), estadoAba.executor, (v) => { estadoAba.executor = v; });
      sel("Responsável técnico", [["", "-"]].concat(ergs), estadoAba.rt, (v) => { estadoAba.rt = v; });
      card.appendChild(hEl("div", "aet-subtitulo", "Certificados de calibração dos instrumentos (saem no final do laudo)"));
      const certs = BI.dados.certificadoCalibracao || []; const lista = hEl("div", "ferr-multi"); card.appendChild(lista);
      if (!certs.length) lista.appendChild(hEl("span", "aet-nota", "Nenhum certificado em Cadastro Interno › Certificado Calibração."));
      certs.forEach((c) => { const l = hEl("label"); const cb = hEl("input"); cb.type = "checkbox"; cb.checked = estadoAba.certs.has(c._id); cb.addEventListener("change", () => { if (cb.checked) estadoAba.certs.add(c._id); else estadoAba.certs.delete(c._id); }); l.appendChild(cb); l.appendChild(document.createTextNode(` ${c.Nome}${c.Validade ? " (validade " + dataBR(c.Validade) + ")" : ""}`)); lista.appendChild(l); });
      const resumo = hEl("p", "aet-nota", estadoAba.cliente ? `Recorte: ${descreverRecorte(estadoAba.recorte)} · ${selecionadas.length} AET(s) · ${selecionadas.reduce((s, a) => s + (a.Atividades || []).length, 0)} atividade(s).` : "Escolha o cliente."); card.appendChild(resumo);
      const msg = hEl("div", "aet-msg" + (estadoAba.erro ? " erro" : ""), estadoAba.msg); msg.hidden = !estadoAba.msg; card.appendChild(msg);
      const barra = hEl("div", "reav-barra"); const bO = hEl("button", "btn-cad-primario", estadoAba.gerando ? "Gerando…" : "📄 Gerar laudo (PDF e Word)"); bO.type = "button"; bO.disabled = estadoAba.gerando || !selecionadas.length; barra.appendChild(bO); card.appendChild(barra);
      bO.addEventListener("click", async () => {
        if (!estadoAba.executor && !estadoAba.rt) { estadoAba.msg = "Escolha o ergonomista executor ou o responsável técnico."; estadoAba.erro = true; renderAba(el); return; }
        estadoAba.gerando = true; estadoAba.erro = false; estadoAba.msg = "Gerando o laudo… (fotos e certificados podem levar alguns segundos)"; renderAba(el);
        // V 2.98 (Alexandre): progresso ao vivo sem re-renderizar a aba inteira a cada passo (a geração
        // cede a thread, então a mensagem atualiza e a página não "congela"). Atualiza só o nó de mensagem.
        bO.disabled = true;
        const noMsg = el.querySelector(".aet-msg");
        const aoProgresso = (feito, total) => { try { if (noMsg) { noMsg.hidden = false; noMsg.textContent = total ? `Gerando o laudo… montando PDF (${Math.min(feito, total)}/${total})` : "Gerando o laudo…"; } } catch (e) { /* */ } };
        try {
          const r = await gerar({ cliente: estadoAba.cliente, aets: selecionadas, recorte: Object.assign({}, estadoAba.recorte), executor: (BI.dados.ergonomista || []).find((e) => e._id === estadoAba.executor), responsavel: (BI.dados.ergonomista || []).find((e) => e._id === estadoAba.rt), instrumentos: certs.filter((c) => estadoAba.certs.has(c._id)), aoProgresso });
          estadoAba.msg = r.registrado ? `Laudo ${r.codigo} (Rev. ${r.revisao}) gerado e registrado no histórico abaixo.${r.aviso ? " " + r.aviso : ""}` : `Laudo ${r.codigo} gerado. ${r.aviso || ""}`; estadoAba.erro = false;
        } catch (e) { console.error("laudo AET", e); estadoAba.msg = "Não foi possível gerar o laudo: " + (e && e.message ? e.message : e); estadoAba.erro = true; }
        estadoAba.gerando = false; renderAba(el);
      });
    }
    // ---- historico
    const card2 = hEl("div", "cartao bloco-cadastro"); el.appendChild(card2);
    const laudos = Calc().filtrar((BI.dados.laudo || []).filter((l) => /AET/i.test(String(l.Tipo || "") + " " + String(l.Origem || ""))), BI.filtros, ["Emitido Em"]).sort((a, b) => String(b["Emitido Em"] || "").localeCompare(String(a["Emitido Em"] || "")));
    const cab2 = hEl("div", "cadastro-cabecalho"); const t2 = hEl("div", "cartao-titulo", "Laudos da AET emitidos"); t2.appendChild(hEl("span", "contagem-tabela", ` (${laudos.length})`)); cab2.appendChild(t2); card2.appendChild(cab2);
    if (!laudos.length) { card2.appendChild(hEl("div", "plano-vazio", "Nenhum laudo da AET emitido para o filtro atual.")); return; }
    const wrap = hEl("div", "tabela-scroll"); const tb = hEl("table", "tabela-dados"); const tr0 = hEl("tr");
    ["Emitido em", "Cliente", "Abrangência", "Revisão", "Código", "Emitido por", ""].forEach((c) => tr0.appendChild(hEl("th", null, c)));
    const th = hEl("thead"); th.appendChild(tr0); tb.appendChild(th); const tbody = hEl("tbody");
    laudos.forEach((l) => {
      const tr = hEl("tr");
      [dataBR(l["Emitido Em"]), l.Cliente, l["Abrangencia Descricao"] || "Empresa toda", l.Revisao, l["Codigo Verificacao"], l["Emitido Por"]].forEach((x) => tr.appendChild(hEl("td", null, x || "-")));
      const td = hEl("td", "aet-acoes-linha");
      [["Arquivo Url", "⬇ PDF"], ["Arquivo Word", "⬇ Word"]].forEach(([campo, rot]) => { const a = arqDe(l[campo]); if (!a || !a.chave) return; const b = hEl("button", "btn-cad-secundario", rot); b.type = "button"; b.addEventListener("click", () => { const x = document.createElement("a"); x.href = BI.DB.urlArquivo(a.chave); x.download = a.nomeArquivo || ""; document.body.appendChild(x); x.click(); x.remove(); }); td.appendChild(b); });
      if (podeEmitir()) { const bx = hEl("button", "btn-excluir", "Excluir"); bx.type = "button"; bx.addEventListener("click", async () => { if (!window.confirm(`Excluir do histórico o laudo ${l["Codigo Verificacao"] || ""}? O código de validação deixa de ser reconhecido.`)) return; try { await BI.DB.excluir("laudo", l._id); if (BI.recarregar) await BI.recarregar(); renderAba(el); } catch (e) { window.alert("Não foi possível excluir: " + (e && e.message ? e.message : e)); } }); td.appendChild(bx); }
      tr.appendChild(td); tbody.appendChild(tr);
    });
    tb.appendChild(tbody); wrap.appendChild(tb); card2.appendChild(wrap);
  }

  // ------------------------------------------------------------------ V 1.35: sub-aba AET › Editor de texto
  // Mostra exatamente o texto que sai no laudo da AET (o gravado ou o padrao), com "alterado" e "Restaurar padrão".
  function renderEditorTexto(el) {
    if (!el) return;
    // V 2.99.33 (Alexandre): Editor de texto da AET é SÓ do Administrador do SIGE (além de ficar oculto
    // no menu para os demais, bloqueia o acesso direto).
    const _id = BI.DB && BI.DB.estado && BI.DB.estado.identidade;
    if (!_id || _id.papel !== "Administrador") { el.innerHTML = ""; const c = hEl("div", "cartao bloco-cadastro"); c.appendChild(hEl("div", "cartao-titulo", "Editor de Texto do Laudo da AET")); c.appendChild(hEl("div", "coord-vazio", "Área restrita ao Administrador do SIGE.")); el.appendChild(c); return; }
    const LT = BI.LaudoTextos; el.innerHTML = "";
    const card = hEl("div", "cartao bloco-cadastro"); el.appendChild(card);
    const cab = hEl("div", "cadastro-cabecalho"); cab.appendChild(hEl("div", "cartao-titulo", "Editor de Texto do Laudo da AET")); card.appendChild(cab);
    card.appendChild(hEl("p", "aet-ajuda", "Cada campo mostra o texto que sai no laudo da AET. Marcadores entre chaves ({cliente}, {unidade}, {escopo}, {executor}, {matriz}...) são trocados na emissão. O texto igual ao padrão acompanha as atualizações do padrão ElevaLife."));
    const modelo = (BI.dados.modeloLaudo || [])[0] || null;
    const editar = podeEmitir();
    const campos = CAMPOS.map(([c, r]) => [c, r]);
    const els = {};
    campos.forEach(([campo, rot]) => {
      const box = hEl("div", "campo-form campo-form-largo aet-editor-campo");
      const lb = hEl("label", null, rot); const tag = hEl("span", "editor-texto-alterado", "alterado"); const bt = hEl("button", "btn-cad-secundario editor-texto-restaurar", "Restaurar padrão"); bt.type = "button";
      lb.appendChild(tag); lb.appendChild(bt); box.appendChild(lb);
      const ta = hEl("textarea"); ta.value = LT ? LT.textoEfetivo(modelo || {}, campo) : (PADRAO[campo] || ""); ta.rows = Math.min(16, Math.max(3, Math.ceil(ta.value.length / 110) + ta.value.split("\n").length)); ta.disabled = !editar;
      const pintar = () => { const alt = ta.value.trim() !== String(PADRAO[campo] || "").trim(); tag.hidden = !alt; bt.hidden = !alt || !editar; };
      bt.addEventListener("click", () => { ta.value = PADRAO[campo] || ""; pintar(); }); ta.addEventListener("input", pintar); pintar();
      box.appendChild(ta); card.appendChild(box); els[campo] = ta;
    });
    if (!editar) return;
    const msg = hEl("div", "aet-msg"); msg.hidden = true; card.appendChild(msg);
    const barra = hEl("div", "reav-barra"); const bS = hEl("button", "btn-cad-primario", "Salvar textos da AET"); bS.type = "button"; barra.appendChild(bS); card.appendChild(barra);
    bS.addEventListener("click", async () => {
      bS.disabled = true; msg.hidden = false; msg.className = "aet-msg"; msg.textContent = "Salvando…";
      try {
        const atual = (BI.dados.modeloLaudo || [])[0] || null;
        const dados = {}; if (atual) Object.keys(atual).forEach((k) => { if (k[0] !== "_" && k !== "id") dados[k] = atual[k]; });
        if (!dados.Nome) dados.Nome = "Modelo ElevaLife";
        campos.forEach(([campo]) => { const v = els[campo].value; dados[campo] = v.trim() === String(PADRAO[campo] || "").trim() ? "" : v; });
        dados.EmpresaId = dados.EmpresaId || "GLOBAL";
        await BI.DB.salvar("modeloLaudo", atual ? atual._id : null, dados, !atual);
        if (BI.recarregar) await BI.recarregar();
        msg.textContent = "Textos da AET salvos. Valem para os próximos laudos.";
      } catch (e) { msg.className = "aet-msg erro"; msg.textContent = "Não foi possível salvar: " + (e && e.message ? e.message : e); }
      bS.disabled = false;
    });
  }

  async function gerar(o) {
    const C = Calc(); const cliente = o.cliente; const mz = BI.AET.matrizDe(cliente);
    // V 1.85 (Alexandre): modelo de laudo Unimed (SOU) — só OCRA, cliente sem matriz.
    const uni = C.ehModeloUnimed(BI.dados.cliente || [], cliente);
    const ordemRisco = uni ? (nv) => { const i = (C.NIVEIS_OCRA_UNIMED || []).indexOf(nv); return i < 0 ? -1 : i; } : (nv) => C.ordemNivel(nv);
    const docCliente = (BI.dados.cliente || []).find((c) => c.Cliente === cliente) || {};
    const laudos = (BI.dados.laudo || []).filter((l) => l.Cliente === cliente);
    const codigo = BI.LaudoPadrao.novoCodigo((BI.dados.laudo || []).map((l) => l["Codigo Verificacao"]), "AET");
    const revisao = String(laudos.filter((l) => /AET/i.test(l.Tipo || "")).length).padStart(2, "0");
    const emissao = new Date().toISOString().slice(0, 10); const dt = new Date();
    const fatores = BI.dados.fatorRisco || [];
    const linhaFator = (a, fa) => fatores.find((f) => f._id === "aet-" + (a._id || a.id) + "-" + fa.uid);
    const riscoPosto = (a) => fatores.filter((f) => f["AET Id"] === (a._id || a.id) && C.riscoAtivo(f)).map((f) => f["Graduacao Risco"]).filter(Boolean).sort((x, y) => ordemRisco(y) - ordemRisco(x))[0] || "";
    const usados = new Map(); o.aets.forEach((a) => (a.Atividades || []).forEach((at) => (at.fatores || []).forEach((fa) => (fa.ferramentas || []).forEach((it) => { const d = BI.Ferramentas.porId(it.id); if (d) usados.set(d.id, d); }))));
    const assinantes = []; for (const e of [o.executor, o.responsavel].filter(Boolean)) { if (assinantes.some((x) => x.nome === e.Nome)) continue; const arq = Array.isArray(e.Assinatura) ? e.Assinatura[0] : e.Assinatura; assinantes.push({ nome: e.Nome, cargo: [e.Titulo, e.Registro].filter(Boolean).join(" · "), assinatura: arq && arq.chave ? await imagem(arq.chave) : null }); }
    const unidades = Array.from(new Set(o.aets.map((a) => a.Unidade).filter(Boolean)));
    // V 1.35: recorte em cascata (Unidade > Setor > Cargo > Posto); sem recorte, a empresa toda
    const recorte = o.recorte || (o.abrangencia ? { [o.abrangencia.campo]: o.abrangencia.valor } : {});
    const abrTxt = descreverRecorte(recorte);
    const nivelAbr = ["Posto Trabalho", "Cargo", "Setor", "Unidade"].find((k) => recorte[k]);
    const ex = o.executor, rt = o.responsavel;
    const vars = {
      cliente, unidade: unidades.length === 1 ? (/^unidade\b/i.test(unidades[0]) ? unidades[0] : "Unidade " + unidades[0]) : "unidades " + unidades.join(", "),
      escopo: o.aets.length === 1 ? `o posto ${o.aets[0]["Posto Trabalho"]} (${C.rotuloCargos(o.aets[0])})` : `${o.aets.length} postos de trabalho analisados`,
      executor: ex ? ex.Nome : (rt ? rt.Nome : "a equipe ElevaLife"), executorDados: ex && (ex.Titulo || ex.Registro) ? `, ${[ex.Titulo, ex.Registro].filter(Boolean).join(", ")}` : "",
      responsavelTxt: rt && (!ex || rt.Nome !== ex.Nome) ? `, sob a responsabilidade técnica de ${rt.Nome}${rt.Titulo || rt.Registro ? " (" + [rt.Titulo, rt.Registro].filter(Boolean).join(", ") + ")" : ""}` : "",
      matriz: mz, mesAno: `${MESES[dt.getMonth()]} de ${dt.getFullYear()}`, totalPaginas: "{totalPaginas}",
    };
    const { blocos, TOC } = await montar({ cliente, docCliente, matriz: mz, aets: o.aets, vars, abrangenciaTxt: abrTxt, instrumentos: o.instrumentos, ferramentasUsadas: Array.from(usados.values()), linhaFator, riscoPosto, assinantes, codigo, revisao, emissao, unimed: uni });
    const logoUnimed = uni ? (BI.LOGO_UNIMED || null) : null;
    const logoBranco = logoUnimed || await dataUrl("img/logo-elevalife-branco.png"), logoCor = logoUnimed || await dataUrl("img/logo-elevalife.png");
    const arqLogo = Array.isArray(docCliente.Logotipo) ? docCliente.Logotipo[0] : docCliente.Logotipo; const logoCli = arqLogo && arqLogo.chave ? await imagem(arqLogo.chave) : null;
    const nAt = o.aets.reduce((s, a) => s + (a.Atividades || []).length, 0);
    const nFat = o.aets.reduce((s, a) => s + (a.Atividades || []).reduce((t, at) => t + (at.fatores || []).length, 0), 0);
    const nAc = (BI.dados.planoAcao || []).filter((p) => o.aets.some((a) => fatores.some((f) => f["AET Id"] === (a._id || a.id) && f._id === p["Fator Risco Id"]))).length;
    // V 2.52 (Alexandre): dados cadastrais p/ a capa do modelo Unimed (da unidade quando única; cai p/ o cliente).
    const uniCap = unidades.length === 1 ? (BI.dados.unidade || []).find((u) => u.Cliente === cliente && u.Unidade === unidades[0]) : null;
    const cg = (k) => (uniCap && String(uniCap[k] || "").trim()) ? uniCap[k] : (docCliente[k] || "");
    const endCapa = [cg("Logradouro"), cg("Numero"), cg("Complemento"), cg("Bairro")].filter(Boolean).join(", ");
    const cidUF = [cg("Cidade") ? "Cidade: " + cg("Cidade") : "", cg("Estado") ? "UF: " + cg("Estado") : "", cg("CEP") ? "CEP: " + cg("CEP") : ""].filter(Boolean).join(" – ");
    const cadastroCapa = ["Empresa: " + cliente,
      unidades.length === 1 ? "Unidade: " + unidades[0] : (unidades.length ? "Unidades: " + unidades.join(", ") : null),
      cg("CNPJ") ? "CNPJ: " + cg("CNPJ") : null, endCapa ? "Endereço: " + endCapa : null, cidUF || null].filter(Boolean);
    const mesCap = MESES[dt.getMonth()]; const mesCapTit = mesCap.charAt(0).toUpperCase() + mesCap.slice(1);
    const cidadeData = (cg("Cidade") ? cg("Cidade") + ", " : "") + mesCapTit + " - " + dt.getFullYear() + ".";
    const capa = { logoEleva: logoBranco, lema: uni ? "SOU – Saúde Ocupacional Unimed" : "15 anos elevando pessoas e resultados", logoCliente: logoCli, nomeCliente: cliente,
      titulo: uni ? "Análise Ergonômica do Trabalho" : ["Análise Ergonômica", "do Trabalho"], subtitulo: "AET conforme NR-17",
      cadastro: cadastroCapa, cidadeData, // usados só pela capa do modelo Unimed
      // V 1.66 (Alexandre): sem "Abrangência"; a capa mostra o Responsável técnico E o Ergonomista responsável (executor).
      infos: [["Empresa avaliada", cliente, true], ["Unidades", unidades.join(" · ") || "-"], ["Data de emissão", dataBR(emissao)],
        ["Responsável técnico", rt ? rt.Nome : (ex ? ex.Nome : "-")],
        (ex && (!rt || ex.Nome !== rt.Nome)) ? ["Ergonomista responsável", ex.Nome] : null,
        ["Documento / revisão", `${codigo} · Rev. ${revisao}`]].filter(Boolean),
      numeros: [[o.aets.length, "postos analisados"], [nAt, "atividades"], [nFat, "fatores de risco"], [nAc, "ações no plano"]],
      rodape: uni ? "Documento desenvolvido pela UNIMED – Saúde Ocupacional (SOU)." : undefined };
    const cabecalho = (uni ? "UNIMED – Saúde Ocupacional (SOU)" : "ElevaLife") + " · Análise Ergonômica do Trabalho (AET)"; const rodape = `${cliente}${unidades.length ? " – " + unidades.join(" · ") : ""}`;
    // V 2.52 (Alexandre): no modelo Unimed, a paleta do laudo (títulos, fios, cabeçalho, bordas das
    // tabelas) passa para o AZUL do modelo SOU/Unimed. Troca temporária e restauro em seguida.
    const PALp = BI.LaudoPadrao && BI.LaudoPadrao.PAL; const CORp = BI.LaudoBlocos && BI.LaudoBlocos.COR;
    const tema0 = uni && PALp && CORp ? { v: PALp.vinho, ve: PALp.vinhoE, vm: PALp.vinhoM, w: CORp.wine, d: CORp.deep, t: CORp.tint, m: CORp.mid } : null;
    if (tema0) { PALp.vinho = [28, 117, 188]; PALp.vinhoE = [20, 87, 150]; PALp.vinhoM = [46, 134, 193]; CORp.wine = "1C75BC"; CORp.deep = "14579E"; CORp.tint = "E3EEF8"; CORp.mid = "2E86C1"; }
    let blob, blobWord = null;
    try {
    blob = await BI.LaudoBlocos.renderPDF(blocos, { toc: TOC, logo: logoCor, rodape, cabecalho, codigo, revisao, capa, unimed: uni, logoSou: uni ? (BI.LOGO_UNIMED || null) : null, logoCliente: logoCli, aoProgresso: o.aoProgresso });
    const nPag = String(blob.totalPaginas || "");
    const trocarPag = (x) => (typeof x === "string" ? x.replace(/\{totalPaginas\}/g, nPag) : Array.isArray(x) ? x.map(trocarPag) : x && typeof x === "object" && !(x instanceof Blob) && !(x instanceof ArrayBuffer) && !ArrayBuffer.isView(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, trocarPag(v)])) : x);
      try { const ab = await BI.LaudoDocx.deBlocos(trocarPag(blocos), { capa, cabecalho, codigo, revisao, rodape, titulo: "Análise Ergonômica do Trabalho – " + cliente, palavras: "NR-17, AET, ergonomia" }); blobWord = ab instanceof Blob ? ab : new Blob([ab], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }); } catch (e) { console.error("Word AET", e); }
    } finally {
      if (tema0) { PALp.vinho = tema0.v; PALp.vinhoE = tema0.ve; PALp.vinhoM = tema0.vm; CORp.wine = tema0.w; CORp.deep = tema0.d; CORp.tint = tema0.t; CORp.mid = tema0.m; }
    }
    const nomeBase = `Laudo AET - ${cliente.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\\/:*?"<>|]/g, "").slice(0, 50)} - ${codigo}`;
    baixar(blob, nomeBase + ".pdf"); if (blobWord) baixar(blobWord, nomeBase + ".docx");
    // registro no historico de laudos do cliente
    let registrado = false, aviso = "";
    try {
      const emp = docCliente.id || docCliente._id; const hash = await sha256(blob);
      let arqPdf = null, arqDoc = null;
      try { arqPdf = await BI.DB.enviarArquivo("laudo", emp, new File([blob], nomeBase.replace(/[^\w .-]+/g, "_") + ".pdf", { type: "application/pdf" })); } catch (e) { aviso = "O PDF não foi anexado (" + (e && e.message ? e.message : e) + ")."; }
      if (blobWord) { try { arqDoc = await BI.DB.enviarArquivo("laudo", emp, new File([blobWord], nomeBase.replace(/[^\w .-]+/g, "_") + ".docx", { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" })); } catch (e) { /* Word opcional */ } }
      const pr = (e) => (e ? e.Registro || "" : "");
      await BI.DB.salvar("laudo", null, { EmpresaId: emp, Cliente: cliente, Tipo: "Laudo AET", Origem: "AET", Abrangencia: nivelAbr ? { "Posto Trabalho": "Posto de trabalho" }[nivelAbr] || nivelAbr : "Empresa toda", "Abrangencia Descricao": abrTxt,
        Unidade: recorte.Unidade || undefined, Setor: recorte.Setor || undefined, Cargo: recorte.Cargo || undefined, "Posto Trabalho": recorte["Posto Trabalho"] || undefined,
        "Emitido Em": emissao, "Emitido Por": ex ? ex.Nome : rt ? rt.Nome : "", "Responsavel Tecnico": rt ? rt.Nome : "", "Ergonomista Executor": ex ? ex.Nome : "", "Registro Responsavel": pr(rt), "Registro Executor": pr(ex),
        Revisao: revisao, "Codigo Verificacao": codigo, "Hash Documento": hash, "Arquivo Url": arqPdf ? { chave: arqPdf.chave, nomeArquivo: arqPdf.nomeArquivo, tamanho: arqPdf.tamanho, tipoConteudo: "application/pdf" } : null,
        "Arquivo Word": arqDoc ? { chave: arqDoc.chave, nomeArquivo: arqDoc.nomeArquivo, tamanho: arqDoc.tamanho, tipoConteudo: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" } : null,
        "AET Ids": o.aets.map((a) => a._id || a.id), Texto: `Laudo de AET emitido pelo S.I.G.E em ${dataBR(emissao)} (${abrTxt}).` });
      registrado = true;
      // as acoes ainda sem revisao passam a pertencer a esta revisao do laudo
      const ids = (BI.dados.planoAcao || []).filter((p) => fatores.some((f) => f._id === p["Fator Risco Id"] && o.aets.some((a) => f["AET Id"] === (a._id || a.id)))).map((p) => p._id);
      if (BI.carimbarRevisaoAcoes) await BI.carimbarRevisaoAcoes(ids, revisao);
    } catch (e) { console.error("registro laudo AET", e); aviso = "Não foi possível registrar no histórico de laudos agora."; }
    return { codigo, revisao, registrado, aviso, blob, blobWord };
  }

  BI.LaudoAET = { renderAba, renderEditorTexto, gerar, montar, PADRAO, CAMPOS };
})(window);
