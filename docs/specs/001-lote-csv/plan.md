# Plano técnico — Conferência de chaves Pix em lote

[Spec da funcionalidade](spec.md) · [Tarefas](tasks.md) · [Constituição](../../constituicao.md) · [Plano geral](../../plano-implementacao-geral.md)

## Arquitetura e arquivos

O lote usa módulos ES e APIs nativas. As duas interfaces usam o mesmo leitor, processamento e exportação.

| Módulo | Responsabilidade técnica |
| --- | --- |
| `src/lote/leitura.js` | `lerCsv(conteudo, { limite })` devolve `{ separador, cabecalho, registros, linhas }`, em que `linhas` traz a linha física de cada registro, e rejeita erros estruturais antes da classificação. |
| `src/lote/processamento.js` | Receber cabeçalho e registros, classificar as linhas com o núcleo da validação avulsa e retornar resultados e resumo. Expor o progresso para a Web por `aoProgredir(processadas, total)`, a cada 500 linhas e no fim. |
| `src/lote/exportacao.js` e `src/lote/mascaramento.js` | Serializar CSV ou JSON a partir do lote processado e aplicar a opção de máscara na exportação. |
| `src/lote/index.js` | `conferirLote(conteudo, { limite, mascarar, aoProgredir })` liga leitura, processamento e exportação e devolve `{ lote, resumo, csv }`. CLI e Web usam esse fluxo único. |
| `src/cli.js` | Ler o arquivo com Node.js, aplicar o limite de 100 mil linhas e tratar saída padrão, diagnósticos e gravação com `-o`. |
| `web/lote.js` e `web/lote-worker.js` | Aplicar o limite de 10 mil linhas, processar localmente com Worker, permitir cancelamento e gerar download com `Blob`. |
| `web/lote-execucao.js` e `web/lote-apresentacao.js` | Lógica da Web sem DOM, testada com `node --test`: limite e progresso, prévia de 50 linhas por filtro, rótulos do resumo e arquivo para download. |
| `web/lote-exemplos.js` | As cinco planilhas sintéticas do protótipo (`lote_dezembro.csv`, `planilha_sem_coluna.csv`, `planilha_vazia.csv`, `uma_chave.csv` e `lote_10mil.csv`). A tela segue o protótipo; o CSV baixado continua saindo da exportação compartilhada, sem o BOM e o CRLF do protótipo, para ficar igual ao da CLI (critério 4.6). |

## Interface da CLI

Comando: `lote <arquivo> [-o <destino>] [--json] [--strict] [--mascarar]`.

| Critério da spec | Como a interface atende |
| --- | --- |
| 3.1 — lote com inválidas, sem pedir interrupção | Sem `--strict`: código de saída `0`. |
| 3.2 — pedir que inválidas interrompam a automação | `--strict`: código de saída `2`, com o resultado completo gravado. |
| 3.3 — arquivo inexistente, opção desconhecida ou CSV quebrado | Código de saída `1`, mensagem em `stderr` e nenhuma saída parcial. |
| 3.4 — resultado em formato estruturado | `--json`: um objeto por linha e o resumo no mesmo documento. |
| 4.5 — não iniciar outro lote durante o processamento (Web) | O botão de processar fica desabilitado até o lote terminar ou ser cancelado. |
| 3.5 e 4.6 — chaves mascaradas | `--mascarar` na CLI; interruptor "Mascarar chaves no CSV" na Web. As duas usam `src/lote/mascaramento.js`. |

## Decisões para a entrega

- **Múltiplas chaves em uma célula (critério 2.3).** Depois de ler o CSV, considerar vírgula, ponto e vírgula ou quebra de linha dentro da célula como possíveis separadores. Aplicar o critério 2.3 quando houver pelo menos duas partes não vazias e cada uma tiver um tipo de chave reconhecível, mesmo que a validação de uma delas falhe. Espaços dentro de um telefone formatado fazem parte da chave.
- **Entrada e saída do lote na CLI.** A entrada é um arquivo indicado no comando. O resultado vai para a saída padrão ou para o destino indicado por `-o`, gravado em arquivo temporário e renomeado no final. Avisos e diagnósticos vão para `stderr`. Na saída CSV, o resumo também vai para `stderr`. Na saída JSON, o resumo integra o resultado.
- **Ambiente de referência (critério 2.8).** Medir o mesmo CSV sintético de 10 mil linhas na CLI e na Web, numa mesma máquina de desenvolvimento da dupla. Contar da solicitação de processamento até o resultado ficar pronto para exportar. Registrar equipamento, sistema, versões, entrada e tempos no relatório de revisão.
- **Valores das colunas de resultado (critério 2.1).** `tipo` usa o código do núcleo (`CPF`, `CNPJ`, `EMAIL`, `TELEFONE`, `EVP`) e fica vazio sem tipo reconhecido. `valida` e `duplicada` usam `sim` e `não`. `motivo_erro` traz a mensagem em português do catálogo. Campos sem valor ficam vazios. Linhas terminam em `\n`, sem BOM.
- **Resumo (critério 2.5).** `processarLote` devolve `total`, `validas`, `invalidas`, `duplicadas` (linhas marcadas) e `porTipo`, que conta todas as linhas pelo tipo reconhecido, válidas ou não, e agrupa as demais em `NAO_RECONHECIDO`.
- **Duplicadas (critério 2.4).** Duas linhas são a mesma chave quando são válidas e têm o mesmo tipo e o mesmo valor normalizado. Linhas inválidas nunca são marcadas.
- **Máscara de entradas sem tipo (critério 3.5).** Chaves inválidas com tipo reconhecido recebem a máscara do tipo. Entradas sem tipo (texto desconhecido ou várias chaves na célula) têm todos os caracteres, exceto espaços, trocados por `*`, porque não há parte segura para mostrar.
- **Manutenção dos DDDs.** Conferir a lista local antes da entrega. Se houver mudança, atualizar sua versão e registrar a referência oficial consultada. O processamento usa a lista versionada localmente.

## Integração e verificação

1. Jéssica entregou a leitura e os testes em T07–T10.
2. Rebecca implementa classificação, duplicatas, resumo e exportação em T11–T15.
3. Rebecca integra a CLI em T16–T19. Jéssica integra a Web em T20–T23 sobre a tela da [validação avulsa](../002-validacao-avulsa/plan.md).
4. A dupla verifica o resultado do lote, mede o desempenho e documenta a entrega em T24–T26.

A leitura própria demanda testes de aspas, BOM, separadores e linhas físicas. O processamento em memória permite marcar a primeira duplicata e exige verificações nos limites de tamanho. O Worker mantém o processamento local e exige testar cancelamento e reinício. Rodar `node --test`, comparar o CSV das duas interfaces com e sem máscara e registrar a medição de 10 mil linhas em `docs/revisao.md`.
