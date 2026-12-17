import { test } from "node:test";
import assert from "node:assert/strict";

import { lerCsv } from "../src/lote/leitura.js";
import { processarLote } from "../src/lote/processamento.js";
import { exportarCsv } from "../src/lote/exportacao.js";
import { mascararChave } from "../src/lote/mascaramento.js";

// Tabela "Mascaramento" da SPEC-001, mais as formas normalizadas.
const casos = [
  ["CPF", "529.982.247-25", "***.982.247-**"],
  ["CPF", "52998224725", "***982247**"],
  ["CNPJ", "11.222.333/0001-81", "**.222.333/****-**"],
  ["CNPJ", "11222333000181", "**222333******"],
  ["EMAIL", "p.ix+tag@exemplo.com", "p***@exemplo.com"],
  ["TELEFONE", "+55 (61) 91234-5678", "+55 (61) *****-5678"],
  ["TELEFONE", "+5561912345678", "+5561*****5678"],
  ["TELEFONE", "+55 (11) 3333-4444", "+55 (11) ****-4444"],
  ["EVP", "123e4567-e89b-12d3-a456-426655440000", "123e4567-****-****-****-********0000"],
];

for (const [tipo, original, mascarada] of casos) {
  test(`3.5 — máscara de ${tipo}: ${original}`, () => {
    assert.equal(mascararChave(original, tipo), mascarada);
  });
}

test("3.5 — entrada sem tipo reconhecido fica toda mascarada, menos os espaços", () => {
  assert.equal(mascararChave("texto qualquer", null), "***** ********");
  assert.equal(mascararChave("", null), "");
});

test("3.5 e 4.6 — exporta com as chaves mascaradas sem mudar tipo, validade, motivo e duplicidade", () => {
  const lote = processarLote(
    lerCsv(
      [
        "nome,chave",
        "Pessoa A,529.982.247-25",
        "Pessoa B,52998224725",
        "Pessoa C,529.982.247-26",
        "Pessoa D,texto qualquer",
      ].join("\n"),
    ),
  );
  const resumoAntes = structuredClone(lote.resumo);

  assert.equal(
    exportarCsv(lote, { mascarar: true }),
    [
      "nome,chave,tipo,valida,chave_normalizada,chave_formatada,motivo_erro,duplicada",
      "Pessoa A,***.982.247-**,CPF,sim,***982247**,***.982.247-**,,sim",
      "Pessoa B,***982247**,CPF,sim,***982247**,***.982.247-**,,sim",
      "Pessoa C,***.982.247-**,CPF,não,,,dígito verificador inválido,não",
      "Pessoa D,***** ********,,não,,,formato de chave PIX não reconhecido,não",
      "",
    ].join("\n"),
  );
  assert.deepEqual(lote.resumo, resumoAntes);
  assert.equal(exportarCsv(lote).includes("529.982.247-25"), true);
});
