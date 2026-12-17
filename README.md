# Classificador de Chaves Pix

O **Classificador de Chaves Pix** é uma ferramenta para identificar, validar, normalizar e formatar chaves Pix, individualmente ou em lotes CSV. A solução auxilia pessoas desenvolvedoras, analistas de dados e equipes operacionais na conferência de planilhas antes da importação em outros sistemas, identificando chaves inválidas e duplicadas.

O projeto foi desenvolvido por [**jessisaway**](https://github.com/jessisaway) e [**bkannzz**](https://github.com/bkannzz) durante o programa de formação **Diverse Dev**, em parceria com a **Ada** e o **Mercado Eletrônico**. Como parte da formação, a dupla aplicou práticas de desenvolvimento orientado a especificações (Spec-Driven Development), prototipação, implementação assistida por IA e testes automatizados.

A aplicação oferece uma interface Web e uma CLI em Node.js, com um núcleo de validação compartilhado e processamento local de dados.

> A validação verifica formatos e dígitos verificadores, sem consultar o cadastro de chaves Pix ou confirmar a titularidade de uma conta.

![Interface Web do Classificador de Chaves Pix com validação de CPF e planilha CSV de exemplo.](./docs/img/interface-web.png)

## Sumário

1. [Arquitetura](#1-arquitetura)
2. [Interfaces e funcionalidades](#2-interfaces-e-funcionalidades)
3. [Fluxo de execução](#3-fluxo-de-execução)
4. [Como configurar](#4-como-configurar)
5. [Como executar](#5-como-executar)
6. [Status da implementação](#6-status-da-implementação)
7. [Documentação](#7-documentação)
8. [Estrutura do repositório](#estrutura-do-repositório)

## 1. Arquitetura

A solução é organizada em módulos JavaScript compartilhados entre o terminal e o navegador. As regras de negócio ficam no núcleo, enquanto a CLI e a Web tratam a entrada, a apresentação e a exportação dos resultados.

```mermaid
flowchart TD
    CLI["CLI (Node.js)"] --> A["Validação avulsa"]
    WEB["Interface Web"] --> A
    CLI --> CSV["Processamento CSV"]
    WEB --> W["Web Worker"]
    W --> CSV
    A --> CORE["Núcleo de classificação e validação"]
    CSV --> CORE
    CSV --> DUP["Detecção de duplicatas e resumo"]
    DUP --> EXP["Mascaramento e exportação"]
    EXP --> OUT["CSV / JSON"]
```

### Núcleo de validação

O módulo `src/core/` implementa as regras para cinco tipos de chaves.

| Tipo     | Validação                                  | Exemplo de formato                     |
| -------- | ------------------------------------------ | -------------------------------------- |
| CPF      | Estrutura e dígitos verificadores          | `529.982.247-25`                       |
| CNPJ     | Estrutura numérica e dígitos verificadores | `11.222.333/0001-81`                   |
| E-mail   | Formato e limite de caracteres             | `p.ix+tag@exemplo.com`                 |
| Telefone | DDI brasileiro, DDD e numeração            | `+55 (61) 91234-5678`                  |
| EVP      | Formato da chave aleatória, com hífens     | `123e4567-e89b-12d3-a456-426655440000` |

A função `classificarChave(texto)` retorna o tipo, a validade, o valor normalizado, o valor formatado e o motivo em caso de erro. As mensagens de validação são compartilhadas pelas duas interfaces.

### Processamento em lote

O módulo `src/lote/` concentra a leitura de CSV, a classificação dos registros, a detecção de duplicatas, o mascaramento e a exportação. O processamento faz duas passadas pelos registros, permitindo identificar todas as ocorrências de uma mesma chave válida, inclusive a primeira.

### Tecnologias principais

| Categoria         | Tecnologia              | Finalidade                                                      |
| ----------------- | ----------------------- | --------------------------------------------------------------- |
| Linguagem         | JavaScript (ES Modules) | Regras de negócio e lógica das interfaces.                      |
| CLI               | Node.js 20+             | Processamento local, leitura e gravação de arquivos.            |
| Interface Web     | HTML, CSS e JavaScript  | Validação manual e processamento de planilhas no navegador.     |
| Processamento Web | Web Workers             | Execução do lote em segundo plano, progresso e cancelamento.    |
| Formatos de dados | CSV e JSON              | Entrada de planilhas e exportação dos resultados.               |
| Testes            | Node.js Test Runner     | Testes unitários, de integração e de paridade entre interfaces. |
| Desenvolvimento   | Spec-Driven Development | Especificações, planos técnicos, tarefas e critérios de aceite. |

Os módulos utilizam APIs nativas, sem dependências de execução externas. Os detalhes da arquitetura e das decisões técnicas estão no [design técnico](./docs/design.md).

## 2. Interfaces e funcionalidades

### CLI

A interface de linha de comando permite validar chaves avulsas e processar arquivos CSV com até 100 mil registros. Pode ser utilizada em automações, scripts e pipelines, com saída em CSV ou JSON e códigos de saída para controle de falhas.

| Opção do comando `lote` | Finalidade                                                              |
| ----------------------- | ----------------------------------------------------------------------- |
| `-o <destino>`          | Gravar o resultado em um arquivo.                                       |
| `--json`                | Exportar os registros e o resumo em JSON.                               |
| `--strict`              | Sinalizar a existência de chaves inválidas por meio do código de saída. |
| `--mascarar`            | Ocultar parte das chaves nas colunas exportadas.                        |

### Interface Web

A página em `web/` permite conferir uma chave individual ou carregar uma planilha com até 10 mil registros.

- Exemplos sintéticos para demonstrar as funcionalidades.
- Indicador de progresso e cancelamento do processamento.
- Resumo de chaves válidas, inválidas e duplicadas.
- Prévia de até 50 registros, com filtros por situação.
- Download do CSV anotado com mascaramento opcional.

A interface segue o [protótipo Web](<./docs/prototipo/Classificador de chaves PIX · Protótipo Web.html>).

### Privacidade e segurança

O processamento ocorre na máquina de quem utiliza a aplicação. Na Web, os registros são processados em um Web Worker e uma política de segurança restringe conexões de rede.

A exportação inclui proteção contra interpretação de células como fórmulas em planilhas. O mascaramento opcional reduz a exposição das chaves nos resultados compartilhados. O valor integral das chaves fica fora dos diagnósticos e logs do lote.

## 3. Fluxo de execução

### Validação individual

1. A pessoa informa uma chave na interface Web ou na CLI.
2. O núcleo identifica o tipo de chave e aplica as regras de validação.
3. A interface apresenta o resultado, os formatos normalizado e formatado ou o motivo da invalidez.

### Processamento de planilha CSV

```mermaid
flowchart TD
    A["Arquivo CSV"] --> B["Leitura e validação da estrutura"]
    B --> C["Classificação e normalização"]
    C --> D["Identificação de duplicatas"]
    D --> E["Resumo do lote"]
    E --> F["Mascaramento opcional"]
    F --> G["Exportação CSV ou JSON"]
```

O CSV de entrada deve estar em UTF-8, com ou sem BOM, possuir cabeçalho e uma coluna chamada `chave`. São aceitos os separadores vírgula e ponto e vírgula.

O processamento preserva as linhas e colunas originais e acrescenta seis colunas ao resultado.

| Coluna              | Conteúdo                                            |
| ------------------- | --------------------------------------------------- |
| `tipo`              | Tipo reconhecido da chave.                          |
| `valida`            | Resultado da validação.                             |
| `chave_normalizada` | Valor padronizado da chave válida.                  |
| `chave_formatada`   | Valor formatado para exibição.                      |
| `motivo_erro`       | Descrição do motivo de invalidez.                   |
| `duplicada`         | Indicação de ocorrências de uma mesma chave válida. |

No CSV, os indicadores de validade e duplicidade usam `sim` e `não`. No JSON, são booleanos, e os campos sem valor são representados por `null`.

## 4. Como configurar

### Pré-requisitos

- Git.
- Node.js 20 ou superior.
- Navegador moderno com suporte a módulos JavaScript e Web Workers.

### Clonar o repositório

```bash
git clone https://github.com/jessisaway/classificador-chaves-pix.git
cd classificador-chaves-pix
```

A CLI e a suíte de testes utilizam os recursos nativos do Node.js, portanto não é necessário instalar dependências de execução.

Para utilizar a interface Web, é necessário servir a raiz do projeto por HTTP.

## 5. Como executar

### Validação individual pela CLI

Na raiz do repositório, execute:

```bash
node src/cli.js validar "529.982.247-25"
```

O resultado informa o tipo CPF, a validade e as versões normalizada e formatada da chave.

### Processamento em lote pela CLI

Crie um arquivo `exemplo.csv` com dados sintéticos.

```csv
nome,chave
Pessoa A,529.982.247-25
Pessoa B,52998224725
Pessoa C,529.982.247-26
```

Execute a conferência:

```bash
node src/cli.js lote exemplo.csv -o conferida.csv
```

As duas primeiras entradas são reconhecidas como duplicadas. A terceira é identificada como inválida por possuir um dígito verificador incorreto.

Para exportar em JSON ou mascarar as chaves:

```bash
node src/cli.js lote exemplo.csv --json -o conferida.json
node src/cli.js lote exemplo.csv --mascarar -o conferida_mascarada.csv
```

Para utilizar a ferramenta em uma automação com verificação de inválidas:

```bash
node src/cli.js lote exemplo.csv --strict -o conferida.csv
```

| Código de saída do lote | Significado                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------- |
| `0`                     | Execução concluída, respeitando o modo selecionado.                                     |
| `1`                     | Falha de argumento, arquivo, estrutura CSV ou gravação.                                 |
| `2`                     | Chaves inválidas encontradas com a opção `--strict`. O resultado é gravado normalmente. |

Consulte `node src/cli.js --help` para visualizar os comandos disponíveis.

### Interface Web

Na raiz do repositório, inicie um servidor estático:

```bash
npx serve .
```

Abra o endereço indicado no terminal, acrescentando `/web/` ao caminho. Por exemplo, `http://localhost:3000/web/`.

Também é possível utilizar `python -m http.server 8000` e acessar `http://localhost:8000/web/`.

Na página, confirme o aviso de uso de dados sintéticos, informe uma chave individual ou selecione um CSV. Depois do processamento, confira o resumo, aplique os filtros e baixe o arquivo anotado.

### Testes automatizados

```bash
npm test
```

A suíte cobre o núcleo de regras, a CLI, a leitura e o processamento de CSV, a exportação, o mascaramento e a lógica compartilhada com a Web. A execução documentada na [revisão técnica](./docs/revisao.md) registrou **129 testes aprovados**.

## 6. Status da implementação

### Entregue

- Validação, classificação, normalização e formatação dos cinco tipos de chaves.
- Validação avulsa por CLI e interface Web.
- Processamento CSV de até 100 mil registros na CLI e 10 mil na Web.
- Identificação de chaves inválidas e duplicadas.
- Exportação CSV e JSON pela CLI e download de CSV pela Web.
- Mascaramento opcional, proteção contra fórmulas e processamento local.
- Progresso, cancelamento e filtros de resultados na Web.
- Testes automatizados, protótipo e documentação técnica.

### Limites do escopo

A implementação contempla CNPJ numérico e telefones brasileiros com DDI `+55`. CNPJ alfanumérico, telefones estrangeiros e serviços externos de verificação de chaves ficam fora do escopo definido no [PRD](./docs/prd.md).

## 7. Documentação

A documentação acompanha as etapas de definição, especificação, planejamento, implementação e revisão da aplicação.

| Documento                                                                            | Conteúdo                                                                                                                                                                |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [PRD](./docs/prd.md)                                                                 | Contexto, requisitos, escopo e histórias do produto.                                                                                                                    |
| [Constituição](./docs/constituicao.md)                                               | Princípios que orientam o desenvolvimento.                                                                                                                              |
| [Design técnico](./docs/design.md)                                                   | Arquitetura, módulos e decisões técnicas.                                                                                                                               |
| [Especificação geral](./docs/spec.md)                                                | Jornadas e critérios de aceite da entrega.                                                                                                                              |
| [Plano de tarefas](./docs/plano.md)                                                  | Sequência de execução e checklists.                                                                                                                                     |
| [Plano geral de implementação](./docs/plano-implementacao-geral.md)                  | Etapas e responsabilidades da dupla.                                                                                                                                    |
| Validação avulsa                                                                     | [Especificação](./docs/specs/002-validacao-avulsa/spec.md), [plano](./docs/specs/002-validacao-avulsa/plan.md) e [tarefas](./docs/specs/002-validacao-avulsa/tasks.md). |
| Lote CSV                                                                             | [Especificação](./docs/specs/001-lote-csv/spec.md), [plano](./docs/specs/001-lote-csv/plan.md) e [tarefas](./docs/specs/001-lote-csv/tasks.md).                         |
| [Protótipo Web](<./docs/prototipo/Classificador de chaves PIX · Protótipo Web.html>) | Referência visual e de interação da aplicação.                                                                                                                          |
| [Revisão técnica](./docs/revisao.md)                                                 | Decisões de revisão, medições de desempenho e evidências dos testes.                                                                                                    |

## Estrutura do repositório

```text
classificador-chaves-pix/
├── src/
│   ├── cli.js                 # Interface de linha de comando
│   ├── core/                  # Núcleo de classificação e validação
│   │   ├── index.js           # Classificação das chaves
│   │   ├── documentos.js      # CPF e CNPJ
│   │   ├── email.js           # E-mail
│   │   ├── telefone.js        # Telefone
│   │   ├── evp.js             # Chave aleatória
│   │   ├── mensagens.js       # Catálogo de mensagens
│   │   └── dados/ddds.js      # Códigos de área brasileiros
│   └── lote/                  # Processamento CSV compartilhado
│       ├── index.js
│       ├── leitura.js
│       ├── processamento.js
│       ├── exportacao.js
│       └── mascaramento.js
├── web/                       # Interface Web estática
│   ├── index.html
│   ├── styles.css
│   ├── avulsa.js
│   ├── apresentacao.js
│   ├── lote.js
│   ├── lote-worker.js
│   ├── lote-execucao.js
│   ├── lote-apresentacao.js
│   └── lote-exemplos.js
├── tests/                     # Testes automatizados
├── docs/                      # Documentação do projeto
│   ├── img/                   # Captura da interface Web
│   ├── specs/                 # Specs, planos e tarefas
│   └── prototipo/             # Protótipo Web
├── package.json               # Configuração do projeto Node.js
├── .gitignore
├── LICENSE
└── README.md
```

## Autoria

Projeto desenvolvido por [**jessisaway**](https://github.com/jessisaway) e [**bkannzz**](https://github.com/bkannzz) no programa Diverse Dev, em parceria com a Ada e o Mercado Eletrônico.

Distribuído sob a [licença do repositório](./LICENSE).
