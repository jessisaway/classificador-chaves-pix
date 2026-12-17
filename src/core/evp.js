export function classificarEvp(texto) {
  if (/^[0-9a-f]{32}$/i.test(texto)) {
    return { tipo: "EVP", motivo: "HIFENS_OBRIGATORIOS" };
  }

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(texto)) {
    return null;
  }

  const chave = texto.toLowerCase();
  return { tipo: "EVP", normalizada: chave, formatada: chave };
}
