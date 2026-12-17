import { mensagens } from "../src/core/mensagens.js";
import { exportarCsv } from "../src/lote/exportacao.js";
import { mascararChave } from "../src/lote/mascaramento.js";

// Converte o lote processado nos textos da tela do protótipo, sem tocar no DOM.

export const linhasNaPrevia = 50;

const numero = new Intl.NumberFormat("pt-BR");

export function formatarNumero(valor) {
  return numero.format(valor);
}

function plural(quantidade, singular, pluralizado) {
  return `${formatarNumero(quantidade)} ${quantidade === 1 ? singular : pluralizado}`;
}

// Rótulos curtos da tabela e da contagem por tipo, como no protótipo.
const rotulosCurtos = { CPF: "CPF", CNPJ: "CNPJ", EMAIL: "E-mail", TELEFONE: "Telefone", EVP: "EVP" };
const tipos = ["CPF", "CNPJ", "EMAIL", "TELEFONE", "EVP"];

const filtros = [
  {
    filtro: "todas",
    rotulo: "Todas",
    incluir: () => true,
    legenda: "Mostrando todas as linhas na ordem do arquivo.",
  },
  {
    filtro: "invalidas",
    rotulo: "Inválidas",
    incluir: (resultado) => !resultado.valida,
    legenda: "Linhas que precisam de correção antes da importação.",
  },
  {
    filtro: "duplicadas",
    rotulo: "Duplicadas",
    incluir: (resultado) => resultado.duplicada,
    legenda: "Todas as ocorrências da mesma chave normalizada são marcadas, inclusive a primeira.",
  },
];

// Tamanho e linhas de dados do arquivo escolhido, antes de processar.
export function descreverArquivo(tamanhoEmBytes, conteudo) {
  const linhasDeDados = Math.max(0, conteudo.split(/\r?\n/).filter((linha) => linha.trim()).length - 1);
  const tamanho =
    tamanhoEmBytes < 1024
      ? plural(tamanhoEmBytes, "byte", "bytes")
      : `${(tamanhoEmBytes / 1024).toFixed(1).replace(".", ",")} KB`;
  return `${tamanho} · ${plural(linhasDeDados, "linha de dados", "linhas de dados")}`;
}

export function descreverProgresso(processadas, total) {
  const porcentagem = total ? Math.floor((processadas / total) * 100) : 0;
  return {
    porcentagem,
    texto: `${formatarNumero(processadas)} de ${plural(total, "linha", "linhas")} (${porcentagem}%)`,
  };
}

// Grupos de chaves repetidas, nomeados A, B, C… na ordem da primeira ocorrência.
// A identidade é a mesma da marcação de duplicadas: tipo e valor normalizado.
export function gruposDuplicados({ resultados }) {
  const porChave = new Map();
  resultados.forEach((resultado, indice) => {
    if (!resultado.duplicada) return;
    const chave = `${resultado.tipo}|${resultado.normalizada}`;
    if (!porChave.has(chave)) porChave.set(chave, []);
    porChave.get(chave).push(indice);
  });

  const letras = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const porLinha = new Map();
  [...porChave.values()].forEach((indices, ordem) => {
    const nome = ordem < letras.length ? letras[ordem] : String(ordem + 1);
    for (const indice of indices) porLinha.set(indice, { grupo: nome, vezes: indices.length });
  });
  return { quantidade: porChave.size, porLinha };
}

// Critério 2.5: os quatro totais e a contagem por tipo com as válidas de cada tipo.
export function itensResumo(lote) {
  const { resumo, resultados } = lote;
  const validasPorTipo = Object.fromEntries(tipos.map((tipo) => [tipo, 0]));
  for (const resultado of resultados) {
    if (resultado.valida) validasPorTipo[resultado.tipo] += 1;
  }

  return {
    totais: [
      { rotulo: "Entradas", valor: resumo.total, detalhe: resumo.total === 1 ? "linha de dados" : "linhas de dados", classe: "" },
      { rotulo: "Válidas", valor: resumo.validas, detalhe: "prontas para importar", classe: "valida" },
      { rotulo: "Inválidas", valor: resumo.invalidas, detalhe: "precisam de correção", classe: "invalida" },
      {
        rotulo: "Duplicadas",
        valor: resumo.duplicadas,
        detalhe: plural(gruposDuplicados(lote).quantidade, "chave repetida", "chaves repetidas"),
        classe: "duplicada",
      },
    ],
    porTipo: [
      ...tipos.map((tipo) => ({
        rotulo: rotulosCurtos[tipo],
        valor: resumo.porTipo[tipo],
        detalhe: plural(validasPorTipo[tipo], "válida", "válidas"),
      })),
      { rotulo: "Sem tipo", valor: resumo.porTipo.NAO_RECONHECIDO, detalhe: "vazias ou não reconhecidas" },
    ],
  };
}

export function botoesFiltro(lote) {
  const { resumo } = lote;
  const quantidades = { todas: resumo.total, invalidas: resumo.invalidas, duplicadas: resumo.duplicadas };
  return filtros.map(({ filtro, rotulo }) => ({ filtro, texto: `${rotulo} · ${formatarNumero(quantidades[filtro])}` }));
}

// Critério 4.2: as primeiras 50 linhas do filtro escolhido. O número da linha
// é a linha física do arquivo, a mesma das mensagens de erro da leitura.
export function previa(lote, filtro) {
  const { cabecalho, registros, resultados, linhas: linhasFisicas } = lote;
  const { incluir, legenda } = filtros.find((item) => item.filtro === filtro);
  const indiceChave = cabecalho.indexOf("chave");
  const grupos = gruposDuplicados(lote).porLinha;
  const linhas = [];
  let totalNoFiltro = 0;

  resultados.forEach((resultado, indice) => {
    if (!incluir(resultado)) return;
    totalNoFiltro += 1;
    if (linhas.length >= linhasNaPrevia) return;

    const chave = registros[indice][indiceChave];
    const grupo = grupos.get(indice);
    linhas.push({
      numero: linhasFisicas?.[indice] ?? indice + 2,
      chave,
      vazia: chave.trim() === "",
      tipoRotulo: rotulosCurtos[resultado.tipo] ?? "—",
      valida: resultado.valida,
      normalizada: resultado.normalizada ?? "—",
      formatada: resultado.formatada ?? "—",
      duplicada: resultado.duplicada,
      duplicadaTexto: grupo ? `Duplicada · grupo ${grupo.grupo} (${grupo.vezes}×)` : null,
      motivo: resultado.motivo ? mensagens[resultado.motivo] : null,
    });
  });

  const ocultas =
    totalNoFiltro > linhasNaPrevia
      ? `Mostrando as primeiras ${linhasNaPrevia} de ${formatarNumero(totalNoFiltro)} linhas. As demais estão no CSV anotado.`
      : null;
  return { linhas, totalNoFiltro, legenda, ocultas };
}

export function descreverLote(lote, nomeArquivo, milissegundos) {
  const { total } = lote.resumo;
  const tempo = formatarNumero(Math.max(1, Math.round(milissegundos)));
  const meta = total >= 1000 ? " (meta do PRD: 10.000 linhas em menos de 5 s)" : "";
  return {
    status: `Lote conferido: ${plural(total, "entrada", "entradas")}. O resultado está logo abaixo.`,
    meta: `${nomeArquivo} · separador “${lote.separador}” · ${plural(total, "entrada conferida", "entradas conferidas")} em ${tempo} ms, no seu navegador${meta}`,
  };
}

// Exemplo da máscara com a primeira chave válida do lote.
export function exemploMascara({ cabecalho, registros, resultados }) {
  const indiceChave = cabecalho.indexOf("chave");
  const indice = resultados.findIndex((resultado) => resultado.valida);
  if (indice < 0) return null;
  const original = registros[indice][indiceChave].trim();
  return { original, mascarada: mascararChave(original, resultados[indice].tipo) };
}

// Critérios 4.2 e 4.6: o CSV anotado completo, com a mesma exportação da CLI.
// A máscara só entra quando a opção está ligada; o padrão é sem máscara.
export function arquivoParaBaixar(lote, nomeOriginal, { mascarar = false } = {}) {
  const base = nomeOriginal.replace(/\.csv$/i, "");
  return {
    nome: `${base}${mascarar ? "_anotado_mascarado" : "_anotado"}.csv`,
    conteudo: exportarCsv(lote, { mascarar }),
  };
}
