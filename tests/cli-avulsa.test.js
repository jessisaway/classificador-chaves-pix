import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../src/cli.js", import.meta.url));
const uso = [
  'Uso: node src/cli.js validar "<chave>"',
  "     node src/cli.js lote <arquivo> [-o <destino>] [--json] [--strict] [--mascarar]",
].join("\n");

function executarCli(...argumentos) {
  const { status, stdout, stderr, error } = spawnSync(process.execPath, [cli, ...argumentos], {
    encoding: "utf8",
  });
  assert.ifError(error);
  return { codigo: status, saida: stdout.trimEnd(), erros: stderr.trimEnd() };
}

test("CLI apresenta tipo e formatos para uma chave válida", () => {
  assert.deepEqual(executarCli("validar", " 529.982.247-25 "), {
    codigo: 0,
    saida: [
      "Tipo: CPF",
      "Válida: sim",
      "Normalizada: 52998224725",
      "Formatada: 529.982.247-25",
    ].join("\n"),
    erros: "",
  });
});

const chavesInvalidas = [
  ["1.2 — CPF com dígito incorreto", "529.982.247-26", "CPF", "dígito verificador inválido"],
  ["1.16 — Dez dígitos sem DDI", "1133334444", "desconhecido", "formato de chave PIX não reconhecido"],
  ["1.19 — Texto desconhecido", "texto qualquer", "desconhecido", "formato de chave PIX não reconhecido"],
  ["1.20 — Chave só com espaços", "   ", "desconhecido", "chave vazia"],
  ["Limite inclusivo de 256 caracteres", "a".repeat(256), "desconhecido", "formato de chave PIX não reconhecido"],
  ["Chave acima de 256 caracteres", "a".repeat(257), "desconhecido", "a chave excede 256 caracteres"],
];

for (const [nome, entrada, tipo, motivo] of chavesInvalidas) {
  test(`CLI — ${nome}`, () => {
    assert.deepEqual(executarCli("validar", entrada), {
      codigo: 0,
      saida: [`Tipo: ${tipo}`, "Válida: não", `Motivo: ${motivo}`].join("\n"),
      erros: "",
    });
  });
}

test("CLI apresenta ajuda na saída padrão", () => {
  assert.deepEqual(executarCli("--help"), {
    codigo: 0, saida: uso, erros: "",
  });
});

test("CLI sinaliza uso incorreto quando falta a chave", () => {
  assert.deepEqual(executarCli("validar"), {
    codigo: 1, saida: "", erros: uso,
  });
});
