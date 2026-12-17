// Mascaramento da SPEC-001: cada tipo mantém visível só uma parte da chave.
// As regras contam posições de dígitos (ou de caracteres hexadecimais, na EVP)
// e preservam a pontuação, então valem para qualquer escrita aceita da chave.

function mascararPosicoes(valor, padrao, mascarar) {
  let posicao = 0;
  let total = 0;
  for (const caractere of valor) {
    if (padrao.test(caractere)) total += 1;
  }

  return Array.from(valor, (caractere) => {
    if (!padrao.test(caractere)) return caractere;
    const oculto = mascarar(posicao, total);
    posicao += 1;
    return oculto ? "*" : caractere;
  }).join("");
}

const digito = /\d/;
const hexadecimal = /[0-9a-f]/i;

const regras = {
  // ***.982.247-**: oculta os 3 primeiros e os 2 últimos dígitos.
  CPF: (valor) => mascararPosicoes(valor, digito, (i, total) => i < 3 || i >= total - 2),
  // **.222.333/****-**: mostra só do 3º ao 8º dígito.
  CNPJ: (valor) => mascararPosicoes(valor, digito, (i) => i < 2 || i >= 8),
  // +55 (61) *****-5678: mostra DDI, DDD e os 4 últimos dígitos.
  TELEFONE: (valor) => mascararPosicoes(valor, digito, (i, total) => i >= 4 && i < total - 4),
  // 123e4567-****-****-****-********0000: mostra os 8 primeiros e os 4 últimos.
  EVP: (valor) => mascararPosicoes(valor, hexadecimal, (i, total) => i >= 8 && i < total - 4),
  // p***@exemplo.com: mostra a primeira letra e o domínio.
  EMAIL: (valor) => {
    const arroba = valor.lastIndexOf("@");
    return `${valor.slice(0, 1)}***${valor.slice(arroba)}`;
  },
};

export function mascararChave(valor, tipo) {
  const regra = regras[tipo];
  if (regra) {
    return regra(valor);
  }
  // Sem tipo reconhecido não há parte segura para mostrar.
  return valor.replace(/\S/g, "*");
}
