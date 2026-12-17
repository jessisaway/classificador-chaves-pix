import { exportarCsv } from "./exportacao.js";
import { lerCsv } from "./leitura.js";
import { processarLote } from "./processamento.js";

export { colunasResultado, exportarCsv, exportarJson } from "./exportacao.js";
export { lerCsv } from "./leitura.js";
export { mascararChave } from "./mascaramento.js";
export { processarLote } from "./processamento.js";

// Fluxo único do lote para a CLI e a Web: leitura (Jéssica), classificação e
// resumo, e exportação (Rebecca). Erros de estrutura e de limite são lançados
// pela leitura, antes de qualquer saída (critérios 2.6, 2.7 e 2.9).
export function conferirLote(conteudo, { limite, mascarar = false, aoProgredir } = {}) {
  const lote = processarLote(lerCsv(conteudo, { limite }), { aoProgredir });
  return { lote, resumo: lote.resumo, csv: exportarCsv(lote, { mascarar }) };
}
