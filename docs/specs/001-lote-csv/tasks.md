# Tarefas — Conferência de chaves Pix em lote

Base: [SPEC-001](spec.md) e [plano técnico](plan.md). As tarefas T01–T06 estão na [validação avulsa](../002-validacao-avulsa/tasks.md).

Para comportamento novo, siga TDD em quatro passos. **Red** confirma a falha esperada. **Green** implementa o comportamento mínimo e confirma que o teste passou. **Diff** revisa as alterações com `git diff` e confere os critérios de aceite. **Commit** registra a tarefa em Conventional Commits. Faça a revisão antes de avançar.

Para código existente, os testes de caracterização podem passar na primeira execução. Nas tarefas de interface e documentação, as verificações indicadas são manuais. Os critérios usam a numeração da spec.

## Fase 3 — Processamento compartilhado de CSV

- [x] **T07 — Ler CSV com os dois separadores · Jéssica**
  - **Arquivos** `src/lote/leitura.js`, `tests/lote-leitura.test.js`.
  - **Aceite** 2.1.
  - **Ação** Implementar a primeira leitura de cabeçalhos e registros com vírgula ou ponto e vírgula, com ou sem BOM.
  - **Teste inicial** Esperar o mesmo cabeçalho e os mesmos valores em dois arquivos equivalentes, um com vírgula e o outro com ponto e vírgula e BOM.
  - **Verificação** Rodar `node --test tests/lote-leitura.test.js`.
  - **Commit** `feat(csv): le arquivos com virgula e ponto e virgula`

- [x] **T08 — Ler campos entre aspas · Jéssica**
  - **Arquivos** `src/lote/leitura.js`, `tests/lote-leitura.test.js`.
  - **Aceite** 2.1 e 2.6.
  - **Ação** Preservar conteúdo citado, inclusive separadores, aspas escapadas e quebras internas.
  - **Teste inicial** Ler um campo com separador, aspas escapadas e quebra de linha e esperar o valor e a quantidade de registros preservados.
  - **Verificação** Rodar os testes de leitura com ambos os separadores. Depende da tarefa 07.
  - **Commit** `feat(csv): interpreta campos entre aspas`

- [x] **T09 — Rejeitar planilhas com estrutura inválida · Jéssica**
  - **Arquivos** `src/lote/leitura.js`, `tests/lote-leitura.test.js`.
  - **Aceite** 2.6 e 2.9.
  - **Ação** Rejeitar CSV estruturalmente inválido e indicar a linha física quando identificável.
  - **Teste inicial** Esperar erros específicos para planilha sem a coluna `chave`, vazia, só com cabeçalho e com uma linha malformada.
  - **Verificação** Rodar os testes de leitura e conferir o número da linha quando aplicável. Depende das tarefas 07–08.
  - **Commit** `fix(csv): rejeita planilhas vazias e malformadas`

- [x] **T10 — Aplicar o limite antes de classificar as linhas · Jéssica**
  - **Arquivos** `src/lote/leitura.js`, `tests/lote-leitura.test.js`.
  - **Aceite** 2.7.
  - **Ação** Aplicar o limite configurável durante a leitura, antes de classificar.
  - **Teste inicial** Configurar limite de dois registros, aceitar dois e rejeitar três com mensagem que informa o limite.
  - **Verificação** Executar o teste de fronteira com quebra de linha dentro de aspas. Depende da tarefa 08.
  - **Commit** `feat(csv): aplica limite de registros na leitura`

- [x] **T11 — Classificar linhas e preservar chaves vazias · Rebecca**
  - **Arquivos** `src/lote/processamento.js`, `tests/lote-processamento.test.js`.
  - **Aceite** 2.1 e 2.2.
  - **Ação** Classificar cada registro e preservar células vazias com o motivo da spec.
  - **Teste inicial** Esperar duas linhas de resultado para um lote com CPF válido e célula vazia, com o CPF normalizado na primeira e o motivo `chave vazia` na segunda.
  - **Verificação** Rodar `node --test tests/lote-processamento.test.js`. Usar o contrato de saída da tarefa 07.
  - **Commit** `feat(csv): classifica linhas e preserva chaves vazias`

- [x] **T12 — Identificar múltiplas chaves na célula · Rebecca**
  - **Arquivos** `src/lote/processamento.js`, `tests/lote-processamento.test.js`.
  - **Aceite** 2.3.
  - **Ação** Identificar células que contêm mais de uma chave pelos separadores definidos na spec.
  - **Teste inicial** Esperar o motivo específico ao informar duas chaves reconhecíveis separadas por vírgula, ponto e vírgula ou quebra de linha dentro de uma célula. Um telefone com espaços continua sendo uma chave.
  - **Verificação** Rodar um caso para cada separador acordado. Depende da tarefa 11.
  - **Commit** `feat(csv): sinaliza multiplas chaves na mesma celula`

- [x] **T13 — Marcar duplicatas e gerar o resumo · Rebecca**
  - **Arquivos** `src/lote/processamento.js`, `tests/lote-processamento.test.js`.
  - **Aceite** 2.4 e 2.5.
  - **Ação** Marcar todas as ocorrências válidas repetidas e calcular os totais por tipo e validade.
  - **Teste inicial** Esperar que duas formas do mesmo CPF sejam marcadas, inclusive a primeira, e contabilizadas como válidas sem alterar o total de inválidas.
  - **Verificação** Rodar os testes de processamento. Depende da tarefa 11.
  - **Commit** `feat(csv): marca duplicatas e resume o lote`

- [x] **T14 — Serializar o CSV anotado · Rebecca**
  - **Arquivos** `src/lote/exportacao.js`, `tests/lote-exportacao.test.js`.
  - **Aceite** 2.1.
  - **Ação** Serializar os registros com o separador original e acrescentar as seis colunas previstas.
  - **Teste inicial** Esperar as colunas originais na mesma ordem, seguidas das seis colunas de resultado, com separador e aspas corretos.
  - **Verificação** Rodar `node --test tests/lote-exportacao.test.js`. Depende das tarefas 07 e 11.
  - **Commit** `feat(csv): exporta planilha com colunas de resultado`

- [x] **T15 — Aplicar as cinco máscaras na exportação · Rebecca**
  - **Arquivos** `src/lote/mascaramento.js`, `src/lote/exportacao.js`, `tests/lote-mascaramento.test.js`.
  - **Aceite** 3.5 e 4.6.
  - **Ação** Aplicar as máscaras da spec às colunas que exibem a chave durante a exportação.
  - **Teste inicial** Esperar as cinco máscaras definidas na especificação na coluna `chave` e nas colunas que exibem a chave, preservando os demais campos e o resumo.
  - **Verificação** Comparar a saída com e sem máscara do mesmo lote sintético. Depende da tarefa 14.
  - **Commit** `feat(csv): mascara chaves na exportacao`


## Fase 4 — Integração do lote na CLI e na Web

- [x] **T16 — Ligar o comando de lote à CLI · Rebecca**
  - **Arquivos** `src/cli.js`, `tests/cli-lote.test.js`.
  - **Aceite** 3.1, 3.3 e parte CLI de 4.4.
  - **Ação** Conectar o comando lote ao leitor, ao processamento e à exportação compartilhados.
  - **Teste inicial** Esperar CSV, resumo, aviso e código `0` para um lote com inválidas. Para arquivo inexistente, esperar diagnóstico e código `1`.
  - **Verificação** Capturar stdout, stderr e código com `node --test`. Depende das tarefas 09, 13 e 14.
  - **Commit** `feat(cli): processa lote CSV a partir de arquivo`

- [x] **T17 — Integrar modo estrito e limite da CLI · Rebecca**
  - **Arquivos** `src/cli.js`, `tests/cli-lote.test.js`.
  - **Aceite** 2.7 e 3.1–3.3.
  - **Ação** Usar o limite da CLI e implementar o código de saída do modo estrito.
  - **Teste inicial** Esperar código `2` com inválidas em modo estrito, preservando o resultado. Acima de 100 mil linhas, esperar recusa e saída vazia.
  - **Verificação** Verificar os códigos `0`, `1` e `2` em processos separados. Depende das tarefas 10 e 16.
  - **Commit** `feat(cli): aplica modo estrito e limite do lote`

- [x] **T18 — Exportar JSON e integrar a opção de máscara · Rebecca**
  - **Arquivos** `src/cli.js`, `src/lote/mascaramento.js`, `tests/cli-lote.test.js`.
  - **Aceite** 3.4 e 3.5.
  - **Ação** Serializar JSON com resultados e resumo e ligar a opção de máscara nos dois formatos.
  - **Teste inicial** Esperar JSON válido com resultado por linha e resumo. Com `--mascarar`, esperar máscaras em JSON e CSV.
  - **Verificação** Interpretar o JSON e comparar os campos com a exportação CSV. Depende das tarefas 15 e 16.
  - **Commit** `feat(cli): exporta lote em JSON e aplica mascara`

- [x] **T19 — Gravar a saída em arquivo · Rebecca**
  - **Arquivos** `src/cli.js`, `tests/cli-lote.test.js`.
  - **Aceite** jornada CLI e 2.6.
  - **Ação** Gravar a saída solicitada em arquivo temporário e publicar o resultado ao concluir.
  - **Teste inicial** Com `-o`, esperar arquivo completo para um lote válido e ausência de arquivo parcial para um lote malformado.
  - **Verificação** Usar um diretório temporário, ler o destino e conferir a limpeza dos arquivos intermediários. Depende da tarefa 16.
  - **Commit** `feat(cli): grava resultado do lote com arquivo temporario`

- [x] **T20 — Selecionar e processar o CSV localmente · Jéssica**
  - **Arquivos** `web/index.html`, `web/lote.js`, `web/lote-worker.js`.
  - **Aceite** 2.7 e 4.3.
  - **Ação** Enviar o arquivo ao processamento local da Web e aplicar o limite de registros.
  - **Teste inicial** Selecionar um CSV e esperar processamento local. Um arquivo com mais de 10 mil linhas deve ser recusado.
  - **Verificação** Conferir o limite no navegador e observar rede e console. Depende das tarefas 10 e 13.
  - **Commit** `feat(web): processa lote CSV no navegador`

- [x] **T21 — Exibir progresso e permitir cancelamento · Jéssica**
  - **Arquivos** `web/lote.js`, `web/lote-worker.js`, `web/index.html`.
  - **Aceite** 4.5.
  - **Ação** Reportar progresso, bloquear novo envio durante o lote e descartar o resultado parcial ao cancelar.
  - **Teste inicial** Iniciar um lote, esperar progresso em linhas e porcentagem e cancelar. Conferir botão desabilitado durante a execução e ausência de resultado parcial.
  - **Verificação** Repetir o fluxo e iniciar outro lote após cancelar. Depende da tarefa 20.
  - **Commit** `feat(web): mostra progresso e permite cancelar lote`

- [x] **T22 — Mostrar resumo e prévia filtrada · Jéssica**
  - **Arquivos** `web/lote.js`, `web/index.html`.
  - **Aceite** 2.5 e 4.2.
  - **Ação** Renderizar o resumo e até 50 linhas do filtro selecionado.
  - **Teste inicial** Processar mais de 50 resultados em um filtro e esperar contagens completas e somente as primeiras 50 linhas do filtro.
  - **Verificação** Trocar de filtro e conferir linhas e resumo. Depende da tarefa 20.
  - **Commit** `feat(web): mostra resumo e previa filtrada do lote`

- [x] **T23 — Baixar o CSV com mascaramento opcional · Jéssica**
  - **Arquivos** `web/lote.js`, `web/index.html`.
  - **Aceite** 4.2 e 4.6.
  - **Ação** Disponibilizar o CSV completo com ou sem máscara, conforme a opção escolhida.
  - **Teste inicial** Baixar com a opção desligada e ligada. Esperar todas as linhas nas duas saídas e a mesma máscara da CLI na segunda.
  - **Verificação** Comparar os downloads com a CLI para o mesmo arquivo. Depende das tarefas 15, 20 e 22.
  - **Commit** `feat(web): baixa CSV com mascaramento opcional`

- [x] **T24 — Medir o lote de 10 mil linhas · Jéssica**
  - **Arquivos** `docs/revisao.md` na etapa de revisão.
  - **Aceite** 2.8.
  - **Ação** Medir as duas interfaces no ambiente definido e registrar os resultados observados.
  - **Teste inicial** Executar o lote sintético no ambiente acordado. O critério falha com tempo igual ou superior a cinco segundos.
  - **Verificação** Registrar ambiente, entrada e tempo de cada interface. Depende da integração do lote.
  - **Commit** `docs(pix): registra medicao do lote de 10 mil linhas`


## Fase 5 — Documentação da entrega

- [x] **T25 — Documentar leitura CSV e lote Web · Jéssica**
  - **Arquivos** `docs/design.md`, `README.md`.
  - **Aceite** jornada Web e decisões de leitura.
  - **Ação** Documentar a leitura do CSV e o fluxo completo de lote na Web.
  - **Teste inicial** Seguir as instruções atuais para importar, acompanhar e baixar o resultado. A conferência falha onde um passo estiver ausente.
  - **Verificação** Rebecca reproduz o fluxo pelo README. Depende das tarefas 20–23.
  - **Commit** `docs(web): descreve leitura e uso do lote`

- [x] **T26 — Documentar abertura da Web e lote na CLI · Rebecca**
  - **Arquivos** `README.md`, `docs/design.md`.
  - **Aceite** jornada avulsa Web e jornada CLI.
  - **Ação** Documentar a abertura da Web e o comando de lote da CLI com exemplos.
  - **Teste inicial** Seguir o README para abrir a Web e executar o lote com as opções. A conferência falha onde faltar um procedimento ou resultado esperado.
  - **Verificação** Jéssica repete os comandos, incluindo `--strict` e `--mascarar`. Depende das tarefas 05 e 16–19.
  - **Commit** `docs(pix): documenta abertura da Web e comandos do lote`
