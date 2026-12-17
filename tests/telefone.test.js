import assert from "node:assert/strict";
import test from "node:test";
import { classificarChave } from "../src/core/index.js";
import { mensagens } from "../src/core/mensagens.js";

const telefonesValidos = [
  ["1.10 — Celular com máscara", "+55 (61) 91234-5678", "+5561912345678", "+55 (61) 91234-5678"],
  ["1.11 — Fixo no formato compacto", "+551133334444", "+551133334444", "+55 (11) 3333-4444"],
];

for (const [nome, entrada, normalizada, formatada] of telefonesValidos) {
  test(nome, () => {
    assert.deepEqual(classificarChave(entrada), {
      tipo: "TELEFONE", valida: true, normalizada, formatada, motivo: null,
    });
  });
}

const telefonesInvalidos = [
  ["1.12 — DDD inexistente", "+55 (20) 91234-5678", "DDD_INVALIDO", "DDD inexistente"],
  ["1.13 — DDI estrangeiro", "+1 2025550123", "DDI_ESTRANGEIRO", "apenas telefones com DDI +55 são aceitos"],
  ["1.14 — Máscara de telefone inválida", "+55 61 91234-5678", "TELEFONE_FORMATO_INVALIDO", "formato de telefone inválido"],
  ["Telefone com separador fora das escritas aceitas", "+55 (61) 91234.5678", "TELEFONE_FORMATO_INVALIDO", "formato de telefone inválido"],
  ["Celular com prefixo inválido", "+5561812345678", "TELEFONE_NUMERO_INVALIDO", "número de telefone inválido para fixo ou celular"],
  ["Fixo com prefixo inválido", "+551163334444", "TELEFONE_NUMERO_INVALIDO", "número de telefone inválido para fixo ou celular"],
];

for (const [nome, entrada, motivo, mensagem] of telefonesInvalidos) {
  test(nome, () => {
    assert.deepEqual(classificarChave(entrada), {
      tipo: "TELEFONE", valida: false, normalizada: null, formatada: null, motivo,
    });
    assert.equal(mensagens[motivo], mensagem);
  });
}
