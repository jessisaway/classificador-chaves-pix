import { test } from "node:test";
import assert from "node:assert/strict";

import { processarLote } from "../src/lote/processamento.js";

test("2.1 e 2.2 — classifica cada linha e mantém a linha com chave vazia", () => {
  const lote = processarLote({
    cabecalho: ["nome", "chave"],
    registros: [
      ["Pessoa A", "529.982.247-25"],
      ["Pessoa B", "   "],
    ],
  });

  assert.deepEqual(lote.cabecalho, ["nome", "chave"]);
  assert.deepEqual(lote.registros, [
    ["Pessoa A", "529.982.247-25"],
    ["Pessoa B", "   "],
  ]);
  assert.deepEqual(lote.resultados, [
    {
      tipo: "CPF",
      valida: true,
      normalizada: "52998224725",
      formatada: "529.982.247-25",
      motivo: null,
      duplicada: false,
    },
    {
      tipo: null,
      valida: false,
      normalizada: null,
      formatada: null,
      motivo: "CHAVE_VAZIA",
      duplicada: false,
    },
  ]);
});

function resultadoDe(chave) {
  return processarLote({ cabecalho: ["chave"], registros: [[chave]] }).resultados[0];
}

for (const [separador, celula] of [
  ["vírgula", "529.982.247-25,p.ix@exemplo.com"],
  ["ponto e vírgula", "529.982.247-25; +5561912345678"],
  ["quebra de linha", "529.982.247-25\n11.222.333/0001-81"],
]) {
  test(`2.3 — duas chaves separadas por ${separador} na mesma célula`, () => {
    assert.deepEqual(resultadoDe(celula), {
      tipo: null,
      valida: false,
      normalizada: null,
      formatada: null,
      motivo: "MULTIPLAS_CHAVES",
      duplicada: false,
    });
  });
}

test("2.3 — conta como várias chaves mesmo que uma delas seja inválida", () => {
  assert.equal(resultadoDe("529.982.247-25;529.982.247-26").motivo, "MULTIPLAS_CHAVES");
});

test("2.3 — telefone formatado com espaços continua sendo uma chave só", () => {
  const resultado = resultadoDe("+55 (61) 91234-5678");
  assert.equal(resultado.tipo, "TELEFONE");
  assert.equal(resultado.valida, true);
});

test("2.3 — uma parte sem tipo reconhecível não forma várias chaves", () => {
  assert.equal(resultadoDe("529.982.247-25, texto qualquer").motivo, "FORMATO_NAO_RECONHECIDO");
  assert.equal(resultadoDe("52998224725;").motivo, "FORMATO_NAO_RECONHECIDO");
});

test("2.1 — usa a coluna chave em qualquer posição do cabeçalho", () => {
  const lote = processarLote({
    cabecalho: ["chave", "nome"],
    registros: [["p.ix@exemplo.com", "Pessoa C"]],
  });

  assert.equal(lote.resultados[0].tipo, "EMAIL");
  assert.equal(lote.resultados[0].valida, true);
});

test("2.4 — marca todas as ocorrências da mesma chave válida, inclusive a primeira", () => {
  const lote = processarLote({
    cabecalho: ["chave"],
    registros: [["529.982.247-25"], ["p.ix@exemplo.com"], ["52998224725"], ["P.IX@exemplo.com"]],
  });

  assert.deepEqual(
    lote.resultados.map((resultado) => resultado.duplicada),
    [true, true, true, true],
  );
});

test("2.4 — chaves inválidas repetidas e chaves únicas não são duplicadas", () => {
  const lote = processarLote({
    cabecalho: ["chave"],
    registros: [["529.982.247-26"], ["529.982.247-26"], ["11.222.333/0001-81"], [""], [""]],
  });

  assert.deepEqual(
    lote.resultados.map((resultado) => resultado.duplicada),
    [false, false, false, false, false],
  );
});

test("2.5 — resume o lote com totais e contagem por tipo", () => {
  const lote = processarLote({
    cabecalho: ["chave"],
    registros: [
      ["529.982.247-25"],
      ["52998224725"],
      ["529.982.247-26"],
      ["11.222.333/0001-81"],
      ["+55 (61) 91234-5678"],
      ["texto qualquer"],
      [""],
    ],
  });

  assert.deepEqual(lote.resumo, {
    total: 7,
    validas: 4,
    invalidas: 3,
    duplicadas: 2,
    porTipo: { CPF: 3, CNPJ: 1, EMAIL: 0, TELEFONE: 1, EVP: 0, NAO_RECONHECIDO: 2 },
  });
});

test("progresso — informa linhas processadas e total, terminando em 100%", () => {
  const registros = Array.from({ length: 1201 }, () => ["529.982.247-25"]);
  const avisos = [];

  processarLote({ cabecalho: ["chave"], registros }, { aoProgredir: (processadas, total) => avisos.push({ processadas, total }) });

  assert.deepEqual(avisos.at(-1), { processadas: 1201, total: 1201 });
  assert.ok(avisos.length >= 2);
  assert.ok(avisos.every(({ total }) => total === 1201));
  assert.ok(avisos.every((aviso, i) => i === 0 || aviso.processadas > avisos[i - 1].processadas));
});
