import { ddds } from "./dados/ddds.js";

const compacto = /^\+55(\d{2})(\d{8,9})$/;
const mascarado = /^\+55 \((\d{2})\) (\d{4,5})-(\d{4})$/;

function formatarNumero(numero) {
  const corte = numero.length - 4;
  return `${numero.slice(0, corte)}-${numero.slice(corte)}`;
}

function numeroValido(numero) {
  if (numero.length === 9) {
    return numero.startsWith("9");
  }
  return /^[2-5]/.test(numero);
}

export function classificarTelefone(texto) {
  if (!/^\+\d/.test(texto)) {
    return null;
  }

  const partes = texto.match(compacto) ?? texto.match(mascarado);
  if (partes === null) {
    const motivo = texto.startsWith("+55") ? "TELEFONE_FORMATO_INVALIDO" : "DDI_ESTRANGEIRO";
    return { tipo: "TELEFONE", motivo };
  }

  const [, ddd, ...resto] = partes;
  const numero = resto.join("");
  if (!ddds.has(ddd)) {
    return { tipo: "TELEFONE", motivo: "DDD_INVALIDO" };
  }
  if (!numeroValido(numero)) {
    return { tipo: "TELEFONE", motivo: "TELEFONE_NUMERO_INVALIDO" };
  }

  return {
    tipo: "TELEFONE",
    normalizada: `+55${ddd}${numero}`,
    formatada: `+55 (${ddd}) ${formatarNumero(numero)}`,
  };
}
