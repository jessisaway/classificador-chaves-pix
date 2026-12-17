import assert from "node:assert/strict";
import test from "node:test";
import { classificarChave } from "../src/core/index.js";
import { mensagens } from "../src/core/mensagens.js";

const documentosValidos = [
  ["1.1 — CPF com máscara", "529.982.247-25", "CPF", "52998224725", "529.982.247-25"],
  ["1.1 — CPF com espaços nas pontas", " 529.982.247-25 ", "CPF", "52998224725", "529.982.247-25"],
  ["CPF sem máscara e com zero à esquerda", "01234567890", "CPF", "01234567890", "012.345.678-90"],
  ["1.4 — CNPJ numérico com máscara", "11.222.333/0001-81", "CNPJ", "11222333000181", "11.222.333/0001-81"],
  ["1.4 — CNPJ numérico sem máscara", "11222333000181", "CNPJ", "11222333000181", "11.222.333/0001-81"],
];

for (const [nome, entrada, tipo, normalizada, formatada] of documentosValidos) {
  test(nome, () => {
    assert.deepEqual(classificarChave(entrada), {
      tipo, valida: true, normalizada, formatada, motivo: null,
    });
  });
}

const documentosInvalidos = [
  ["1.2 — CPF com dígito incorreto", "529.982.247-26", "CPF", "DV_INVALIDO", "dígito verificador inválido"],
  ["1.3 — CPF com dígitos iguais", "111.111.111-11", "CPF", "DIGITOS_REPETIDOS", "todos os dígitos são iguais"],
  ["CNPJ com dígito incorreto", "11.222.333/0001-82", "CNPJ", "DV_INVALIDO", "dígito verificador inválido"],
  ["CNPJ com dígitos iguais", "00.000.000/0000-00", "CNPJ", "DIGITOS_REPETIDOS", "todos os dígitos são iguais"],
  ["1.5 — CNPJ alfanumérico", "12.ABC.345/01DE-35", null, "FORMATO_NAO_RECONHECIDO", "formato de chave PIX não reconhecido"],
  ["1.15 — Onze dígitos sem DDI são CPF", "61912345678", "CPF", "DV_INVALIDO", "dígito verificador inválido"],
];

for (const [nome, entrada, tipo, motivo, mensagem] of documentosInvalidos) {
  test(nome, () => {
    assert.deepEqual(classificarChave(entrada), {
      tipo, valida: false, normalizada: null, formatada: null, motivo,
    });
    assert.equal(mensagens[motivo], mensagem);
  });
}
