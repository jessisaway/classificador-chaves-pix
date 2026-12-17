import { classificarChave } from "../core/index.js";

const separadoresNaCelula = /[,;\r\n]+/;

// Plano do lote, "Múltiplas chaves em uma célula": há várias chaves quando a
// célula tem ao menos duas partes não vazias e todas têm um tipo reconhecível,
// mesmo que a validação de alguma delas falhe.
function temVariasChaves(celula) {
  const partes = celula
    .split(separadoresNaCelula)
    .map((parte) => parte.trim())
    .filter((parte) => parte !== "");

  return partes.length >= 2 && partes.every((parte) => classificarChave(parte).tipo !== null);
}

function classificarCelula(celula) {
  if (temVariasChaves(celula)) {
    return { tipo: null, valida: false, normalizada: null, formatada: null, motivo: "MULTIPLAS_CHAVES" };
  }
  return classificarChave(celula);
}

const tipos = ["CPF", "CNPJ", "EMAIL", "TELEFONE", "EVP"];

function identidade({ tipo, normalizada }) {
  return `${tipo}|${normalizada}`;
}

function resumir(resultados) {
  const porTipo = Object.fromEntries([...tipos, "NAO_RECONHECIDO"].map((tipo) => [tipo, 0]));
  let validas = 0;
  let duplicadas = 0;

  for (const resultado of resultados) {
    porTipo[resultado.tipo ?? "NAO_RECONHECIDO"] += 1;
    if (resultado.valida) validas += 1;
    if (resultado.duplicada) duplicadas += 1;
  }

  return {
    total: resultados.length,
    validas,
    invalidas: resultados.length - validas,
    duplicadas,
    porTipo,
  };
}

// Recebe o resultado de lerCsv e classifica a coluna chave de cada registro.
// Cabeçalho, separador e registros seguem intactos; os resultados ficam na
// mesma ordem. Duas passadas: classificar e depois marcar todas as
// ocorrências repetidas de uma chave válida, inclusive a primeira.
// aoProgredir(processadas, total), opcional, é chamado a cada bloco de linhas
// e ao final; a Web usa para mostrar o progresso (critério 4.5).
const linhasPorAviso = 500;

export function processarLote({ separador, cabecalho, registros, linhas }, { aoProgredir } = {}) {
  const indiceChave = cabecalho.indexOf("chave");
  const classificados = registros.map((campos, indice) => {
    const resultado = classificarCelula(campos[indiceChave]);
    const processadas = indice + 1;
    if (aoProgredir && (processadas % linhasPorAviso === 0 || processadas === registros.length)) {
      aoProgredir(processadas, registros.length);
    }
    return resultado;
  });

  const ocorrencias = new Map();
  for (const resultado of classificados) {
    if (resultado.valida) {
      const chave = identidade(resultado);
      ocorrencias.set(chave, (ocorrencias.get(chave) ?? 0) + 1);
    }
  }

  const resultados = classificados.map((resultado) => ({
    ...resultado,
    duplicada: resultado.valida && ocorrencias.get(identidade(resultado)) > 1,
  }));

  return { separador, cabecalho, registros, linhas, resultados, resumo: resumir(resultados) };
}
