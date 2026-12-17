import { classificarChave } from "../src/core/index.js";
import { mensagens } from "../src/core/mensagens.js";

// Rótulos do protótipo para os tipos devolvidos pelo núcleo.
export const rotulosTipo = {
  CPF: "CPF",
  CNPJ: "CNPJ",
  EMAIL: "E-mail",
  TELEFONE: "Telefone",
  EVP: "Chave aleatória (EVP)",
};

export const exemplos = [
  { rotulo: "CPF", chave: "529.982.247-25" },
  { rotulo: "CPF com DV errado", chave: "529.982.247-26" },
  { rotulo: "CNPJ", chave: "11.222.333/0001-81" },
  { rotulo: "E-mail", chave: "P.Ix+Tag@Exemplo.com" },
  { rotulo: "Telefone", chave: "+55 (61) 91234-5678" },
  { rotulo: "EVP", chave: "123E4567-E89B-12D3-A456-426655440000" },
];

// Converte o resultado do núcleo nos textos da tela, sem tocar no DOM.
export function descreverChave(texto) {
  const resultado = classificarChave(texto);
  return {
    tipo: resultado.tipo,
    tipoRotulo: rotulosTipo[resultado.tipo] ?? "Não reconhecido",
    valida: resultado.valida,
    entrada: texto.trim(),
    normalizada: resultado.normalizada ?? "—",
    formatada: resultado.formatada ?? "—",
    motivo: resultado.valida ? null : mensagens[resultado.motivo],
  };
}
