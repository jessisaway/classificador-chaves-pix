const limiteEmail = 77;
const parteLocal = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
const rotuloDominio = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;

export function classificarEmail(texto) {
  if (!texto.includes("@")) {
    return null;
  }

  if (!/^[\x00-\x7F]*$/.test(texto)) {
    return { tipo: "EMAIL", motivo: "EMAIL_NAO_ASCII" };
  }
  if (texto.length > limiteEmail) {
    return { tipo: "EMAIL", motivo: "EMAIL_LONGO" };
  }

  const partes = texto.split("@");
  if (partes.length !== 2) {
    return { tipo: "EMAIL", motivo: "EMAIL_FORMATO_INVALIDO" };
  }

  const [local, dominio] = partes;
  const rotulos = dominio.split(".");
  if (!parteLocal.test(local) || !rotulos.every((rotulo) => rotuloDominio.test(rotulo))) {
    return { tipo: "EMAIL", motivo: "EMAIL_FORMATO_INVALIDO" };
  }
  if (rotulos.length < 2) {
    return { tipo: "EMAIL", motivo: "EMAIL_DOMINIO_SEM_PONTO" };
  }

  const chave = texto.toLowerCase();
  return { tipo: "EMAIL", normalizada: chave, formatada: chave };
}
