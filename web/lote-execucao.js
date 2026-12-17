import { lerCsv } from "../src/lote/leitura.js";
import { processarLote } from "../src/lote/processamento.js";

// Critério 2.7: a Web aceita até 10 mil linhas de dados.
export const limiteWeb = 10000;

// Lê e confere a planilha com os mesmos módulos da CLI. Erros de estrutura e
// de limite chegam como exceção, antes de qualquer linha ser classificada.
export function conferirPlanilha(texto, { aoProgredir } = {}) {
  return processarLote(lerCsv(texto, { limite: limiteWeb }), { aoProgredir });
}
