import { mensagens } from "../core/mensagens.js";
import { mascararChave } from "./mascaramento.js";

export const colunasResultado = [
  "tipo",
  "valida",
  "chave_normalizada",
  "chave_formatada",
  "motivo_erro",
  "duplicada",
];

function simOuNao(valor) {
  return valor ? "sim" : "não";
}

// Proteção contra fórmulas (design, "Preocupações transversais"): planilhas
// interpretam células que começam com =, +, - ou @ (e tabulação ou retorno de
// carro, usados para escondê-los) como fórmula. O prefixo ' força texto. Vale
// para todas as células, porque a chave normalizada também vem da entrada:
// "=1+1@exemplo.com" é um e-mail válido e "+5561912345678", um telefone.
const inicioDeFormula = /^[=+\-@\t\r]/;

function protegerFormula(texto) {
  return inicioDeFormula.test(texto) ? `'${texto}` : texto;
}

function campoCsv(valor, separador) {
  const texto = protegerFormula(String(valor));
  if (texto.includes(separador) || /["\r\n]/.test(texto)) {
    return `"${texto.replaceAll('"', '""')}"`;
  }
  return texto;
}

// Uma linha anotada, comum ao CSV e ao JSON. Com mascarar, a chave aparece
// mascarada na coluna original e nas colunas de resultado; tipo, validade,
// motivo e duplicidade não mudam (critério 3.5). Valores ausentes ficam null.
function* linhasAnotadas({ cabecalho, registros, resultados }, mascarar) {
  const indiceChave = cabecalho.indexOf("chave");

  for (const [indice, campos] of registros.entries()) {
    const resultado = resultados[indice];
    const ocultar = (valor) => (valor && mascarar ? mascararChave(valor, resultado.tipo) : valor);
    yield {
      originais: campos.map((campo, coluna) => (coluna === indiceChave ? ocultar(campo) : campo)),
      tipo: resultado.tipo,
      valida: resultado.valida,
      normalizada: ocultar(resultado.normalizada),
      formatada: ocultar(resultado.formatada),
      motivo: resultado.motivo ? mensagens[resultado.motivo] : null,
      duplicada: resultado.duplicada,
    };
  }
}

// Serializa o lote processado com o separador original: as colunas de entrada
// na mesma ordem, seguidas das seis colunas de resultado (critério 2.1).
// A proteção contra fórmulas é aplicada por último, sobre o valor já mascarado.
export function exportarCsv(lote, { mascarar = false } = {}) {
  const { separador, cabecalho } = lote;
  const linhas = [[...cabecalho, ...colunasResultado]];

  for (const linha of linhasAnotadas(lote, mascarar)) {
    linhas.push([
      ...linha.originais,
      linha.tipo ?? "",
      simOuNao(linha.valida),
      linha.normalizada ?? "",
      linha.formatada ?? "",
      linha.motivo ?? "",
      simOuNao(linha.duplicada),
    ]);
  }

  return linhas
    .map((campos) => campos.map((campo) => campoCsv(campo, separador)).join(separador))
    .join("\n")
    .concat("\n");
}

// Critério 3.4: um registro por linha, com as colunas originais pelo nome do
// cabeçalho e os mesmos campos de resultado do CSV, e o resumo no mesmo
// documento. valida e duplicada são booleanos. O JSON não é aberto em
// planilhas, então preserva os valores sem a proteção contra fórmulas.
export function exportarJson(lote, { mascarar = false } = {}) {
  const resultados = [];
  let numero = 0;

  for (const linha of linhasAnotadas(lote, mascarar)) {
    numero += 1;
    resultados.push({
      linha: numero,
      colunas: Object.fromEntries(lote.cabecalho.map((nome, coluna) => [nome, linha.originais[coluna]])),
      tipo: linha.tipo,
      valida: linha.valida,
      chave_normalizada: linha.normalizada,
      chave_formatada: linha.formatada,
      motivo_erro: linha.motivo,
      duplicada: linha.duplicada,
    });
  }

  return `${JSON.stringify({ resumo: lote.resumo, resultados }, null, 2)}\n`;
}
