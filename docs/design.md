# Design: Classificador, Validador e Formatador de Chaves PIX

> Mini design doc para projetar ao lado do [PRD](./prd.md).

## Contexto e escopo

Implementar a classificação, a validação e a formatação de chaves PIX, avulsas e em lote (CSV), com uma CLI em Node.js e uma página Web estática (ver PRD). A CLI e a Web estão implementadas para os cinco tipos (CPF, CNPJ numérico, e-mail, telefone e EVP), nas validações avulsa e em lote.

## Objetivos

- Um único núcleo de regras, executado sem alterações no Node e no navegador.
- Núcleo puro (sem E/S nem rede), com regras baseadas nos critérios de aceite do [PRD](./prd.md).
- Nenhuma dependência de execução.

## Não objetivos

- Servidor, API HTTP ou banco de dados.
- Publicação no npm.
- Telemetria de uso.

## Design

- `src/core`: `classificarChave(texto)` devolve `{ tipo, valida, normalizada, formatada, motivo }`.
- O núcleo tem um classificador por tipo. CPF e CNPJ compartilham o módulo `documentos.js`; EVP, e-mail e telefone ficam em `evp.js`, `email.js` e `telefone.js`. A ordem com os cinco tipos é e-mail, EVP, telefone, CNPJ e CPF. O primeiro que reconhece a forma determina o resultado, mesmo quando a validação falha (critério 1.9 do PRD).
- `motivo` é um código estável, como `DV_INVALIDO`. A CLI e a Web usam a mesma tabela em `src/core/mensagens.js` para mostrar a descrição em português. O lote acrescenta um motivo próprio, `MULTIPLAS_CHAVES`, na mesma tabela.
- Para a validação de telefone, a lista de DDDs da Anatel fica em `src/core/dados/ddds.js`, um módulo JavaScript versionado que exporta os DDDs válidos. O Node e o navegador o carregam por `import`, sem `fetch()`, o que mantém a Web compatível com `connect-src 'none'`.
- Lote em `src/lote/`, compartilhado pela CLI e pela Web:
  - `leitura.js` detecta vírgula e ponto e vírgula pelo cabeçalho, trata BOM e campos entre aspas, rejeita erros de estrutura com o número da linha e aplica o limite de linhas antes de classificar.
  - `processamento.js` recebe o resultado da leitura e faz duas passadas. A primeira classifica a coluna `chave` de cada linha com o núcleo; antes, procura várias chaves na célula, separadas por vírgula, ponto e vírgula ou quebra de linha, e só aplica `MULTIPLAS_CHAVES` quando há pelo menos duas partes e todas têm tipo reconhecível. A segunda marca todas as ocorrências de uma chave válida repetida, inclusive a primeira, pelo tipo e pelo valor normalizado. Devolve cabeçalho, registros, linha física de cada registro, resultados e o resumo (`total`, `validas`, `invalidas`, `duplicadas` e `porTipo`, que conta válidas e inválidas pelo tipo reconhecido e agrupa as demais em `NAO_RECONHECIDO`). O callback opcional `aoProgredir(processadas, total)` é chamado a cada 500 linhas e no fim.
  - `exportacao.js` serializa o lote processado sem alterá-lo:
    - CSV: as colunas originais, na mesma ordem e com o separador de entrada, seguidas de `tipo`, `valida`, `chave_normalizada`, `chave_formatada`, `motivo_erro` e `duplicada`. `valida` e `duplicada` usam `sim` e `não`, o motivo vem em português e campos sem valor ficam vazios. Campos com separador, aspas ou quebra de linha vão entre aspas. As linhas terminam em `\n`, sem BOM. A proteção contra fórmulas é a última etapa (ver Segurança).
    - JSON: `{ resumo, resultados }`, com um objeto por linha: `linha` (número do registro), `colunas` (as colunas originais pelo nome do cabeçalho), `tipo`, `valida`, `chave_normalizada`, `chave_formatada`, `motivo_erro` e `duplicada`. `valida` e `duplicada` são booleanos, e campos sem valor são `null`.
  - `mascaramento.js` aplica a máscara da [tabela do PRD](prd.md#perguntas-respondidas) durante a exportação, nunca no processamento, por isso tipo, validade, motivos, duplicidade e resumo não mudam. A regra de cada tipo conta posições de dígitos (de caracteres hexadecimais, na EVP) e preserva a pontuação, então vale para qualquer escrita aceita. O e-mail mostra a primeira letra e o domínio. Uma chave inválida com tipo reconhecido recebe a máscara do tipo; uma entrada sem tipo (texto desconhecido ou várias chaves na célula) tem todos os caracteres, menos os espaços, trocados por `*`. A máscara vale na coluna `chave` e nas colunas normalizada e formatada, no CSV e no JSON. CLI (`--mascarar`) e Web (interruptor "Mascarar chaves no CSV") usam esse mesmo módulo.
  - `index.js` reúne o fluxo leitura, processamento e exportação em `conferirLote(conteudo, { limite, mascarar, aoProgredir })`.
  - Outras decisões de detalhe estão no [plano do lote](specs/001-lote-csv/plan.md).
- CLI: `src/cli.js` oferece `validar <chave>` e `lote <arquivo> [-o <destino>] [--json] [--strict] [--mascarar]`. As opções são lidas com `parseArgs`, nativo do Node. O arquivo é lido como UTF-8, e a leitura aplica o limite de 100 mil linhas antes de classificar.
  - Destinos da saída:

    | Saída | Sem `-o` | Com `-o <destino>` |
    | --- | --- | --- |
    | Resultado CSV ou JSON | stdout | Gravado em `<destino>.<pid>.tmp`, ao lado do destino, e renomeado no final. Se a gravação falhar, o temporário é apagado e um destino anterior fica intacto. |
    | Aviso de dados sintéticos | stderr | stderr |
    | Resumo (total, válidas, inválidas, duplicadas e contagem por tipo) | stderr, só no CSV; no JSON ele integra o documento | igual |
    | Aviso de inválidas, confirmação da gravação e diagnósticos de erro | stderr | stderr |

    Tudo o que vai para stderr traz só contagens, linhas e caminhos, nunca valores de chave. Se quem lê a saída a fecha antes do fim (por exemplo, `| head`), o processo termina sem erro.
  - Códigos de saída:

    | Código | Situação |
    | --- | --- |
    | `0` | Lote concluído, com ou sem inválidas, sem `--strict`; ou com `--strict` e nenhuma inválida. |
    | `2` | `--strict` e pelo menos uma chave inválida. O resultado completo é entregue mesmo assim. |
    | `1` | Arquivo inexistente ou ilegível, argumento ausente ou desconhecido, CSV com estrutura quebrada, acima do limite ou sem linhas de dados, ou falha ao gravar. Nada é escrito em stdout nem no destino. |
- Web em `web/`: página estática que importa os mesmos módulos, servida a partir da pasta do projeto. A lógica sem DOM fica em `apresentacao.js`, `lote-execucao.js` e `lote-apresentacao.js`, testada com `node --test`; `avulsa.js` e `lote.js` só ligam essa lógica à página. O lote roda num Web Worker (`lote-worker.js`), que lê o arquivo, aplica o limite de 10 mil linhas e envia o progresso; cancelar encerra o Worker e descarta tudo. O download sai de um `Blob` gerado na página.
- Verificação com `node --test` (`npm test`). A suíte cobre o núcleo, a CLI avulsa e de lote, o lote compartilhado e a lógica da Web. O comportamento da página no navegador (rede, progresso, cancelamento e download) é conferido manualmente. Os critérios de aceite estão nas specs de [validação avulsa](specs/002-validacao-avulsa/spec.md) e de [lote](specs/001-lote-csv/spec.md).

## Alternativas consideradas

- Classificar pela validação que passar: acerta mais em entradas ambíguas, mas contradiz a regra de 11 dígitos = CPF e perde o motivo do erro.
- Biblioteca de CSV (Papa Parse): robusta e pronta, mas seria a primeira dependência e exigiria empacotamento ou CDN na Web.
- Backend para a Web: uma só implementação em execução, mas o arquivo sairia da máquina de quem usa e exigiria hospedagem.

## Preocupações transversais

- Segurança: a normalização mantém o `+55` dos telefones sem alterações. A proteção contra fórmulas (prefixo `'`) é aplicada só na exportação para planilhas, porque altera o conteúdo das células. Ela vale para toda célula do CSV exportado que comece com `=`, `+`, `-`, `@`, tabulação ou retorno de carro, inclusive `chave_normalizada` e `chave_formatada`, porque derivam da entrada (`=1+1@exemplo.com` é um e-mail válido) e é aplicada depois da máscara. A saída JSON preserva os valores normalizados. O núcleo limita cada chave a 256 caracteres.
- Privacidade: a Web usa CSP com `connect-src 'none'` e processa o arquivo no navegador. Os erros do lote indicam a linha quando possível. Os valores das chaves ficam fora dos logs e dos diagnósticos; a máscara, opcional, permite compartilhar o resultado.
- Observabilidade: o resumo do lote mostra contagens por tipo e os códigos de saída da CLI indicam o resultado do processamento. A Web não tem telemetria.
