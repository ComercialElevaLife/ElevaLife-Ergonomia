/* ==========================================================================
   S.I.G.E. - ElevaLife
   PAGINA DE AJUDA (V 1.0): manual de uso por modulo, fluxos em BPMN
   (desenhados em SVG a partir de dados - ver FLUXOS) e o dicionario de
   indicadores (vem de js/indicadores.js). Nada aqui le/grava dados do
   cliente: e' conteudo estatico, igual para todos os usuarios.
   ========================================================================== */
(function (global) {
  "use strict";

  const BI = (global.BI = global.BI || {});

  // ------------------------------------------------------------------
  // MANUAL DE USO
  // ------------------------------------------------------------------
  const MANUAL = [
    {
      titulo: "Acesso e navegação",
      objetivo: "Orientar o primeiro acesso, a autenticação e a navegação entre os módulos.",
      perfis: "Todos os perfis.",
      passos: [
        "Receber o acesso: um usuário Administrador ou Consultor cadastra o seu e-mail em Cadastro Interno › Usuários. O sistema envia um convite por e-mail com um link de primeiro acesso.",
        "Primeiro acesso: abra o link do e-mail e defina a sua senha. Pronto, a conta está ativa.",
        "Entrar: na tela de login, informe e-mail e senha. A sessão dura 7 dias; depois disso o login é pedido de novo.",
        "Sair: use a opção Sair, no rodapé do menu lateral. Se houver envios pendentes (coleta offline), o sistema pede confirmação antes de sair.",
        "Navegar: o menu lateral, de cima para baixo, traz Dashboard, Benchmark e Notificações; depois AEP, AET, Psicossocial, Gestão de Riscos, Gestão do Plano de Ação, Gestão de Absenteísmo e Gestão de Restritos; em seguida Cadastro Empresa e Cadastro Interno; e, conforme o seu perfil, Coordenação, Ergonomista, Cases e Contratos & Budget; a Ajuda fica ao final.",
        "Sub-abas: AEP, AET, Psicossocial, os cadastros, a Coordenação e o Ergonomista abrem sub-abas logo abaixo do item no próprio menu. Clique no item para expandir.",
        "Recolher o menu: a seta no rodapé do menu encolhe a barra lateral para ganhar espaço na tela.",
        "Barra superior: reúne o painel Filtros, o sino de avisos do Plano de Ação, o botão Apresentação (anonimiza a tela), o Demonstrativo (só Administrador), Atualizar (re-renderiza) e as exportações em PDF e Excel.",
      ],
    },
    {
      titulo: "Filtros e leitura dos painéis",
      objetivo: "Usar o painel de filtros e interpretar os indicadores, aprofundando até o registro de origem.",
      perfis: "Todos os perfis. O Usuário Cliente visualiza apenas as empresas vinculadas a ele.",
      passos: [
        "Abrir os filtros: clique em Filtros, na barra superior. O painel é único e vale para TODAS as abas.",
        "Dimensões disponíveis: Ano, Mês, Cliente, Unidade, Setor / GHE, Posto, Cargo, Atividade e Origem (AEP, AET ou Psicossocial). Cada campo aceita vários valores (multi-seleção); vazio = todos.",
        "Cascata: ao escolher um Cliente, as opções de Unidade, Setor etc. passam a mostrar só o que existe nele. O filtro Cliente só lista os clientes vinculados ao usuário.",
        "Origem: vale para riscos, ações, avaliações e laudos. Absenteísmo e Restritos não têm origem e não são afetados por ela (mantêm os filtros próprios da aba).",
        "Contador e limpar: o número no botão Filtros indica quantos filtros estão ativos. “Limpar filtros” volta à visão completa.",
        "Ordem de aplicação: a tela responde primeiro ao filtro geral e depois aos filtros da própria aba. Gestão de Riscos e Gestão do Plano de Ação têm, no topo, o filtro de origem (Todas, AEP, AET ou Psicossocial), que vale para todos os gráficos e listas da aba.",
        "Detalhar um número: clique numa fatia, barra ou número de um card e o sistema lista os registros que compõem aquele valor.",
        "Entender um indicador: clique no botão “i” ao lado do título do card para ver o que ele mede, a fonte do dado, a fórmula e os filtros aplicáveis. O dicionário completo está em Ajuda › Indicadores.",
        "Cores padrão (telas, laudos e planilhas) — graduação do risco: trivial/muito baixo azul-claro, baixo verde, moderado amarelo, alto vermelho, muito alto/altíssimo roxo. Situação das ações: não iniciada laranja, em andamento amarelo, atrasada vermelho, concluída verde (concluída com atraso verde escuro).",
        "Exportar: “⬇ PDF” reproduz os cards da tela atual; “⬇ Excel” entrega os dados de origem. Ambos respeitam os filtros ativos.",
      ],
    },
    {
      titulo: "Dashboard (tela inicial)",
      objetivo: "Ter, numa só tela, a visão consolidada dos serviços contratados, respeitando os filtros ativos.",
      perfis: "Todos os perfis (o Usuário Cliente vê apenas as empresas vinculadas).",
      passos: [
        "Abrir: o Dashboard é a primeira aba do menu e é a tela que abre ao entrar (depois das Notificações).",
        "Escolher a visão: no topo há botões — “Visão Geral” (resumo de todos os serviços) e um botão para cada serviço contratado: AEP, AET, Riscos Psicossociais, Gestão de Riscos, Plano de Ação, Absenteísmo, Restritos e Laudo Psicossocial. Clique para trocar (um painel por vez).",
        "Serviços que aparecem: um botão de serviço só aparece quando o(s) cliente(s) filtrado(s) têm aquele serviço contratado. Sem cliente filtrado, aparecem os serviços presentes na base visível.",
        "Filtrar: todos os cards respeitam o painel Filtros. Mude o filtro e clique em Atualizar (barra superior) para redesenhar.",
        "Aprofundar: os gráficos são os mesmos dos módulos — clique numa fatia/barra para listar os registros, e use o “i” de cada card para a explicação.",
        "Exportar: PDF e Excel do topo levam o que está na tela, com os filtros aplicados.",
      ],
    },
    {
      titulo: "Benchmark",
      objetivo: "Comparar os números da empresa com a base de todos os clientes, de forma anônima.",
      perfis: "Administrador e Consultor. O Usuário Cliente vê o benchmark das empresas vinculadas.",
      passos: [
        "Escolher a empresa: no painel Filtros, selecione o Cliente que você quer posicionar.",
        "Ler a régua geral (topo): mostra a posição da empresa frente às demais, numa régua de 0 a 100% (“melhor que X% dos clientes”), com a média e a mediana da base.",
        "Anonimato: o Benchmark nunca mostra o nome nem o número cru de outra empresa — só a posição relativa. Para existir comparação, há um N mínimo de empresas na base.",
        "Ver por grupo: abaixo, os indicadores agrupados — Cobertura das avaliações, Riscos por nível (muito alto, alto, moderado, baixo e trivial, separados), Plano de ação, Absenteísmo e Restritos — cada um com a sua mini-régua e os números brutos da própria empresa.",
        "Detalhar por unidade: use “Detalhe por unidade” para ver a régua e os indicadores de uma unidade, comparada com a base de unidades.",
        "Indicador indisponível: quando a base é pequena demais para um indicador, ele aparece como indisponível — isso preserva o anonimato.",
      ],
    },
    {
      titulo: "Notificações",
      objetivo: "Centralizar as pendências que exigem ação assim que o usuário entra no sistema.",
      perfis: "Todos os perfis (o conteúdo varia conforme o papel e as empresas vinculadas).",
      passos: [
        "Abertura automática: a aba Notificações abre ao entrar no sistema. O menu mostra um contador com o total de pendências.",
        "Ações do Plano de Ação (todos): lista as ações não iniciadas, atrasadas e perto do vencimento (próximos 7 dias). Clique numa pendência para ir direto à ação.",
        "Análises incompletas (equipe): para Administrador e Consultor, lista também as AEP e AET dos clientes que estão sem informações obrigatórias ou sem fotos — para completar antes de emitir o laudo.",
        "Sino da barra superior: repete os avisos do Plano de Ação (vencimento em até 30 dias e atrasadas).",
        "Lembretes por e-mail: os responsáveis das ações recebem os mesmos avisos por e-mail — antes do prazo, no vencimento e durante o atraso.",
      ],
    },
    {
      titulo: "Cadastro Empresa: estrutura e configurações",
      objetivo: "Montar a estrutura organizacional do cliente e as configurações do laudo — pré-requisito de qualquer lançamento.",
      perfis: "Administrador e Consultor. O Usuário Cliente apenas consulta.",
      passos: [
        "Ordem do cadastro: em Cadastro Empresa, siga Cliente › Unidade › Setor / GHE › Colaboradores › Cargo › Posto de Trabalho › Atividade. Depois vêm Absenteísmo, HHT / Taxa de frequência e Restritos. Cada nível só aceita valores do nível anterior (listas em cascata), o que padroniza a nomenclatura.",
        "Cadastrar o Cliente: clique em “+ Novo registro”, informe a razão social e defina a Matriz de Risco (3x3, 4x4, 5x5 ou 5x5 Gerdau) — ela determina a graduação do Inventário, do Psicossocial e das ações. Preencha os dados cadastrais (CNPJ, endereço, CNAE, grau de risco NR-4) e, se quiser, o logotipo (entra na identidade da tela quando só esse cliente está filtrado e na capa do laudo).",
        "Marcar os serviços contratados: no cadastro do Cliente, marque um a um: AEP, AET, Psicossocial, Gestão de Riscos, Gestão do Plano de Ação, Gestão de Absenteísmo e Gestão de Restritos. A aba de um serviço não contratado continua no menu, mas mostra o aviso para procurar o gestor do contrato ElevaLife.",
        "Cadastrar Unidade e Setor / GHE: em Setor / GHE, o campo “É setor ou GHE?” marca se é um setor comum ou um grupo homogêneo de exposição; os Riscos Psicossociais usam os dois do mesmo jeito.",
        "Cadastrar Colaboradores: cada pessoa com unidade, setor/GHE, matrícula e nome. Há importação por planilha (até 12 mil linhas por arquivo). Importante: a matrícula é a chave que o colaborador digita para responder o HSE-IT.",
        "Cargo, Posto e Atividade: complete a hierarquia. A AEP é por posto e cargo; a atividade detalha o trabalho (usada principalmente na AET).",
        "Cadastro Interno (configurações da ElevaLife, compartilhadas entre clientes): Ergonomistas (nome, e-mail, registro profissional e assinatura — usados nos laudos), Certificado Calibração (instrumento, validade obrigatória e o PDF/imagem; 30 dias antes de vencer, os Administradores recebem e-mail) e Usuários. Os Editores de Texto dos laudos ficam na AEP e na AET.",
        "Excluir uma empresa (só Administrador, em Cliente): apaga a empresa e TODOS os dados dela (unidades, setores, colaboradores, AEP, AET, Inventário, Plano, laudos, absenteísmo, restritos, fotos e psicossocial) e a remove dos usuários vinculados. A empresa vai para a Lixeira (restaurável por 30 dias); depois é apagada em definitivo.",
        "Dica: conclua a estrutura antes de começar as avaliações — os lançamentos (AEP, Absenteísmo, HHT, Restritos) dependem dela.",
      ],
    },
    {
      titulo: "Tabelas de lançamento (regras gerais)",
      objetivo: "Entender o funcionamento comum das telas de lançamento (cadastros, AEP, Plano de Ação e AET).",
      perfis: "Administrador e Consultor.",
      passos: [
        "Onde fica cada coisa: Absenteísmo, HHT / Taxa de frequência e Restritos ficam no Cadastro Empresa. A AEP tem as sub-abas Avaliações (AEP), Laudos, Importar Excel e Editor de texto; a AET tem AETs, Laudos, Importar AET e Editor de texto. O Inventário de Riscos é consultado na Gestão de Riscos; as ações, na Gestão do Plano de Ação.",
        "Criar, editar, excluir: “+ Novo registro” cria um lançamento; os botões Editar e Excluir atuam na linha. No Plano de Ação não existe “novo”: as ações nascem na AEP, na AET e no Psicossocial.",
        "Campos calculados: Risco Global, Status da ação e Graduação do risco são preenchidos pelo sistema — não aceitam digitação.",
        "Datas: formato DD/MM/AAAA (a barra entra sozinha) ou pelo calendário. Os filtros Ano e Mês só consideram registros com a data correspondente preenchida.",
        "Ver o histórico de um registro: o botão “Mais detalhes” mostra a autoria (quem criou e editou, com data e hora do servidor) e, campo a campo, o valor atual e as alterações. Fica oculto até você clicar.",
        "Exclusão: apagar um registro remove também as fotos e os arquivos ligados a ele no armazenamento.",
      ],
    },
    {
      titulo: "AEP em campo, com ou sem internet",
      objetivo: "Coletar a AEP em campo, inclusive sem sinal, sem perder nada.",
      perfis: "Ergonomistas e consultores em campo.",
      passos: [
        "Instalar o app: no celular/tablet, use “Adicionar à tela inicial”. O primeiro acesso precisa de conexão, para baixar os dados do cliente no aparelho.",
        "Trabalhar offline: sem internet, a Avaliação Ergonômica continua funcionando — preenchimento, fotos e salvamento ficam numa fila local. A faixa “sem internet · N a enviar” mostra quantos itens estão pendentes.",
        "Enviar: quando a conexão volta, o envio é automático (a cada 30 segundos). Toque na faixa para abrir “Envios pendentes”, com Enviar agora, Descartar, Tentar de novo e, em caso de conflito de edição, “Enviar minha versão”.",
        "Excluir offline: a exclusão também entra na fila e é executada quando o sinal volta; dá para cancelar antes disso.",
        "Cuidado ao sair: não encerre a sessão com envios pendentes — o sistema avisa.",
        "Importar histórico (Excel): em AEP › Importar Excel › Avaliações (AEP), baixe o modelo ou envie a planilha, ligue as colunas aos campos (nomes comuns são reconhecidos sozinhos), confira a prévia e confirme. Cliente, Unidade, Setor, Posto e Cargo que ainda não existem podem ser criados na prévia (só Administrador cria Cliente). Jornada, Pausas e Rodízio são opcionais; fotos não entram por aqui.",
      ],
    },
    {
      titulo: "Inventário de Riscos e risco do posto (AEP)",
      objetivo: "Identificar e graduar os fatores de risco por posto (ISO/TS 20646) na matriz do cliente.",
      perfis: "Ergonomistas e consultores.",
      passos: [
        "Abrir a avaliação: em AEP › Avaliações (AEP), cada avaliação é por posto e cargo e recebe um número por cliente (AEP-001, AEP-002…). A lista mostra número, data e ergonomista de cadastro e de atualização.",
        "Abrir o Inventário: na linha da AEP, clique em “Inventário” para abrir o checklist de fatores (ISO/TS 20646).",
        "Marcar um fator: para cada fator marcado, preencha Fonte geradora, Consequência (há uma lista padrão por fator, e o texto pode ser complementado), Medidas de controle existentes, Segmento acometido (inclui “Não identificado” e “Psicossocial”), Severidade e Probabilidade. A graduação vem da matriz do cliente. Nada é salvo com campo em branco.",
        "Repetir um fator: “+ Repetir este fator” cadastra o mesmo fator de novo (por exemplo, para outro segmento), com todas as informações; o contador mostra quantos cadastros o fator tem.",
        "Propor ações do fator: no editor de ações, escolha o tipo (Eliminação, Engenharia/Adequação, Organizacional…), a complexidade e escreva a ação; o risco atual do fator aparece sozinho. Se a ação reduz ou elimina o risco, marque “Esta ação vai reduzir ou eliminar o risco” e escolha a graduação esperada (ou “Elimina o risco”).",
        "Usar as recomendações do SIGE: no editor aparecem as ações padronizadas para o fator e o nível de risco (base: NR-17, NR-01, ISO 11228, ISO 11226, ISO/TS 20646, ISO 45003 e NHO da Fundacentro). Risco baixo traz manutenção e monitoramento; moderado acrescenta engenharia e organização; alto ou acima, eliminação/substituição. “+ Usar” inclui a ação; “+ Outra ação (digitar)” abre uma ação livre.",
        "Salvar: “Salvar e continuar editando” grava sem fechar a tela. Ao salvar, a AEP registra a data e o ergonomista da última atualização.",
        "Risco do posto: é SEMPRE a maior graduação entre os fatores do posto (por cargo). Um posto com um fator Baixo e outro Alto é um posto Alto. É esse risco que aparece na Gestão de Riscos, somando AEP, AET e Psicossocial.",
        "Evolução do risco: ao concluir no Plano de Ação uma ação marcada como redutora, abre-se a reavaliação (nova Probabilidade e Severidade, ou “Risco eliminado”). O fator guarda o histórico (controle interno — não sai no laudo); risco eliminado deixa de contar no posto, mas continua no histórico.",
        "Importar do sistema anterior: em AEP › Importar Excel há a opção “Inventário de riscos do sistema anterior” (uma linha por fator) e, depois, “Laudo da AEP do sistema anterior (PDF)”, que transcreve postos, fotos, fatores e ações. Reimportar o mesmo arquivo não duplica.",
      ],
    },
    {
      titulo: "AET (Análise Ergonômica do Trabalho)",
      objetivo: "Fazer a AET no sistema, por posto e cargo, atividade por atividade, com ferramentas ergonômicas, riscos no Inventário, ações no Plano de Ação e laudo próprio.",
      perfis: "Ergonomistas (Administrador e Consultor). Usuário Cliente apenas consulta.",
      passos: [
        "Nova AET: na aba AET, clique em “+ Nova AET”.",
        "Identificação (passo 1): escolha Cliente, Unidade, Setor / GHE, Posto e Cargo (mesmo cadastro), a data e o ergonomista. A matriz de risco é a do cliente. Unidade, setor, posto e cargo que faltam podem ser criados ali mesmo (“+ Cadastrar novo…”) e entram no Cadastro Empresa ao salvar.",
        "Preencher o corpo da AET: setor, população e cargo; organização do trabalho; demandas cognitivas e psicossociais; posto com a foto geral (até 2 fotos); ambiente e medições; manifestações, ciclo de trabalho e cargas.",
        "Atividades (passo 8): adicione cada atividade com nome, descrição detalhada e fotos (“+ Adicionar fotos”). Antes do envio, o SIGE acha os rostos e abre a conferência: clique numa marcação para tirá-la, ou arraste sobre a foto para marcar um rosto não encontrado; escolha desfocar ou cobrir com tarja. A foto sobe já anonimizada (o original não é guardado).",
        "Fatores da atividade: em cada atividade, adicione os fatores (lista única da ISO/TS 20646, ou “Outro”), a consequência e o segmento acometido.",
        "Ferramenta por fator: cada fator recebe uma ferramenta ergonômica (para usar outra no mesmo risco, adicione outro fator). Disponíveis: Strain Index, RULA, REBA, HAL/ACGIH, QEC, Rodgers, PLIBEL, NIOSH, Checklist OCRA, OCRA tradicional, ROSA, KIM-LHC, KIM-PP, Liberty Mutual/Snook, ERGOS, NASA-TLX, ICE e Check NR-17. Ao escolher o fator, o SIGE mostra as recomendadas (★ = a mais indicada).",
        "Definir o risco do fator: na janela da ferramenta, escolha “Seguir o risco da ferramenta” (o resultado vira a graduação) ou “Informar a probabilidade” (o resultado vira a severidade, cruzada com a probabilidade na matriz). Sem ferramenta, informe severidade e probabilidade. PLIBEL, NASA-TLX e Check NR-17 não classificam: o ergonomista atribui o nível. O resultado e o memorial de cálculo aparecem no topo, atualizados a cada campo.",
        "Propor ações: mesmo editor da AEP, com as recomendações padronizadas (“+ Usar”) e “+ Outra ação (digitar)”. Cada ação pode ter imagens de exemplo. Numa ação de Eliminação, ao concluí-la no Plano de Ação, a foto da nova situação é obrigatória e passa a ser a foto atual da atividade; as anteriores viram “Antes”.",
        "Salvar: ao salvar, cada fator vai para o Inventário e cada ação para o Plano de Ação, com a origem AET. Reabrir e mudar o fator recalcula o risco e registra no histórico (Reavaliação na AET).",
        "Duplicar: na lista de AETs, “Duplicar” abre uma nova AET com tudo da original (atividades, fotos, fatores, ferramentas e ações, sem responsável/prazo), com empresa/unidade/setor/posto/cargo editáveis.",
        "Laudo da AET: em AET › Laudos, escolha a empresa e o recorte em cascata, o executor, o responsável técnico e os certificados de calibração (saem no final do laudo). Gera PDF e Word com foto geral e por atividade, o memorial de cálculo de cada ferramenta, código e QR Code; abaixo fica o histórico dos laudos.",
        "Editor de texto / Importar AET: AET › Editor de texto mostra cada texto que sai no laudo (com “alterado” e “Restaurar padrão”); AET › Importar AET lê uma AET em Word/PDF (modelo ElevaLife ou outros), abre a conferência da empresa/unidade/setor/posto/cargo e traz a AET já preenchida para completar e salvar.",
      ],
    },
    {
      titulo: "AET e AEP no mesmo posto (como o risco é contado)",
      objetivo: "Entender a contabilização quando um posto tem AEP e a AET gerada a partir dela.",
      perfis: "Ergonomistas e consultores.",
      passos: [
        "Gerar a AET da AEP: a AET pode ser criada a partir de uma AEP (botão na AEP). Nesse caso, ela só traz os fatores já pontuados naquela AEP.",
        "Dois riscos, um posto: o posto passa a ter um risco pela AEP e um risco pela AET.",
        "Como conta na dashboard: o posto conta como 1. Prevalece a MAIOR graduação, e o risco que aparece é o da AET — a AEP do mesmo posto deixa de ser contada, para não duplicar.",
        "Na Gestão de Riscos: os riscos de origem AEP e AET aparecem separados nos filtros de origem; o Inventário mostra os dois, mas a contagem do posto usa a graduação que prevalece.",
      ],
    },
    {
      titulo: "Gestão de Riscos",
      objetivo: "Ler o cenário de todos os riscos (AEP, AET e Psicossocial) por posto e setor.",
      perfis: "Todos os perfis.",
      passos: [
        "Filtro de origem (topo): escolha Todas, AEP, AET ou Psicossocial — vale para todos os gráficos e listas da aba.",
        "Risco Global dos Postos: rosca com o total de postos no centro; o risco de cada posto é a maior graduação entre os seus fatores.",
        "Risco dos Postos por Setor / GHE: distribuição dos postos por nível em cada setor.",
        "Evolução mensal dos riscos: total em cima de cada mês; clique num mês para ver o que compõe cada parte — os fatores por graduação, os reduzidos (de qual para qual) e os eliminados.",
        "Top 3 Setores críticos: os setores com mais risco.",
        "Inventário de Riscos: rosca com o total de fatores e a tabela de todos os fatores, com busca.",
        "Avaliações realizadas: cobertura da AEP e AEPs/AETs mês a mês.",
        "Observação: os indicadores das ações e o status de tratativa do Inventário ficam na Gestão do Plano de Ação.",
      ],
    },
    {
      titulo: "Gestão do Plano de Ação e avisos",
      objetivo: "Conduzir as ações até a conclusão, com rastreabilidade e evidência.",
      perfis: "Administrador e Consultor lançam; o responsável designado executa.",
      passos: [
        "De onde vêm as ações: o Plano é único e recebe as ações da AEP (Inventário), da AET e do Psicossocial. A coluna Origem mostra a procedência. Aqui não se cria ação nova — a descrição, o segmento e a redução do risco vêm da origem.",
        "Filtrar: no topo, o filtro de origem (Todas, AEP, AET ou Psicossocial). Na lista, os filtros Unidade, Setor / GHE, Status e Buscar, mais o resumo por status (clique num status para filtrar só ele).",
        "Ordenar: o seletor “Ordenar” organiza por número da ação — “Nº ↑ (menor → maior)” (padrão) ou “Nº ↓ (maior → menor)”; a ordem é numérica de verdade (A-2 antes de A-10). “Agrupado (cliente · setor)” mantém a ordenação antiga. Ações sem número vão para o fim.",
        "Cancelar uma ação: o botão “Cancelar” da linha (só em ações não concluídas) pede a justificativa por escrito (mínimo de 10 caracteres). A ação vira “Cancelada” (cinza), deixa de contar como pendente/atrasada e para de disparar lembretes; a quantidade de ações canceladas entra nos gráficos de status. Para desfazer, use “Reativar”.",
        "Excluir uma ação: o botão “Excluir” aparece só nas ações INCLUÍDAS MANUALMENTE (“+ Nova ação (manual)”). Ações geradas por uma AEP, AET ou Psicossocial não têm esse botão — são removidas editando o fator na avaliação, para preservar o Inventário.",
        "Definir prazo e responsável: na própria linha, informe o Prazo (previsão de conclusão), o Responsável e o E-mail. O e-mail só é liberado depois do prazo.",
        "Aviso automático: ao informar o e-mail, o responsável recebe o aviso da ação (a linha mostra “enviado em” e o link reenviar) e passa a receber os lembretes do prazo. Nas ações da AET, o e-mail leva as fotos da atividade no corpo. Apagar o e-mail (ou o prazo) interrompe os avisos.",
        "Status automático: sem prazo = Não iniciada; com prazo = Em andamento; prazo vencido e não concluída = Atrasada.",
        "Concluir: clique em “Concluir”, informe a Dt Conclusão e anexe a evidência (foto JPG/PNG ou PDF, até 15 MB). Sem evidência por um Consultor, a ação fica “Aguardando aprovação” de um Administrador (que pode registrar exceção com justificativa e prazo para a evidência). O status vira Concluída (ou Concluída com atraso).",
        "Ação que reduz o risco (AEP/AET): ao concluir, abre a reavaliação do fator (nova Probabilidade e Severidade, ou “Risco eliminado”), que atualiza o Inventário, o risco do posto, a evolução mensal e o próximo laudo. Ações do Psicossocial concluem só com a evidência.",
        "Excluir responsável/prazo: o link “✕ Excluir responsável e prazo” (abaixo do responsável) apaga de uma vez prazo, responsável e e-mail; a ação volta para Não iniciada.",
        "Revisão do laudo: a coluna Revisão do laudo mostra em qual revisão a ação apareceu pela primeira vez (“A emitir” enquanto nenhum laudo a incluiu).",
        "Exportar: “⬇ Baixar Excel” (lista) e “⬇ Excel” (topo) baixam o Plano filtrado, com colunas legíveis (nº, origem, local, fator, ação, efeito no risco, responsável, prazo, conclusão e status).",
        "Sino e e-mails: o sino lista as ações com vencimento em até 30 dias e as atrasadas; o responsável recebe lembretes por e-mail antes do prazo, no vencimento e no atraso.",
      ],
    },
    {
      titulo: "Absenteísmo, HHT / Taxa de frequência e Restritos",
      objetivo: "Alimentar a Taxa de Frequência e acompanhar restrições médicas e recolocações.",
      perfis: "Administrador e Consultor.",
      passos: [
        "Absenteísmo: em Cadastro Empresa › Absenteísmo, registre cada afastamento com o Segmento corporal (geral, sem direito/esquerdo: Ombro, Joelho, Lombar…), Dt Afastamento e Qtd Dias; a Dt Retorno é calculada pelo sistema.",
        "HHT / Taxa de frequência: em Cadastro Empresa › HHT, informe por setor e mês a quantidade de colaboradores e de dias úteis. A Taxa de Frequência (geral e por setor, na Gestão de Absenteísmo) = (nº de afastamentos ÷ HHT) × 1.000.000, com HHT = colaboradores × dias úteis × 8 h (NBR 14280). A taxa do Psicossocial continua digitada no próprio módulo.",
        "Restritos: em Cadastro Empresa › Restritos, cadastre cada restrição (+ Novo registro) com Segmento Corporal, Status Restrição (Ativa, Em Avaliação ou Encerrada) e Atividade Compatível.",
        "Importar por Excel: no botão “Importar Excel”, baixe o modelo (.xlsx), preencha, envie e confira a prévia. Nada é gravado até “Confirmar importação”; linhas com erro são ignoradas e podem ser baixadas para correção. Registros já existentes (mesmo Setor e mês, ou mesmo Cliente+Matrícula+início) são atualizados, não duplicados.",
        "Editar em lote: “Baixar dados atuais” gera a planilha com os registros vigentes para você editar no Excel e reenviar. Cliente, Unidade e Setor precisam existir (a aba “Referências” do modelo lista as combinações válidas).",
        "Gestão de Absenteísmo: acompanhe o gráfico mês a mês de atestados e dias perdidos, a Taxa de Frequência, os dias perdidos por segmento corporal, e o Plano de Ação do Absenteísmo (próprio, por mês). Há ainda “Gerar análise crítica” (PDF + Word) cruzando absenteísmo, riscos e ações concluídas.",
      ],
    },
    {
      titulo: "Laudos e Certificados de Calibração",
      objetivo: "Emitir o laudo da AEP (e do Psicossocial) com autoria identificada e verificação de autenticidade.",
      perfis: "Administrador e Consultor, com o ergonomista como responsável técnico.",
      passos: [
        "Preparar: cadastre os ergonomistas em Cadastro Interno › Ergonomistas (registro profissional e imagem da assinatura). Ajuste os textos em AEP › Editor de texto, se precisar (cada campo mostra o que sai no laudo, com “alterado” e “Restaurar padrão”).",
        "Emitir: em AEP › Laudos, clique em “📄 Emitir laudo”. Escolha o recorte em cascata — sem unidade sai o laudo da empresa toda; só a unidade, a unidade inteira; unidade e setor, o setor; e assim por diante (cargo e posto) —, o responsável técnico, e acione “Gerar Laudo”.",
        "O que o sistema faz: monta, numa única ação, o PDF e o Word (.docx) com as AEPs, o Inventário e o Plano de Ação atuais, anexa os dois arquivos e registra o laudo no histórico (data, abrangência, revisão, quem emitiu, código, hash e QR Code).",
        "Baixar o Word: na lista de Laudos, “⬇ Word” baixa o editável. O sumário é um campo do Word — ao abrir, confirme atualizar os campos (ou botão direito no sumário › Atualizar campo) para os números de página.",
        "Laudo do Psicossocial: é emitido dentro do módulo (Laudo › Emitir laudo), com a mesma formatação, e também entra no histórico de laudos do cliente.",
        "Salvar sem gerar: “Salvar sem gerar” registra o laudo sem montar o PDF — útil para anexar um documento emitido fora do sistema ou corrigir dados de um laudo.",
        "Certificados de Calibração: em Cadastro Interno › Certificado, cadastre instrumento, validade (obrigatória) e o arquivo (PDF ou imagem). Ao emitir um laudo da AET, marque os certificados — eles saem no final. 30 dias antes de vencer, os Administradores recebem e-mail.",
        "Verificar autenticidade: em sige-ergo.elevalife.com.br/verificar, confira pelo código ou QR Code, com comparação do arquivo pelo hash SHA-256.",
      ],
    },
    {
      titulo: "Riscos Psicossociais",
      objetivo: "Avaliar os fatores psicossociais (NR-01) com o HSE-IT e o checklist ISO 45003, integrar à Gestão de Riscos e ao Plano de Ação e emitir o laudo.",
      perfis: "Administrador e Consultor nas empresas vinculadas. O Usuário Cliente responde o ISO 45003 e acompanha. As telas do QR code são públicas.",
      passos: [
        "Começar pelo Cadastro: Cliente (com o serviço Riscos Psicossociais marcado e a Matriz de Risco), Unidade, Setor / GHE e Colaboradores. Não há cadastro separado no módulo.",
        "Diagnóstico organizacional: envie o QR code do checklist ISO 45003 ao gestor (ou preencha pela ElevaLife) e informe a taxa de frequência de afastamentos de cada setor/GHE e os casos graves (isso define a evidência organizacional). Ali também ficam as ações já realizadas pela empresa e a planilha de solicitação ao cliente.",
        "HSE-IT (coleta): divulgue o QR code (ou o código curto). Cada colaborador responde UMA vez com a matrícula; a matrícula não fica ligada às respostas. Depois de confirmar a matrícula, ele lê o termo de consentimento (LGPD) e escolhe aceitar e responder, ou não aceitar (quem não aceita conta como participação, sem respostas). A aba mostra a adesão por unidade e setor/GHE.",
        "Análise de risco: resumo por empresa, unidade e setor/GHE, com probabilidade, severidade e graduação de cada um dos 7 fatores, e o gráfico de fatores por graduação (com filtros). A matriz é a do cliente.",
        "Integração automática: cada fator classificado de cada setor/GHE entra no Inventário de Riscos com a origem Psicossocial (e, pela maior graduação, no risco do setor/GHE na Gestão de Riscos); cada ação escolhida vai para o Plano de Ação com a origem Psicossocial.",
        "Escolher as ações: na Análise de risco, as ações por setor/GHE são recomendadas pelo sistema (ajustáveis). Responsável, prazo, e-mail e status são definidos no Plano de Ação (“Abrir no Plano de Ação do SIGE”).",
        "Emitir o laudo: escolha o ergonomista e o responsável técnico e emita PDF e Word, com o código, a revisão, assinaturas, ciência do cliente e QR Code de validação (conferível em /verificar).",
        "Reaplicar o projeto: em HSE-IT › Aplicações do projeto, “Reaplicar o projeto” encerra a aplicação atual e abre a seguinte (nova coleta, novo ISO 45003, nova taxa, nova análise); cada aplicação gera o seu laudo (nova revisão, com comparativo). As ações anteriores ficam no Plano como histórico.",
        "Cópia de segurança: no Diagnóstico organizacional (Administrador), “Baixar respostas em Excel” gera a planilha anônima (sem matrícula/nome) de todas as aplicações; “Cópia técnica (JSON)” guarda todos os dados do módulo.",
      ],
    },
    {
      titulo: "Psicossocial: probabilidade, severidade e graduação",
      objetivo: "Explicar como cada fator do HSE-IT é graduado na matriz do cliente.",
      perfis: "Todos os perfis.",
      passos: [
        "Graduação do fator no HSE-IT: média das respostas do setor/GHE em cada um dos 7 fatores (Demandas, Controle, Apoio da chefia, Apoio dos colegas, Relacionamentos, Cargo, Comunicação e mudanças), com os itens negativos invertidos. Média ≥ 4,61 = muito baixa; ≥ 4,00 = baixa; ≥ 3,00 = moderada; ≥ 2,00 = alta; abaixo = muito alta.",
        "Checklist ISO 45003: 33 itens (Sim = 1, Parcial = 0,5, Não = 0). De 24 a 33 pontos, gestão eficaz; de 17 a 23,5, intermediária; abaixo de 17, ineficaz.",
        "Probabilidade: a graduação do fator cruzada com o ISO 45003 dá uma probabilidade de 1 a 5 (ex.: graduação alta com gestão intermediária = 4). Esse valor vai à escala da matriz do cliente por equivalência de nomes.",
        "Severidade Intrínseca do Fator (SIF): fixa por fator (Manual SIF ElevaLife): Demandas, Relacionamentos e Apoio da chefia = 4 (crítica); Controle, Apoio dos colegas, Cargo e Comunicação e mudanças = 3 (alta).",
        "Evidência organizacional (EO): pela taxa de frequência de afastamentos dos últimos 12 meses do setor/GHE (menos de 2% = 1; 2% a <5% = 2; 5% a 20% = 3; acima de 20% = 4; casos graves = 5).",
        "Severidade final: SF = SIF × 0,75 + EOaj × 0,25, enquadrada no nível inteiro mais próximo (1 Baixa, 2 Moderada, 3 Alta, 4 Crítica) e levada à matriz do cliente.",
        "Graduação: probabilidade × severidade cruzadas na matriz do cliente (a mesma do Inventário). A graduação do setor/GHE é a do fator de maior risco.",
        "Ações: setores/GHE com risco moderado ou acima recebem ações da Biblioteca Mestre de Intervenções Psicossociais (moderado: 5; alto: 7; altíssimo/muito alto: 9), priorizando medidas coletivas e organizacionais. Nos de risco baixo, mantêm-se as ações já realizadas.",
      ],
    },
    {
      titulo: "Usuários, perfis e níveis de acesso",
      objetivo: "Definir quem acessa, com qual escopo (empresa, unidade ou setor).",
      perfis: "Administrador e Consultor (Cadastro Interno › Usuários).",
      passos: [
        "Conceder acesso: em Cadastro Interno › Usuários, clique em “Novo usuário”, informe e-mail, perfil e as empresas vinculadas. O convite vai por e-mail.",
        "Perfis: Administrador vê todas as empresas e gerencia usuários; Consultor vê as empresas vinculadas e pode convidar; Usuário Cliente consulta só as empresas vinculadas, não acessa Cadastro Empresa nem Cadastro Interno e, na AEP/AET/Plano, apenas consulta e baixa em Excel.",
        "Nível de acesso automático (Usuário Cliente): vinculado só à empresa → vê tudo da empresa; vinculado a unidade(s) → vê apenas as unidades vinculadas; vinculado a setor(es) → vê apenas os setores vinculados daquela unidade.",
        "Onde isso vale: o recorte por unidade/setor é respeitado em todas as telas, nos filtros, nos laudos e nas exportações.",
      ],
    },
    {
      titulo: "Coordenação",
      objetivo: "Acompanhar a operação da equipe: tempo, desempenho, KPIs recorrentes, 1:1 e apresentação.",
      perfis: "Administrador (coordenação). “Avaliação de Ergonomistas” também é visível ao Consultor (a própria).",
      passos: [
        "Contabilidade de tempo: tempo ativo de edição por login e por empresa (cadastro, AEP, AET) — ajuda a dimensionar a operação.",
        "Avaliação de Ergonomistas: o coordenador registra a avaliação de desempenho de cada ergonomista; o avaliado vê apenas a própria. É obrigatória a cada 3 meses (1º ciclo fecha em dez/2026). Quando o ergonomista não será avaliado no ciclo (admissão recente, afastamento, sem atividade), marque “Não avaliar este ergonomista neste ciclo” e informe o motivo — isso registra a dispensa, não gera nota e tira o ciclo das pendências/lembretes.",
        "Painel de avaliações: consolida a equipe — ranking dos ergonomistas e evolução ano a ano.",
        "KPIs recorrentes: em “Preenchimento KPI recorrentes”, o coordenador lança os indicadores do período; em “Dashboard KPI Recorrentes”, vê os resultados; “Inconsistências Sólides” aponta divergências a corrigir.",
        "Riscos do inventário (colunas Altíssimo…Trivial) no preenchimento: de dezembro/2026 em diante, cada mês já abre com os riscos e as linhas PUXADOS do mês anterior (novembro abastece dezembro, dezembro abastece janeiro/2027, e assim por diante). Enquanto você não editar um valor no mês, ele continua seguindo o mês anterior; ao digitar um número diferente, aquele valor passa a ser do mês. Linhas adicionadas ou removidas no mês anterior entram/saem automaticamente (uma linha que você remover à mão não volta).",
        "1:1 e Feedback: registro dos 1:1 por liderado/ano e os vínculos de liderança; “Dashboard 1:1 e Feedback” consolida cadência e temas. O liderado (Consultor) vê só o próprio.",
        "Gerar apresentação: monta um PPTX com os indicadores do período para reuniões.",
      ],
    },
    {
      titulo: "Ergonomista (agenda e cronogramas)",
      objetivo: "Visão pessoal do ergonomista (avaliação e agenda) e acompanhamento da equipe pelo coordenador.",
      perfis: "Equipe (Minha avaliação, Minha agenda); Administrador (Montar agendas, Painel da agenda, Cronogramas).",
      passos: [
        "Minha avaliação: o ergonomista vê o resultado da própria avaliação de desempenho.",
        "Minha agenda: a agenda do dia (atividade + horário + quantidade). Parte é puxada automaticamente do que foi feito no SIGE; o resto você lança. A agenda começa em dezembro/2026.",
        "Montar agendas (Administrador): define as horas por dia da semana de cada ergonomista e cadastra os tipos de atividade.",
        "Painel da agenda (Administrador): acompanhamento corporativo, geral e por ergonomista.",
        "Cronogramas (Administrador): três cronogramas — Avaliações (linhas por cliente+unidade, com detalhamento de setor/cargo/posto e quantidade; a meta mensal abastece o KPI “previsto de Análises”, e o realizado vem do que foi lançado no sistema), além dos cronogramas de validação e de blitz por ergonomista/ano.",
      ],
    },
    {
      titulo: "Cases (antes e depois)",
      objetivo: "Registrar os ganhos ergonômicos, com o antes e o depois de cada intervenção.",
      perfis: "Administrador e Consultor registram; o Administrador (ou aprovador) aprova.",
      passos: [
        "Novo case: clique em “Novo case”, escolha o cliente cadastrado (obrigatório — é o que liga o case à empresa) e a data.",
        "Preencher: informe o posto, a ação vinculada (opcional), o risco antes e depois e o tipo de impacto (redução de tempo ou melhora de produtividade).",
        "Antes/depois: use foto/vídeo e/ou a descrição digitada (“Descrição do ANTES” e “Descrição do DEPOIS”) — útil quando não há mídia, ou para complementar. Os rostos nas fotos são anonimizados automaticamente.",
        "Salvar: o case fica “Pendente”.",
        "Aprovar: o aprovador aprova ou reprova; os aprovadores ficam na configuração do módulo. Reprovado, ajuste e reenvie.",
      ],
    },
    {
      titulo: "Contratos & Budget",
      objetivo: "Controlar contratos por cliente e a análise mensal de budget.",
      perfis: "Acesso restrito a uma lista de usuários (allowlist). Quem está na lista gerencia a lista e os dados.",
      passos: [
        "Acesso: a aba só aparece para os usuários autorizados (allowlist, mantida pelo próprio grupo). Para os demais, fica oculta.",
        "Coordenadores: grade por cliente/contrato, editável — adicionar e inativar.",
        "Clientes inativos: lista os clientes inativados, com o mês da inativação; podem ser reativados.",
        "Budget mensal: análise do orçamento mês a mês por contrato.",
      ],
    },
    {
      titulo: "Modo Apresentação",
      objetivo: "Apresentar o sistema ocultando todos os dados sensíveis, sem alterar nada.",
      perfis: "Todos os perfis.",
      passos: [
        "Ligar: clique em “Apresentação”, na barra superior.",
        "O que some: a tela inteira é anonimizada — nomes de empresa, unidade, pessoas, e-mails e valores em R$ (inclusive em filtros, campos digitáveis, legendas e eixos dos gráficos).",
        "Desligar: clique de novo e tudo volta ao normal.",
        "Importante: é só exibição — nada é alterado no banco de dados. Útil para projetar em reuniões sem expor dados do cliente.",
      ],
    },
    {
      titulo: "Modo Demonstrativo (versão demonstrativa)",
      objetivo: "Apresentar o sistema com uma Empresa Demonstrativa completa e fictícia, totalmente isolada do SIGE oficial.",
      perfis: "Apenas Administrador.",
      passos: [
        "Entrar: clique em “Demonstrativo”, na barra superior (o botão só aparece para Administrador). O sistema recarrega.",
        "Preparação automática: se a Empresa Demonstrativa ainda não tem dados, o sistema cria TUDO sozinho antes de entrar (empresa, 2 unidades, AEP + AET em todos os postos, fatores, plano de ação, psicossocial, colaboradores, absenteísmo, restritos, laudos e cases). Aparece uma tela de progresso por alguns segundos.",
        "O que você vê: no modo demonstrativo, TODAS as telas mostram apenas a Empresa Demonstrativa — dashboards, AEP, AET, psicossocial, riscos, plano de ação, cases, etc. É um sistema cheio, pronto para apresentar a um cliente.",
        "Isolamento: fora do modo demo, a Empresa Demonstrativa some de todas as telas do SIGE oficial. Os dados demonstrativos não poluem nenhuma dashboard real e não disparam e-mails. Os dados reais, por sua vez, não aparecem no modo demo.",
        "Recriar os dados: na faixa do rodapé há “↻ Recriar dados demo”, para gerar um conjunto novo na hora (só mexe na empresa demo).",
        "Voltar ao SIGE oficial: clique em “Voltar ao SIGE oficial” (na faixa do rodapé) ou no próprio botão do topo (que no modo demo vira “Voltar ao SIGE”). O sistema recarrega na visão normal.",
        "Também em Cadastro: a Empresa Demonstrativa pode ser criada/recriada em Cadastro Empresa › Clientes (“✨ Criar/recriar Empresa Demonstrativa”), visível para Administradores.",
      ],
    },
  ];

  // ------------------------------------------------------------------
  // FLUXOS (BPMN). tipo: inicio | fim | tarefa | decisao
  // lane = indice da raia; col = coluna (esquerda -> direita).
  // ------------------------------------------------------------------
  const FLUXOS = [
    {
      titulo: "Riscos Psicossociais",
      resumo: "Do cadastro do cliente ao laudo, com os riscos levados à Gestão de Riscos e as ações ao Plano de Ação.",
      lanes: ["Equipe ElevaLife", "Cliente", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Cliente com o serviço Riscos Psicossociais" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "Cadastra unidades, setores/GHE e colaboradores" },
        { id: "c", tipo: "tarefa", lane: 1, col: 2, texto: "Colaboradores respondem o HSE-IT (QR code)" },
        { id: "d", tipo: "tarefa", lane: 1, col: 3, texto: "Gestor responde o checklist ISO 45003" },
        { id: "e", tipo: "tarefa", lane: 0, col: 2, texto: "Informa a taxa de frequência por setor/GHE" },
        { id: "f", tipo: "tarefa", lane: 2, col: 4, texto: "Gradua os 7 fatores na matriz do cliente" },
        { id: "g", tipo: "decisao", lane: 2, col: 5, texto: "Moderado ou acima?" },
        { id: "h", tipo: "tarefa", lane: 2, col: 6, texto: "Recomenda ações e leva ao Plano de Ação" },
        { id: "i", tipo: "tarefa", lane: 0, col: 6, texto: "Define prazo e responsável (e-mail)" },
        { id: "j", tipo: "fim", lane: 0, col: 7, texto: "Emite o laudo em PDF" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d"], ["b", "e"], ["d", "f"], ["e", "f"], ["f", "g"], ["g", "h", "Sim"], ["g", "j", "Não"], ["h", "i"], ["i", "j"]],
    },
    {
      titulo: "Implantação de um cliente",
      resumo: "Do convite dos usuários à estrutura do cliente pronta para receber registros.",
      lanes: ["Admin / Consultor", "Usuário", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Novo cliente" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "Cadastra os usuários e define o perfil" },
        { id: "c", tipo: "tarefa", lane: 2, col: 2, texto: "Envia o convite por e-mail" },
        { id: "d", tipo: "tarefa", lane: 1, col: 3, texto: "Abre o link, define a senha e entra" },
        { id: "e", tipo: "tarefa", lane: 0, col: 4, texto: "Cadastra o Cliente (matriz de risco, logo)" },
        { id: "f", tipo: "tarefa", lane: 0, col: 5, texto: "Em Cadastro Cliente: Unidade, Setor/GHE, Colaboradores, Cargo, Posto e Atividade" },
        { id: "g", tipo: "fim", lane: 0, col: 6, texto: "Estrutura pronta" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"], ["e", "f"], ["f", "g"]],
    },
    {
      titulo: "Avaliação em campo (AEP) e risco do posto",
      resumo: "Da visita ao posto até o risco do posto calculado (maior graduação dos fatores), com ou sem internet.",
      lanes: ["Ergonomista", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Visita ao posto" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "Abre a AEP do posto e cargo (aba AEP)" },
        { id: "c", tipo: "decisao", lane: 0, col: 2, texto: "Tem internet?" },
        { id: "d", tipo: "tarefa", lane: 0, col: 3, texto: "Preenche, fotografa e salva" },
        { id: "e", tipo: "tarefa", lane: 1, col: 3, texto: "Guarda na fila do aparelho" },
        { id: "f", tipo: "tarefa", lane: 1, col: 4, texto: "Envia sozinho quando a conexão volta" },
        { id: "g", tipo: "tarefa", lane: 0, col: 5, texto: "No Inventário, marca os fatores (todos os campos) e Probabilidade × Criticidade" },
        { id: "h", tipo: "tarefa", lane: 1, col: 6, texto: "Calcula a graduação pela matriz do cliente" },
        { id: "i", tipo: "tarefa", lane: 0, col: 7, texto: "Propõe as ações de cada fator" },
        { id: "j", tipo: "tarefa", lane: 1, col: 8, texto: "Risco do posto = maior graduação; ações vão ao Plano de Ação" },
        { id: "k", tipo: "fim", lane: 1, col: 9, texto: "Posto na Gestão de Riscos" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d", "Sim"], ["c", "e", "Não"], ["d", "g"], ["e", "f"], ["f", "g"],
        ["g", "h"], ["h", "i"], ["i", "j"], ["j", "k"]],
    },
    {
      titulo: "Do risco ao Plano de Ação",
      resumo: "Como a ação proposta na AEP ou no Psicossocial chega ao Plano de Ação único, ao aviso, à execução e ao indicador.",
      lanes: ["Ergonomista", "Responsável", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Ação proposta na AEP ou no Psicossocial" },
        { id: "b", tipo: "decisao", lane: 0, col: 1, texto: "Prazo definido?" },
        { id: "c", tipo: "fim", lane: 1, col: 2, texto: "Fica Não iniciada" },
        { id: "d", tipo: "tarefa", lane: 0, col: 2, texto: "No Plano de Ação: prazo, responsável e depois o e-mail" },
        { id: "e", tipo: "tarefa", lane: 2, col: 3, texto: "E-mail ao informar o e-mail e lembretes de prazo" },
        { id: "f", tipo: "tarefa", lane: 1, col: 4, texto: "Executa a ação" },
        { id: "g", tipo: "tarefa", lane: 1, col: 5, texto: "Informa a Dt Conclusão e anexa a evidência" },
        { id: "j", tipo: "decisao", lane: 0, col: 6, texto: "Ação marcada para reduzir o risco (AEP/AET)?" },
        { id: "k", tipo: "tarefa", lane: 0, col: 7, texto: "Reavalia: nova Probabilidade e Severidade ou Risco eliminado" },
        { id: "h", tipo: "tarefa", lane: 2, col: 8, texto: "Atualiza status, histórico do fator e indicadores" },
        { id: "i", tipo: "fim", lane: 2, col: 9, texto: "Evolução mensal em Gestão de Riscos" },
      ],
      fluxo: [["a", "b"], ["b", "c", "Não"], ["b", "d", "Sim"], ["d", "e"], ["e", "f"], ["f", "g"], ["g", "j"], ["j", "k", "Sim"], ["j", "h", "Não"], ["k", "h"], ["h", "i"]],
    },
    {
      titulo: "Emissão de Laudo",
      resumo: "Da avaliação concluída ao laudo emitido, com PDF anexado e código de verificação.",
      lanes: ["Ergonomista", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Avaliação concluída" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "Em AEP › Laudos (ou AET › Laudos), aciona Emitir laudo" },
        { id: "c", tipo: "tarefa", lane: 0, col: 2, texto: "Escolhe o recorte (unidade › setor › cargo › posto), responsável e certificados; Gerar" },
        { id: "d", tipo: "tarefa", lane: 1, col: 3, texto: "Monta PDF e Word com os certificados no final e registra no histórico (código, hash e QR Code)" },
        { id: "e", tipo: "tarefa", lane: 0, col: 4, texto: "Confere o documento emitido" },
        { id: "f", tipo: "fim", lane: 0, col: 5, texto: "Laudo emitido" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"], ["e", "f"]],
    },
    {
      titulo: "AET no sistema",
      resumo: "Da AET por posto e atividade até o Inventário, o Plano de Ação e o laudo.",
      lanes: ["Ergonomista", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "+ Nova AET (posto e cargo)" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "Atividade: descrição, fotos (rostos anonimizados) e fatores" },
        { id: "c", tipo: "tarefa", lane: 0, col: 2, texto: "1 ferramenta por fator (risco pela ferramenta ou probabilidade) e ações" },
        { id: "d", tipo: "tarefa", lane: 1, col: 3, texto: "Gradua pela matriz do cliente" },
        { id: "e", tipo: "tarefa", lane: 1, col: 4, texto: "Inventário e Plano de Ação (origem AET)" },
        { id: "f", tipo: "fim", lane: 0, col: 4, texto: "Emite o laudo da AET" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"], ["e", "f"]],
    },
    {
      titulo: "Migração do sistema anterior (planilha + laudo)",
      resumo: "Da planilha e do laudo do sistema anterior às AEPs completas no SIGE, com fotos, fatores e ações.",
      lanes: ["Ergonomista", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Planilha e laudo (PDF) do sistema anterior" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "AEP › Importar Excel: importa a planilha" },
        { id: "c", tipo: "tarefa", lane: 0, col: 2, texto: "Envia o laudo PDF correspondente" },
        { id: "d", tipo: "tarefa", lane: 1, col: 3, texto: "Lê postos, textos, fotos, fatores e ações" },
        { id: "e", tipo: "tarefa", lane: 0, col: 4, texto: "Confere a ligação de cada posto à AEP" },
        { id: "f", tipo: "fim", lane: 1, col: 5, texto: "AEPs completas, Inventário, Plano e laudo antigo guardado" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"], ["e", "f"]],
    },
    {
      titulo: "AET importada (Word ou PDF)",
      resumo: "Como uma AET feita fora do sistema vira uma AET do SIGE, com cadastro, riscos e ações.",
      lanes: ["Ergonomista", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "AET em Word ou PDF" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "AET › Importar AET: anexa o arquivo" },
        { id: "c", tipo: "tarefa", lane: 1, col: 2, texto: "Lê setor, posto, cargo, atividades, fatores e fotos" },
        { id: "d", tipo: "tarefa", lane: 0, col: 3, texto: "Confere empresa, unidade, setor, posto e cargo" },
        { id: "e", tipo: "tarefa", lane: 1, col: 4, texto: "Cadastra o que falta e abre a AET no editor" },
        { id: "f", tipo: "fim", lane: 0, col: 5, texto: "Completa e salva a AET" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"], ["e", "f"]],
    },
    {
      titulo: "Certificado de calibração",
      resumo: "Do cadastro do certificado ao aviso de vencimento e ao laudo.",
      lanes: ["Ergonomista", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Instrumento calibrado" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "Cadastro Interno › Certificado: validade e arquivo (PDF ou imagem)" },
        { id: "c", tipo: "tarefa", lane: 0, col: 2, texto: "Marca o certificado ao emitir o laudo" },
        { id: "d", tipo: "tarefa", lane: 1, col: 3, texto: "Coloca as páginas do certificado no final do laudo" },
        { id: "e", tipo: "tarefa", lane: 1, col: 4, texto: "30 dias antes de vencer: e-mail aos Administradores" },
        { id: "f", tipo: "fim", lane: 0, col: 5, texto: "Renova e atualiza o certificado" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"], ["e", "f"]],
    },
    {
      titulo: "Absenteísmo e Taxa de Frequência",
      resumo: "Como os afastamentos e as horas trabalhadas resultam na Taxa de Frequência.",
      lanes: ["Consultor", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Afastamento de colaborador" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "Cadastro Cliente › Absenteísmo (segmento, dias)" },
        { id: "c", tipo: "tarefa", lane: 0, col: 2, texto: "Cadastro Cliente › HHT do mês" },
        { id: "d", tipo: "tarefa", lane: 1, col: 3, texto: "Calcula a Taxa de Frequência (NBR 14280)" },
        { id: "e", tipo: "fim", lane: 1, col: 4, texto: "Acompanhar em Gestão de Absenteísmo" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"]],
    },
    {
      titulo: "Restrição médica e recolocação",
      resumo: "Do retorno com restrição até a atividade compatível.",
      lanes: ["Consultor", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Retorno com restrição médica" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "Cadastro Cliente › Restritos (individual ou Excel)" },
        { id: "c", tipo: "decisao", lane: 0, col: 2, texto: "Há atividade compatível?" },
        { id: "d", tipo: "tarefa", lane: 0, col: 3, texto: "Atividade Compatível = Sim" },
        { id: "e", tipo: "tarefa", lane: 1, col: 3, texto: "Status Em Avaliação ou Ativa" },
        { id: "f", tipo: "fim", lane: 1, col: 4, texto: "Acompanhar em Gestão de Restritos" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d", "Sim"], ["c", "e", "Não"], ["d", "f"], ["e", "f"]],
    },
    {
      titulo: "Avaliação de ergonomistas e KPIs (Coordenação)",
      resumo: "Do lançamento dos KPIs e da avaliação ao painel consolidado, ao 1:1 e à apresentação.",
      lanes: ["Coordenador", "Ergonomista", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Ciclo de avaliação do período" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "Lança os KPIs recorrentes e avalia cada ergonomista" },
        { id: "c", tipo: "tarefa", lane: 2, col: 2, texto: "Consolida no Painel de avaliações (ranking e evolução)" },
        { id: "d", tipo: "tarefa", lane: 1, col: 3, texto: "Ergonomista consulta a própria avaliação" },
        { id: "e", tipo: "tarefa", lane: 0, col: 3, texto: "Faz o 1:1 e registra o feedback" },
        { id: "f", tipo: "fim", lane: 0, col: 4, texto: "Gera a apresentação do período" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d"], ["c", "e"], ["e", "f"]],
    },
    {
      titulo: "Case (antes e depois)",
      resumo: "Do registro da intervenção à aprovação do case.",
      lanes: ["Ergonomista", "Aprovador", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Intervenção concluída" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "Novo case: cliente, posto, antes/depois (foto ou texto)" },
        { id: "c", tipo: "tarefa", lane: 2, col: 2, texto: "Anonimiza rostos e salva como Pendente" },
        { id: "d", tipo: "decisao", lane: 1, col: 3, texto: "Aprovar?" },
        { id: "e", tipo: "fim", lane: 1, col: 4, texto: "Aprovado" },
        { id: "f", tipo: "tarefa", lane: 0, col: 4, texto: "Reprovado: ajustar e reenviar" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e", "Sim"], ["d", "f", "Não"], ["f", "b"]],
    },
    {
      titulo: "Agenda e cronograma do ergonomista",
      resumo: "Do planejamento do mês ao acompanhamento do previsto x realizado.",
      lanes: ["Coordenador", "Ergonomista", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Planejamento do mês" },
        { id: "b", tipo: "tarefa", lane: 0, col: 1, texto: "Define as metas no Cronograma e as horas por dia" },
        { id: "c", tipo: "tarefa", lane: 1, col: 2, texto: "Lança a agenda do dia (ou puxa do SIGE)" },
        { id: "d", tipo: "tarefa", lane: 2, col: 3, texto: "Compara previsto x realizado" },
        { id: "e", tipo: "fim", lane: 0, col: 4, texto: "Acompanha no Painel da agenda" },
      ],
      fluxo: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"]],
    },
    {
      titulo: "Modo Demonstrativo",
      resumo: "Como o Administrador entra numa versão só com a Empresa Demonstrativa, isolada do SIGE oficial.",
      lanes: ["Administrador", "Sistema"],
      nos: [
        { id: "a", tipo: "inicio", lane: 0, col: 0, texto: "Clica em “Demonstrativo” (barra superior)" },
        { id: "b", tipo: "decisao", lane: 1, col: 1, texto: "Empresa Demonstrativa tem dados?" },
        { id: "c", tipo: "tarefa", lane: 1, col: 2, texto: "Cria tudo sozinho (empresa, AEP, AET, riscos, ações, psico, cases)" },
        { id: "d", tipo: "tarefa", lane: 1, col: 3, texto: "Mostra só a empresa demo, isolada do oficial" },
        { id: "e", tipo: "fim", lane: 0, col: 4, texto: "Apresenta e depois “Voltar ao SIGE oficial”" },
      ],
      fluxo: [["a", "b"], ["b", "c", "Não"], ["b", "d", "Sim"], ["c", "d"], ["d", "e"]],
    },
  ];

  const HISTORICO = [
    {
      versao: "2.99.5", data: "08/12/2026",
      itens: [
        "Nova aba Documentos: banco de arquivos Word/PDF por cliente, para consulta. Todos veem a aba; o ergonomista vê e sobe só nos clientes dele, e o usuário-cliente vê só os documentos do seu cliente/unidade (sem subir). Subir: cliente, unidade opcional, nome, descrição e o arquivo; depois é só baixar na lista.",
      ],
    },
    {
      versao: "2.99.4", data: "08/12/2026",
      itens: [
        "Riscos manuais: botão “+ Novo risco (manual)” na Gestão de Riscos (equipe) para lançar riscos de análises que não são da Eleva, escolhendo a Origem (AEP/AET/Psicossocial). Entra no Inventário, nos gráficos e no Plano de Ação. Editar/Excluir aparecem só nos riscos incluídos à mão.",
        "Ações manuais: as ações incluídas manualmente no Plano de Ação ganharam botão “Editar” (formulário completo), além do Excluir que já existia.",
      ],
    },
    {
      versao: "2.99.3", data: "08/12/2026",
      itens: [
        "Carregamento mais rápido em internet lenta: o sistema passa a abrir na hora com a cópia local da última visita e atualizar da API em segundo plano (antes esperava todas as requisições). No primeiro acesso, sem cópia, o comportamento é o de antes.",
        "Deixa de “nem carregar” com rede ruim: cada requisição ganhou timeout de 45s — uma requisição pendurada não trava mais o carregamento; cai para a cópia local daquela parte. Sem mudança de conteúdo, só desempenho.",
      ],
    },
    {
      versao: "2.99.2", data: "08/12/2026",
      itens: [
        "Benchmark — escopo por permissão: o ergonomista (Consultor) passa a ver no benchmark só o(s) cliente(s) da carteira dele e a(s) unidade(s) a que está vinculado (antes a equipe via todas as empresas por nome). O Administrador continua vendo todas; o cliente, só a própria. A régua/base anônima segue contra a base inteira para todos.",
        "Benchmark — comparar unidade com as demais do mesmo cliente: ao focar uma unidade (cliente com 2+ unidades), o seletor “Comparar com:” permite escolher entre a base geral de unidades (todos os clientes) ou as outras unidades do mesmo cliente (ex.: Araçá vs as demais unidades Gerdau).",
      ],
    },
    {
      versao: "2.99.1", data: "08/12/2026",
      itens: [
        "Correção — notificação “sem graduação”: fatores de AEP com nome fora do catálogo do checklist (ex.: “Iluminação”, quando o catálogo usa “Condições visuais precárias (iluminação insuficiente)”) não aparecem no Inventário e não dá para corrigi-los pela tela, mas ficavam na lista de revisão. Agora são ignorados nessas notificações (relato da Vivian, Gerdau).",
        "Correção — cases salvando incompletos: o formulário de case era reconstruído a cada re-render (inclusive em segundo plano, ao voltar para a aba), apagando os campos ainda não salvos (posto, descrições, risco atual, vínculo). Agora o formulário não se reconstrói enquanto está sendo preenchido e preserva o que foi digitado entre re-renders.",
      ],
    },
    {
      versao: "2.99", data: "08/12/2026",
      itens: [
        "Desempenho — Plano de Ação: a lista tinha milhares de ações e desenhava todas de uma vez (com campos de edição), travando a aba. Agora desenha em lotes de 150, com “Mostrar mais” e “Mostrar todas”; contadores, filtros e busca seguem sobre o total filtrado (os números não mudam).",
        "Desempenho — salvamento: salvar/cancelar/reativar/excluir/aprovar uma ação não dispara mais uma renderização completa redundante (o re-render pesado é agrupado), e os filtros locais do Plano respondem na hora. Conteúdo, cálculos e gráficos idênticos — só mais rápido.",
      ],
    },
    {
      versao: "2.98", data: "08/12/2026",
      itens: [
        "Desempenho — geração de laudo (AEP e AET) não trava mais a página: o desenho do PDF era totalmente síncrono (duas passadas + empacotamento), então a aba congelava e o navegador perguntava “aguardar ou sair”. Agora a geração cede a thread entre as passadas e a cada poucos postos/blocos; a tela repinta, segue responsiva e mostra o progresso (ex.: “posto 12/45”, “montando PDF”, “montando Word”). O conteúdo do laudo é idêntico — a mudança é só de responsividade.",
      ],
    },
    {
      versao: "2.97", data: "08/12/2026",
      itens: [
        "Correção — notificações que “não diminuíam”: uma importação de laudo em massa havia criado cópias repetidas de fatores do mesmo posto (sem graduação), e o contador não baixava mesmo preenchendo. A importação foi blindada para não duplicar (completa o fator já criado no mesmo processo em vez de criar outro) e as notificações de ajuste (sem graduação/criticidade/segmento) passaram a ser contadas por posto+fator(+segmento): cada uma aparece uma vez e, se qualquer cópia já estiver preenchida, sai da lista.",
        "Limpeza de dados: removidas as cópias duplicadas vazias (sem graduação, severidade, segmento, histórico ou ação) de uma empresa afetada, mantendo sempre ao menos um registro por posto+fator — nenhum dado real foi perdido.",
      ],
    },
    {
      versao: "2.96", data: "08/12/2026",
      itens: [
        "Avaliação de Ergonomistas: nova opção “Não avaliar este ergonomista neste ciclo” (dispensa). No editor, o coordenador marca a opção e informa um motivo obrigatório (admissão recente, afastamento/férias, sem atividade no período etc.). A dispensa não gera nota, satisfaz o ciclo obrigatório (tira o ergonomista das pendências e dos lembretes de avaliação) e aparece na lista como “Não avaliado” e no painel como “Não avaliados (dispensa)”, fora do ranking e das médias.",
      ],
    },
    {
      versao: "2.95", data: "08/12/2026",
      itens: [
        "Correção — “Evolução do risco”: o histórico passou a registrar evolução SÓ quando houve mudança real. Antes, ao salvar o Inventário de Riscos, o sistema recalculava a graduação pela matriz do cliente e, em fatores importados de laudo antigo (graduação gravada “como chegou”), “corrigia” o valor sozinho e lançava uma “Reavaliação no inventário de riscos” que a ergonomista nunca fez. Agora só recalcula e registra histórico quando a ergonomista muda severidade/probabilidade, quando a matriz do cliente muda, ou quando um risco eliminado é reaberto; caso contrário, a graduação que já estava é preservada e nada é lançado no histórico.",
        "Importante: a correção vale para registros novos; as entradas antigas já gravadas não são apagadas (limpeza de dados é feita à parte, sob confirmação). Nenhum dado foi perdido.",
      ],
    },
    {
      versao: "2.94", data: "08/12/2026",
      itens: [
        "Notificações: os fatores “sem graduação / sem criticidade / sem segmento — revisar” deixam de listar registros ÓRFÃOS (de uma AEP/AET que foi alterada ou excluída e o fator ficou para trás). Agora só aparecem fatores que realmente existem em uma análise atual — assim a lista não acusa erro onde a análise já está correta.",
        "Notificações: o botão “Abrir” passou a sempre levar a algo útil — abre a AET (quando o fator ainda está nela), a AEP (Inventário de Riscos) ou o detalhe do fator; antes, em alguns casos (fator órfão), o clique não abria nada.",
      ],
    },
    {
      versao: "2.93", data: "08/12/2026",
      itens: [
        "KPIs recorrentes: as colunas de risco do inventário (Altíssimo…Trivial) passam a abastecer automaticamente o mês seguinte a partir do mês anterior — novembro/2026 abastece dezembro, dezembro abastece janeiro/2027, e assim por diante. A cada abertura, o mês sempre puxa do anterior os NÚMEROS e as LINHAS (adição e remoção). Ao digitar um valor diferente no mês, aquele valor passa a ser do mês; uma linha removida à mão não volta.",
      ],
    },
    {
      versao: "2.92", data: "07/12/2026",
      itens: [
        "Plano de Ação: novo status “Cancelada”. O botão “Cancelar” (em ações não concluídas) exige uma justificativa por escrito (mínimo de 10 caracteres); a ação deixa de contar como pendente/atrasada, para de disparar lembretes, e a quantidade de ações canceladas passa a aparecer nos gráficos de status. “Reativar” desfaz o cancelamento.",
        "Plano de Ação: excluir ações incluídas MANUALMENTE. O botão “Excluir” aparece só nas ações lançadas à mão (“+ Nova ação (manual)”); ações geradas por AEP, AET ou Psicossocial continuam protegidas (removidas editando o fator na avaliação).",
      ],
    },
    {
      versao: "2.91", data: "07/12/2026",
      itens: [
        "Correção: ao editar as ações de um fator no Inventário de Riscos da AEP e usar “Salvar e continuar editando”, a edição às vezes parecia não salvar (ao reabrir, voltava o texto antigo). A gravação estava correta; o que falhava era a lista de ações reaberta, que vinha de um índice em memória não atualizado após editar uma ação existente. Agora o índice é atualizado a cada gravação e a edição aparece na hora.",
      ],
    },
    {
      versao: "2.90", data: "07/12/2026 · versão de referência",
      itens: [
        "Versão de referência do S.I.G.E — Sistema Integrado de Gestão ElevaLife. A partir daqui, as próximas atualizações entram acima desta entrada. O sistema cobre, de ponta a ponta: AEP (Avaliação Ergonômica Preliminar) com Inventário de Riscos e laudo; AET (Análise Ergonômica do Trabalho) com ferramentas ergonômicas e laudo próprio; Riscos Psicossociais (HSE-IT + ISO 45003) com laudo; Gestão de Riscos, Plano de Ação, Absenteísmo e Restritos; Dashboard e Benchmark; Coordenação (KPIs, avaliação de ergonomistas, 1:1), Ergonomista (agenda e cronogramas), Cases e Contratos & Budget.",
        "O histórico detalhado de todas as versões anteriores (1.0 a 1.46 e toda a linha 2.x) fica preservado no changelog do sistema; a lista abaixo traz os destaques da evolução.",
        "Plano de Ação: ordenação da lista por número da ação (crescente ou decrescente), além do agrupamento por cliente/setor.",
      ],
    },
    {
      versao: "Destaques 2.8x", data: "dez/2026",
      itens: [
        "Modo Demonstrativo (só Administrador): o sistema entra numa versão com a Empresa Demonstrativa completa, isolada do SIGE oficial, para apresentações — sem poluir dados nem disparar e-mails. O Modo Apresentação anonimiza a tela inteira.",
        "Empresa Demonstrativa 100% preenchida (AEP, AET, psicossocial, absenteísmo, restritos, laudos e cases) e totalmente isolada; o Cadastro Interno e o Psicossocial também passam a respeitar o modo demo.",
        "Laudos: o histórico/evolução do risco virou controle interno (sai dos laudos; continua nos gráficos de evolução e no detalhe do fator).",
      ],
    },
    {
      versao: "Destaques 2.5x–2.8x", data: "nov–dez/2026",
      itens: [
        "Contabilização do risco quando a AET é gerada a partir da AEP: o posto conta como 1 e prevalece a maior graduação (a da AET), sem duplicar.",
        "Painel de avaliações dos ergonomistas (Coordenação) com ranking e evolução; os riscos triviais passam a aparecer nos gráficos da dashboard.",
        "Benchmark anônimo (posição frente à base), Coordenação (KPIs recorrentes, avaliação de ergonomistas, 1:1 e feedback), Cases (antes/depois) e Contratos & Budget.",
        "Agenda diária do ergonomista e Cronogramas (meta x realizado).",
      ],
    },
    {
      versao: "Destaques 2.0x–2.5x", data: "nov/2026",
      itens: [
        "Níveis de acesso por unidade e setor para o Usuário Cliente, além do vínculo por empresa.",
        "AET completa dentro do sistema (ferramentas ergonômicas, Inventário, Plano de Ação e laudo próprio) e importação de AET em Word/PDF.",
        "Dashboard como tela inicial (Visão Geral + um painel por serviço) e aba Notificações ao entrar no sistema.",
        "Isolamento da Empresa Demonstrativa e automação dos e-mails de lembrete e de coordenação (GitHub Actions).",
      ],
    },
  ];

  // ------------------------------------------------------------------
  // Desenho do BPMN em SVG
  // ------------------------------------------------------------------
  const NS = "http://www.w3.org/2000/svg";
  const LARG_RAIA = 120, LARG_COL = 150, ALT_RAIA = 112, MARGEM = 14;
  const TAREFA = { w: 128, h: 66 }, DECISAO = 50, EVENTO = 15;

  function el(nome, attrs, pai) {
    const e = document.createElementNS(NS, nome);
    Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
    if (pai) pai.appendChild(e);
    return e;
  }

  function quebrar(texto, max) {
    const palavras = String(texto).split(" ");
    const linhas = [];
    let atual = "";
    palavras.forEach((p) => {
      if ((atual + " " + p).trim().length > max && atual) { linhas.push(atual); atual = p; }
      else atual = (atual + " " + p).trim();
    });
    if (atual) linhas.push(atual);
    return linhas;
  }

  function escreverTexto(pai, linhas, cx, cy, classe) {
    const t = el("text", { x: cx, y: cy - ((linhas.length - 1) * 6.5), "text-anchor": "middle", class: classe }, pai);
    linhas.forEach((l, i) => {
      const ts = el("tspan", { x: cx, dy: i === 0 ? 4 : 13 }, t);
      ts.textContent = l;
    });
  }

  function desenharBPMN(fluxo) {
    const cols = Math.max.apply(null, fluxo.nos.map((n) => n.col)) + 1;
    const largura = LARG_RAIA + cols * LARG_COL + MARGEM;
    const altura = fluxo.lanes.length * ALT_RAIA;
    const svg = el("svg", { viewBox: `0 0 ${largura} ${altura}`, width: largura, height: altura, class: "bpmn-svg", role: "img", "aria-label": fluxo.titulo });

    const defs = el("defs", {}, svg);
    const marcador = el("marker", { id: "seta-" + fluxo.id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0 0L10 5L0 10z", class: "bpmn-seta" }, marcador);

    fluxo.lanes.forEach((nome, i) => {
      const y = i * ALT_RAIA;
      el("rect", { x: 0, y, width: largura, height: ALT_RAIA, class: "bpmn-raia" }, svg);
      el("rect", { x: 0, y, width: 28, height: ALT_RAIA, class: "bpmn-raia-rotulo" }, svg);
      const t = el("text", { x: 14, y: y + ALT_RAIA / 2, "text-anchor": "middle", class: "bpmn-raia-texto", transform: `rotate(-90 14 ${y + ALT_RAIA / 2})` }, svg);
      t.textContent = nome;
    });

    const porId = {};
    fluxo.nos.forEach((n) => {
      n.x = LARG_RAIA + n.col * LARG_COL + LARG_COL / 2;
      n.y = n.lane * ALT_RAIA + ALT_RAIA / 2;
      porId[n.id] = n;
      if (n.tipo === "tarefa") { n.mw = TAREFA.w / 2; n.mh = TAREFA.h / 2; }
      else if (n.tipo === "decisao") { n.mw = DECISAO / 2 + 6; n.mh = DECISAO / 2 + 6; }
      else { n.mw = EVENTO; n.mh = EVENTO; }
    });

    const gArestas = el("g", {}, svg);
    fluxo.fluxo.forEach(([de, para, rotulo]) => {
      const a = porId[de], b = porId[para];
      let pts, pos;
      if (b.col > a.col && a.tipo === "decisao" && a.lane !== b.lane) {
        // saida alternativa do losango: desce/sobe pela ponta e entra de lado
        const descendo = b.y > a.y;
        pts = [[a.x, a.y + (descendo ? a.mh : -a.mh)], [a.x, b.y], [b.x - b.mw, b.y]];
        pos = { x: a.x + 6, y: (pts[0][1] + b.y) / 2 + 4, ancora: "start" };
      } else if (b.col > a.col) {
        const x1 = a.x + a.mw, y1 = a.y, x2 = b.x - b.mw, y2 = b.y;
        if (y1 === y2) { pts = [[x1, y1], [x2, y2]]; pos = { x: x1 + 6, y: y1 - 6, ancora: "start" }; }
        else {
          const xm = x2 - 22;
          pts = [[x1, y1], [xm, y1], [xm, y2], [x2, y2]];
          pos = { x: xm - 5, y: (y1 + y2) / 2 + 4, ancora: "end" };
        }
      } else {
        const descendo = b.y > a.y;
        pts = [[a.x, a.y + (descendo ? a.mh : -a.mh)], [b.x, b.y + (descendo ? -b.mh : b.mh)]];
        pos = { x: a.x + 6, y: (pts[0][1] + pts[1][1]) / 2, ancora: "start" };
      }
      el("polyline", { points: pts.map((p) => p.join(",")).join(" "), class: "bpmn-aresta", "marker-end": `url(#seta-${fluxo.id})` }, gArestas);
      if (rotulo) {
        const t = el("text", { x: pos.x, y: pos.y, "text-anchor": pos.ancora, class: "bpmn-rotulo-aresta" }, gArestas);
        t.textContent = rotulo;
      }
    });

    fluxo.nos.forEach((n) => {
      const g = el("g", { class: "bpmn-no bpmn-" + n.tipo }, svg);
      if (n.tipo === "tarefa") {
        el("rect", { x: n.x - TAREFA.w / 2, y: n.y - TAREFA.h / 2, width: TAREFA.w, height: TAREFA.h, rx: 8 }, g);
        escreverTexto(g, quebrar(n.texto, 20), n.x, n.y, "bpmn-texto");
      } else if (n.tipo === "decisao") {
        const d = DECISAO / 2 + 6;
        el("polygon", { points: `${n.x},${n.y - d} ${n.x + d},${n.y} ${n.x},${n.y + d} ${n.x - d},${n.y}` }, g);
        const x = el("text", { x: n.x, y: n.y + 5, "text-anchor": "middle", class: "bpmn-texto bpmn-x" }, g);
        x.textContent = "?";
        escreverTexto(g, quebrar(n.texto, 18), n.x, n.y - d - 14 - (quebrar(n.texto, 18).length - 1) * 6.5 + 6, "bpmn-texto bpmn-legenda");
      } else {
        el("circle", { cx: n.x, cy: n.y, r: EVENTO }, g);
        escreverTexto(g, quebrar(n.texto, 18), n.x, n.y + EVENTO + 14, "bpmn-texto bpmn-legenda");
      }
    });

    return svg;
  }

  // ------------------------------------------------------------------
  // Montagem da pagina
  // ------------------------------------------------------------------
  function criar(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }

  function painelManual() {
    const raiz = criar("div", "ajuda-painel");
    MANUAL.forEach((sec, i) => {
      const d = criar("details", "ajuda-secao");
      if (i === 0) d.open = true;
      d.appendChild(criar("summary", "", sec.titulo));
      if (sec.objetivo) {
        const meta = criar("p", "ajuda-objetivo");
        meta.appendChild(criar("strong", "", "Objetivo: "));
        meta.appendChild(document.createTextNode(sec.objetivo));
        if (sec.perfis && sec.perfis !== "—") {
          meta.appendChild(document.createElement("br"));
          meta.appendChild(criar("strong", "", "Perfis: "));
          meta.appendChild(document.createTextNode(sec.perfis));
        }
        d.appendChild(meta);
      }
      const ol = criar("ol", "ajuda-passos");
      sec.passos.forEach((p) => ol.appendChild(criar("li", "", p)));
      d.appendChild(ol);
      raiz.appendChild(d);
    });
    return raiz;
  }

  function painelFluxos() {
    const raiz = criar("div", "ajuda-painel");
    FLUXOS.forEach((f, i) => {
      f.id = "f" + i;
      const bloco = criar("section", "ajuda-fluxo cartao");
      bloco.appendChild(criar("div", "cartao-titulo", f.titulo));
      bloco.appendChild(criar("p", "ajuda-fluxo-resumo", f.resumo));
      const rolagem = criar("div", "bpmn-rolagem");
      rolagem.appendChild(desenharBPMN(f));
      bloco.appendChild(rolagem);
      raiz.appendChild(bloco);
    });
    return raiz;
  }

  function painelIndicadores() {
    const raiz = criar("div", "ajuda-painel");
    const lista = (BI.Indicadores && BI.Indicadores.LISTA) || [];
    const abas = (BI.Indicadores && BI.Indicadores.ABAS) || {};
    Object.keys(abas).forEach((aba) => {
      raiz.appendChild(criar("h3", "ajuda-h3", abas[aba]));
      let grupoAtual = null;
      lista.filter((i) => i.aba === aba).forEach((item) => {
        if (item.grupo !== grupoAtual) {
          grupoAtual = item.grupo;
          raiz.appendChild(criar("div", "ajuda-grupo", grupoAtual));
        }
        const d = criar("details", "ajuda-secao");
        d.appendChild(criar("summary", "", item.titulo));
        const corpo = criar("div", "ajuda-indicador");
        [["O que mostra", item.mostra], ["De onde vem", item.fonte], ["Como é calculado", item.calculo],
          ["Filtros que valem", item.filtros], ["Atenção", item.cuidado]].forEach(([r, t]) => {
          if (!t) return;
          const p = criar("p");
          p.appendChild(criar("strong", "", r + ": "));
          p.appendChild(document.createTextNode(t));
          corpo.appendChild(p);
        });
        d.appendChild(corpo);
        raiz.appendChild(d);
      });
    });
    return raiz;
  }

  function painelVersao() {
    const raiz = criar("div", "ajuda-painel");
    HISTORICO.forEach((h) => {
      const bloco = criar("section", "ajuda-fluxo cartao");
      bloco.appendChild(criar("div", "cartao-titulo", `V ${h.versao} · ${h.data}`));
      const ul = criar("ul", "ajuda-passos");
      h.itens.forEach((i) => ul.appendChild(criar("li", "", i)));
      bloco.appendChild(ul);
      raiz.appendChild(bloco);
    });
    return raiz;
  }

  const ABAS_AJUDA = [
    { chave: "manual", rotulo: "Como usar", montar: painelManual },
    { chave: "fluxos", rotulo: "Fluxos (BPMN)", montar: painelFluxos },
    { chave: "indicadores", rotulo: "Indicadores", montar: painelIndicadores },
    { chave: "versao", rotulo: "Versão", montar: painelVersao },
  ];

  function montar() {
    const secao = document.getElementById("aba-ajuda");
    if (!secao || secao.dataset.montada) return;
    secao.dataset.montada = "1";
    const barra = criar("nav", "subnav-cadastro ajuda-abas");
    const area = criar("div", "ajuda-area");
    const botoes = {};

    function mostrar(chave) {
      ABAS_AJUDA.forEach((a) => botoes[a.chave].classList.toggle("ativa", a.chave === chave));
      const aba = ABAS_AJUDA.find((a) => a.chave === chave);
      area.innerHTML = "";
      area.appendChild(aba.montar());
    }

    ABAS_AJUDA.forEach((a) => {
      const b = criar("button", "subnav-cadastro-item", a.rotulo);
      b.type = "button";
      b.addEventListener("click", () => mostrar(a.chave));
      botoes[a.chave] = b;
      barra.appendChild(b);
    });
    secao.appendChild(barra);
    secao.appendChild(area);
    mostrar("manual");
  }

  BI.Ajuda = { montar, MANUAL, FLUXOS, HISTORICO };
})(window);
