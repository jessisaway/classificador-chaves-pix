import { test } from "node:test";
import assert from "node:assert/strict";

import { lerCsv } from "../src/lote/leitura.js";

test("2.1 — CSV com vírgula e CSV com ponto e vírgula e BOM produzem o mesmo cabeçalho e os mesmos valores", () => {
  const comVirgula = [
    "nome,chave",
    "Pessoa A,529.982.247-25",
    "Empresa B,11.222.333/0001-81",
  ].join("\n");

  const comPontoEVirgulaEBom = "﻿" + [
    "nome;chave",
    "Pessoa A;529.982.247-25",
    "Empresa B;11.222.333/0001-81",
  ].join("\n");

  const cabecalhoEsperado = ["nome", "chave"];
  const registrosEsperados = [
    ["Pessoa A", "529.982.247-25"],
    ["Empresa B", "11.222.333/0001-81"],
  ];

  const resultadoVirgula = lerCsv(comVirgula);
  const resultadoPontoEVirgula = lerCsv(comPontoEVirgulaEBom);

  assert.equal(resultadoVirgula.separador, ",");
  assert.deepEqual(resultadoVirgula.cabecalho, cabecalhoEsperado);
  assert.deepEqual(resultadoVirgula.registros, registrosEsperados);

  assert.equal(resultadoPontoEVirgula.separador, ";");
  assert.deepEqual(resultadoPontoEVirgula.cabecalho, cabecalhoEsperado);
  assert.deepEqual(resultadoPontoEVirgula.registros, registrosEsperados);
});

test("2.1 — preserva separadores, aspas escapadas e quebras dentro de campos", () => {
  for (const separador of [",", ";"]) {
    const texto = [
      ["chave", `"nota${separador}texto"`, "extra"].join(separador),
      ["52998224725", `"A${separador}B ""entre aspas""\r\nsegunda linha"`, ""].join(separador),
    ].join("\r\n");

    assert.deepEqual(lerCsv(texto), {
      separador,
      cabecalho: ["chave", `nota${separador}texto`, "extra"],
      registros: [["52998224725", `A${separador}B "entre aspas"\r\nsegunda linha`, ""]],
      linhas: [2],
    });
  }
});

test("2.1 — identifica o separador pela coluna chave no cabeçalho", () => {
  assert.deepEqual(lerCsv('origem,nota;"chave"\nA;52998224725'), {
    separador: ";",
    cabecalho: ["origem,nota", "chave"],
    registros: [["A", "52998224725"]],
    linhas: [2],
  });
});

test("2.2 — mantém células vazias e espaços sem normalizar a entrada", () => {
  const resultado = lerCsv('chave\r\n\r\n"   "\r\n52998224725\r\n');

  assert.equal(resultado.separador, ",");
  assert.deepEqual(resultado.registros, [[""], ["   "], ["52998224725"]]);
});

test("2.6 — rejeita cabeçalho sem a coluna chave", () => {
  assert.throws(() => lerCsv("nome,email\nPessoa A,pessoa@example.com"), /coluna chave/);
});

test("2.6 — informa a linha física depois de um campo com quebra de linha", () => {
  const texto = 'chave;nota\r\n52998224725;"uma\r\nduas"\r\n11222333000181';

  assert.throws(() => lerCsv(texto), /linha 4:.*colunas/);
});

test("2.6 — rejeita aspas em campo sem abertura, conteúdo após aspas e campo não fechado", () => {
  assert.throws(() => lerCsv('chave\n529"98224725'), /linha 2:.*aspas/);
  assert.throws(() => lerCsv('chave\n"52998224725"x'), /linha 2:.*aspas/);
  assert.throws(() => lerCsv('chave\n"52998224725\n'), /linha 2:.*aspas/);
});

test("2.7 — o limite conta registros, sem contar cabeçalho ou quebras entre aspas", () => {
  const texto = 'chave,nota\n52998224725,"linha 1\nlinha 2"\n11222333000181,exemplo\n';

  assert.equal(lerCsv(texto, { limite: 2 }).registros.length, 2);
  assert.throws(() => lerCsv(texto + "61912345678,exemplo", { limite: 2 }), /limite de 2 linhas/);
});

test("2.9 — rejeita entrada vazia e CSV com apenas cabeçalho", () => {
  for (const texto of ["", "\uFEFF", " \r\n", "chave", "chave\r\n", '"chave";nome\r\n']) {
    assert.throws(() => lerCsv(texto), /planilha não tem linhas de dados/);
  }
});

test("leitura — informa a linha física de cada registro, contando quebras dentro de aspas", () => {
  const { linhas } = lerCsv('chave,nota\n52998224725,"a\nb"\n52998224725,c\n');
  assert.deepEqual(linhas, [2, 4]);
});
