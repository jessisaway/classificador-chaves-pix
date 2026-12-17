# Tarefas — Validação avulsa

Base: [SPEC-002](spec.md) e [plano técnico](plan.md).

Para comportamento novo, siga TDD em quatro passos. **Red** confirma a falha esperada. **Green** implementa o comportamento mínimo e confirma que o teste passou. **Diff** revisa as alterações com `git diff` e confere os critérios de aceite. **Commit** registra a tarefa em Conventional Commits. Faça a revisão antes de avançar.

Para código existente, os testes de caracterização podem passar na primeira execução. Nas tarefas de interface e documentação, as verificações indicadas são manuais. Os critérios usam a numeração da spec.

## Fase 1 — Núcleo de validação

- [x] Núcleo e CLI avulsa disponíveis para os cinco tipos. A cobertura automatizada está nas tarefas T01–T03.

## Fase 2 — Validação avulsa

- [x] **T01 — Cobrir CPF e CNPJ · Jéssica**
  - **Arquivos** `tests/documentos.test.js`, `src/core/documentos.js`.
  - **Aceite** 1.1–1.5 e 1.15.
  - **Ação** Adicionar os casos de CPF e CNPJ definidos na spec.
  - **Teste inicial** Caracterizar máscaras, dígitos incorretos e repetidos e CNPJ alfanumérico. Os casos podem passar de saída porque o código já existe.
  - **Verificação** Rodar `node --test tests/documentos.test.js`.
  - **Commit** `test(pix): cobre validacao de CPF e CNPJ`

- [x] **T02 — Cobrir e-mail, telefone e EVP · Jéssica**
  - **Arquivos** `tests/email.test.js`, `tests/telefone.test.js`, `tests/evp.test.js`, `src/core/email.js`, `src/core/telefone.js`, `src/core/evp.js`.
  - **Aceite** 1.6–1.14 e 1.17–1.18.
  - **Ação** Adicionar os casos de e-mail, telefone e EVP definidos na spec.
  - **Teste inicial** Caracterizar normalização e mensagens para domínio sem ponto, DDI estrangeiro e EVP sem hífens. Corrigir somente divergências encontradas no código existente.
  - **Verificação** Rodar os três arquivos com `node --test` e conferir as mensagens da especificação.
  - **Commit** `test(pix): cobre email telefone e EVP`

- [x] **T03 — Cobrir a CLI avulsa · Jéssica**
  - **Arquivos** `tests/cli-avulsa.test.js`, `src/cli.js`.
  - **Aceite** 1.16 e 1.19–1.20.
  - **Ação** Executar o comando validar em subprocesso e conferir saída, erro e código.
  - **Teste inicial** Caracterizar a saída do comando com chave válida, texto desconhecido e espaços. Os casos podem passar de saída porque a CLI já existe.
  - **Verificação** Rodar `node --test tests/cli-avulsa.test.js`.
  - **Commit** `test(cli): cobre saida da validacao avulsa`

- [x] **T04 — Criar o formulário Web · Rebecca**
  - **Arquivos** `web/index.html`, `web/styles.css`.
  - **Aceite** jornada avulsa e parte Web de 4.4.
  - **Ação** Criar a página Web com aviso, campo de chave e botão de validar.
  - **Teste inicial** Abrir a página e procurar aviso, campo e botão. A verificação falha enquanto a página executável estiver ausente.
  - **Verificação** Servir a pasta do projeto e abrir a página no navegador.
  - **Commit** `feat(web): cria formulario de chave avulsa`

- [x] **T05 — Mostrar o resultado válido no navegador · Rebecca**
  - **Arquivos** `web/index.html`, `web/avulsa.js`.
  - **Aceite** 1.1 e 4.1.
  - **Ação** Importar o núcleo e mostrar o resultado devolvido por classificarChave.
  - **Teste inicial** Enviar `529.982.247-25` e esperar tipo CPF, validade e os dois formatos. O formulário inicial ainda não apresenta esse resultado.
  - **Verificação** Comparar com a CLI e repetir com um caso válido de cada tipo. Depende da tarefa 04.
  - **Commit** `feat(web): integra validacao avulsa ao nucleo`

- [x] **T06 — Mostrar erros e substituir o resultado anterior · Rebecca**
  - **Arquivos** `web/avulsa.js`, `web/index.html`.
  - **Aceite** casos inválidos de 1.2–1.20 e paridade de 4.1.
  - **Ação** Traduzir os motivos pelo catálogo e substituir o resultado anterior a cada envio.
  - **Teste inicial** Após validar um CPF válido, enviar por Enter um CPF com dígito incorreto e esperar que a tela troque o resultado pelo erro com tipo CPF.
  - **Verificação** Comparar CLI e Web para os casos inválidos da especificação. Depende da tarefa 05.
  - **Commit** `fix(web): exibe erros da validacao avulsa`
