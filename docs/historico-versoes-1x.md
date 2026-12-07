# Histórico de versões S.I.G.E — linha 1.x (pré-lançamento)

> Preservado em 07/12/2026. A partir da v2.90 o sistema entra como **Lançamento oficial**; este arquivo guarda todo o histórico anterior para consulta/rollback.

## V 1.46 — 19/10/2026

- Nova aba Notificações, que abre ao entrar no sistema: ações não iniciadas, atrasadas e perto do vencimento (7 dias). No login do ergonomista/Administrador, lista também as análises (AEP/AET) dos clientes faltando informações ou fotos. O menu mostra um contador de pendências.
- Laudo (AEP/AET): emissão sem trava de tamanho e sem os dois campos de upload manual (o arquivo gerado é anexado sozinho). Informações cadastrais padronizadas (razão social em MAIÚSCULO; unidade e endereço em Primeira Maiúscula; abrangência como cadastrada). 7.2 sem a tabela norma/ferramenta; 7.3 lista os fatores de cada grupo; item 7.4 (Guias) removido; 8.3 passou a “Recomendações e evolução do risco”; fotos sem legenda; tabela de ações não deixa mais o cabeçalho órfão (corrige “fator sem ação” por quebra de página); item 10 com colunas Ação/Setor/Fator/Tipo/Descrição (sem responsável/prazo/situação); Referências no fim, em página própria.
- Correção crítica: duas empresas não podem mais ter o mesmo código interno (gerado do nome). Antes, nomes parecidos (ou a mesma empresa recadastrada) acabavam compartilhando o código e os dados se misturavam — excluir uma afetava a outra. Agora o sistema bloqueia a criação com código duplicado e pede um nome um pouco diferente. (Empresas que já tinham sido mescladas por esse problema precisam ser recadastradas.)
- Tamanho de arquivo liberado para laudos (AEP e AET) e arquivos da AET: o limite de 15MB/20MB do sistema foi praticamente removido (vale para o envio manual e para o laudo final gerado). Resta apenas o teto da plataforma de hospedagem (~100MB por envio), que não depende do SIGE.
- Importar AEP: o PDF do sistema anterior passa a ser transcrito por completo e automaticamente — dados do posto, fotos, fatores de risco com a graduação (criticidade, probabilidade, pontuação e graduação) e as recomendações (eliminação vira Engenharia; administrativas/organizacionais viram Organizacional). Corrigida a leitura da tabela de risco (cabeçalho quebrado em duas linhas) que fazia o fator entrar sem a graduação. Saíram as opções da tela: tudo entra de uma vez, e o PDF antigo não fica guardado no sistema.
- Geração de laudos (AEP e AET) tolerante a falhas: quando a cópia local das bibliotecas (vendor/libs) não está publicada, o SIGE busca jsPDF, Chart.js, SheetJS, pdf.js e o leitor de QR automaticamente no CDN — fim do erro “A biblioteca de geração de PDF não carregou” ao gerar o laudo.

## V 1.45 — 16/10/2026

- Importação de AEP/AET em PDF mais robusta: o leitor de PDF é carregado sob demanda, tentando a cópia local e, se faltar, o CDN — fim do erro “O leitor de PDF não carregou” quando a biblioteca não tinha carregado na abertura.

## V 1.44 — 16/10/2026

- Rostos anonimizados nas fotos da AET (editor já tinha; agora também nas fotos importadas de AET em Word/PDF) e nas fotos importadas do laudo antigo da AEP — automaticamente, sem conferência por foto nos lotes de importação.

## V 1.43.1 — 15/10/2026

- Correção: a tela de login volta a abrir mesmo que os gráficos não carreguem. Antes o sistema travava com “Chart.js não carregou” e nem o login aparecia; agora abre normalmente e só os gráficos afetados mostram “Gráfico indisponível”.

## V 1.43 — 15/10/2026

- Correção: o sistema não depende mais de um CDN externo (cdnjs). As bibliotecas (Chart.js, jsPDF, Excel, PDF, QR) passaram a ser servidas pelo próprio SIGE — fim do erro “Chart.js não carregou” em redes que bloqueiam o cdnjs.

## V 1.42 — 15/10/2026

- Importar AEP: só o PDF do sistema anterior — o SIGE lê tudo (fotos, fatores e recomendações) e transcreve; eliminação vira ação de Engenharia e medidas administrativas viram Organizacional; depois abre a conferência posto a posto.
- Absenteísmo: modelo + importação por Excel (vários atestados); sem o campo Atividade; com Nome e Matrícula do colaborador. HHT/Taxa de frequência e Restritos também importam por Excel.
- Gestão de Absenteísmo: gráfico mês a mês de atestados e dias perdidos; Plano de Ação do Absenteísmo próprio (por mês) com gráfico de evolução; e botão “Gerar análise crítica” (PDF + Word) cruzando absenteísmo, riscos ergonômicos e ações concluídas.
- Ergonomista (Consultor) cadastra e edita empresas (só o Administrador exclui).
- Correções: Coordenação com largura e sub-aba corretas; Administrador vê todo o conteúdo mesmo em empresas com poucos serviços; filtros voltam ao serem limpos; empresa de exemplo ElevaLife agora com Riscos Psicossociais.

## V 1.41 — 15/10/2026

- Importar AEP numa opção só: escolha a planilha (Excel) e o laudo (PDF) e clique em “Importar e comparar” — o SIGE importa a planilha e abre a conferência do laudo para comparar posto a posto.
- Lixeira de empresas: excluir manda para a lixeira (restaurável). Em Cadastro Empresa › “Lixeira de empresas” dá para restaurar ou excluir definitivamente; empresas na lixeira há mais de 30 dias são apagadas automaticamente.
- Papéis: Administrador vê tudo; Ergonomista (Consultor) vê só as empresas e serviços vinculados; Cliente vê as abas de serviço (com mensagem nas não contratadas). Gestão de Riscos e Plano de Ação ficam sempre disponíveis.
- Ao criar empresa (no cadastro ou ao subir AET/AEP) abre o Cadastro Empresa para preencher os dados e escolher os serviços.
- Fator de risco: primeiro o grupo, depois só os fatores daquele grupo (na AET “Outros” continua junto aos grupos). No Inventário os grupos abrem ao clicar.
- Coordenação com sub-aba “Contabilidade de tempo”. AEP, AET e Psicossocial com telas um pouco mais largas e legíveis.

## V 1.40 — 14/10/2026

- Nova aba Coordenação (só Administrador): contabilidade de tempo por login — quanto cada ergonomista levou para cadastrar cada entidade (empresa, colaboradores, etc.) e para fazer as AEP/AET. Mede o tempo ativo de edição e o ciclo de vida (do início à finalização).
- Gestão de Riscos: gráfico de cobertura no topo (abaixo dos filtros) com quantos postos estão cadastrados e quantos já foram avaliados; na origem Psicossocial, mostra GHEs cadastrados × avaliados.
- AEP → “Gerar AET”: botão na lista de Avaliações que cria uma AET a partir da AEP; o ergonomista escolhe quais fatores de risco vão para a AET. A AEP continua como está; a AET nasce preenchida com o que dá para aproveitar (posto, fator, consequência, segmento, fonte, severidade, probabilidade e graduação).

## V 1.39 — 13/10/2026

- Revisão de segurança (pen test): limite de requisições nos endpoints públicos, link de redefinição de senha só pelo domínio oficial, API pública de escrita passando pelas regras de negócio, escape de HTML nos e-mails e endurecimento de configuração (CSP, política de senha).
- Teste de estresse: correção do ponto que travava empresas muito grandes (índice do Plano de Ação por fator) e limite de tamanho do corpo das requisições.

## V 1.38 — 09/10/2026

- AET: o ergonomista escolhe, na janela da ferramenta, seguir o risco da ferramenta ou informar a probabilidade; resultado no topo da janela, atualizado a cada campo, com prévia do risco do fator.
- AET: uma ferramenta por fator (vários fatores por atividade); lista única de fatores de risco, sem o passo do grupo.
- AET e AEP: unidade, setor / GHE, posto e cargo novos criados no próprio formulário (“+ Cadastrar novo…”).
- AET: botão Duplicar, com empresa, unidade, setor, posto e cargo editáveis na cópia.
- Ferramentas revisadas pela planilha de metodologias: REBA bilateral (um segmento), Checklist OCRA tradicional (força somada, postura por segmento, estereotipia, complementares, frequência sem interrupções e recuperação calculada), ICE (calor e itens críticos), Checklist NR-17 (percentual sobre os 48 itens), KIM empurrar/puxar (combinações críticas), Checklist OCRA (mãos acima da cabeça) e imagens de apoio (tronco do REBA, medidas do NIOSH).
- Fotos sem limite de quantidade, com “+ Adicionar mais fotos”, e rostos anonimizados antes do envio (detecção automática no aparelho, conferência, desfoque ou tarja).
- Ações da AET com imagens de exemplo (opcional); na eliminação, a foto da nova situação é obrigatória ao concluir e passa a ser a foto da atividade.
- Gestão do Plano de Ação: gráficos “Todas as ações” e “Postos Críticos” (saiu o Status do Inventário), respondendo também aos filtros da lista; Excel do Plano corrigido (topo e lista).
- Aviso de serviço não contratado também em Psicossocial e Restritos, orientando a procurar o gestor do contrato ElevaLife.
- Mais contraste nos textos.
- AEP: sem ferramentas ergonômicas e sem certificados de calibração no laudo; o laudo da AEP traz só a AEP e o da AET só a AET (riscos e ações seguem juntos na gestão); “Salvar e continuar editando” no Inventário.
- Importar AET: campos obrigatórios ausentes sobem com “ATUALIZAR INFORMAÇÕES”.

## V 1.37 — 09/10/2026

- Ferramenta ergonômica recomendada para cada fator de risco: na AET, botões com as ferramentas indicadas (★ a mais indicada) que aplicam a ferramenta com um clique, e a lista “+ Aplicar ferramenta…” com as recomendadas primeiro; no checklist da AEP, as ferramentas indicadas para a avaliação aprofundada.
- Recomendações padronizadas de ações por fator e nível de risco, na AEP e na AET (os 42 fatores da ISO/TS 20646 e o fator “Outro”), na ordem da hierarquia de controle, com tipo e complexidade; “+ Usar” inclui a ação e “+ Outra ação (digitar)” mantém a ação livre do ergonomista.
- Laudo da AET: o memorial de cálculo de cada ferramenta traz os dados preenchidos (cada campo e a resposta), o cálculo e o resultado.
- Ação da AET: o e-mail ao responsável (atribuição e lembretes) leva a(s) foto(s) da atividade; fotos grandes da AET são reduzidas no envio.
- Plano de Ação: “✕ Excluir responsável e prazo” em cada ação.
- Excluir uma empresa apaga todos os dados dela (cadastros, AEP, AET, Inventário, Plano de Ação, laudos, arquivos e Riscos Psicossociais); dados de empresas excluídas antes desta versão deixam de aparecer e podem ser apagados em Cadastro Empresa › Cliente › “Dados de empresas excluídas”.

## V 1.36 — 09/10/2026

- Riscos Psicossociais: cópia de segurança das respostas do HSE-IT em Excel (anônima: unidade, setor/GHE, data e as 35 respostas), em Diagnóstico organizacional.
- Migração do laudo da AEP do sistema anterior (PDF), em AEP › Importar Excel: completa as AEPs da planilha com fotos (resolução original), jornada, pausas, características, histórico, descrições da atividade e do setor; cria os fatores que faltam e leva as ações ao Plano de Ação; guarda o PDF antigo no histórico de laudos. Conferência posto a posto, com a AEP ligada (sugerida) e sem duplicar ao rodar de novo.

## V 1.35 — 08/10/2026

- Menu na ordem AEP, AET, Psicossocial, Gestão de Riscos, Gestão do Plano de Ação, Gestão de Absenteísmo, Gestão de Restritos, Cadastro Empresa, Cadastro Interno e Ajuda. Usuários virou sub-aba do Cadastro Interno; a aba Configurações saiu.
- Serviços contratados no cadastro da empresa com todas as abas (AEP, AET, Psicossocial, Gestão de Riscos, Plano de Ação, Absenteísmo e Restritos).
- AEP com sub-abas Avaliações, Laudos, Importar Excel e Editor de texto; o Inventário de Riscos passa a ser consultado na Gestão de Riscos. AET com sub-abas AETs, Laudos, Importar AET e Editor de texto (texto igual ao do laudo).
- Gestão de Riscos: filtro de origem no topo; Risco Global dos Postos e Inventário em rosca com o total no centro e texto explicativo; Evolução mensal abaixo do risco por setor, com o total de cada mês e, ao clicar, os fatores por graduação, os reduzidos (de/para) e os eliminados; tabela do Inventário. Saíram Inventário - Prazos e AET - Arquivos anexados.
- Gestão do Plano de Ação: filtro de origem no topo (vale para gráficos e lista) e lista com texto quebrando dentro das colunas.
- Laudos da AEP e da AET com recorte em cascata (empresa toda, unidade, setor, cargo, posto), histórico dos emitidos e os certificados de calibração no próprio arquivo (PDF ou imagem, página a página).
- Importar AET em Word ou PDF (modelos variados), com conferência, cadastro do que falta e abertura no editor da AET.
- Imagens de referência das ferramentas ergonômicas (planilha de ferramentas) junto de cada campo.
- Certificado de calibração com validade obrigatória e e-mail aos Administradores 30 dias antes de vencer.

## V 1.34 — 08/10/2026

- Módulo AET completo: AET por posto de trabalho e cargo, com organização, demandas cognitivas, posto (foto geral), ambiente e medições, ciclo e cargas, e atividades com descrição, fotos, fatores de risco (ISO/TS 20646 ou outro) e ações.
- 18 ferramentas ergonômicas da planilha com as métricas e o memorial de cálculo; mais de uma ferramenta por fator. Com tempo de exposição a ferramenta define o risco; sem, a severidade é cruzada com a probabilidade (exposição) na matriz do cliente.
- Riscos da AET no Inventário de Riscos e ações no Plano de Ação com a origem AET; reabrir a AET recalcula o risco e registra no histórico.
- Laudo da AET (PDF e Word) no padrão dos laudos do sistema, com foto geral e fotos por atividade, abrangência pelo filtro (empresa, unidade, setor / GHE, cargo ou posto), certificados do Cadastro Interno, QR Code e textos no Editor de Texto.

## V 1.33 — 08/10/2026

- Gestão de Risco como cenário de todos os riscos (AEP, AET e Psicossocial), sem indicadores de ações; novos gráficos AEPs e AETs realizadas mês a mês. Saíram Top Setores - Riscos em Aberto e Laudos e Certificados por Tipo.
- Plano de Ação logo depois da Gestão de Risco, com os indicadores das ações e o Status do Inventário de Riscos, e a lista de todas as ações no formato do antigo plano do Psicossocial (filtros, resumo por status, prazo, responsável e e-mail na própria linha, coluna Origem).
- E-mail do responsável liberado só depois do prazo; ao informar o e-mail, o aviso sai automaticamente; sem e-mail, o responsável não recebe mais nada.
- Cadastro Interno: o Editor de Texto vem primeiro e abre direto no texto do laudo.

## V 1.32 — 08/10/2026

- Matriz 5x5 Gerdau com os nomes e as definições do cliente: probabilidade Muito Baixa a Muito Alta, severidade Brando a Muito Crítico e graduações Irrelevante, Tolerável, Moderado, Alto e Intolerável, no Inventário, nas ações, nos laudos da AEP e do Psicossocial e nos indicadores.
- Ações: "Reduz o risco para" com as graduações da matriz cadastrada no cliente.
- Editor de Texto: cada campo mostra exatamente o texto que sai no laudo, com a marca "alterado" e o botão "Restaurar padrão".
- Laudo da AEP: severidade sem citar doenças; "severidade" no lugar de "gravidade" nos textos da matriz.

## V 1.31 — 08/10/2026

- Segmentos "Não identificado" e "Psicossocial" em todas as escolhas de segmento (Inventário, Absenteísmo e Restritos) e nos gráficos (Psicossocial com o ícone de cérebro).
- Inventário: o segmento acometido passa a ser do fator (sai da ação); "Gravidade" passa a se chamar Severidade.
- Ações: tipo, ação escrita e marcação "Esta ação vai reduzir ou eliminar o risco" com a graduação esperada. Responsável, prazo e status só no Plano de Ação; concluir exige evidência.
- Reavaliação do risco ao concluir uma ação redutora (AEP e AET): nova Probabilidade e Severidade ou Risco eliminado, com histórico completo do fator (coluna Evolução do risco).
- Gestão de Risco: novo gráfico Evolução mensal dos riscos (fatores por graduação mês a mês, eliminados e reduzidos), clicável.
- Laudo da AEP: em cada fator, risco do fator, probabilidade, severidade e segmento acometido; ações com tipo e efeito no risco; riscos eliminados do posto; seção 10 Plano de ação e evolução dos riscos. O laudo mostra sempre o risco mais atual.
- Plano de Ação: coluna Revisão do laudo (as ações recebem a revisão do laudo em que apareceram).
- Riscos Psicossociais: reaplicação do projeto (cada aplicação com coleta, ISO 45003, taxa de frequência, análise e laudo próprios); Mapa de Risco e Inventário sempre da aplicação mais recente; ações anteriores ficam como histórico. Laudo com a aplicação, comparativo entre aplicações e QR Code de validação.

## V 1.30 — 08/10/2026

- Padrão único de laudo ElevaLife (js/laudo-padrao.js): AEP e Riscos Psicossociais com a mesma capa, sumário, cabeçalho com código e revisão, rodapé "Página X de Y", títulos, assinaturas, ciência do cliente e validação por QR Code.
- Laudo psicossocial também em Word (.docx) e registrado no histórico de laudos do cliente (AEP › Laudos), com código de verificação e impressão digital SHA-256 conferíveis em /verificar.
- Cores padronizadas em todo o sistema, nos laudos e nas planilhas: risco (muito baixo/trivial azul-claro, baixo verde, moderado amarelo, alto vermelho, muito alto/altíssimo roxo) e situação das ações (não iniciada laranja, em andamento amarelo, atrasada vermelho, concluída verde).
- Laudo da AEP: panorama e diagnóstico pelas graduações da matriz do cliente (ex.: Muito Baixo e Altíssimo na 5x5); tabela da matriz com as pontuações de cada graduação e a nota de que a graduação vem da célula da matriz; números do plano por situação nas cores padrão; na conclusão, quadro-resumo dos postos com os fatores determinantes e contagem de fatores por graduação em cada grupo da ISO/TS 20646 (melhorias trazidas do laudo psicossocial).
- Status da ação: com prazo definido e não vencido, a ação aparece como Em andamento também nos indicadores.

## V 1.29 — 08/10/2026

- Plano de Ação único e independente (menu próprio): recebe as ações da AEP e do Psicossocial (AET quando o módulo existir), com a coluna Origem. Aqui se definem responsável, e-mail, prazo, conclusão e evidência; status e e-mail automáticos. A aba Plano de ação do módulo Psicossocial saiu: a escolha das ações e as ações já realizadas ficam na Análise de risco.
- Gestão de Risco: o risco do posto passa a ser a maior graduação entre os seus fatores (AEP, Psicossocial e AET), no lugar do Mapa de Risco manual de 12 notas. Gráficos continuam clicáveis.
- Filtro único com a nova Origem (AEP, AET ou Psicossocial) e o rótulo Setor / GHE.
- Absenteísmo, HHT / Taxa de frequência e Restritos foram para o Cadastro Cliente; a aba Registro deixou de existir. Absenteísmo com segmento corporal geral (sem direito/esquerdo) e diagrama ajustado.
- AET com aba própria, preparada para o módulo em desenvolvimento.
- Laudo da AEP: risco do posto (maior graduação dos fatores) em cada posto e na metodologia.

## V 1.28 — 08/10/2026

- Filtro geral: o filtro Cliente mostra só os clientes vinculados ao usuário, e todas as abas respondem a ele, inclusive Riscos Psicossociais (com um cliente filtrado, abre a página dele).
- Menu reorganizado: Cadastro Cliente no topo (Cliente, Unidade, Setor / GHE, Colaboradores, Cargo, Posto de Trabalho, Atividade); nova aba Cadastro Interno (Certificado de calibração, Editor de texto, Ergonomistas); nova aba AEP (Avaliações, Inventário de Riscos e Laudos).
- AEP por posto e cargo, sem atividade, com número por cliente (AEP-001…), data e ergonomista do cadastro e da última atualização, histórico de atualizações e "Mais detalhes" reformulado. Avaliações antigas do mesmo posto e cargo são juntadas em uma só.
- Inventário: fator "Ruído inadequado"; lista padrão de consequências por fator; nada é salvo com campo em branco; repetir um fator com todas as informações, com contador de cadastros. Ações sem responsável/e-mail/prazo (ficam no Plano de Ação), risco atual automático e opção de ação organizacional / de controle quando não reduz a graduação.
- Laudo: emissão pelo cliente do filtro geral, com histórico de laudos emitidos e abrangência (empresa toda, unidade, setor, cargo ou posto); cada posto traz o número da AEP e a data da última atualização.

## V 1.27 — 07/10/2026

- SIGE e Riscos Psicossociais viram um pacote único: um só cadastro de empresa (com os serviços contratados e a matriz de risco), Setor / GHE, Colaboradores e Ergonomistas no Cadastro do SIGE.
- Abas de serviço não contratado continuam no menu, com o aviso para procurar o time de especialistas da ElevaLife.
- Riscos Psicossociais: Diagnóstico organizacional (ISO 45003 + taxa de frequência), Análise de risco com resumo por fator e gráfico com filtros, graduação pela matriz do cliente; riscos e ações levados ao Mapa de Risco, Inventário de Riscos e Plano de Ação do Registro (cada linha conta 1).
- Usuários: uma lista única de empresas vinculadas (ergonomista e cliente só acessam as suas). O cliente não acessa o Cadastro e, no Registro, só consulta e baixa em Excel. Botão Baixar Excel em cada aba do Cadastro e do Registro. Plano de ação em Excel mais enxuto e prazo em branco quando não informado.

## V 1.25 — 07/10/2026

- Riscos Psicossociais com subabas no menu lateral (Cadastro de empresa, Colaboradores, Checklist ISO 45003, HSE-IT, Severidade, Probabilidade, Análise de risco, Plano de ação, Laudo, Ergonomistas e Editor de texto), ocupando a tela inteira; acesso por perfil (Administrador, Ergonomista e Cliente); plano de ação com prazo, responsável e e-mail, aviso automático por e-mail ao responsável e gráfico de status; laudo emitido em PDF com textos editáveis no Editor de texto; gráficos no padrão do SIGE.

## V 1.24 — 07/10/2026

- Riscos Psicossociais preparado para empresas com até 10 mil colaboradores: listagens paginadas, envio do questionário à prova de queda de conexão (sem perder nem duplicar respostas), novas tentativas automáticas, importação mais rápida, exclusão de empresa em lotes no servidor e cópia de segurança dos dados em JSON.

## V 1.23 — 07/10/2026

- Riscos Psicossociais: sumário do laudo já preenchido com os títulos, conclusão detalhada pela nova metodologia (grupos ocupacionais e quantidade de fatores por graduação), referências bibliográficas ampliadas e movidas para o final do documento.

## V 1.22 — 06/10/2026

- Riscos Psicossociais: texto do laudo mais natural na análise de cada fator (sem a conta da severidade final) e graduação do risco de cada fator em tabela (probabilidade, severidade e graduação); matriz 4 × 4 igual ao modelo ElevaLife.

## V 1.21 — 06/10/2026

- Riscos Psicossociais: ao abrir a aba, o menu lateral do SIGE é recolhido e o módulo ocupa a largura toda da tela (layout de computador também em notebooks).

## V 1.20 — 06/10/2026

- Riscos Psicossociais: a planilha do plano de ação deixa de ter a aba Resumo por GHE.

## V 1.19 — 06/10/2026

- Riscos Psicossociais: no laudo, o resultado geral da empresa segue o mesmo padrão dos GHEs (interpretação por fator, quadro-resumo e graduação).

## V 1.18 — 06/10/2026

- Riscos Psicossociais: matriz 5 × 5 igual ao modelo ElevaLife (inclui a célula de risco trivial).

## V 1.17 — 06/10/2026

- Riscos Psicossociais: novo padrão de cores das graduações (muito baixo/trivial azul claro, baixo verde, moderado amarelo, alto vermelho, muito alto roxo), laudo com interpretação de probabilidade, severidade e graduação por fator e quadro-resumo por GHE, e plano de ação em Excel com probabilidade e severidade do fator.

## V 1.16 — 06/10/2026

- Riscos Psicossociais: severidade conforme o Manual SIF ElevaLife (SIF fixa por domínio, Severidade Final = SIF × 0,75 + EOaj × 0,25, evidência organizacional ajustável por GHE), matriz de risco 5 × 5 e referências do manual no laudo.

## V 1.15 — 06/10/2026

- Riscos Psicossociais: nova metodologia de severidade (SIF de cada fator do HSE cruzada com a evidência organizacional obtida da taxa de frequência), classificação de risco por fator e por GHE, tela em formato de computador com as etapas em ordem de preenchimento, referências bibliográficas editáveis e ajustes de texto no laudo.

## V 1.14 — 06/10/2026

- Novo módulo Riscos Psicossociais (versão de testes): coleta do questionário HSE-IT por QR code com matrícula (resposta única e anônima), checklist ISO 45003 respondido pelo gestor do contrato, análise de risco (matriz 4x4 ou 5x5) com a taxa de frequência por GHE, plano de ação com a Biblioteca Mestre de 450 ações e relatório em Word gerado automaticamente.

## V 1.13 — 06/10/2026

- Importação única do histórico do sistema anterior: ao importar o relatório de Inventário de Riscos, o SIGE cria os cadastros que faltam, a Avaliação Ergonômica (AEP) de cada posto/cargo (reaproveitando as que já existem) e grava os fatores de risco, tudo conferido numa única prévia. Se a planilha de inventário for escolhida na tela de AEP, o sistema redireciona sozinho para essa importação.

## V 1.12 — 06/10/2026

- Importação da Avaliação Ergonômica (AEP): se a planilha for um Inventário de Riscos (traz Grupo, Fator, Criticidade, Probabilidade…), a prévia avisa para usar AEP › Inventário de Riscos (AEP) › Importar Excel, onde os fatores de risco são lidos.

## V 1.11 — 06/10/2026

- Importações do Inventário de Riscos e da AEP: Atividade e Data (da identificação / da avaliação) deixam de ser obrigatórias. Planilhas do sistema anterior que não trazem essas colunas entram com esses campos em branco; se quiser, informe um valor para as linhas sem dado na própria prévia.

## V 1.10 — 06/10/2026

- Importação do Inventário de Riscos do sistema anterior (AEP › Inventário de Riscos › Importar Excel): lê o relatório exportado, sem perder o histórico. A Graduação do Risco é mantida como veio do sistema anterior; as linhas em que difere da matriz do S.I.G.E. ficam marcadas na prévia. As ações do sistema anterior ficam no registro e podem ser convertidas em ação do Plano de Ação.
- Em todas as importações, quando Cliente, Unidade, Setor, Posto, Cargo ou Atividade não existem no Cadastro, a prévia oferece criá-los automaticamente (Cliente só pelo Administrador), com a lista do que será criado.
- Revisão antes de gravar: linhas duplicadas (idênticas ou parecidas, no arquivo ou já no sistema), nomes parecidos escritos de formas diferentes (ex.: "Montador I, II, III" e "Montador I, II e III") e correspondência de valores de lista (ex.: "Leve" = "Baixa"). Há ainda valores padrão editáveis para o que a planilha não traz (Atividade, Data) e o relatório de revisão em Excel.

## V 1.9 — 06/10/2026

- O Editor de Texto (Cadastro) passa a cobrir todo o Laudo: capa, títulos das seções, apresentação, fundamentação, metodologia, tabelas de apoio, escalas, interfaces, medidas, referências, conclusão e texto de validação. Campo vazio utiliza o texto padrão e o PDF sai igual ao anterior enquanto nada for alterado.
- "Gerar Laudo" passa a produzir o PDF e o documento em Word (.docx) editável, a partir do mesmo texto. Na lista de Laudos há o botão "⬇ Word". Os dois arquivos ficam anexados ao registro.
- Os cabeçalhos das colunas das tabelas e alguns rótulos estruturais seguem fixos no sistema.

## V 1.8 — 05/10/2026

- Importação do histórico de AEP por planilha Excel (AEP › Avaliações (AEP)): modelo para baixar, reconhecimento automático de colunas comuns, mapeamento manual, prévia com a situação de cada linha e confirmação antes de gravar.
- Avaliações com o mesmo posto, cargo, atividade e data são atualizadas, sem duplicar. Fotos não são importadas.

## V 1.7 — 05/10/2026

- Revisão de segurança: convites passam a respeitar o perfil de quem convida (Consultor convida apenas UsuarioCliente, para as próprias empresas) e não alteram contas já ativas.
- Login com limite de tentativas (bloqueio temporário após 5 senhas incorretas) e intervalo mínimo entre pedidos de redefinição de senha.
- Laudo, Cadastro de Cliente, Ergonomistas, Modelo de laudo e Certificados passam a ser gravados apenas por Administrador ou Consultor; usuários-cliente continuam com acesso de leitura.
- Envio de arquivos com conferência do conteúdo e proteção reforçada de caminho; leitura de PDF (AET) endurecida; páginas de documentação interna deixam de ser públicas.

## V 1.6 — 05/10/2026

- Importação por Excel em HHT / Dias Úteis e Restritos (Compatíveis): modelo para baixar, leitura da planilha, prévia com situação de cada linha (novo, atualiza, sem alteração, erro) e confirmação antes de gravar.
- Registros existentes são atualizados em vez de duplicados; linhas com erro são rejeitadas, com relatório para download. "Baixar dados atuais" permite editar em lote no Excel.
- HHT / Dias Úteis passa a aceitar um único lançamento por Cliente, Unidade, Setor e mês, evitando soma em duplicidade na Taxa de Frequência.

## V 1.5 — 05/10/2026

- Revisão dos textos de Ajuda em linguagem técnica e padronizada: manual de uso com objetivo e perfis por seção, fluxos (BPMN) e dicionário de indicadores (botão "i" e Ajuda › Indicadores).
- Manual atualizado conforme as funcionalidades vigentes: ações por fator de risco, evidência na conclusão, emissão do laudo em uma etapa e verificação de autenticidade.
- Sem alteração de regras de cálculo, dados ou permissões.

## V 1.4 — 05/10/2026

- Tela de Laudo simplificada, de 17 para 12 campos visíveis. Código de verificação, hash, registros profissionais, emissor e texto são preenchidos automaticamente.
- Botão "Gerar Laudo" no rodapé do formulário: em uma única ação, gera o PDF, anexa o arquivo e registra o laudo. A opção "Salvar sem gerar" permanece disponível.
- Menus: Ergonomistas, Certificado Calibração e Editor de Texto passam de Registro para Cadastro (configurações). "Compatíveis" passa a "Restritos (Compatíveis)", em conformidade com o menu Gestão de Restritos.

## V 1.3 — 05/10/2026

- Laudo (AEP) redesenhado como documento oficial: formato A4 retrato, capa com o logotipo do cliente, sumário com links e marcadores, cabeçalho e rodapé com "Página X de Y" e código do documento.
- Metodologia ElevaLife incorporada ao laudo: apresentação, responsabilidade técnica, demanda, dados da empresa, fundamentação (ergonomia, NR-17, NR-01/GRO/PGR), etapas e PDCA, técnicas, ISO/TS 20646, guias de graduação, matriz de risco e referências. Os textos são editáveis em Cadastro Interno › Editor de Texto (campo vazio utiliza o texto padrão).
- Cada posto apresenta fotos, descrição da atividade, panorama, fatores com gravidade × probabilidade, ações por fator e risco previsto/realizado; o plano de ação e o risco residual encerram o documento.
- Nova tela Cadastro Interno › Ergonomistas (nome, formação, registro profissional e imagem da assinatura). O laudo utiliza o responsável técnico e o ergonomista executor selecionados.
- Última página com assinaturas, campo para o cliente e QR Code com código de verificação. A página pública sige-ergo.elevalife.com.br/verificar identifica a autoria e confere se o arquivo corresponde ao documento emitido. Para a verificação, o registro do Laudo deve ser salvo após a geração do PDF.

## V 1.2 — 05/10/2026

- Inventário de Riscos: cada fator passa a ter uma lista de ações, em substituição aos campos de texto "Ação para Eliminação" e "Ação Organizacional". Cada ação contém tipo, descrição (com sugestões), segmento corporal, redução prevista de risco, complexidade, responsável, prazo e status.
- Risco após a melhoria calculado: por segmento corporal, prevalece a ação que conduz ao menor nível; o fator assume o maior nível entre os segmentos. São apresentados o risco previsto (todas as ações) e o realizado (apenas as concluídas).
- Tipos de ação (Eliminação, Engenharia / Adequação e Organizacional) com nomes editáveis pelo Administrador em Configurações, válidos para todos os clientes.
- O responsável recebe e-mail ao ser designado, somente na criação da ação ou na troca do e-mail do responsável (sem reenvio a cada gravação).
- Evidência obrigatória (foto ou PDF) para a conclusão de uma ação, validada no servidor. O Administrador pode concluir sem evidência mediante justificativa e prazo; ele e o responsável recebem lembretes até a regularização.
- Registros anteriores permanecem inalterados; os textos antigos podem ser convertidos em ações com um clique, e as ações já concluídas continuam editáveis sem exigência de evidência.
- Correção: o histórico deixa de registrar alteração indevida quando apenas o tipo do valor muda (9 e "9").

## V 1.1 — 05/10/2026

- Filtros Ano e Mês passam a derivar das datas lançadas e a considerar apenas registros com data (Mapa de Risco, Avaliação, Inventário e Restritos ganharam campo de data).
- Datas em DD/MM/AAAA em todo o sistema, com calendário e máscara automática; exportações em Excel e histórico também seguem esse formato.
- Histórico de cada registro: autoria da criação e da edição, com data e hora registradas pelo servidor, disponível em "Mais detalhes" (campo a campo, com o valor anterior).
- Checklist do Inventário de Riscos: Fonte Geradora, Consequência, Medidas de Controle Existentes, Ação para Eliminação, Ação Organizacional e risco após a melhoria (graduação calculada).
- Redução de campos abertos: SLA em lista; e-mail do responsável validado e preenchido automaticamente; CNPJ, CEP e telefone com máscara; sugestões em Queixa Principal, Restrição Médica, Atividade Compatível e Emitido por.

## V 1.0 — 04/10/2026

- Primeira versão numerada do S.I.G.E, que consolida o pacote de melhorias de 04/10/2026.
- Coleta offline da Avaliação Ergonômica (AEP), com fotos, fila de envios e resolução de conflitos.
- Exclusão de dados com ou sem internet; fotos e arquivos são removidos junto com o registro.
- Endereço oficial sige-ergo.elevalife.com.br.
- Interface simplificada: os textos de apoio dos cards foram transferidos para o botão "i" e para esta Ajuda.
- Dicionário de indicadores de Gestão de Risco, Absenteísmo e Restritos (botão "i" e Ajuda › Indicadores).
- Correção: a graduação do Inventário de Riscos passa a considerar os níveis "Moderado", "Muito Baixo" e "Altíssimo" das matrizes.
- Correção: fatores marcados como "Não" no checklist deixam de compor os indicadores do Inventário.
- Correção: o card de Prazos do Inventário considera somente fatores em aberto.
- Nova tela Riscos Psicossociais (em construção).
- Nova página de Ajuda, com manual, fluxos BPMN, indicadores e histórico de versões.

