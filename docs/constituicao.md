# Constituição — Classificador de Chaves Pix

**Situação:** A versão 1.1.0 foi ratificada por Jéssica e Rebecca em 16/12/2026. A versão 1.0.0 foi ratificada em 15/12/2026.

## Contexto

O Classificador de Chaves Pix ajuda pessoas desenvolvedoras, analistas e equipes operacionais a identificar, validar, normalizar e formatar chaves antes de cadastrá-las ou importá-las em outro sistema. O projeto atende à entrega final do módulo e processa os dados na máquina de quem usa.

## Princípios

1. **Sem dependências de execução novas.** O código que roda na CLI e na Web DEVE usar apenas recursos nativos da plataforma. Nenhuma dependência de execução nova PODE entrar no projeto sem alteração aprovada desta constituição. A escolha de linguagem, ambiente e ferramenta de testes fica no [plano geral](plano-implementacao-geral.md#direção-técnica).
2. **Núcleo compartilhado e paridade.** CLI e Web DEVEM importar os mesmos módulos de regras e mensagens. Para a mesma entrada e as mesmas opções compartilhadas, os resultados DEVEM ser equivalentes. Cada interface cuida da sua entrada, saída e apresentação.
3. **Processamento local e privacidade.** O processamento DEVE ocorrer localmente. A aplicação NÃO DEVE enviar chaves ou planilhas a serviços externos, criar histórico ou registrar chaves em logs e diagnósticos. Tutoriais, documentação, protótipos e testes DEVEM usar apenas dados sintéticos.
4. **Linguagem e verificação.** Resultados, motivos e erros apresentados ao público DEVEM usar português claro. Cada critério de aceite DEVE ter uma verificação correspondente. A dupla DEVE registrar as verificações e as decisões de revisão com evidências reais.
5. **Uma fonte por regra.** O [PRD](prd.md) reúne a visão do produto e o [plano geral](plano-implementacao-geral.md) acompanha as etapas da entrega. Cada funcionalidade tem seu próprio `spec.md` para regras e critérios, `plan.md` para a solução técnica e `tasks.md` para a execução. Os documentos DEVEM referenciar a fonte da regra.

## Revisão

Jéssica e Rebecca DEVEM registrar a aprovação de alterações nos princípios antes de aplicá-las à entrega.

### Histórico de alterações

- **1.1.0 (16/12/2026):** o princípio 1 deixa de listar a stack e passa a tratar só da regra sobre dependências de execução. A lista de tecnologias foi para o plano geral. Origem: feedback da aula 07. Aprovada por Jéssica e Rebecca em 16/12/2026.
- **1.0.0 (15/12/2026):** versão inicial, ratificada por Jéssica e Rebecca.
