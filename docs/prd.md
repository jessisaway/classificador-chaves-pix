# PRD: Classificador, Validador e Formatador de Chaves PIX

_Ferramenta de utilitários financeiros. Todas as chaves usadas em exemplos e testes são sintéticas._

## Dados do projeto

|                    |                                                       |
| ------------------ | ----------------------------------------------------- |
| **Participantes**  | Dupla de Desenvolvimento / Produto: Jéssica e Rebecca |
| **Situação**       | Em descoberta                                         |
| **Entrega-alvo**   | 18/12/2026                                            |
| **Design técnico** | [design.md](design.md)                                |
| **Protótipo Web**  | [`docs/prototipo/`](prototipo/)                       |

## Objetivos

- Conferir uma planilha de 10 mil chaves PIX em menos de 5 segundos, antes da importação em outro sistema.
- Atender a todos os casos definidos nos critérios de aceite deste PRD.
- Dar o mesmo resultado na CLI e na Web para a mesma entrada.

## Contexto e alinhamento estratégico

Pessoas desenvolvedoras, analistas de dados e equipes operacionais recebem planilhas com chaves PIX e precisam conferi-las antes de importá-las em outro sistema. Hoje essa conferência é manual ou depende de scripts avulsos. Erros como dígito verificador errado, telefone sem DDI, e-mail com espaços e chaves repetidas só aparecem na importação, quando corrigi-los custa mais caro.

O Classificador e Formatador de Chaves PIX recebe um texto qualquer e identifica o tipo de chave PIX: CPF, CNPJ, e-mail, telefone ou chave aleatória (EVP). Em seguida, valida o formato e os dígitos verificadores e devolve a chave em duas versões: a normalizada, que remove os separadores de máscara e preserva os caracteres que fazem parte da chave, e a formatada para exibição. Quando a chave é inválida, informa o motivo. A ferramenta funciona com uma chave por vez ou com uma planilha inteira. A CLI atende automações e pipelines; a Web atende conferências manuais. As duas usam o mesmo núcleo de regras.

A [CLI](../src/cli.js) e a [Web](../web/index.html) desta pasta atendem os critérios deste PRD para CPF, CNPJ numérico, e-mail, telefone e EVP, com uma chave por vez ou em lote CSV.

## Premissas

- A validação de formato e de dígitos verificadores, sem consulta externa, basta para pegar os erros que hoje só aparecem na importação.
- As planilhas chegam como CSV UTF-8 exportado do Excel ou do Google Sheets, separado por `,` ou `;` e com uma coluna `chave`.
- Um lote típico tem cerca de 1 mil linhas. Limites de 100 mil linhas na CLI e 10 mil na Web cobrem os maiores lotes.
- Quem informa 11 dígitos sem `+55` quer dizer CPF. Telefones nas planilhas já vêm com `+55`.
- Para os volumes da Web, processar o arquivo no próprio navegador é rápido o bastante, e assim nenhum dado sai da máquina de quem usa.
- Um aviso para usar dados sintéticos é suficiente; bloquear dados reais não é viável nem necessário.

## Histórias e critérios de aceite

### História 1 — Validar uma chave avulsa

Como pessoa que confere chaves PIX, quero informar uma única chave e saber o tipo, se é válida e como formatá-la, para resolver rapidamente um caso específico.

**Critério 1.1** Dado que informo `529.982.247-25`, com ou sem espaços nas pontas, **Quando** peço a validação **Então** vejo o tipo CPF, a chave válida, a versão normalizada `52998224725` e a formatada `529.982.247-25`

**Critério 1.2** Dado que informo um CPF ou CNPJ com dígito verificador errado ou com todos os dígitos iguais **Quando** peço a validação **Então** vejo o tipo correspondente, a chave inválida e o motivo do erro

**Critério 1.3** Dado que informo um CNPJ alfanumérico, como `12.ABC.345/01DE-35` **Quando** peço a validação **Então** a chave é inválida e o motivo é "formato de chave PIX não reconhecido"

**Critério 1.4** Dado que informo `P.Ix+Tag@Exemplo.com` **Quando** peço a validação **Então** vejo o tipo e-mail, a chave válida e a versão normalizada `p.ix+tag@exemplo.com`

**Critério 1.5** Dado que informo um e-mail com mais de 77 caracteres ou com caractere fora do ASCII, como `josé@exemplo.com` **Quando** peço a validação **Então** vejo o tipo e-mail, a chave inválida e o motivo do erro

**Critério 1.6** Dado que informo `+55 (61) 91234-5678` **Quando** peço a validação **Então** vejo o tipo telefone, a chave válida, a versão normalizada `+5561912345678` e a formatada `+55 (61) 91234-5678`

**Critério 1.7** Dado que informo o telefone fixo `+551133334444` **Quando** peço a validação **Então** vejo o tipo telefone, a chave válida e a versão formatada `+55 (11) 3333-4444`

**Critério 1.8** Dado que informo um telefone com DDD inexistente, como `+55 (20) 91234-5678`, ou com DDI diferente de `+55` **Quando** peço a validação **Então** vejo o tipo telefone, a chave inválida e o motivo do erro

**Critério 1.9** Dado que informo 11 dígitos sem `+55` que não formam um CPF válido, como `61912345678` **Quando** peço a validação **Então** vejo o tipo CPF, a chave inválida e o motivo "dígito verificador inválido"

**Critério 1.10** Dado que informo 10 dígitos sem `+55`, como `1133334444` **Quando** peço a validação **Então** a chave é inválida e o motivo é "formato de chave PIX não reconhecido"

**Critério 1.11** Dado que informo a chave aleatória `123E4567-E89B-12D3-A456-426655440000` **Quando** peço a validação **Então** vejo o tipo EVP, a chave válida e a versão normalizada em minúsculas, com hífens

**Critério 1.12** Dado que informo uma chave aleatória sem hífens **Quando** peço a validação **Então** a chave é inválida e o motivo diz que os hífens são obrigatórios

**Critério 1.13** Dado que informo um texto sem tipo reconhecível, como `texto qualquer` **Quando** peço a validação **Então** a chave é inválida e o motivo é "formato de chave PIX não reconhecido"

### História 2 — Conferir uma planilha

Como analista ou pessoa da equipe operacional, quero enviar uma planilha CSV e receber a mesma planilha anotada com o resultado de cada linha, para corrigir os problemas antes da importação.

**Critério 2.1** Dado que envio um CSV com cabeçalho e uma coluna `chave`, separado por `,` ou `;` **Quando** o processamento termina **Então** recebo as colunas originais, na mesma ordem e com o mesmo separador, acrescidas de `tipo`, `valida`, `chave_normalizada`, `chave_formatada`, `motivo_erro` e `duplicada`

**Critério 2.2** Dado que uma linha tem a coluna `chave` vazia ou só com espaços **Quando** o processamento termina **Então** a linha continua no arquivo, marcada como inválida, com o motivo "chave vazia"

**Critério 2.3** Dado que uma célula tem mais de uma chave **Quando** o processamento termina **Então** a linha é marcada como inválida, com o motivo "mais de uma chave na mesma célula"

**Critério 2.4** Dado que a mesma chave válida aparece em duas linhas com escritas diferentes, como `529.982.247-25` e `52998224725` **Quando** o processamento termina **Então** as duas linhas continuam no arquivo e ambas são marcadas como duplicadas, inclusive a primeira ocorrência

**Critério 2.5** Dado que o processamento terminou **Quando** vejo o resultado **Então** encontro o total de entradas, de válidas, de inválidas e a contagem por tipo

**Critério 2.6** Dado que envio um CSV sem a coluna `chave` ou com a estrutura quebrada **Quando** tento processá-lo **Então** o lote é interrompido sem gerar arquivo parcial e a mensagem indica o problema e, quando possível, a linha

**Critério 2.7** Dado que envio um CSV com mais de 100 mil linhas na CLI, ou mais de 10 mil na Web **Quando** tento processá-lo **Então** o lote é recusado antes de começar, com uma mensagem informando o limite

**Critério 2.8** Dado que envio um CSV de 10 mil linhas no ambiente de referência **Quando** o processamento começa **Então** ele termina em menos de 5 segundos

**Critério 2.9** Dado que envio um CSV vazio ou só com o cabeçalho **Quando** tento processá-lo **Então** o lote é interrompido sem gerar arquivo e a mensagem diz que a planilha não tem linhas de dados

### História 3 — Validar chaves em automações

Como pessoa desenvolvedora, quero conferir um CSV em uma automação, para que a automação saiba, sem intervenção humana, se pode seguir com a importação.

**Critério 3.1** Dado que o lote tem chaves inválidas **Quando** peço a conferência sem pedir a interrupção nesses casos **Então** recebo o resultado e a automação segue como em um lote sem erros

**Critério 3.2** Dado que o lote tem chaves inválidas **Quando** peço que a conferência interrompa a automação nesses casos **Então** a automação é interrompida, e o resultado continua disponível

**Critério 3.3** Dado que informo um arquivo inexistente, uma opção desconhecida ou um CSV com a estrutura quebrada **Quando** peço a conferência **Então** vejo a mensagem de erro, a automação é interrompida e consegue distinguir essa falha da interrupção por chaves inválidas

**Critério 3.4** Dado que peço o resultado em formato estruturado **Quando** o processamento termina **Então** recebo um registro por linha, com as colunas originais e os campos de resultado, e o resumo do lote

**Critério 3.5** Dado que peço que as chaves sejam mascaradas **Quando** o processamento termina **Então** os valores das chaves aparecem mascarados em todas as colunas, inclusive na coluna original `chave`, e o tipo, a validade, os motivos e o resumo não mudam

### História 4 — Conferir pela Web

Como pessoa da equipe operacional, quero validar uma chave ou uma planilha no navegador, para conferir os dados sem usar o terminal.

**Critério 4.1** Dado que digito uma chave no campo de validação **Quando** peço a validação **Então** vejo o mesmo resultado que a CLI daria para essa chave

**Critério 4.2** Dado que carrego uma planilha CSV **Quando** o processamento termina **Então** vejo o resumo do lote e posso baixar a planilha anotada

**Critério 4.3** Dado que carrego uma planilha CSV **Quando** ela é processada **Então** o conteúdo do arquivo não é enviado a nenhum servidor nem registrado em logs

**Critério 4.4** Dado que abro a Web ou processo um lote na CLI **Quando** a interface aparece **Então** vejo um aviso recomendando usar só dados sintéticos, e posso continuar normalmente

**Critério 4.5** Dado que carreguei uma planilha CSV **Quando** o processamento está em andamento **Então** vejo o progresso em linhas e em porcentagem, não consigo iniciar outro lote ao mesmo tempo e posso cancelar o lote

**Critério 4.6** Dado que o lote foi processado na Web **Quando** ativo "Mascarar chaves no CSV" e baixo a planilha **Então** recebo o mesmo resultado que a CLI daria ao pedir as chaves mascaradas; com a opção desligada, que é o padrão, recebo a planilha sem máscara

## Interação e design

O protótipo da tela Web está em [`docs/prototipo/`](prototipo/), num único arquivo HTML exportado do Claude Design: [Classificador de chaves PIX · Protótipo Web](<prototipo/Classificador de chaves PIX · Protótipo Web.html>). Ele abre direto no navegador, sem instalação, e as pranchetas são interativas.

| Grupo        | Pranchetas                                                                                                                                         |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fluxo        | 1 · Tela inicial, 2 · Chave avulsa validada, 3 · CSV selecionado, 4 · Processando o lote (carregamento), 5 · Lote concluído                        |
| Estados      | CPF com dígito inválido, CSV sem a coluna `chave`, CSV vazio (0 chaves), lote com 1 chave, lote com 10.000 chaves, lote com repetidas marcadas      |
| Alternativas | A · Só o download do CSV anotado; B · Opção "Mascarar chaves no CSV"; nota com a decisão                                                           |

Decisões registradas no protótipo:

- **Mascaramento na Web: alternativa B.** A Web oferece o interruptor "Mascarar chaves no CSV", desligado por padrão. Assim, a Web tem paridade com o mascaramento da CLI, e quem não precisa de máscara recebe o mesmo download da alternativa A. A decisão foi tomada após o teste de clique e está registrada numa nota ao lado das pranchetas A e B.
- **Carregamento:** enquanto o lote roda, a tela mostra o progresso e o botão "Cancelar" (critério 4.5).
- **Lotes grandes:** a tabela mostra as primeiras 50 linhas do filtro escolhido. As demais ficam no CSV anotado.
- **Planilha vazia:** um CSV vazio ou só com cabeçalho interrompe o lote com uma mensagem (critério 2.9).
- **Duplicadas:** o protótipo marca todas as ocorrências, inclusive a primeira. A especificação confirma essa regra.

A prancheta de 10.000 chaves mostra o tempo observado no protótipo. A entrega mede a aplicação nas duas interfaces pelo procedimento do [plano do lote](specs/001-lote-csv/plan.md#decisões-para-a-entrega).

## Normalização e base de referência

- CPF e CNPJ numérico são normalizados para somente dígitos. O telefone preserva o `+` e o código do país, como em `+5561912345678`.
- O e-mail é normalizado para minúsculas e preserva os caracteres do endereço, como `.`, `+` e `@`. A EVP é normalizada para minúsculas com os hífens do UUID.
- Os exemplos dos critérios de aceite deste PRD são a referência do projeto. Os critérios 1.7 e 1.9 cobrem o telefone fixo com `+55` e a entrada de 11 dígitos sem `+55`, tratada como CPF inválido.

## Perguntas respondidas

- **Quais e-mails são aceitos?** Toda entrada com `@` é tratada como e-mail, mesmo que a validação falhe depois. O e-mail válido tem só caracteres ASCII, no máximo 77 caracteres, um único `@`, parte local e domínio com estrutura de endereço válida e pelo menos um ponto no domínio (`fulano@localhost` é inválido). A normalização converte para minúsculas e preserva `.`, `+` e `@`, então `P.Ix+Tag@Exemplo.com` vira `p.ix+tag@exemplo.com`. A versão formatada é igual à normalizada.

- **Quais telefones são aceitos?** Toda entrada que começa com `+` seguido de dígito é tratada como telefone. Só o DDI `+55` é aceito; outros DDIs recebem o motivo "apenas telefones com DDI +55 são aceitos". São aceitas três escritas: a compacta (`+5561912345678`) e as máscaras de celular (`+55 (61) 91234-5678`) e de fixo (`+55 (11) 3333-4444`). Outras variações, como `+55 61 91234-5678`, são inválidas com o motivo "formato de telefone inválido". O DDD precisa existir no plano de numeração da Anatel, guardado numa lista local com versão identificada. O celular tem 9 dígitos e começa com 9; o fixo tem 8 dígitos e começa com 2 a 5. Sem `+55`, 11 dígitos são CPF (critério 1.9) e 10 dígitos não são reconhecidos (critério 1.10).

- **Como saber que uma célula tem mais de uma chave?** Vírgula, ponto e vírgula e quebra de linha dentro da célula são os separadores. A célula tem várias chaves quando, separada por eles, forma pelo menos duas partes não vazias e cada parte tem um tipo reconhecível, mesmo que a validação de alguma falhe. Os espaços de um telefone formatado fazem parte da chave. Se alguma parte não tiver tipo reconhecível, a célula inteira é conferida como uma chave só. Exemplos: `fulano@exemplo.com, beltrano@exemplo.com` tem duas chaves; `529.982.247-25, texto qualquer` é uma chave com formato não reconhecido.

- **Quais linhas são duplicadas?** Duas linhas trazem a mesma chave quando as duas são válidas e têm o mesmo tipo e o mesmo valor normalizado, como `529.982.247-25` e `52998224725`. Todas as ocorrências são marcadas, inclusive a primeira, para quem corrige a planilha ver todas as linhas envolvidas. Chaves inválidas repetidas não são marcadas. A Web agrupa as repetidas (grupo A, B…) e mostra quantas vezes cada uma aparece.

- **Como o lote de 10 mil linhas é medido (critério 2.8)?** O ambiente de referência é uma máquina de desenvolvimento da dupla. As duas interfaces conferem o mesmo CSV sintético de 10 mil linhas, `lote_10mil.csv`, oferecido como exemplo na Web. O tempo vai da solicitação do processamento até o resultado ficar pronto para exportar; na CLI ele inclui a partida do Node e a escrita do CSV, e na Web aparece no topo do resultado. Cada interface roda cinco vezes, e o relatório registra equipamento, sistema, versões, entrada e tempos em [revisao.md](revisao.md). O critério falha com tempo igual ou superior a 5 segundos.
- A seção [Decisões para a entrega](specs/001-lote-csv/plan.md#decisões-para-a-entrega) define a entrada e a saída do lote, os separadores dentro da célula, o ambiente de referência e a manutenção dos DDDs.

- **Qual formato de EVP é aceito?** O validador aceita o formato hexadecimal canônico `8-4-4-4-12`, com hífens, independentemente da versão do UUID. A normalização mantém os hífens e converte as letras para minúsculas.

- **Qual é o padrão de mascaramento de cada tipo de chave? A Web também deve oferecer mascaramento?** Sim, a Web oferece mascaramento como opção, desligada por padrão (alternativa B do protótipo, 14/12/2026). O padrão mantém visível só uma parte de cada chave:

  | Tipo     | Original                               | Mascarada                              |
  | -------- | -------------------------------------- | -------------------------------------- |
  | CPF      | `529.982.247-25`                       | `***.982.247-**`                       |
  | CNPJ     | `11.222.333/0001-81`                   | `**.222.333/****-**`                   |
  | E-mail   | `p.ix+tag@exemplo.com`                 | `p***@exemplo.com`                     |
  | Telefone | `+55 (61) 91234-5678`                  | `+55 (61) *****-5678`                  |
  | EVP      | `123e4567-e89b-12d3-a456-426655440000` | `123e4567-****-****-****-********0000` |

  A máscara vale para todas as colunas com a chave, inclusive a coluna original `chave`. Tipo, validade, motivos e resumo não mudam.

## Fora do escopo

- Consultas ao DICT, à Receita Federal ou a qualquer serviço externo.
- CNPJ alfanumérico.
- Telefones estrangeiros.
- QR Code e BR Code (PIX Copia e Cola).
- Envio, recebimento ou simulação de transações.
- Geração de chaves sintéticas.
- Autenticação e contas de usuário.
- Histórico de lotes processados.
- Formatos de planilha além de CSV.
- Outros idiomas além do português.
