# Especificação — Validação avulsa de chaves Pix

- **ID** SPEC-002
- **Status** Disponível na CLI. Integração Web em andamento.

## 1. Por quê

Analistas recebem chaves Pix soltas, por mensagem ou formulário, escritas de muitas formas: com ou sem máscara, com espaços, com letras maiúsculas, sem DDI. Sem uma conferência, a chave é cadastrada como veio e o erro só aparece quando um pagamento falha ou vai para o destinatário errado, e aí é preciso descobrir a origem e pedir a chave de novo. Saber na hora o tipo da chave, se ela é válida e por que não é evita esse retrabalho e dá um formato único para cadastrar.

## 2. Visão geral

Permitir a conferência de uma chave Pix antes do cadastro. A pessoa recebe o tipo, a validade e os formatos da chave ou o motivo da rejeição. A visão do produto está no [PRD](../../prd.md).

## 3. Regras de negócio

A entrada tem os espaços das pontas removidos. Uma entrada vazia é inválida com o motivo "chave vazia", e uma entrada com mais de 256 caracteres é inválida com o motivo "a chave excede 256 caracteres".

Os tipos são reconhecidos nesta ordem: e-mail, chave aleatória, telefone, CNPJ e CPF. O primeiro tipo que reconhece a forma da entrada determina o resultado, mesmo que a validação falhe depois. Se nenhum tipo reconhece a entrada, ela é inválida com o motivo "formato de chave PIX não reconhecido".

| Tipo            | Reconhecimento                                                        | Validação                                                                                                       | Normalizada                       | Formatada               |
| --------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------- |
| E-mail          | Contém `@`                                                            | Só caracteres ASCII, até 77 caracteres, um único `@`, estrutura de endereço válida e pelo menos um ponto no domínio | Minúsculas, preservando `.`, `+` e `@` | Igual à normalizada     |
| Chave aleatória | 32 caracteres hexadecimais, com ou sem hífens                         | Hífens obrigatórios no formato `8-4-4-4-12`, qualquer versão de UUID                                             | Minúsculas, com hífens            | Igual à normalizada     |
| Telefone        | Começa com `+` seguido de dígitos                                     | DDI `+55`, DDD existente, celular com 9 dígitos começando por 9 ou fixo com 8 dígitos começando por 2 a 5     | `+55`, DDD e número, sem espaços  | `+55 (DD) NNNNN-NNNN` ou `+55 (DD) NNNN-NNNN` |
| CNPJ            | 14 dígitos, com ou sem a máscara `00.000.000/0000-00`                 | Dígitos verificadores corretos e dígitos não todos iguais                                                       | Só dígitos, com zeros à esquerda  | `00.000.000/0000-00`    |
| CPF             | 11 dígitos, com ou sem a máscara `000.000.000-00`                     | Dígitos verificadores corretos e dígitos não todos iguais                                                       | Só dígitos                        | `000.000.000-00`        |

Regras complementares:

- Telefones são aceitos em três escritas: compacta (`+5561912345678`) e com as máscaras `+55 (61) 91234-5678` e `+55 (11) 3333-4444`. Outras variações de espaços, parênteses ou hífen são inválidas com o motivo "formato de telefone inválido".
- Onze dígitos sem `+55` são sempre tratados como CPF.
- A lista de DDDs válidos segue o plano de numeração da Anatel e tem uma versão identificada.
- CNPJ alfanumérico não é reconhecido.

## 4. História de usuário e critérios de aceite

### US-01 — Validar uma chave avulsa

**Como** analista, **quero** conferir uma chave individual, **para** identificar erros antes de cadastrá-la.

Uma analista recebe por mensagem a chave `+55 (61) 91234-5678` e quer saber se pode cadastrá-la.

1. Informa a chave na CLI ou no campo de validação da Web.
2. Vê o tipo (telefone), se é válida (sim), a versão normalizada (`+5561912345678`) e a formatada (`+55 (61) 91234-5678`).
3. Se a chave for inválida, vê o tipo reconhecido, quando houver, e o motivo do erro em português.

**1.1** **Dado** que informo `529.982.247-25`, com ou sem espaços nas pontas **Quando** peço a validação **Então** vejo o tipo CPF, a chave válida, a versão normalizada `52998224725` e a formatada `529.982.247-25`

**1.2** **Dado** que informo `529.982.247-26` **Quando** peço a validação **Então** vejo o tipo CPF, a chave inválida e o motivo "dígito verificador inválido"

**1.3** **Dado** que informo `111.111.111-11` **Quando** peço a validação **Então** vejo o tipo CPF, a chave inválida e o motivo "todos os dígitos são iguais"

**1.4** **Dado** que informo `11.222.333/0001-81` **Quando** peço a validação **Então** vejo o tipo CNPJ, a chave válida, a versão normalizada `11222333000181` e a formatada `11.222.333/0001-81`

**1.5** **Dado** que informo o CNPJ alfanumérico `12.ABC.345/01DE-35` **Quando** peço a validação **Então** a chave é inválida, sem tipo, e o motivo é "formato de chave PIX não reconhecido"

**1.6** **Dado** que informo `P.Ix+Tag@Exemplo.com` **Quando** peço a validação **Então** vejo o tipo e-mail, a chave válida e a versão normalizada `p.ix+tag@exemplo.com`

**1.7** **Dado** que informo `josé@exemplo.com` **Quando** peço a validação **Então** vejo o tipo e-mail, a chave inválida e o motivo "o e-mail contém caracteres fora do ASCII"

**1.8** **Dado** que informo um e-mail com mais de 77 caracteres **Quando** peço a validação **Então** vejo o tipo e-mail, a chave inválida e o motivo "o e-mail excede 77 caracteres"

**1.9** **Dado** que informo `fulano@localhost` **Quando** peço a validação **Então** vejo o tipo e-mail, a chave inválida e o motivo "o domínio do e-mail precisa ter pelo menos um ponto"

**1.10** **Dado** que informo `+55 (61) 91234-5678` **Quando** peço a validação **Então** vejo o tipo telefone, a chave válida, a versão normalizada `+5561912345678` e a formatada `+55 (61) 91234-5678`

**1.11** **Dado** que informo o telefone fixo `+551133334444` **Quando** peço a validação **Então** vejo o tipo telefone, a chave válida e a versão formatada `+55 (11) 3333-4444`

**1.12** **Dado** que informo `+55 (20) 91234-5678` **Quando** peço a validação **Então** vejo o tipo telefone, a chave inválida e o motivo "DDD inexistente"

**1.13** **Dado** que informo `+1 2025550123` **Quando** peço a validação **Então** vejo o tipo telefone, a chave inválida e o motivo "apenas telefones com DDI +55 são aceitos"

**1.14** **Dado** que informo `+55 61 91234-5678` **Quando** peço a validação **Então** vejo o tipo telefone, a chave inválida e o motivo "formato de telefone inválido"

**1.15** **Dado** que informo `61912345678`, 11 dígitos sem `+55` **Quando** peço a validação **Então** vejo o tipo CPF, a chave inválida e o motivo "dígito verificador inválido"

**1.16** **Dado** que informo `1133334444`, 10 dígitos sem `+55` **Quando** peço a validação **Então** a chave é inválida, sem tipo, e o motivo é "formato de chave PIX não reconhecido"

**1.17** **Dado** que informo `123E4567-E89B-12D3-A456-426655440000` **Quando** peço a validação **Então** vejo o tipo chave aleatória, a chave válida e a versão normalizada `123e4567-e89b-12d3-a456-426655440000`

**1.18** **Dado** que informo `123e4567e89b12d3a456426655440000` **Quando** peço a validação **Então** vejo o tipo chave aleatória, a chave inválida e o motivo "os hífens são obrigatórios na chave aleatória"

**1.19** **Dado** que informo `texto qualquer` **Quando** peço a validação **Então** a chave é inválida, sem tipo, e o motivo é "formato de chave PIX não reconhecido"

**1.20** **Dado** que informo uma entrada só com espaços **Quando** peço a validação **Então** a chave é inválida, sem tipo, e o motivo é "chave vazia"

**4.1** **Dado** que digito uma chave no campo de validação **Quando** peço a validação **Então** vejo o mesmo resultado que a CLI daria para essa chave

O aviso na Web segue o critério 4.4 da [SPEC-001](../001-lote-csv/spec.md).

## 5. Invariantes de domínio

Tipo, validade, formatos e motivo coincidem entre CLI e Web para a mesma entrada. A normalização preserva os caracteres previstos para cada tipo.

## 6. Pré-condições e tratamento de erros

A entrada é um texto. Quando a chave é inválida, informar o motivo e manter o tipo quando reconhecido.

Motivos de erro apresentados:

| Situação                                         | Motivo                                                   |
| ------------------------------------------------ | -------------------------------------------------------- |
| Entrada vazia ou só com espaços                  | chave vazia                                              |
| Entrada com mais de 256 caracteres               | a chave excede 256 caracteres                            |
| Nenhum tipo reconhece a entrada                  | formato de chave PIX não reconhecido                     |
| CPF ou CNPJ com dígitos todos iguais             | todos os dígitos são iguais                              |
| CPF ou CNPJ com dígito verificador errado        | dígito verificador inválido                              |
| Chave aleatória sem hífens                       | os hífens são obrigatórios na chave aleatória            |
| E-mail com caractere fora do ASCII               | o e-mail contém caracteres fora do ASCII                 |
| E-mail com mais de 77 caracteres                 | o e-mail excede 77 caracteres                            |
| E-mail com estrutura inválida                    | formato de e-mail inválido                               |
| E-mail sem ponto no domínio                      | o domínio do e-mail precisa ter pelo menos um ponto      |
| Telefone com DDI diferente de `+55`              | apenas telefones com DDI +55 são aceitos                 |
| Telefone com DDD inexistente                     | DDD inexistente                                          |
| Telefone fora das escritas aceitas               | formato de telefone inválido                             |
| Número que não é fixo nem celular                | número de telefone inválido para fixo ou celular         |

## 7. Fora do escopo

A conferência de CSV e o mascaramento na exportação fazem parte da [SPEC-001](../001-lote-csv/spec.md). As restrições gerais da entrega estão no [PRD](../../prd.md).
