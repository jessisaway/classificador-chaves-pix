# Especificação da entrega — Classificador de Chaves Pix

## O quê e por quê

A miniaplicação ajuda pessoas desenvolvedoras, analistas e equipes operacionais a conferir chaves Pix antes de cadastrá-las ou importar uma planilha. A validação identifica o tipo, normaliza e formata a chave ou informa o motivo da rejeição. O lote aplica a mesma regra a cada linha de um CSV, marca duplicatas e oferece exportação com mascaramento opcional.

## Jornadas e critérios de aceite

| Jornada | Resultado esperado | Especificação de referência |
| --- | --- | --- |
| Conferir uma chave avulsa na CLI ou na Web | Receber tipo, validade e formatos ou o motivo do erro. | [SPEC-002 — Validação avulsa](specs/002-validacao-avulsa/spec.md). Critérios 1.1–1.20 e 4.1. |
| Conferir um CSV na CLI | Obter o resultado por linha, o resumo e uma saída adequada para automação. | [SPEC-001 — Lote CSV](specs/001-lote-csv/spec.md). Critérios 2.1–2.9 e 3.1–3.5. |
| Conferir um CSV no navegador | Processar localmente, examinar a prévia e baixar o resultado com a opção de máscara. | [SPEC-001 — Lote CSV](specs/001-lote-csv/spec.md). Critérios 2.1–2.9 e 4.2–4.6. |

As specs mantêm os critérios completos no formato Dado, Quando e Então. A [revisão](revisao.md#cobertura-dos-critérios-de-aceite) indica o teste ou a verificação de cada critério.

## Fora do escopo

O classificador verifica o formato e as regras da chave. Consultas ao DICT ou a outros serviços, transações Pix, QR Code, CNPJ alfanumérico, telefones estrangeiros, contas de usuário e formatos de planilha além de CSV ficam fora da entrega. Os limites completos estão nas duas specs e na [visão do produto](prd.md).
