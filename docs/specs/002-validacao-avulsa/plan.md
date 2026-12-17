# Plano técnico — Validação avulsa

[Spec da funcionalidade](spec.md) · [Tarefas](tasks.md) · [Constituição](../../constituicao.md) · [Plano geral](../../plano-implementacao-geral.md)

## Arquitetura e arquivos

- `src/core/` concentra as regras e o catálogo de mensagens. A função existente `classificarChave(texto)` retorna `{ tipo, valida, normalizada, formatada, motivo }`.
- `src/cli.js` já usa esse contrato em `validar <chave>`. A página estática em `web/` vai importar o mesmo núcleo, apresentar as mensagens e aceitar envio pelo botão e pelo Enter.
- `tests/` verifica os tipos de chave, os motivos e a saída da CLI com `node --test`. O núcleo usa módulos ES e APIs nativas.

## Integração e verificação

Jéssica concluiu a CLI e os testes das tarefas T01–T03. Rebecca integra a tela Web em T04–T06. A dupla fecha a funcionalidade comparando os cinco tipos, formatos e mensagens de erro nas duas interfaces e registrando a verificação manual da Web.
