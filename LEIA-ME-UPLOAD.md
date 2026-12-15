# S.I.G.E — Pacote V 2.99.31 (upload GitHub)

Suba estes arquivos mantendo os caminhos. Pacote CUMULATIVO (inclui tudo ate a 2.99.30).

!!! ATENCAO: esta versao tem correcao de BACKEND (API). Inclui o arquivo:
    api/src/functions/arquivos.js
    O efeito dele so vale DEPOIS que a Azure terminar de publicar a API (Functions) -
    nao basta o Ctrl+Shift+R do navegador.

NOVIDADES:
- CORRECAO DO ERRO "Erro interno" ao salvar documento (aba Documentos): o container de blob
  "documentos-arquivos" e criado sob demanda, mas o createIfNotExists() nao incluia "documento"
  (so planoAcao/ergonomista/caseErgo). Por isso o container nunca era criado e o upload dava 500.
  Agora inclui "documento" nos dois caminhos (arquivo pequeno e em pedacos).
- Grafico "% Faturamento e % saldo": removida a linha de Meta 100% (fica so a cor: barra acima de
  100% vermelha, ate 100% verde).

Apos subir: aguarde o deploy da API terminar, depois Ctrl+Shift+R e teste o upload do documento.

Versao: indicadores 2.99.31 · sw sige-v246.
