# Especificação — Conferência de chaves Pix em lote

- **ID** SPEC-001
- **Status** Em implementação

## 1. Por quê

Equipes operacionais e pessoas desenvolvedoras recebem planilhas com centenas ou milhares de chaves Pix para importar em outro sistema. Hoje a conferência é manual ou feita com scripts avulsos, e os erros (dígito verificador errado, telefone sem DDI, e-mail mal escrito, a mesma chave repetida) só aparecem durante a importação. Nesse ponto, cada erro custa mais: a importação falha ou grava dados errados, alguém precisa localizar a linha problemática, pedir a correção a quem enviou a planilha e repetir o processo. Conferir o lote inteiro antes da importação, com o motivo de cada erro na própria linha, permite devolver a planilha corrigível de uma só vez.

## 2. Visão geral

A conferência de CSV ajuda equipes operacionais e pessoas desenvolvedoras a identificar chaves inválidas e duplicadas antes de importar uma planilha. A Web atende a conferência manual e a CLI atende automações. A visão do produto está no [PRD](../../prd.md).

## 3. Regras de negócio

O lote usa as regras da [validação avulsa](../002-validacao-avulsa/spec.md) para cada chave e preserva as linhas e as colunas de entrada, acrescentando os resultados e o resumo.

## 4. Histórias de usuário e critérios de aceite

### US-02 — Conferir uma planilha CSV

**Como** pessoa que recebe planilhas de chaves, **quero** conferir um lote e obter o resultado de cada linha, **para** corrigir dados antes da importação.

Uma analista recebe de outra área uma planilha exportada do Excel com 800 chaves de fornecedores e precisa importá-la no sistema de pagamentos até o fim do dia.

1. Envia a planilha para conferência, sem alterar o arquivo recebido.
2. Vê o resumo do lote: 800 entradas, 785 válidas, 15 inválidas e a contagem por tipo.
3. Abre a planilha anotada e encontra, em cada linha, o tipo, se é válida, as versões normalizada e formatada e, nas inválidas, o motivo em português.
4. Percebe que duas linhas trazem o mesmo CPF escrito de formas diferentes, ambas marcadas como duplicadas.
5. Devolve à área de origem só as linhas inválidas e duplicadas, com o motivo de cada uma, e importa a planilha depois da correção.

**2.1** **Dado** que envio um CSV UTF-8 com cabeçalho e uma coluna `chave`, separado por `,` ou `;` **Quando** o processamento termina **Então** recebo as colunas originais, na mesma ordem e com o mesmo separador, acrescidas de `tipo`, `valida`, `chave_normalizada`, `chave_formatada`, `motivo_erro` e `duplicada`

**2.2** **Dado** que uma linha tem a coluna `chave` vazia ou só com espaços **Quando** o processamento termina **Então** a linha continua no arquivo, marcada como inválida, com o motivo "chave vazia"

**2.3** **Dado** que uma célula tem mais de uma chave **Quando** o processamento termina **Então** a linha é marcada como inválida, com o motivo "mais de uma chave na mesma célula"

**2.4** **Dado** que a mesma chave válida aparece em duas linhas com escritas diferentes, como `529.982.247-25` e `52998224725` **Quando** o processamento termina **Então** as duas linhas continuam no arquivo e ambas são marcadas como duplicadas, inclusive a primeira ocorrência

**2.5** **Dado** que o processamento terminou **Quando** vejo o resultado **Então** encontro o total de entradas, de válidas, de inválidas e a contagem por tipo

**2.6** **Dado** que envio um CSV sem a coluna `chave` ou com a estrutura quebrada **Quando** tento processá-lo **Então** o lote é interrompido sem gerar arquivo parcial e a mensagem indica o problema e, quando possível, a linha

**2.7** **Dado** que envio um CSV com mais de 100 mil linhas na CLI, ou mais de 10 mil na Web **Quando** tento processá-lo **Então** o lote é recusado antes de começar, com uma mensagem informando o limite

**2.8** **Dado** que envio um CSV de 10 mil linhas **Quando** o processamento começa **Então** ele termina em menos de 5 segundos

**2.9** **Dado** que envio um CSV vazio ou só com o cabeçalho **Quando** tento processá-lo **Então** o lote é interrompido sem gerar arquivo e a mensagem diz que a planilha não tem linhas de dados

### US-03 — Conferir uma planilha pela CLI

**Como** pessoa desenvolvedora, **quero** conferir um CSV em uma automação, **para** que a automação saiba, sem intervenção humana, se pode seguir com a importação.

Uma pessoa desenvolvedora integra a conferência num pipeline que recebe um CSV exportado do Excel, com uma coluna `chave`.

1. Pede a conferência do arquivo pela CLI.
2. Recebe a mesma planilha, com as colunas originais e o mesmo separador, acrescida do resultado de cada linha.
3. Vê o resumo do lote: total de entradas, válidas, inválidas e contagem por tipo.
4. Escolhe se chaves inválidas devem interromper a automação ou só ficar registradas no resultado.
5. Quando precisa compartilhar o resultado, pede um registro estruturado por linha ou as chaves mascaradas.

**3.1** **Dado** que o lote tem chaves inválidas **Quando** peço a conferência sem pedir a interrupção nesses casos **Então** recebo o resultado e a automação segue como em um lote sem erros

**3.2** **Dado** que o lote tem chaves inválidas **Quando** peço que a conferência interrompa a automação nesses casos **Então** a automação é interrompida, e o resultado continua disponível

**3.3** **Dado** que informo um arquivo inexistente, uma opção desconhecida ou um CSV com a estrutura quebrada **Quando** peço a conferência **Então** vejo a mensagem de erro, a automação é interrompida e consegue distinguir essa falha da interrupção por chaves inválidas

**3.4** **Dado** que peço o resultado em formato estruturado **Quando** o processamento termina **Então** recebo um registro por linha, com as colunas originais e os campos de resultado, e o resumo do lote

**3.5** **Dado** que peço que as chaves sejam mascaradas **Quando** o processamento termina **Então** os valores das chaves aparecem mascarados em todas as colunas, inclusive na coluna original `chave`, conforme a tabela de mascaramento, e o tipo, a validade, os motivos e o resumo não mudam

### US-04 — Conferir uma planilha pela Web

**Como** pessoa da equipe operacional, **quero** conferir um CSV pelo navegador, **para** revisar os resultados e baixar a planilha anotada.

Uma pessoa da equipe operacional precisa conferir uma planilha de mil chaves antes da importação e não usa terminal.

1. Abre a página e vê o aviso recomendando usar só dados sintéticos.
2. Carrega o CSV. O arquivo é processado no próprio navegador, sem ser enviado a nenhum servidor.
3. Acompanha o progresso em linhas e em porcentagem e pode cancelar o lote.
4. Vê o resumo e uma tabela com as primeiras 50 linhas do filtro escolhido.
5. Decide se quer mascarar as chaves (opção desligada por padrão) e baixa a planilha anotada.

**4.2** **Dado** que carrego uma planilha CSV **Quando** o processamento termina **Então** vejo o resumo do lote, as primeiras 50 linhas do filtro escolhido e posso baixar a planilha anotada

**4.3** **Dado** que carrego uma planilha CSV **Quando** ela é processada **Então** o conteúdo do arquivo não é enviado a nenhum servidor nem registrado em logs

**4.4** **Dado** que abro a Web ou processo um lote na CLI **Quando** a interface aparece **Então** vejo um aviso recomendando usar só dados sintéticos, e posso continuar normalmente

**4.5** **Dado** que carreguei uma planilha CSV **Quando** o processamento está em andamento **Então** vejo o progresso em linhas e em porcentagem, não consigo iniciar outro lote ao mesmo tempo e posso cancelar o lote

**4.6** **Dado** que o lote foi processado na Web **Quando** ativo "Mascarar chaves no CSV" e baixo a planilha **Então** recebo o mesmo resultado que a CLI daria ao pedir as chaves mascaradas; com a opção desligada, que é o padrão, recebo a planilha sem máscara

#### Mascaramento

O mascaramento mantém visível só uma parte de cada chave:

| Tipo            | Original                               | Mascarada                              |
| --------------- | -------------------------------------- | -------------------------------------- |
| CPF             | `529.982.247-25`                       | `***.982.247-**`                       |
| CNPJ            | `11.222.333/0001-81`                   | `**.222.333/****-**`                   |
| E-mail          | `p.ix+tag@exemplo.com`                 | `p***@exemplo.com`                     |
| Telefone        | `+55 (61) 91234-5678`                  | `+55 (61) *****-5678`                  |
| Chave aleatória | `123e4567-e89b-12d3-a456-426655440000` | `123e4567-****-****-****-********0000` |

## 5. Invariantes de domínio

A saída preserva a ordem dos registros e marca todas as ocorrências válidas repetidas. A máscara preserva validade, motivos, duplicidade e totais. Os dados permanecem na máquina de quem usa.

## 6. Pré-condições e tratamento de erros

O CSV deve ter cabeçalho, coluna chave e ao menos uma linha de dados. Falhas estruturais interrompem a geração da saída e informam a linha quando possível. Células com múltiplas chaves recebem o motivo **mais de uma chave na mesma célula**.

As opções da CLI, os códigos de saída e as decisões de entrada, saída e medição estão no [plano técnico](plan.md).

## 7. Fora do escopo

- Consultas ao DICT, à Receita Federal ou a qualquer serviço externo.
- CNPJ alfanumérico.
- Telefones estrangeiros e telefones sem `+55`.
- Escritas de telefone diferentes das três aceitas.
- QR Code e BR Code (Pix Copia e Cola).
- Envio, recebimento ou simulação de transações.
- Geração de chaves sintéticas.
- Autenticação e contas de usuário.
- Histórico de lotes processados.
- Formatos de planilha além de CSV.
- Outros idiomas além do português.
