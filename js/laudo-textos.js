/* ==========================================================================
   S.I.G.E. - ElevaLife
   TEXTO PADRAO DO LAUDO (AEP) - V 1.3; V 1.9: o Editor de Texto passou a cobrir TODO o texto do documento (PDF e Word). Base: metodologia ElevaLife (5 pilares
   da gestao de ergonomia, 5 etapas da gestao do risco ergonomico, PDCA),
   NR-17, NR-01 (GRO/PGR), ISO/TS 20646 e referencias de mercado.

   Cada texto pode ser SUBSTITUIDO pela area tecnica na tela "Editor de Texto"
   (modelo de laudo, global): campo vazio = usa o texto padrao deste arquivo.
   Formato: paragrafos separados por linha em branco; **negrito** com duplo
   asterisco; nas listas, um item por linha. Marcadores aceitos: {cliente},
   {unidade}, {setores}, {nPostos}, {nFatores}, {nAcoes}, {resumoNiveis}.
   ========================================================================== */
(function (global) {
  "use strict";
  const BI = (global.BI = global.BI || {});

  const PADRAO = {
    "Apresentacao":
      "Este documento, intitulado **Avaliação Ergonômica Preliminar (AEP)**, foi elaborado pela ElevaLife em atendimento à demanda da **{cliente}** – {unidade}, que identificou a necessidade de conhecer as condições ergonômicas das atividades desenvolvidas em {setores}.\n\n" +
      "A AEP reúne a descrição das situações de trabalho observadas, a identificação dos fatores de risco ergonômico presentes em cada posto, a estimativa do risco conforme os critérios da NR-01, as medidas de controle recomendadas e o acompanhamento do plano de ação, incluindo o risco residual esperado e o já realizado após as ações concluídas. Os resultados alimentam o inventário de riscos do Programa de Gerenciamento de Riscos (PGR) da organização.",

    "Sobre ElevaLife":
      "Fundada em 2011, a ElevaLife é especializada em Ergonomia, Saúde Osteomuscular e Promoção da Saúde. Conta com mais de 100 profissionais próprios, os “ElevaLifers”, e atua em clientes de diferentes setores industriais em 13 estados brasileiros, com estrutura de coordenação técnica multirregional. Seu portfólio inclui avaliação e análise ergonômica do trabalho (AEP e AET), adequação às NR-01 e NR-17, gestão de restritos, de absenteísmo e de trabalhadores afastados e readaptados, fisioterapia corporativa e programas de qualidade de vida.\n\n" +
      "O relacionamento com o cliente segue oito etapas, do diagnóstico inicial à melhoria contínua, e os resultados são registrados e acompanhados no sistema S.I.G.E, o que torna os dados comparáveis entre postos, setores e unidades.",

    "Demanda":
      "Atender ao disposto na Norma Regulamentadora nº 17 (NR-17 – Ergonomia), com redação dada pela Portaria MTP nº 423, de 7 de outubro de 2021, e às diretrizes de gerenciamento de riscos da NR-01.\n" +
      "Identificar os fatores de risco ergonômico para a saúde dos trabalhadores dos postos avaliados, estimar o risco de cada um e fornecer informações para o planejamento das medidas de prevenção.\n" +
      "Propor medidas de controle por ordem de prioridade e acompanhar sua execução, de modo a melhorar o conforto, a segurança e a eficiência do trabalho e reduzir a possibilidade de adoecimento.",

    "Fundamentacao Ergonomia":
      "A palavra *ergonomia* vem do grego *ergon* (trabalho) e *nomos* (regras, leis). Segundo a Associação Internacional de Ergonomia (IEA), é a disciplina científica que trata da compreensão das interações entre os seres humanos e os demais elementos de um sistema, aplicando teoria, princípios, dados e métodos para otimizar o bem-estar humano e o desempenho global do sistema. A ISO 6385 organiza esses princípios para o projeto de sistemas de trabalho, e a prática se divide em três domínios: **físico** (postura, esforço, movimentos repetitivos, ambiente), **cognitivo** (carga mental, atenção, tomada de decisão) e **organizacional** (jornada, turnos, pausas, divisão das tarefas).\n\n" +
      "A NR-17 estabelece que a adaptação das condições de trabalho às características psicofisiológicas dos trabalhadores deve proporcionar conforto, segurança, saúde e desempenho eficiente. Para atender a esse objetivo de forma contínua, a ElevaLife organiza a gestão de ergonomia em **cinco pilares**, que conectam diagnóstico, gestão de restritos, capacitação, concepção de projetos e suporte técnico. O acompanhamento das soluções ocorre por follow-up periódico, indicadores de implantação, auditoria das ações e atualização dos documentos técnicos.",

    "Fundamentacao NR17":
      "A NR-17 determina que a organização avalie as situações de trabalho quanto aos fatores de risco ergonômico. A **Avaliação Ergonômica Preliminar**, incorporada ao texto da norma em sua revisão, em vigor desde 3 de janeiro de 2022, tem o objetivo de **identificar os perigos** (fatores de risco ergonômico) e **produzir informações para o planejamento das medidas de prevenção**.\n\n" +
      "Por que realizar a AEP: (i) cumpre a exigência legal de avaliação das situações de trabalho; (ii) fornece ao PGR um inventário de riscos ergonômicos estruturado e rastreável; (iii) prioriza os postos e fatores que exigem ação imediata; (iv) indica se há necessidade de aprofundar o estudo por meio de uma **Análise Ergonômica do Trabalho (AET)**, quando a complexidade ou a gravidade da situação assim recomendar. A AEP não substitui a AET nesses casos.\n\n" +
      "Como a AEP é feita: o ergonomista acompanha a atividade real no posto, ouve os trabalhadores, registra imagens e medidas, preenche a lista de fatores de risco da ISO/TS 20646, classifica o risco pela matriz de gravidade e probabilidade e registra as medidas de controle recomendadas. O percurso completo é descrito na seção 7.",

    "Fundamentacao GRO":
      "A NR-01 estabelece o Gerenciamento de Riscos Ocupacionais (GRO), materializado no Programa de Gerenciamento de Riscos (PGR). Seu ciclo compreende a identificação dos perigos, a avaliação dos riscos, a definição das medidas de prevenção, o plano de ação e o acompanhamento do controle. A AEP é a fonte dos perigos e riscos ergonômicos desse ciclo, e o **S.I.G.E** mantém a ligação entre cada fator de risco identificado, as ações propostas, as evidências de execução e o risco residual.",

    "Metodologia":
      "A AEP permite a identificação dos fatores de risco ergonômico presentes nas atividades e o dimensionamento do risco de cada um. A metodologia da ElevaLife integra gestão de riscos ergonômicos, análise da atividade real, biomecânica ocupacional, intervenção funcional e inteligência de dados, com o objetivo de transformar diagnósticos técnicos em decisões e ações práticas, sustentáveis e rastreáveis.",

    "Tecnicas":
      "Observação da atividade no posto, em condições reais de produção;\n" +
      "Identificação dos fatores de risco presentes na atividade conforme a ISO/TS 20646;\n" +
      "Medição do tempo de exposição e da frequência dos movimentos e esforços;\n" +
      "Registro de imagens (fotografia e vídeo), mediante autorização, respeitada a Lei Geral de Proteção de Dados;\n" +
      "Medição de espaços de trabalho, layout e mobiliário, e medição de iluminância com luxímetro;\n" +
      "Entrevistas com trabalhadores durante a execução das atividades;\n" +
      "Levantamento de dados de sinistralidade e dados epidemiológicos sobre doenças e acidentes ocupacionais.",

    "AEP AET":
      "A **AEP** é aplicada como triagem e estruturação do inventário de riscos. A **AET** é indicada quando há maior complexidade, histórico de adoecimento ou acidentes, queixas recorrentes ou necessidade de compreender em detalhe a atividade real. Nesses casos, são aplicadas metodologias específicas conforme a situação de trabalho (manuseio de cargas, posturas, repetitividade, carga mental e dimensionamento antropométrico do posto).",

    "Recomendacoes":
      "O plano de ação consolida as medidas propostas em todos os postos. A execução é acompanhada no S.I.G.E: o responsável, o prazo e a situação de cada ação ficam no Plano de Ação, e uma ação só é considerada concluída com a evidência anexada. As ações que reduzem ou eliminam o risco geram a reavaliação do fator, registrada na evolução dos riscos abaixo.",

    "Conclusao":
      "Com base nas observações e análises realizadas nos {nPostos} postos avaliados, foram identificados {nFatores} fatores de risco ergonômico{resumoNiveis}. O plano de ação reúne {nAcoes} ações; a execução e o risco residual são acompanhados no S.I.G.E, com a anexação das evidências à medida que as ações forem concluídas.\n\n" +
      "Os postos devem ser reavaliados diante de mudanças no processo, no layout, nos equipamentos ou na composição das equipes, e nos prazos previstos no PGR da organização. Caso o acompanhamento ou o surgimento de queixas indique situação mais complexa, recomenda-se o aprofundamento por meio de Análise Ergonômica do Trabalho (AET).",

    "Referencias":
      "BRASIL, Ministério do Trabalho e Previdência. **NR-17 – Ergonomia**. Portaria MTP nº 423, de 7 de outubro de 2021, e atualizações.\n" +
      "BRASIL, Ministério do Trabalho. **NR-01 – Disposições Gerais e Gerenciamento de Riscos Ocupacionais**. Portaria SEPRT nº 6.730, de 9 de março de 2020, e atualizações.\n" +
      "ISO/TS 20646:2014. *Ergonomics guidelines for the optimization of musculoskeletal workload*. International Organization for Standardization.\n" +
      "ISO 12100:2010. *Safety of machinery – General principles for design – Risk assessment and risk reduction*.\n" +
      "ISO 6385:2016. *Ergonomics principles in the design of work systems*.\n" +
      "ISO 11226:2000. *Ergonomics – Evaluation of static working postures*; ISO 11228-1/-2/-3. *Ergonomics – Manual handling*.\n" +
      "BS 8800:2004. *Occupational health and safety management systems – Guide*. British Standards Institution (matriz de severidade e probabilidade).\n" +
      "ISO 45001:2018. *Occupational health and safety management systems – Requirements with guidance for use*.\n" +
      "INTERNATIONAL ERGONOMICS ASSOCIATION (IEA). *Definition and domains of ergonomics*, 2000.\n" +
      "GUÉRIN, F.; LAVILLE, A.; DANIELLOU, F.; DURAFFOURG, J.; KERGUELEN, A. *Compreender o trabalho para transformá-lo: a prática da ergonomia*. São Paulo: Blucher, 2001.\n" +
      "FUNDACENTRO. **NHO 11** – Avaliação dos níveis de iluminamento em ambientes internos de trabalho; ABNT NBR ISO/CIE 8995-1 – Iluminação de ambientes de trabalho.\n" +
      "BORG, G. *Borg’s Perceived Exertion and Pain Scales*. Human Kinetics, 1998.\n" +
      "WATERS, T. R. et al. Revised NIOSH equation for the design and evaluation of manual lifting tasks. *Ergonomics*, 1993; McATAMNEY, L.; CORLETT, E. N. RULA. *Applied Ergonomics*, 1993; HIGNETT, S.; McATAMNEY, L. REBA. *Applied Ergonomics*, 2000.\n" +
      "Manual de Goniometria (referências de amplitude de movimento) e Guia de referência ElevaLife para graduação de ADM, esforço, duração e frequência.",

    "Capa Lema":
      "15 anos elevando pessoas e resultados",

    "Capa Titulo":
      "Avaliação Ergonômica\nPreliminar",

    "Capa Subtitulo":
      "AEP conforme NR-17 e NR-01 (GRO/PGR), com lista de fatores de risco da ISO/TS 20646",

    "Etapas Relacionamento":
      "Diagnóstico inicial\nAnálise estratégica\nDesenvolvimento da solução integrada\nPlano de ação\nImplementação\nEngajamento e comunicação\nMonitoramento de KPIs\nAvaliações periódicas",

    "Responsabilidade":
      "Os trabalhos de campo, a análise e a emissão deste documento foram realizados pelos profissionais indicados abaixo, que assinam o documento ao final.",

    "Demanda Intro":
      "A demanda do trabalho está organizada nos seguintes tópicos:",

    "Pilares":
      "Diagnóstico, riscos e melhoria contínua | AEP, AET, análise documental e atualização dos riscos ergonômicos.\nGestão de restritos e sintomas | Integração com SESMT e saúde para queixas, restrições e retorno ao trabalho.\nTreinamentos e capacitações | Formação de colaboradores, líderes, EHS, engenharia e comitê.\nProjetos e concepção | Participação técnica em postos, ferramentas, layouts e processos antes da implantação.\nSuporte técnico-jurídico | Respostas técnicas, documentação e subsídios preventivos em demandas de ergonomia.",

    "Pilar AEP":
      "Esta AEP pertence ao pilar 1: ela produz o diagnóstico e o inventário de riscos que orientam as ações dos demais pilares.",

    "Prioridade Medidas":
      "Seguindo a hierarquia de controle adotada no GRO, as ações são propostas na seguinte ordem: **eliminação** do fator de risco; **engenharia e adequação** do posto, dos equipamentos e do ambiente; e medidas **organizacionais** (pausas, rodízio, treinamento e procedimentos).",

    "Metodologia Passos":
      "Diagnóstico\nDados\nIntervenção\nResultado\nDecisão",

    "Etapas Intro":
      "A gestão do risco ergonômico percorre cinco etapas, que se repetem a cada ciclo de revisão do estudo.",

    "Etapas Cinco":
      "Diagnóstico | Observação da atividade real, medições, entrevistas e identificação dos fatores de risco.\nValidação | Conferência dos achados com trabalhadores, lideranças, SESMT e EHS.\nPlano de ação | Ações por prioridade, com responsável, prazo e segmento corporal beneficiado.\nAuditoria | Verificação da execução, com evidências anexadas e follow-up periódico.\nRedução de risco | Reavaliação do risco ao concluir as ações e acompanhamento da evolução de cada risco.",

    "Etapas Nota":
      "As etapas 1 e 2 ocorrem no local de trabalho. As etapas 3 e 4 resultam no inventário de riscos e no plano de ação deste documento, acompanhados no S.I.G.E, que registra cada ação concluída com a respectiva evidência (foto ou documento). A etapa 5 recalcula o risco residual e alimenta a reavaliação. O programa segue o ciclo PDCA:",

    "PDCA":
      "Planejar (Plan) | Diagnóstico e priorização, avaliação biomecânica, AEP e AET.\nExecutar (Do) | Desenho e implementação das intervenções, integração com dados médicos e ocupacionais.\nVerificar (Check) | Reavaliações e comparativos pré e pós-intervenção.\nAjustar (Act) | Inteligência de dados, governança e reporte, evolução do programa.",

    "Metodos":
      "ISO 11228 | Manuseio manual de cargas, empurrar e puxar.\nISO 11226 | Avaliação de posturas estáticas.\nRULA, REBA, MFA | Posturas dinâmicas e fadiga.\nHAL, Strain Index, OCRA | Repetitividade.\nISO 10075 | Carga mental.\nReferências antropométricas | Dimensionamento de postos de trabalho.",

    "ISO Intro":
      "A ISO/TS 20646:2014 (*Ergonomics guidelines for the optimization of musculoskeletal workload*) orienta a identificação e a redução da carga musculoesquelética no trabalho e fundamenta a lista de fatores de risco aplicada pela ElevaLife. Em cada posto, os {nFatoresISO} fatores da lista são avaliados quanto à sua existência, em {nGruposISO} grupos:",

    "ISO Legenda":
      "Os fatores identificados como existentes recebem fonte geradora, consequência, medida de controle existente, gravidade, probabilidade e as ações propostas.",

    "Guias Intro":
      "Para descrever com padronização a postura, o esforço, a duração e a frequência encontrados na atividade, a ElevaLife utiliza os guias de referência abaixo, baseados em diversas metodologias. Eles apoiam o ergonomista na graduação dos achados e são utilizados independentemente da matriz de risco adotada.",

    "ADM Tabela":
      "Pescoço | Flexão | 0–10° | 11–20° | Acima de 20° | ADM máx.\nPescoço | Inclinação | 0–20° | 21–30° | Acima de 30° | ADM máx.\nPescoço | Rotação | 0–20° | 21–40° | Acima de 40° | ADM máx.\nTronco | Flexão | 0–20° | 21–60° | Acima de 60° | ADM máx.\nTronco | Inclinação | 0–20° | 21–30° | Acima de 30° | ADM máx.\nTronco | Extensão / Rotação | 0–10° | 11–20° | 21–30° | Acima de 31°\nOmbro | Flexão / Abdução | 0–45° | 46–90° | 91–120° | Acima de 120°\nOmbro | Adução | 0–10° | 11–20° | 21–30° | Acima de 30°\nOmbro | Rotação interna / externa | 0–15° | 16–35° | 36–55° | Acima de 55°\nCotovelo | Flexão / Extensão | 0–60° | 61–90° | Acima de 90° | ADM máx.\nPunhos | Flexão / Extensão | 0–15° | 16–45° | Acima de 45° | ADM máx.\nPunhos | Desvio ulnar / radial | 0° | 0–10° | Acima de 10° | ADM máx.\nQuadril / Joelho | Flexão | 0–10° | 11–20° | Acima de 20° | ADM máx.",

    "ADM Fonte":
      "Fonte: referências de amplitude de movimento do Manual de Goniometria, adotadas no guia de referência ElevaLife.",

    "Escalas":
      "Esforço\nEscala | Leve | Mod. | Ac. | N/R\nBorg | 0–2 | 3–4 | 5–6 | 7–10\nCarga (kg) | 0–3,5 | 3,5–10 | 10–25 | > 25\n\nDuração do esforço\nUnidade | Baixo | Mod. | Ac. | N/R\nSegundos | 0–6 | 6–20 | 20–30 | > 30\n% do ciclo | até 10 | 11–20 | 21–40 | > 40\n\nFrequência\nUnidade | Baixo | Mod. | Ac. | N/R\nMov./min | 0–1 | 2–5 | 6–10 | > 10",

    "Escalas Legenda":
      "Mod. = moderada; Ac. = acentuada; N/R = não recomendada.",

    "Interfaces Intro":
      "Os resultados da AEP se conectam às demais frentes de atuação da ElevaLife, de caráter técnico e preventivo:",

    "Interfaces":
      "Gestão de restritos e intervenção preventiva em sintomas | Queixas osteomusculares, restrições e retornos ao trabalho são cruzados com os fatores de risco dos postos, com apoio ao SESMT e à área médica.\nFatores psicossociais (NR-01) | Abordagem preliminar por entrevistas e dados organizacionais; aprofundamento com ferramentas validadas, como o HSE-IT, quando aplicável.\nTreinamentos e capacitações | Capacitação de trabalhadores, líderes e comitê nos fatores de risco e nas medidas de controle identificados.\nProjetos e concepção | Subsídio técnico para a adequação de postos, layouts e equipamentos antes de sua implantação.",

    "Risco Intro":
      "A identificação dos riscos é feita pela observação da atividade e pela verificação da existência de cada fator da lista da ISO/TS 20646. A classificação segue a NR-01 – Disposições Gerais e Gerenciamento de Riscos Ocupacionais, considerando a **gravidade** (severidade do dano) e a **probabilidade** de sua ocorrência, em conformidade com o conceito de risco da ISO 12100: combinação da probabilidade de ocorrência de um dano e da gravidade desse dano. A matriz de risco é configurável por cliente, como descrito na BS 8800 (matriz de severidade e probabilidade). Neste estudo foi utilizada a **{matriz}**.",

    "Gravidade":
      "Muito Baixa | Risco muito baixo, efeito desprezível.\nBaixa | Baixo risco, efeitos reversíveis de curto prazo.\nMedia | Risco moderado, efeitos reversíveis.\nAlta | Alto risco, efeitos que podem levar tempo e terapia para reverter.\nMuito Alta | Risco muito alto, possível efeito irreversível.",

    "Probabilidade":
      "Muito Baixa | Exposição eventual, muito inferior a 10% da jornada.\nBaixa | Exposição baixa, inferior a 10% da jornada.\nMedia | Exposição moderada, inferior a 50% da jornada.\nAlta | Exposição frequente, até 90% da jornada.\nMuito Alta | Exposição contínua.",

    // V 1.32: textos proprios da Matriz 5x5 Gerdau (3.1.3 Matriz de Riscos do cliente). Severidade e
    // probabilidade conforme as tabelas enviadas; graduacoes adaptadas das descricoes ElevaLife.
    "Gravidade Gerdau":
      "Brando | Podem gerar desconforto, sobrecarga ou lesões leves, sem afastamento. Espaço de trabalho atende às recomendações ou é ajustável ao trabalhador.\nModerado | Podem gerar desconforto; lesões moderadas; lesões reversíveis e/ou afastamento de até 15 dias. Picos de carga de trabalho acontecem com alguma frequência, mas não produzem risco de esforço excessivo.\nSério | Podem gerar lesões graves; lesões irreversíveis e/ou afastamento temporário maior que 15 dias.\nCrítico | Podem gerar lesões graves; lesões irreversíveis e incapacitantes e/ou afastamento temporário. Existem limitações em atender às recomendações; picos de trabalho são relativamente frequentes.\nMuito Crítico | Podem gerar lesões graves; lesões irreversíveis e incapacitantes e/ou afastamento permanente. Há grandes desvios em relação aos padrões recomendados.",

    "Probabilidade Gerdau":
      "Muito Baixa | Pouco tempo, menos de 10% do tempo amostral (jornada ou ciclo). Conceitualmente possível, mas extremamente remoto que ocorra. Medidas de controle eficazes evitando a exposição ao risco; não há desvios.\nBaixa | Entre 11% e 40% do tempo amostral (jornada ou ciclo). É improvável que ocorra e depende de várias causas para ocorrer. Medidas de controle eficazes atenuando a exposição ao risco.\nMédia | Entre 41% e 70% do tempo amostral (jornada ou ciclo). É provável que ocorra, mas pode ocorrer se houver deterioração ou falta de algum controle.\nAlta | Entre 71% e 80% do tempo amostral (jornada ou ciclo). Uma única causa (vide referências) é suficiente para efetivar o risco, considerando os controles existentes; o controle é fraco e não confiável/não auditado; há condições agravantes de probabilidade que favorecem a ocorrência.\nMuito Alta | Acima de 81% do tempo amostral (jornada ou ciclo). Já ocorreu mais de uma vez. Estatisticamente (por histórico) é esperado que ocorra (absenteísmo, restritos, queixas etc.). A ocorrência é iminente ou é esperada em curto prazo. Não existem controles confiáveis.",

    "Graduacao Gerdau":
      "Tolerável | Risco trivial ou mínimo, aceitável. Não há necessidade de intervenção adicional; ações de melhoria do conforto e da produtividade podem ser avaliadas.\nModerado | Risco médio. Podem ser adotadas medidas temporárias para reduzir a probabilidade ou a severidade do risco até que sejam adotadas medidas definitivas, em prazo não superior a 1 ano.\nAlto | Risco elevado. Devem ser adotadas medidas temporárias para reduzir a probabilidade ou a severidade do risco até que sejam adotadas medidas definitivas, em prazo não superior a 6 meses.\nIntolerável | Risco inaceitável. Ação imediata sobre a atividade e medidas temporárias para reduzir a probabilidade ou a severidade até que sejam adotadas medidas definitivas, em prazo não superior a 30 dias.",

    // V 2.99.6: item 6.1 da AET no modelo Gerdau — tabela "Nível de risco (pontuação 1..25) × ações de
    // controle" conforme enviado pelo Alexandre (09/12/2026). Chaveada pelo nome da graduacao (o laudo
    // casa pela ordem do nivel). A faixa de pontuacao de cada nivel sai da propria matriz.
    "AET Conduta Gerdau":
      "Tolerável | Não há necessidade de intervenção adicional.\nModerado | Podem ser adotadas medidas temporárias capazes de reduzir a probabilidade ou a severidade do risco até que sejam adotadas medidas definitivas, desde que não excedam 1 ano.\nAlto | Podem ser adotadas medidas temporárias capazes de reduzir a probabilidade ou a severidade do risco até que sejam adotadas medidas definitivas, desde que não excedam 6 meses.\nIntolerável | Ação imediata da atividade até que sejam adotadas medidas temporárias capazes de reduzir a probabilidade ou a severidade do risco até que sejam adotadas medidas definitivas, desde que não exceda 30 dias.",

    "Matriz Intro":
      "Após atribuir gravidade e probabilidade a cada fator identificado, o risco é classificado pela célula correspondente da matriz de risco do cliente (modelo ElevaLife), que define a graduação usada em todos os indicadores do S.I.G.E. A pontuação (probabilidade × gravidade) aparece em cada célula como referência.",

    "Graduacao":
      "Muito Baixo | Risco desprezível, aceitável.\nBaixo | Risco trivial ou mínimo, aceitável. Ações de melhoria do conforto e da produtividade podem ser avaliadas.\nModerado | Risco médio, aceitável desde que não associado a dano de gravidade muito alta. Medidas de controle devem ser mantidas e monitoradas.\nAlto | Risco elevado, aceitável desde que haja ações e medidas para reduzi-lo ao nível médio ou baixo. Na impossibilidade de reduzir, o risco não é aceitável.\nMuito Alto | Risco inaceitável. Ações imediatas devem ser tomadas.\nAltíssimo | Risco inaceitável. Ações imediatas devem ser tomadas.",

    "Medidas Intro":
      "Ao final da avaliação de cada posto, as recomendações são apontadas com o objetivo de prevenir agravos à saúde do trabalhador, buscando o conforto, a segurança e a eficiência. Cada ação proposta é classificada em um dos três **tipos** abaixo, listados por ordem de prioridade, indica a complexidade de execução e se vai **reduzir ou eliminar** o risco do fator (e para qual graduação). Quando a ação não reduz a graduação, ela é apresentada como ação organizacional ou de controle. O responsável, o prazo e a situação de cada ação são definidos no Plano de Ação do S.I.G.E.",

    "Medidas Tipos":
      "Suprime o fator de risco na origem (por exemplo, mudar o processo ou o layout para que a tarefa de risco deixe de existir).\nAdapta o posto, os equipamentos, o mobiliário ou o ambiente para reduzir a exposição.\nAtua na forma de organizar o trabalho: pausas, rodízio, treinamento, procedimentos e outras medidas.",

    "Residual Caixa":
      "**Reavaliação ao concluir a ação:** quando o ergonomista marca que a ação vai reduzir ou eliminar o risco, a conclusão dessa ação no Plano de Ação do S.I.G.E abre a reavaliação do fator: nova probabilidade e nova severidade (a graduação vem da matriz do cliente) ou risco eliminado.\n" +
      "**Conclusão com evidência:** uma ação só é considerada concluída com a **evidência** anexada (foto ou documento); exceções são autorizadas apenas por um Administrador, com justificativa e prazo para a regularização.\n" +
      "**Histórico:** cada reavaliação fica registrada com a data e a ação que a motivou. O laudo mostra sempre o risco mais atual; os riscos eliminados saem do inventário vigente e aparecem na evolução dos riscos.",

    "Avaliacoes Intro":
      "Cada posto de trabalho foi avaliado conforme o método descrito na seção 7. A seguir, são apresentados, para cada posto, a identificação, o registro fotográfico, a descrição da atividade real, o panorama de risco e o inventário de fatores identificados (com probabilidade, severidade, segmento acometido e evolução do risco), com as respectivas ações propostas.",

    "Residual Legenda":
      "Risco inicial: graduação na identificação do fator. Risco atual: graduação vigente após as reavaliações registradas no S.I.G.E. Data-base do acompanhamento: {dataBase}.",

    "Validacao Texto":
      "Documento emitido eletronicamente no S.I.G.E por {nomes} em {emissao}. Código de verificação: **{codigo}** · Revisão {revisao}. Aponte a câmera para o QR Code ou acesse **sige-ergo.elevalife.com.br/verificar** e informe o código para confirmar a autoria, a data e a integridade do arquivo.",

    "Titulos":
      "cabecalho | ElevaLife · Avaliação Ergonômica Preliminar (AEP)\ns1 | 1. Apresentação\ns2 | 2. A ElevaLife\ns3 | 3. Responsabilidade técnica e execução\ns4 | 4. Demanda do trabalho\ns5 | 5. Informações cadastrais da empresa\ns6 | 6. Fundamentação\ns61 | 6.1 Ergonomia e os pilares da gestão ElevaLife\ns62 | 6.2 A NR-17 e a Avaliação Ergonômica Preliminar\ns63 | 6.3 Gestão do risco ergonômico no GRO/PGR (NR-01)\ncaixa-prioridade | Prioridade das medidas de prevenção\ns7 | 7. Métodos e metodologia utilizada\ns71 | 7.1 As cinco etapas da gestão do risco ergonômico\ns72 | 7.2 Técnicas e instrumentos\ns73 | 7.3 Lista de fatores de risco (ISO/TS 20646)\ns74 | 7.4 Interfaces com as demais frentes da ElevaLife\ns8 | 8. Identificação e classificação do risco\ns81 | 8.1 Severidade e probabilidade\ns82 | 8.2 Matriz de risco e graduação\ns83 | 8.3 Recomendações e medidas de controle\ncaixa-residual | Como a evolução do risco é registrada\ns9 | 9. Avaliações ergonômicas preliminares\np-descsetor | Descrição do setor\np-descatividade | Descrição da atividade (tarefa real observada)\np-caract | Características dos trabalhadores\np-panorama | Panorama do posto\np-fatores | Fatores de risco identificados, medidas e ações\ns10 | 10. Plano de ação\nresidual | Resumo dos riscos (situação atual)\ns12 | 11. Conclusão e validação do documento\ns11 | 12. Referências\ncliente-assinatura | Cliente – {cliente}\nvalidacao | Validação do documento",
  };

  // Lista de campos do Modelo de Laudo (rotulo exibido no Editor de Texto).
  const CAMPOS_EDITAVEIS = [
    ["Capa Lema", "Capa – frase abaixo do nome ElevaLife"],
    ["Capa Titulo", "Capa – título (cada linha vira uma linha impressa)"],
    ["Capa Subtitulo", "Capa – subtítulo"],
    ["Titulos", "Títulos das seções e das caixas (uma linha por título, no formato chave | título; não altere a chave)"],
    ["Apresentacao", "1. Apresentação"],
    ["Sobre ElevaLife", "2. A ElevaLife"],
    ["Etapas Relacionamento", "2. Etapas do relacionamento com o cliente (uma por linha)"],
    ["Responsabilidade", "3. Responsabilidade técnica – texto de abertura"],
    ["Demanda Intro", "4. Demanda do trabalho – frase de abertura"],
    ["Demanda", "4. Demanda do trabalho (um item por linha)"],
    ["Fundamentacao Ergonomia", "6.1 Ergonomia e os pilares da gestão ElevaLife"],
    ["Pilares", "6.1 Pilares da gestão ElevaLife (um por linha: título | descrição)"],
    ["Pilar AEP", "6.1 Parágrafo após os pilares"],
    ["Fundamentacao NR17", "6.2 A NR-17 e a Avaliação Ergonômica Preliminar"],
    ["Fundamentacao GRO", "6.3 Gestão do risco ergonômico no GRO/PGR (NR-01)"],
    ["Prioridade Medidas", "6.3 Caixa “Prioridade das medidas de prevenção”"],
    ["Metodologia", "7. Métodos e metodologia utilizada (introdução)"],
    ["Metodologia Passos", "7. Passos do método (um por linha)"],
    ["Etapas Intro", "7.1 Etapas da gestão do risco – frase de abertura"],
    ["Etapas Cinco", "7.1 As cinco etapas (uma por linha: título | descrição)"],
    ["Etapas Nota", "7.1 Parágrafo após as etapas (antes do PDCA)"],
    ["PDCA", "7.1 Ciclo PDCA (uma por linha: título | descrição)"],
    ["Tecnicas", "7.2 Técnicas e instrumentos (um por linha)"],
    ["AEP AET", "7.2 AEP e AET (parágrafo antes da tabela de métodos)"],
    ["Metodos", "7.2 Tabela de métodos (uma por linha: norma ou ferramenta | aplicação)"],
    ["ISO Intro", "7.3 Lista de fatores de risco – texto de abertura (marcadores {nFatoresISO} e {nGruposISO})"],
    ["ISO Legenda", "7.3 Legenda abaixo da tabela de grupos"],
    ["Guias Intro", "7.4 Guias de referência – texto de abertura"],
    ["ADM Tabela", "7.4 Tabela de amplitude de movimento (uma por linha: segmento | postura | leve | moderada | acentuada | não recomendada)"],
    ["ADM Fonte", "7.4 Fonte da tabela de amplitude de movimento"],
    ["Escalas", "7.4 Escalas de esforço, duração e frequência (blocos separados por linha em branco: título, cabeçalho, linhas)"],
    ["Escalas Legenda", "7.4 Legenda das escalas"],
    ["Interfaces Intro", "7.5 Interfaces com as demais frentes – texto de abertura"],
    ["Interfaces", "7.5 Interfaces (uma por linha: frente | como se conecta)"],
    ["Risco Intro", "8. Identificação e classificação do risco – texto de abertura (marcador {matriz})"],
    ["Gravidade", "8.1 Definição de severidade (uma por linha: nível | efeitos; mantenha os níveis)"],
    ["Probabilidade", "8.1 Definição de probabilidade (uma por linha: nível | perfil de exposição; mantenha os níveis)"],
    ["Gravidade Gerdau", "8.1 Definição de severidade – Matriz 5x5 Gerdau (uma por linha: nível | efeitos; mantenha os níveis)"],
    ["Probabilidade Gerdau", "8.1 Definição de probabilidade – Matriz 5x5 Gerdau (uma por linha: nível | perfil de exposição; mantenha os níveis)"],
    ["Matriz Intro", "8.2 Matriz de risco – texto de abertura"],
    ["Graduacao", "8.2 Descrição de cada graduação (uma por linha: graduação | descrição e conduta; mantenha as graduações)"],
    ["Graduacao Gerdau", "8.2 Descrição de cada graduação – Matriz 5x5 Gerdau (uma por linha: graduação | descrição e conduta; mantenha as graduações)"],
    ["AET Conduta Gerdau", "AET · 6.1 Nível de risco × ações de controle – Matriz 5x5 Gerdau (uma por linha: graduação | ações de controle)"],
    ["Medidas Intro", "8.3 Medidas de controle – texto de abertura"],
    ["Medidas Tipos", "8.3 Descrição dos três tipos de ação (uma por linha, na ordem de prioridade)"],
    ["Residual Caixa", "8.3 Caixa “Como a evolução do risco é registrada” (um parágrafo por linha)"],
    ["Avaliacoes Intro", "9. Avaliações ergonômicas preliminares – texto de abertura"],
    ["Recomendacoes", "10. Plano de ação e evolução dos riscos (introdução)"],
    ["Residual Legenda", "10. Legenda da evolução dos riscos (marcador {dataBase})"],
    ["Referencias", "11. Referências (uma por linha)"],
    ["Conclusao", "12. Conclusão"],
    ["Validacao Texto", "12. Texto da validação do documento (marcadores {nomes}, {emissao}, {codigo}, {revisao})"],
  ];

  // V 1.31: textos padrao substituidos - se o Editor de Texto ainda guarda o texto antigo, vale o novo
  // (a severidade deixou de citar "doencas").
  const ANTIGOS = { Gravidade: ["Muito Baixa | Risco muito baixo, efeito desprezível, chance muito baixa de desenvolver doenças.\nBaixa | Baixo risco, efeitos reversíveis de curto prazo, baixa chance para o desenvolvimento de doenças.\nMedia | Risco moderado, efeitos reversíveis, chance moderada de desenvolver doenças.\nAlta | Alto risco, efeitos que podem levar tempo e terapia para reverter, alta chance de desenvolver doenças.\nMuito Alta | Risco muito alto, possível efeito irreversível, chance muito alta de desenvolver doenças."] };
  // V 1.32: "severidade" no lugar de "gravidade" (eixo da matriz) e a matriz deixa de ser chamada de
  // "modelo ElevaLife" (cada cliente tem a sua). O texto anterior continua reconhecido como padrao antigo.
  [
    [/matriz de gravidade e probabilidade/g, "matriz de severidade e probabilidade"],
    [/medida de controle existente, gravidade, probabilidade/g, "medida de controle existente, severidade, probabilidade"],
    [/considerando a \*\*gravidade\*\* \(severidade do dano\)/g, "considerando a **severidade** (gravidade do dano)"],
    [/Após atribuir gravidade e probabilidade/g, "Após atribuir severidade e probabilidade"],
    [/probabilidade × gravidade/g, "probabilidade × severidade"],
    [/da matriz de risco do cliente \(modelo ElevaLife\)/g, "da matriz de risco cadastrada para o cliente"],
    [/dano de gravidade muito alta/g, "dano de severidade muito alta"],
  ].forEach(([re, novo]) => Object.keys(PADRAO).forEach((k) => {
    const v = PADRAO[k]; if (typeof v !== "string" || !re.test(v)) return; re.lastIndex = 0;
    (ANTIGOS[k] = ANTIGOS[k] || []).push(v); PADRAO[k] = v.replace(re, novo);
  }));
  // A cada texto antigo registrado, guarda tambem as versoes intermediarias (troca de varias expressoes).
  Object.keys(ANTIGOS).forEach((k) => { ANTIGOS[k] = Array.from(new Set(ANTIGOS[k])); });

  // V 1.31: titulos antigos gravados no Editor de Texto passam aos nomes novos (evolucao do risco).
  const TITULOS_NOVOS = { "8.1 Gravidade e probabilidade": "8.1 Severidade e probabilidade", "8.3 Medidas de controle e risco residual": "8.3 Recomendações e medidas de controle", "Como o risco residual é calculado": "Como a evolução do risco é registrada", "10. Plano de ação e risco residual": "10. Plano de ação", "Risco residual por fator": "Resumo dos riscos (situação atual)" };
  // V 1.32: matrizes com textos proprios (sufixo do campo no Editor de Texto)
  const SUFIXO_MATRIZ = { "Matriz 5x5 Gerdau": " Gerdau" };
  const campoDaMatriz = (campo, nomeMatriz) => { const suf = SUFIXO_MATRIZ[nomeMatriz]; return suf && PADRAO[campo + suf] != null ? campo + suf : campo; };
  // V 1.32: texto que vai para o laudo - o salvo no Editor de Texto ou, se vazio ou igual a um texto
  // padrao antigo, o padrao atual. O Editor de Texto mostra exatamente este texto.
  function textoEfetivo(modelo, campo) {
    let v = String((modelo && modelo[campo]) || "").trim();
    if (v && (ANTIGOS[campo] || []).some((x) => x.trim() === v)) v = "";
    if (!v) return PADRAO[campo] || "";
    if (campo === "Titulos") v = v.split("\n").map((l) => { const i = l.indexOf("|"); if (i < 0) return l; const t = l.slice(i + 1).trim(); return TITULOS_NOVOS[t] ? l.slice(0, i + 1) + " " + TITULOS_NOVOS[t] : l; }).join("\n");
    return v;
  }
  BI.LaudoTextos = { PADRAO, CAMPOS_EDITAVEIS, ANTIGOS, TITULOS_NOVOS, SUFIXO_MATRIZ, campoDaMatriz, textoEfetivo };
})(window);
