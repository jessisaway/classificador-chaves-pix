# Plano de tarefas — Classificador de Chaves Pix

O [plano geral de implementação](plano-implementacao-geral.md) reúne as cinco etapas e as responsabilidades. A [especificação da entrega](spec.md) aponta para os critérios de cada funcionalidade.

| Ordem | Tarefas pequenas e verificáveis | Checklist |
| --- | --- | --- |
| 1. Validação avulsa | T01–T03 cobrem o núcleo e a CLI. T04–T06 integram o formulário e os resultados da Web. | [Validação avulsa](specs/002-validacao-avulsa/tasks.md) |
| 2. Processamento compartilhado | T07–T10 entregam o leitor. T11–T15 entregam classificação, duplicatas, resumo, exportação e máscara. | [Processamento de CSV](specs/001-lote-csv/tasks.md#fase-3--processamento-compartilhado-de-csv) |
| 3. Integração de lote | T16–T19 integram a CLI. T20–T23 integram a Web. T24 mede o lote de 10 mil linhas. | [Integração do lote](specs/001-lote-csv/tasks.md#fase-4--integração-do-lote-na-cli-e-na-web) |
| 4. Documentação | T25–T26 documentam a leitura, a Web e a CLI. | [Documentação da entrega](specs/001-lote-csv/tasks.md#fase-5--documentação-da-entrega) |

Cada checklist tem os passos de execução, responsáveis, arquivos, teste inicial, verificação e mensagem de commit. Os resultados da última conferência estão no [relatório de revisão](revisao.md).
