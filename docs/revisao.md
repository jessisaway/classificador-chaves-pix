# Revisão — Classificador de chaves Pix

**Dupla:** Jéssica e Rebecca · **Data:** 16/12/2026

> Os registros abaixo foram conferidos contra os commits, os testes e a execução da aplicação nas duas interfaces.

## Rejeitado

- **Tela do lote fora do protótipo.** O agente fez a tela do lote CSV como um único cartão simples, com filtros e tabela próprios (commit `a39bf39`). A Rebecca reescreveu a tela para seguir as pranchetas do protótipo: área de seleção de arquivo, exemplos sintéticos, painel de resultado com totais, contagem por tipo, interruptor de máscara e tabela com sete colunas (commit `73d6762`). O protótipo é a referência de interação do PRD; do trabalho do agente ficaram o processamento no Worker (`lote-execucao.js` e `lote-worker.js`); a prévia, o resumo e o nome do arquivo baixado foram reescritos junto com a tela.

## Corrigido

- **Exportação sem proteção contra fórmulas.** A exportação CSV escrita pelo agente na tarefa 14 copiava os valores como vieram. Uma célula que começa com `=`, `+`, `-` ou `@` é executada como fórmula ao abrir o arquivo numa planilha. A Rebecca acrescentou o prefixo `'` em toda célula nessa situação, inclusive nas colunas normalizada e formatada, porque `=1+1@exemplo.com` é um e-mail válido e todo telefone começa com `+`. A proteção é aplicada depois da máscara, e o JSON mantém os valores sem prefixo. Testes "segurança — ..." em `tests/lote-exportacao.test.js` (commit `86287c9`).
- **Aviso de dados sintéticos ausente na CLI.** A tarefa 16 estava marcada como concluída e listava "parte CLI de 4.4" no aceite, mas o comando `lote` não mostrava o aviso. A revisão final encontrou a falha ao rodar o comando: um teste novo falhou (Red), e o aviso passou a ir para stderr, com o mesmo texto da Web, sem a palavra "Aviso" nem valores de chave, para não quebrar os testes de resumo e de privacidade. Teste "4.4 — o lote mostra em stderr a recomendação de usar só dados sintéticos e continua" em `tests/cli-lote.test.js`.
- **Valor esperado errado num teste do agente.** No teste de máscara de uma entrada sem tipo, o agente escreveu `***** *******` como esperado para `texto qualquer`. O teste falhou; contamos à mão e "qualquer" tem 8 letras. O código estava certo; corrigimos o teste para `***** ********`, em vez de copiar a saída da função sem conferir (commit `3088f31`).
- **Telefone com escrita inválida tratado como formato desconhecido.** `+55 (61) 91234.5678` não era reconhecido como telefone, porque o reconhecimento só aceitava dígitos, espaço, parênteses e hífen, e a pessoa recebia "formato de chave PIX não reconhecido". O reconhecimento passou a ser "começa com `+` seguido de dígito", como diz a regra da SPEC-002, e a entrada agora recebe "formato de telefone inválido" (commit `d6ae424`, `fix(pix): identifica telefone com mascara invalida`). A regra anterior entrou no projeto no commit `721c818`.
- **Detalhes de implementação na especificação.** A SPEC-001 trazia flags, códigos de saída e `stderr` nos critérios, e o princípio 1 da constituição era a lista de tecnologias. Seguindo o feedback da aula 07, os critérios da CLI foram reescritos pelo comportamento ("peço que a conferência interrompa a automação"), as flags foram para o `plan.md` do lote e o princípio passou a ser "nenhuma dependência de execução nova sem aprovação" (versão 1.1.0 da constituição, aprovada pela dupla; commit `22a528b`).

## Aceito com ressalva

- **Decisões que a spec não definia.** O agente escolheu: `sim`/`não` nas colunas `valida` e `duplicada`; contagem por tipo incluindo as linhas inválidas, com as não reconhecidas em `NAO_RECONHECIDO`; e máscara total (menos espaços) para entradas sem tipo. Aceitamos porque são coerentes com o critério 2.5 e com a privacidade (constituição, princípio 3), e registramos as três em "Decisões para a entrega" no `plan.md` do lote para não ficarem só no código.
- **Teste do catálogo de mensagens alterado.** O teste exigia que toda mensagem viesse de um motivo do núcleo. O lote criou o motivo `MULTIPLAS_CHAVES`, e o agente mudou o teste para aceitar também os motivos do lote. Mantido, porque CLI e Web precisam da mesma tabela de mensagens (princípio 2); a ressalva é que o teste do núcleo agora depende do módulo de lote.
- **CSV exportado sem BOM.** A exportação compartilhada mantém o formato UTF-8 sem BOM definido no plano do lote. Ao importar em uma planilha, selecionar UTF-8 se a ferramenta pedir a codificação.

## Medição do lote de 10 mil linhas (critério 2.8)

Entrada: o exemplo sintético `lote_10mil.csv` da própria Web (`web/lote-exemplos.js`), 10.000 linhas separadas por `;`, com os cinco tipos, inválidas e duplicadas. A mesma entrada foi usada nas duas interfaces. A tabela registra uma nova rodada feita no mesmo computador para comparar CLI e Web.

Ambiente: Windows 11 Pro (10.0.26200), Intel Core i5-7200U 2,50 GHz, 4 núcleos lógicos, 12 GB de RAM, Node.js v24.13.0.

| Interface | Como foi medido | Tempos (ms) | Resultado |
| --- | --- | --- | --- |
| CLI | Cinco execuções de `node src/cli.js lote lote_10mil.csv`, da chamada ao fim do processo, incluindo a partida do Node e a emissão do CSV. | 324, 299, 265, 237, 236 (mediana 265) | Abaixo de 5 s |
| Web | Cinco execuções no Microsoft Edge 159.0.4402.55, em modo headless, do clique em **Processar CSV** ao resultado pronto. | 172, 134, 135, 117, 134 (mediana 134) | Abaixo de 5 s |

Na Web, o relógio externo da automação, que inclui a confirmação de que o resultado ficou visível, registrou 283, 201, 193, 187, 219 ms.

Resumo do lote medido (saída da CLI): 10.000 entradas, 9.821 válidas, 179 inválidas, 80 duplicadas; CPF 2.068, CNPJ 1.964, e-mail 1.963, telefone 2.040, EVP 1.965.

## Conferência no navegador

Em 16/12/2026, o Edge 159.0.4402.55 executou a página servida localmente. A validação avulsa apresentou o mesmo resultado da CLI para exemplos dos cinco tipos e para CPF inválido. O envio por botão e Enter e a dispensa do aviso de dados sintéticos também foram verificados.

No lote, conferimos progresso, bloqueio do botão durante a execução, cancelamento e reinício sem resultado parcial. A prévia limitou a 50 linhas nos filtros Todas, Inválidas e Duplicadas. A Web recusou arquivo sem a coluna `chave` e lote acima de 10 mil linhas. Os CSVs de 10 mil linhas baixados com e sem máscara coincidiram byte a byte com as saídas da CLI. Durante a conferência, as requisições HTTP observadas foram leituras locais de módulos, sem envio da planilha ou das chaves. As chaves usadas no teste também ficaram fora do console.

## Conferência dos feedbacks

- **Aula 07.** As duas specs têm o motivo da funcionalidade, jornadas e critérios verificáveis. A spec do lote descreve o comportamento esperado da CLI e da Web. Flags, códigos de saída, diagnósticos e decisões de implementação ficam no [plano do lote](specs/001-lote-csv/plan.md). A [constituição](constituicao.md) tem cinco princípios e a stack está no [plano geral](plano-implementacao-geral.md).
- **Laboratório.** Specs, design, protótipo, planos, aplicação, testes, README e revisão estão no repositório. O README reúne tutorial, guias, referência e explicação. O histórico recente usa Conventional Commits e os commits iniciais preservam as mensagens originais. A apresentação ao vivo, com demonstração e saída dos testes, fica com a dupla na Aula 10.
- **Lista de DDDs.** Os 67 códigos versionados em `src/core/dados/ddds.js` foram comparados com a relação oficial. [Anatel — códigos nacionais por unidade da federação](https://www.anatel.gov.br/Portal/verificaDocumentos/documento.asp?assuntoPublicacao=null&caminhoRel=null&documentoPath=telefonia_fixa%2Fstfc%2Fcod_prestadoras%2Flista_csp_codigos_nacionais.pdf&filtro=1&numeroPublicacao=141766#page=2)

## Cobertura dos critérios de aceite

| Critérios | Teste ou evidência |
| --- | --- |
| 1.1–1.5 e 1.15 | [Testes de CPF e CNPJ](../tests/documentos.test.js). |
| 1.6–1.9 | [Testes de e-mail](../tests/email.test.js). |
| 1.10–1.14 | [Testes de telefone](../tests/telefone.test.js). |
| 1.16 e 1.19–1.20 | [Testes da CLI avulsa](../tests/cli-avulsa.test.js). |
| 1.17–1.18 | [Testes de EVP](../tests/evp.test.js). |
| 2.1–2.5 | [Testes de processamento](../tests/lote-processamento.test.js) e de [exportação](../tests/lote-exportacao.test.js). |
| 2.6–2.7 e 2.9 | [Testes de leitura](../tests/lote-leitura.test.js), da [CLI de lote](../tests/cli-lote.test.js) e da [Web de lote](../tests/web-lote.test.js). |
| 2.8 | [Medição de 10 mil linhas](#medição-do-lote-de-10-mil-linhas-critério-28), com cinco execuções por interface. |
| 3.1–3.5 | [Testes da CLI de lote](../tests/cli-lote.test.js) e de [mascaramento](../tests/lote-mascaramento.test.js). |
| 4.1 | [Testes de paridade avulsa](../tests/web-avulsa.test.js) e [conferência no navegador](#conferência-no-navegador). |
| 4.2, 4.5 e 4.6 | [Testes de Web de lote](../tests/web-lote.test.js) e [conferência no navegador](#conferência-no-navegador), incluindo cancelamento, prévia e download. |
| 4.3–4.4 | [Conferência de rede, console e aviso no navegador](#conferência-no-navegador) e [teste do aviso na CLI](../tests/cli-lote.test.js). |

## Evidência

Saída de `node --test` na pasta `jessica-e-rebecca`, em 16/12/2026, sem edição (`npm test` roda o mesmo comando):

```text
✔ CLI apresenta tipo e formatos para uma chave válida (237.5587ms)
✔ CLI — 1.2 — CPF com dígito incorreto (218.1951ms)
✔ CLI — 1.16 — Dez dígitos sem DDI (200.2406ms)
✔ CLI — 1.19 — Texto desconhecido (200.1724ms)
✔ CLI — 1.20 — Chave só com espaços (198.266ms)
✔ CLI — Limite inclusivo de 256 caracteres (268.2915ms)
✔ CLI — Chave acima de 256 caracteres (332.7399ms)
✔ CLI apresenta ajuda na saída padrão (206.7793ms)
✔ CLI sinaliza uso incorreto quando falta a chave (196.5497ms)
✔ 3.1 — lote com inválidas: CSV na saída padrão, resumo e aviso em stderr, código 0 (240.011ms)
✔ 3.1 — lote só com válidas não emite aviso (234.549ms)
✔ 3.2 — --strict encerra com código 2 e mantém o resultado completo (208.188ms)
✔ 3.2 — --strict sem inválidas encerra com código 0 (230.4235ms)
✔ 3.3 — arquivo inexistente: diagnóstico em stderr, código 1 e nenhuma saída (221.7236ms)
✔ 3.3 — opção desconhecida: diagnóstico em stderr, código 1 e nenhuma saída (340.8422ms)
✔ 3.3 — sem arquivo: diagnóstico em stderr, código 1 e nenhuma saída (207.798ms)
✔ 3.3 — dois arquivos: diagnóstico em stderr, código 1 e nenhuma saída (226.7644ms)
✔ 3.3 — -o sem destino: diagnóstico em stderr, código 1 e nenhuma saída (236.6564ms)
✔ 3.3 — CSV sem a coluna chave: diagnóstico em stderr, código 1 e nenhuma saída (225.1431ms)
✔ 3.3 — CSV com linha quebrada: diagnóstico em stderr, código 1 e nenhuma saída (185.03ms)
✔ 3.3 — CSV só com cabeçalho: diagnóstico em stderr, código 1 e nenhuma saída (215.2724ms)
✔ 2.7 — acima de 100 mil linhas o lote é recusado sem saída (471.3789ms)
✔ 2.7 — exatamente 100 mil linhas são aceitas (1506.4659ms)
✔ 3.4 — --json traz um registro por linha com as colunas originais e o resumo (127.4009ms)
✔ 3.4 — o JSON tem os mesmos campos que o CSV e não recebe a proteção contra fórmulas (236.5057ms)
✔ 3.5 — --mascarar mascara as chaves no CSV e no JSON sem mudar o resumo (246.8902ms)
✔ privacidade — stderr não contém valores de chave (475.3619ms)
✔ -o grava o arquivo completo, sem saída padrão e sem temporário restante (127.5858ms)
✔ -o com --json e --strict grava o resultado e encerra com código 2 (128.4757ms)
✔ -o com CSV malformado não cria arquivo nem temporário (125.837ms)
✔ -o preserva o destino anterior quando a gravação falha (127.317ms)
✔ ajuda lista o comando de lote (115.9515ms)
✔ 4.4 — o lote mostra em stderr a recomendação de usar só dados sintéticos e continua (249.3302ms)
✔ 1.1 — CPF com máscara (5.522ms)
✔ 1.1 — CPF com espaços nas pontas (0.6585ms)
✔ CPF sem máscara e com zero à esquerda (0.3541ms)
✔ 1.4 — CNPJ numérico com máscara (0.4656ms)
✔ 1.4 — CNPJ numérico sem máscara (0.6842ms)
✔ 1.2 — CPF com dígito incorreto (0.7099ms)
✔ 1.3 — CPF com dígitos iguais (0.3729ms)
✔ CNPJ com dígito incorreto (0.4288ms)
✔ CNPJ com dígitos iguais (0.4969ms)
✔ 1.5 — CNPJ alfanumérico (0.589ms)
✔ 1.15 — Onze dígitos sem DDI são CPF (0.344ms)
✔ 1.6 — E-mail em maiúsculas mantém pontos e subendereço (3.8289ms)
✔ E-mail com exatamente 77 caracteres (0.6515ms)
✔ 1.7 — E-mail com caractere fora de ASCII (0.4928ms)
✔ 1.8 — E-mail com mais de 77 caracteres (0.344ms)
✔ 1.9 — E-mail sem ponto no domínio (0.4283ms)
✔ E-mail com mais de um arroba (0.3826ms)
✔ 1.17 — EVP mantém hífens e normaliza as letras para minúsculas (3.5613ms)
✔ 1.18 — EVP sem hífens continua reconhecida e retorna um motivo (0.7755ms)
✔ integração — leitura, processamento e exportação no mesmo fluxo (9.0142ms)
✔ 3.5 — a máscara não muda o resumo (3.7845ms)
✔ 2.6 e 2.7 — erros de estrutura e limite interrompem antes de gerar saída (1.585ms)
✔ 2.1 — mantém as colunas originais e acrescenta as seis colunas de resultado (28.1463ms)
✔ 2.1 — usa o separador original e coloca entre aspas os campos que precisam (3.8267ms)
✔ 2.1 e 2.3 — a saída pode ser lida de novo e preserva célula com várias chaves (4.4049ms)
✔ segurança — protege contra fórmulas os campos que começam com =, +, - ou @ (1.2518ms)
✔ segurança — protege também campos que começam com tabulação ou retorno de carro (1.0686ms)
✔ segurança — aplica a proteção depois da máscara (1.4686ms)
✔ 2.1 — CSV com vírgula e CSV com ponto e vírgula e BOM produzem o mesmo cabeçalho e os mesmos valores (8.7878ms)
✔ 2.1 — preserva separadores, aspas escapadas e quebras dentro de campos (0.8462ms)
✔ 2.1 — identifica o separador pela coluna chave no cabeçalho (0.3832ms)
✔ 2.2 — mantém células vazias e espaços sem normalizar a entrada (0.3989ms)
✔ 2.6 — rejeita cabeçalho sem a coluna chave (0.979ms)
✔ 2.6 — informa a linha física depois de um campo com quebra de linha (0.5185ms)
✔ 2.6 — rejeita aspas em campo sem abertura, conteúdo após aspas e campo não fechado (0.7435ms)
✔ 2.7 — o limite conta registros, sem contar cabeçalho ou quebras entre aspas (0.4898ms)
✔ 2.9 — rejeita entrada vazia e CSV com apenas cabeçalho (0.8897ms)
✔ leitura — informa a linha física de cada registro, contando quebras dentro de aspas (0.498ms)
✔ 3.5 — máscara de CPF: 529.982.247-25 (3.3901ms)
✔ 3.5 — máscara de CPF: 52998224725 (0.4277ms)
✔ 3.5 — máscara de CNPJ: 11.222.333/0001-81 (0.4171ms)
✔ 3.5 — máscara de CNPJ: 11222333000181 (0.3093ms)
✔ 3.5 — máscara de EMAIL: p.ix+tag@exemplo.com (0.4285ms)
✔ 3.5 — máscara de TELEFONE: +55 (61) 91234-5678 (0.4584ms)
✔ 3.5 — máscara de TELEFONE: +5561912345678 (0.256ms)
✔ 3.5 — máscara de TELEFONE: +55 (11) 3333-4444 (0.2714ms)
✔ 3.5 — máscara de EVP: 123e4567-e89b-12d3-a456-426655440000 (0.9624ms)
✔ 3.5 — entrada sem tipo reconhecido fica toda mascarada, menos os espaços (3.4355ms)
✔ 3.5 e 4.6 — exporta com as chaves mascaradas sem mudar tipo, validade, motivo e duplicidade (8.713ms)
✔ 2.1 e 2.2 — classifica cada linha e mantém a linha com chave vazia (10.3146ms)
✔ 2.3 — duas chaves separadas por vírgula na mesma célula (1.4389ms)
✔ 2.3 — duas chaves separadas por ponto e vírgula na mesma célula (0.8136ms)
✔ 2.3 — duas chaves separadas por quebra de linha na mesma célula (0.684ms)
✔ 2.3 — conta como várias chaves mesmo que uma delas seja inválida (0.9531ms)
✔ 2.3 — telefone formatado com espaços continua sendo uma chave só (0.9831ms)
✔ 2.3 — uma parte sem tipo reconhecível não forma várias chaves (0.69ms)
✔ 2.1 — usa a coluna chave em qualquer posição do cabeçalho (0.6347ms)
✔ 2.4 — marca todas as ocorrências da mesma chave válida, inclusive a primeira (1.9246ms)
✔ 2.4 — chaves inválidas repetidas e chaves únicas não são duplicadas (1.2432ms)
✔ 2.5 — resume o lote com totais e contagem por tipo (0.8229ms)
✔ progresso — informa linhas processadas e total, terminando em 100% (17.0447ms)
✔ Cada mensagem do catálogo corresponde a um motivo emitido pelo núcleo ou pelo lote (6.9029ms)
✔ 1.10 — Celular com máscara (3.938ms)
✔ 1.11 — Fixo no formato compacto (0.6174ms)
✔ 1.12 — DDD inexistente (0.6108ms)
✔ 1.13 — DDI estrangeiro (0.597ms)
✔ 1.14 — Máscara de telefone inválida (0.3777ms)
✔ Telefone com separador fora das escritas aceitas (0.3013ms)
✔ Celular com prefixo inválido (0.3731ms)
✔ Fixo com prefixo inválido (0.3773ms)
✔ Web e CLI dão o mesmo resultado para "529.982.247-25" (215.3369ms)
✔ Web e CLI dão o mesmo resultado para "529.982.247-26" (243.911ms)
✔ Web e CLI dão o mesmo resultado para "11.222.333/0001-81" (223.4856ms)
✔ Web e CLI dão o mesmo resultado para "P.Ix+Tag@Exemplo.com" (164.1027ms)
✔ Web e CLI dão o mesmo resultado para "+55 (61) 91234-5678" (170.4887ms)
✔ Web e CLI dão o mesmo resultado para "123E4567-E89B-12D3-A456-426655440000" (166.9781ms)
✔ Web e CLI dão o mesmo resultado para " 529.982.247-25 " (151.4968ms)
✔ Web e CLI dão o mesmo resultado para "61912345678" (143.3246ms)
✔ Web e CLI dão o mesmo resultado para "1133334444" (142.5618ms)
✔ Web e CLI dão o mesmo resultado para "texto qualquer" (165.4645ms)
✔ Web e CLI dão o mesmo resultado para "   " (199.4234ms)
✔ Web e CLI dão o mesmo resultado para "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" (154.0585ms)
✔ Web usa os rótulos do protótipo e mostra a entrada sem espaços nas pontas (1.4748ms)
✔ T20 — confere a planilha no próprio navegador com o mesmo processamento da CLI (8.6142ms)
✔ 2.7 — a Web aceita 10 mil linhas e recusa 10.001 informando o limite (154.1879ms)
✔ 2.6 — planilha sem a coluna chave é recusada com a mensagem do leitor (0.6416ms)
✔ 4.5 — informa o progresso em linhas até chegar ao total (21.7036ms)
✔ 4.2 — a prévia mostra só as primeiras 50 linhas do filtro escolhido (4.7635ms)
✔ 4.2 — os filtros do protótipo trazem as quantidades do lote (2.1941ms)
✔ prévia — a linha é a linha física do arquivo, mesmo com quebra dentro de aspas (0.7925ms)
✔ 2.4 — duplicadas recebem grupos A, B… na ordem da primeira ocorrência (1.0994ms)
✔ 2.5 — o resumo mostra os totais e a contagem por tipo com as válidas de cada tipo (1.7299ms)
✔ textos — arquivo escolhido, progresso e conclusão seguem o protótipo (1.7937ms)
✔ 4.2 e 4.6 — o download traz todas as linhas, sem máscara por padrão (5.6615ms)
✔ 4.6 — com a opção ligada, o download usa a mesma máscara da exportação da CLI (7.7859ms)
✔ exemplos sintéticos — cada arquivo do protótipo produz o estado esperado (186.3944ms)
ℹ tests 129
ℹ suites 0
ℹ pass 129
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7017.7616
```
