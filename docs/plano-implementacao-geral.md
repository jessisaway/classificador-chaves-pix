# Plano técnico — Classificador de chaves Pix

## Escopo do Projeto

As specs de [validação avulsa](specs/002-validacao-avulsa/spec.md) e [lote CSV](specs/001-lote-csv/spec.md) definem a entrega. Ela inclui validação avulsa, processamento de CSV e mascaramento na CLI e na Web. O time escolheu a **variação A**: concluir o fluxo avulso nas duas interfaces, depois implementar o processamento compartilhado e integrar o lote à CLI e à Web.

## Direção técnica

- Manter JavaScript com módulos ES, Node.js na CLI e uma página estática em `web/`. As interfaces importam o núcleo e as mensagens. Para executar a Web localmente, servir a pasta do projeto de modo que o navegador tenha acesso aos módulos compartilhados.
- Colocar leitura, processamento e serialização do CSV em `src/lote/` e usar APIs nativas. A CLI cuida dos arquivos e das saídas do processo. A Web processa o arquivo no navegador com um Web Worker e usa um `Blob` para gerar o download.
- Usar `node --test` para verificar núcleo, CSV e CLI. Conferir a interface e o processamento local no navegador. Usar dados sintéticos em todas as verificações.

## Etapa 1 — Núcleo de validação · concluída

| Responsável | Trabalho entregue                                                                                                    |
| ----------- | -------------------------------------------------------------------------------------------------------------------- |
| **Jéssica** | Criou o contrato de `classificarChave(texto)` e implementou CPF, CNPJ numérico e EVP.                                |
| **Rebecca** | Implementou telefone, e-mail e a lista versionada de DDDs, e integrou os classificadores e suas mensagens ao núcleo. |

A CLI já usa o núcleo para os cinco tipos. A verificação automatizada e a comparação com a Web fazem parte da etapa 2.

## Etapa 2 — Concluir a validação avulsa · concluída

| Responsável | Tarefas                                                                                                                                                     | Verificação                                                                                                                                              |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Jéssica** | Criar os testes do núcleo e do comando `validar`. Reaproveitar a CLI existente e corrigir divergências encontradas nos próprios validadores.                | Rodar `node --test` com os critérios **1.1 a 1.20**. Conferir também o limite de 256 caracteres, os motivos em português e os formatos retornados.       |
| **Rebecca** | Criar a tela a partir do protótipo, exibir o aviso de dados sintéticos e ligar o formulário ao núcleo e às mensagens existentes. Conferir a abertura local. | Validar pelo botão e pelo Enter. Conferir o aviso e os estados de sucesso e erro (**4.1** e a parte Web de **4.4**).                                     |
| **As duas** | Comparar CLI e Web com as entradas da especificação.                                                                                                        | Para a mesma entrada, conferir tipo, validade e formatos ou motivo. Encerrar a etapa quando a paridade estiver verificada nos casos válidos e inválidos. |

### Tarefas detalhadas

#### 01. Cobrir CPF e CNPJ · Jéssica

- **Arquivos** `tests/documentos.test.js`, `src/core/documentos.js`.
- **Aceite** 1.1–1.5 e 1.15.
- **Teste inicial** Caracterizar máscaras, dígitos incorretos e repetidos e CNPJ alfanumérico. Os casos podem passar de saída porque o código já existe.
- **Verificação** Rodar `node --test tests/documentos.test.js`.
- **Commit** `test(pix): cobre validacao de CPF e CNPJ`

#### 02. Cobrir e-mail, telefone e EVP · Jéssica

- **Arquivos** `tests/email.test.js`, `tests/telefone.test.js`, `tests/evp.test.js`, `src/core/email.js`, `src/core/telefone.js`, `src/core/evp.js`.
- **Aceite** 1.6–1.14 e 1.17–1.18.
- **Teste inicial** Caracterizar normalização e mensagens para domínio sem ponto, DDI estrangeiro e EVP sem hífens. Corrigir somente divergências encontradas no código existente.
- **Verificação** Rodar os três arquivos com `node --test` e conferir as mensagens da especificação.
- **Commit** `test(pix): cobre email telefone e EVP`

#### 03. Cobrir a CLI avulsa · Jéssica

- **Arquivos** `tests/cli-avulsa.test.js`, `src/cli.js`.
- **Aceite** 1.16 e 1.19–1.20.
- **Teste inicial** Caracterizar a saída do comando com chave válida, texto desconhecido e espaços. Os casos podem passar de saída porque a CLI já existe.
- **Verificação** Rodar `node --test tests/cli-avulsa.test.js`.
- **Commit** `test(cli): cobre saida da validacao avulsa`

#### 04. Criar o formulário Web · Rebecca

- **Arquivos** `web/index.html`, `web/styles.css`.
- **Aceite** jornada avulsa e parte Web de 4.4.
- **Teste inicial** Abrir a página e procurar aviso, campo e botão. A verificação falha enquanto a página executável estiver ausente.
- **Verificação** Servir a pasta do projeto e abrir a página no navegador.
- **Commit** `feat(web): cria formulario de chave avulsa`

#### 05. Mostrar o resultado válido no navegador · Rebecca

- **Arquivos** `web/index.html`, `web/avulsa.js`.
- **Aceite** 1.1 e 4.1.
- **Teste inicial** Enviar `529.982.247-25` e esperar tipo CPF, validade e os dois formatos. O formulário inicial ainda não apresenta esse resultado.
- **Verificação** Comparar com a CLI e repetir com um caso válido de cada tipo. Depende da tarefa 04.
- **Commit** `feat(web): integra validacao avulsa ao nucleo`

#### 06. Mostrar erros e substituir o resultado anterior · Rebecca

- **Arquivos** `web/avulsa.js`, `web/index.html`.
- **Aceite** casos inválidos de 1.2–1.20 e paridade de 4.1.
- **Teste inicial** Após validar um CPF válido, enviar por Enter um CPF com dígito incorreto e esperar que a tela troque o resultado pelo erro com tipo CPF.
- **Verificação** Comparar CLI e Web para os casos inválidos da especificação. Depende da tarefa 05.
- **Commit** `fix(web): exibe erros da validacao avulsa`

## Etapa 3 — Implementar o processamento compartilhado de CSV · concluída

| Responsável | Tarefas                                                                                                                                                                                                                                                                                                                                                                            | Verificação                                                                                                                                                   |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Jéssica** | Ler CSV UTF-8 com ou sem BOM, preservar cabeçalho e separador, aceitar vírgula e ponto e vírgula e tratar campos entre aspas. Validar a coluna `chave`, a estrutura e o limite informado pela interface antes de classificar as linhas.                                                                                                                                            | Cobrir os critérios **2.1, 2.6, 2.7 e 2.9** com arquivos sintéticos. Conferir o erro de estrutura e a indicação de linha quando possível.                     |
| **Rebecca** | Classificar as linhas com o núcleo, tratar chave vazia e mais de uma chave na célula, marcar todas as ocorrências válidas repetidas pelo tipo e valor normalizado e gerar o resumo. Serializar preservando as colunas originais e acrescentando as seis colunas do critério **2.1**. Implementar na exportação as máscaras da especificação, inclusive na coluna original `chave`. | Cobrir os critérios **2.1 a 2.5**. Conferir as cinco máscaras e verificar que tipo, validade, motivos, duplicidade e contagens mantêm seus valores (**3.5**). |

Encerrar a etapa quando o mesmo processamento puder ser chamado pelas duas interfaces e os testes cobrirem leitura, resultado e falhas de estrutura.

### Tarefas detalhadas

#### 07. Ler CSV com os dois separadores · Jéssica

- **Arquivos** `src/lote/leitura.js`, `tests/lote-leitura.test.js`.
- **Aceite** 2.1.
- **Teste inicial** Esperar o mesmo cabeçalho e os mesmos valores em dois arquivos equivalentes, um com vírgula e o outro com ponto e vírgula e BOM.
- **Verificação** Rodar `node --test tests/lote-leitura.test.js`.
- **Commit** `feat(csv): le arquivos com virgula e ponto e virgula`

#### 08. Ler campos entre aspas · Jéssica

- **Arquivos** `src/lote/leitura.js`, `tests/lote-leitura.test.js`.
- **Aceite** 2.1 e 2.6.
- **Teste inicial** Ler um campo com separador, aspas escapadas e quebra de linha e esperar o valor e a quantidade de registros preservados.
- **Verificação** Rodar os testes de leitura com ambos os separadores. Depende da tarefa 07.
- **Commit** `feat(csv): interpreta campos entre aspas`

#### 09. Rejeitar planilhas com estrutura inválida · Jéssica

- **Arquivos** `src/lote/leitura.js`, `tests/lote-leitura.test.js`.
- **Aceite** 2.6 e 2.9.
- **Teste inicial** Esperar erros específicos para planilha sem a coluna `chave`, vazia, só com cabeçalho e com uma linha malformada.
- **Verificação** Rodar os testes de leitura e conferir o número da linha quando aplicável. Depende das tarefas 07–08.
- **Commit** `fix(csv): rejeita planilhas vazias e malformadas`

#### 10. Aplicar o limite antes de classificar as linhas · Jéssica

- **Arquivos** `src/lote/leitura.js`, `tests/lote-leitura.test.js`.
- **Aceite** 2.7.
- **Teste inicial** Configurar limite de dois registros, aceitar dois e rejeitar três com mensagem que informa o limite.
- **Verificação** Executar o teste de fronteira com quebra de linha dentro de aspas. Depende da tarefa 08.
- **Commit** `feat(csv): aplica limite de registros na leitura`

#### 11. Classificar linhas e preservar chaves vazias · Rebecca

- **Arquivos** `src/lote/processamento.js`, `tests/lote-processamento.test.js`.
- **Aceite** 2.1 e 2.2.
- **Teste inicial** Esperar duas linhas de resultado para um lote com CPF válido e célula vazia, com o CPF normalizado na primeira e o motivo `chave vazia` na segunda.
- **Verificação** Rodar `node --test tests/lote-processamento.test.js`. Usar o contrato de saída da tarefa 07.
- **Commit** `feat(csv): classifica linhas e preserva chaves vazias`

#### 12. Identificar múltiplas chaves na célula · Rebecca

- **Arquivos** `src/lote/processamento.js`, `tests/lote-processamento.test.js`.
- **Aceite** 2.3.
- **Teste inicial** Esperar o motivo específico ao informar duas chaves reconhecíveis separadas por vírgula, ponto e vírgula ou quebra de linha dentro de uma célula. Um telefone com espaços continua sendo uma chave.
- **Verificação** Rodar um caso para cada separador acordado. Depende da tarefa 11.
- **Commit** `feat(csv): sinaliza multiplas chaves na mesma celula`

#### 13. Marcar duplicatas e gerar o resumo · Rebecca

- **Arquivos** `src/lote/processamento.js`, `tests/lote-processamento.test.js`.
- **Aceite** 2.4 e 2.5.
- **Teste inicial** Esperar que duas formas do mesmo CPF sejam marcadas, inclusive a primeira, e contabilizadas como válidas sem alterar o total de inválidas.
- **Verificação** Rodar os testes de processamento. Depende da tarefa 11.
- **Commit** `feat(csv): marca duplicatas e resume o lote`

#### 14. Serializar o CSV anotado · Rebecca

- **Arquivos** `src/lote/exportacao.js`, `tests/lote-exportacao.test.js`.
- **Aceite** 2.1.
- **Teste inicial** Esperar as colunas originais na mesma ordem, seguidas das seis colunas de resultado, com separador e aspas corretos.
- **Verificação** Rodar `node --test tests/lote-exportacao.test.js`. Depende das tarefas 07 e 11.
- **Commit** `feat(csv): exporta planilha com colunas de resultado`

#### 15. Aplicar as cinco máscaras na exportação · Rebecca

- **Arquivos** `src/lote/mascaramento.js`, `src/lote/exportacao.js`, `tests/lote-mascaramento.test.js`.
- **Aceite** 3.5 e 4.6.
- **Teste inicial** Esperar as cinco máscaras definidas na especificação na coluna `chave` e nas colunas que exibem a chave, preservando os demais campos e o resumo.
- **Verificação** Comparar a saída com e sem máscara do mesmo lote sintético. Depende da tarefa 14.
- **Commit** `feat(csv): mascara chaves na exportacao`

## Etapa 4 — Integrar o lote à CLI e à Web · concluída

| Responsável       | Tarefas                                                                                                                                                                                                                                                                                                               | Verificação                                                                                                                                                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Rebecca · CLI** | Implementar `lote <arquivo>` com limite de 100 mil linhas e aviso de dados sintéticos. Ligar `-o`, `--json`, `--strict` e `--mascarar`. Enviar diagnósticos para stderr e usar arquivo temporário na gravação com `-o`.                                                                                               | Testar os códigos **0**, **1** e **2**, JSON com resultados por linha e resumo, exportação com máscara e erros sem saída parcial (**3.1 a 3.5** e a parte CLI de **4.4**).                                                          |
| **Jéssica · Web** | Implementar seleção de CSV com limite de 10 mil linhas. Exibir progresso em linhas e porcentagem, desabilitar o botão durante o processamento e permitir cancelamento. Exibir resumo, primeiras 50 linhas do filtro escolhido e download do arquivo completo. Integrar a opção de mascaramento, desligada por padrão. | Conferir progresso, cancelamento sem saída parcial, prévia, download e paridade do mascaramento com a CLI. Inspecionar rede e console durante o lote para verificar que o conteúdo permanece local e fora dos logs (**4.2 a 4.6**). |
| **As duas**       | Rodar o mesmo arquivo sintético na CLI e na Web e medir o lote de 10 mil linhas.                                                                                                                                                                                                                                      | Comparar resultados, resumo, duplicadas e exportações com e sem máscara. Registrar ambiente e tempo medido para a meta de **menos de cinco segundos** (**2.8**). Rodar `node --test`.                                               |

### Tarefas detalhadas

#### 16. Ligar o comando de lote à CLI · Rebecca

- **Arquivos** `src/cli.js`, `tests/cli-lote.test.js`.
- **Aceite** 3.1, 3.3 e parte CLI de 4.4.
- **Teste inicial** Esperar CSV, resumo, aviso e código `0` para um lote com inválidas. Para arquivo inexistente, esperar diagnóstico e código `1`.
- **Verificação** Capturar stdout, stderr e código com `node --test`. Depende das tarefas 09, 13 e 14.
- **Commit** `feat(cli): processa lote CSV a partir de arquivo`

#### 17. Integrar modo estrito e limite da CLI · Rebecca

- **Arquivos** `src/cli.js`, `tests/cli-lote.test.js`.
- **Aceite** 2.7 e 3.1–3.3.
- **Teste inicial** Esperar código `2` com inválidas em modo estrito, preservando o resultado. Acima de 100 mil linhas, esperar recusa e saída vazia.
- **Verificação** Verificar os códigos `0`, `1` e `2` em processos separados. Depende das tarefas 10 e 16.
- **Commit** `feat(cli): aplica modo estrito e limite do lote`

#### 18. Exportar JSON e integrar a opção de máscara · Rebecca

- **Arquivos** `src/cli.js`, `src/lote/mascaramento.js`, `tests/cli-lote.test.js`.
- **Aceite** 3.4 e 3.5.
- **Teste inicial** Esperar JSON válido com resultado por linha e resumo. Com `--mascarar`, esperar máscaras em JSON e CSV.
- **Verificação** Interpretar o JSON e comparar os campos com a exportação CSV. Depende das tarefas 15 e 16.
- **Commit** `feat(cli): exporta lote em JSON e aplica mascara`

#### 19. Gravar a saída em arquivo · Rebecca

- **Arquivos** `src/cli.js`, `tests/cli-lote.test.js`.
- **Aceite** jornada CLI e 2.6.
- **Teste inicial** Com `-o`, esperar arquivo completo para um lote válido e ausência de arquivo parcial para um lote malformado.
- **Verificação** Usar um diretório temporário, ler o destino e conferir a limpeza dos arquivos intermediários. Depende da tarefa 16.
- **Commit** `feat(cli): grava resultado do lote com arquivo temporario`

#### 20. Selecionar e processar o CSV localmente · Jéssica

- **Arquivos** `web/index.html`, `web/lote.js`, `web/lote-worker.js`.
- **Aceite** 2.7 e 4.3.
- **Teste inicial** Selecionar um CSV e esperar processamento local. Um arquivo com mais de 10 mil linhas deve ser recusado.
- **Verificação** Conferir o limite no navegador e observar rede e console. Depende das tarefas 10 e 13.
- **Commit** `feat(web): processa lote CSV no navegador`

#### 21. Exibir progresso e permitir cancelamento · Jéssica

- **Arquivos** `web/lote.js`, `web/lote-worker.js`, `web/index.html`.
- **Aceite** 4.5.
- **Teste inicial** Iniciar um lote, esperar progresso em linhas e porcentagem e cancelar. Conferir botão desabilitado durante a execução e ausência de resultado parcial.
- **Verificação** Repetir o fluxo e iniciar outro lote após cancelar. Depende da tarefa 20.
- **Commit** `feat(web): mostra progresso e permite cancelar lote`

#### 22. Mostrar resumo e prévia filtrada · Jéssica

- **Arquivos** `web/lote.js`, `web/index.html`.
- **Aceite** 2.5 e 4.2.
- **Teste inicial** Processar mais de 50 resultados em um filtro e esperar contagens completas e somente as primeiras 50 linhas do filtro.
- **Verificação** Trocar de filtro e conferir linhas e resumo. Depende da tarefa 20.
- **Commit** `feat(web): mostra resumo e previa filtrada do lote`

#### 23. Baixar o CSV com mascaramento opcional · Jéssica

- **Arquivos** `web/lote.js`, `web/index.html`.
- **Aceite** 4.2 e 4.6.
- **Teste inicial** Baixar com a opção desligada e ligada. Esperar todas as linhas nas duas saídas e a mesma máscara da CLI na segunda.
- **Verificação** Comparar os downloads com a CLI para o mesmo arquivo. Depende das tarefas 15, 20 e 22.
- **Commit** `feat(web): baixa CSV com mascaramento opcional`

#### 24. Medir o lote de 10 mil linhas · Jéssica

- **Arquivos** `docs/revisao.md` na etapa de revisão.
- **Aceite** 2.8.
- **Teste inicial** Executar o lote sintético no ambiente acordado. O critério falha com tempo igual ou superior a cinco segundos.
- **Verificação** Registrar ambiente, entrada, interface e tempo. Depende da integração do lote.
- **Commit** `docs(pix): registra medicao do lote de 10 mil linhas`

## Etapa 5 — Atualizar a documentação · concluída

O README já mostra como executar a CLI avulsa. Atualizar os arquivos à medida que cada fluxo for verificado.

| Responsável | Tarefas pendentes                                                                                                                                               |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Jéssica** | Atualizar o design do leitor CSV e da integração do lote Web, incluindo Worker, progresso e cancelamento. Acrescentar ao README o passo a passo do lote na Web. |
| **Rebecca** | Atualizar o design do processamento compartilhado, da exportação e da CLI de lote. Acrescentar ao README como abrir a Web e rodar o lote na CLI.                |
| **As duas** | Conferir se a implementação segue as especificações e as decisões registradas nos planos de cada funcionalidade. Conferir o README seguindo seus comandos e exemplos a partir da pasta do projeto.   |

### Tarefas detalhadas

#### 25. Documentar leitura CSV e lote Web · Jéssica

- **Arquivos** `docs/design.md`, `README.md`.
- **Aceite** jornada Web e decisões de leitura.
- **Teste inicial** Seguir as instruções atuais para importar, acompanhar e baixar o resultado. A conferência falha onde um passo estiver ausente.
- **Verificação** Rebecca reproduz o fluxo pelo README. Depende das tarefas 20–23.
- **Commit** `docs(web): descreve leitura e uso do lote`

#### 26. Documentar abertura da Web e lote na CLI · Rebecca

- **Arquivos** `README.md`, `docs/design.md`.
- **Aceite** jornada avulsa Web e jornada CLI.
- **Teste inicial** Seguir o README para abrir a Web e executar o lote com as opções. A conferência falha onde faltar um procedimento ou resultado esperado.
- **Verificação** Jéssica repete os comandos, incluindo `--strict` e `--mascarar`. Depende das tarefas 05 e 16–19.
- **Commit** `docs(pix): documenta abertura da Web e comandos do lote`

As tarefas T01–T26 foram verificadas e estão registradas nos checklists de [validação avulsa](specs/002-validacao-avulsa/tasks.md) e de [lote CSV](specs/001-lote-csv/tasks.md). A medição, a conferência no navegador e a saída da suíte estão no [relatório de revisão](revisao.md).

## Decisões e evidências da entrega

| Tema                    | Aplicação no plano                                                                                                                                                      |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Múltiplas chaves        | A tarefa 12 usa os separadores e as condições do [plano do lote](specs/001-lote-csv/plan.md#decisões-para-a-entrega).                                                                               |
| Entrada e saída do lote | As tarefas 16–19 usam arquivo como entrada e stdout ou `-o` como destino. Avisos e diagnósticos vão para stderr.                                                        |
| Desempenho              | A tarefa 24 mede as duas interfaces na mesma máquina e registra os tempos reais em `docs/revisao.md`.                                                                   |
| Lista de DDDs           | Conferir a lista local antes da entrega e registrar a versão e a fonte se houver alteração.                                                                             |
| Documentação e revisão  | Nas tarefas 24–26, registrar a saída de `node --test` e pelo menos três decisões reais de revisão. Completar no README o tutorial, o guia, a referência e a explicação. |
