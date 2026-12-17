const pesosCpf = [
  [10, 9, 8, 7, 6, 5, 4, 3, 2],
  [11, 10, 9, 8, 7, 6, 5, 4, 3, 2],
];

const pesosCnpj = [
  [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
  [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
];

function calcularDigito(digitos, pesos) {
  const soma = pesos.reduce(
    (total, peso, indice) => total + Number(digitos[indice]) * peso,
    0,
  );
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

function validarDocumento(tipo, texto, pesos, grupos, mascara) {
  const digitos = texto.replace(/\D/g, "");
  if (/^(\d)\1+$/.test(digitos)) {
    return { tipo, motivo: "DIGITOS_REPETIDOS" };
  }

  const digitosValidos = pesos.every(
    (pesosDigito) => calcularDigito(digitos, pesosDigito) === Number(digitos[pesosDigito.length]),
  );
  if (!digitosValidos) {
    return { tipo, motivo: "DV_INVALIDO" };
  }

  return { tipo, normalizada: digitos, formatada: digitos.replace(grupos, mascara) };
}

export function classificarCpf(texto) {
  if (!/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(texto)) {
    return null;
  }

  return validarDocumento("CPF", texto, pesosCpf, /^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
}

export function classificarCnpj(texto) {
  if (!/^(?:\d{14}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})$/.test(texto)) {
    return null;
  }

  return validarDocumento("CNPJ", texto, pesosCnpj, /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
}
