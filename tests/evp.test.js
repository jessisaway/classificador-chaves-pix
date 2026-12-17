import assert from "node:assert/strict";
import test from "node:test";
import { classificarChave } from "../src/core/index.js";
import { mensagens } from "../src/core/mensagens.js";

test("1.17 — EVP mantém hífens e normaliza as letras para minúsculas", () => {
  assert.deepEqual(classificarChave("123E4567-E89B-12D3-A456-426655440000"), {
    tipo: "EVP",
    valida: true,
    normalizada: "123e4567-e89b-12d3-a456-426655440000",
    formatada: "123e4567-e89b-12d3-a456-426655440000",
    motivo: null,
  });
});

test("1.18 — EVP sem hífens continua reconhecida e retorna um motivo", () => {
  const resultado = classificarChave("123e4567e89b12d3a456426655440000");
  assert.deepEqual(resultado, {
    tipo: "EVP", valida: false, normalizada: null, formatada: null, motivo: "HIFENS_OBRIGATORIOS",
  });
  assert.equal(mensagens[resultado.motivo], "os hífens são obrigatórios na chave aleatória");
});
