import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { descreverChave, exemplos } from "../web/apresentacao.js";

const cli = fileURLToPath(new URL("../src/cli.js", import.meta.url));

// Lê a saída da CLI como pares "Campo: valor".
function validarNaCli(chave) {
  const { stdout } = spawnSync(process.execPath, [cli, "validar", chave], { encoding: "utf8" });
  return Object.fromEntries(
    stdout
      .trimEnd()
      .split("\n")
      .map((linha) => [linha.slice(0, linha.indexOf(":")), linha.slice(linha.indexOf(":") + 2)]),
  );
}

// 4.1 — a Web mostra o mesmo resultado que a CLI para a mesma entrada.
const entradas = [
  ...exemplos.map((exemplo) => exemplo.chave),
  " 529.982.247-25 ",
  "61912345678",
  "1133334444",
  "texto qualquer",
  "   ",
  "a".repeat(257),
];

for (const entrada of entradas) {
  test(`Web e CLI dão o mesmo resultado para ${JSON.stringify(entrada.slice(0, 40))}`, () => {
    const web = descreverChave(entrada);
    const cliSaida = validarNaCli(entrada);

    assert.equal(web.tipo ?? "desconhecido", cliSaida["Tipo"]);
    assert.equal(web.valida ? "sim" : "não", cliSaida["Válida"]);
    if (web.valida) {
      assert.equal(web.normalizada, cliSaida["Normalizada"]);
      assert.equal(web.formatada, cliSaida["Formatada"]);
      assert.equal(web.motivo, null);
    } else {
      assert.equal(web.motivo, cliSaida["Motivo"]);
      assert.equal(web.normalizada, "—");
      assert.equal(web.formatada, "—");
    }
  });
}

test("Web usa os rótulos do protótipo e mostra a entrada sem espaços nas pontas", () => {
  assert.deepEqual(descreverChave(" P.Ix+Tag@Exemplo.com "), {
    tipo: "EMAIL",
    tipoRotulo: "E-mail",
    valida: true,
    entrada: "P.Ix+Tag@Exemplo.com",
    normalizada: "p.ix+tag@exemplo.com",
    formatada: "p.ix+tag@exemplo.com",
    motivo: null,
  });
  assert.equal(descreverChave("texto qualquer").tipoRotulo, "Não reconhecido");
});
