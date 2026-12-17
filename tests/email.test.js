import assert from "node:assert/strict";
import test from "node:test";
import { classificarChave } from "../src/core/index.js";
import { mensagens } from "../src/core/mensagens.js";

test("1.6 — E-mail em maiúsculas mantém pontos e subendereço", () => {
  assert.deepEqual(classificarChave("P.Ix+Tag@Exemplo.com"), {
    tipo: "EMAIL",
    valida: true,
    normalizada: "p.ix+tag@exemplo.com",
    formatada: "p.ix+tag@exemplo.com",
    motivo: null,
  });
});

const parteLocal = "a".repeat(64);

test("E-mail com exatamente 77 caracteres", () => {
  const entrada = `${parteLocal}@example.test`;
  assert.equal(entrada.length, 77);
  assert.equal(classificarChave(entrada).valida, true);
});

const emailsInvalidos = [
  ["1.7 — E-mail com caractere fora de ASCII", "josé@exemplo.com", "EMAIL_NAO_ASCII", "o e-mail contém caracteres fora do ASCII"],
  ["1.8 — E-mail com mais de 77 caracteres", `${parteLocal}@example.tests`, "EMAIL_LONGO", "o e-mail excede 77 caracteres"],
  ["1.9 — E-mail sem ponto no domínio", "fulano@localhost", "EMAIL_DOMINIO_SEM_PONTO", "o domínio do e-mail precisa ter pelo menos um ponto"],
  ["E-mail com mais de um arroba", "pix@@example.com", "EMAIL_FORMATO_INVALIDO", "formato de e-mail inválido"],
];

for (const [nome, entrada, motivo, mensagem] of emailsInvalidos) {
  test(nome, () => {
    assert.deepEqual(classificarChave(entrada), {
      tipo: "EMAIL", valida: false, normalizada: null, formatada: null, motivo,
    });
    assert.equal(mensagens[motivo], mensagem);
  });
}
