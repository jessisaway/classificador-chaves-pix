import { classificarCnpj, classificarCpf } from "./documentos.js";
import { classificarEmail } from "./email.js";
import { classificarEvp } from "./evp.js";
import { classificarTelefone } from "./telefone.js";

const limiteChave = 256;
const classificadores = [
  classificarEmail,
  classificarEvp,
  classificarTelefone,
  classificarCnpj,
  classificarCpf,
];

function resultadoInvalido(motivo, tipo = null) {
  return { tipo, valida: false, normalizada: null, formatada: null, motivo };
}

export function classificarChave(texto) {
  const chave = texto.trim();
  if (chave.length === 0) {
    return resultadoInvalido("CHAVE_VAZIA");
  }
  if (chave.length > limiteChave) {
    return resultadoInvalido("CHAVE_LONGA");
  }

  for (const classificar of classificadores) {
    const resultado = classificar(chave);
    if (resultado === null) {
      continue;
    }

    const { tipo, normalizada, formatada, motivo } = resultado;
    if (motivo) {
      return resultadoInvalido(motivo, tipo);
    }

    return { tipo, valida: true, normalizada, formatada, motivo: null };
  }

  return resultadoInvalido("FORMATO_NAO_RECONHECIDO");
}
