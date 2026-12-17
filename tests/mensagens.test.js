import assert from "node:assert/strict";
import test from "node:test";
import { classificarChave } from "../src/core/index.js";
import { mensagens } from "../src/core/mensagens.js";
import { processarLote } from "../src/lote/processamento.js";

test("Cada mensagem do catálogo corresponde a um motivo emitido pelo núcleo ou pelo lote", () => {
  const entradasInvalidas = [
    " ",
    "a".repeat(257),
    "+55 (20) 91234-5678",
    "+1 2025550123",
    "111.111.111-11",
    "529.982.247-26",
    "fulano@localhost",
    "pix@@example.com",
    `${"a".repeat(65)}@example.test`,
    "josé@exemplo.com",
    "texto qualquer",
    "123e4567e89b12d3a456426655440000",
    "+55 61 91234-5678",
    "+5561812345678",
  ];
  const motivos = new Set(entradasInvalidas.map((entrada) => classificarChave(entrada).motivo));

  const lote = processarLote({ cabecalho: ["chave"], registros: [["52998224725;p.ix@exemplo.com"]] });
  motivos.add(lote.resultados[0].motivo);

  assert.deepEqual(motivos, new Set(Object.keys(mensagens)));
});
