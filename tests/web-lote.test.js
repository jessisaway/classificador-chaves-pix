import { test } from "node:test";
import assert from "node:assert/strict";

import { conferirPlanilha, limiteWeb } from "../web/lote-execucao.js";

function planilhaComLinhas(quantidade) {
  return ["chave", ...Array.from({ length: quantidade }, () => "52998224725")].join("\n");
}

test("T20 — confere a planilha no próprio navegador com o mesmo processamento da CLI", () => {
  const lote = conferirPlanilha(["nome;chave", "Pessoa A;529.982.247-25", "Pessoa B;texto qualquer"].join("\n"));

  assert.equal(lote.separador, ";");
  assert.deepEqual(lote.resumo, {
    total: 2,
    validas: 1,
    invalidas: 1,
    duplicadas: 0,
    porTipo: { CPF: 1, CNPJ: 0, EMAIL: 0, TELEFONE: 0, EVP: 0, NAO_RECONHECIDO: 1 },
  });
});

test("2.7 — a Web aceita 10 mil linhas e recusa 10.001 informando o limite", () => {
  assert.equal(limiteWeb, 10000);
  assert.equal(conferirPlanilha(planilhaComLinhas(10000)).resumo.total, 10000);
  assert.throws(() => conferirPlanilha(planilhaComLinhas(10001)), /limite de 10000 linhas/);
});

test("2.6 — planilha sem a coluna chave é recusada com a mensagem do leitor", () => {
  assert.throws(() => conferirPlanilha("nome\nPessoa A"), /a planilha deve ter a coluna chave/);
});

test("4.5 — informa o progresso em linhas até chegar ao total", () => {
  const avisos = [];
  conferirPlanilha(planilhaComLinhas(1200), {
    aoProgredir: (processadas, total) => avisos.push([processadas, total]),
  });

  assert.ok(avisos.length >= 2);
  assert.ok(avisos.every(([, total]) => total === 1200));
  assert.ok(avisos.every(([processadas], i) => i === 0 || processadas > avisos[i - 1][0]));
  assert.deepEqual(avisos.at(-1), [1200, 1200]);
});

import {
  arquivoParaBaixar,
  botoesFiltro,
  descreverArquivo,
  descreverLote,
  descreverProgresso,
  exemploMascara,
  gruposDuplicados,
  itensResumo,
  previa,
} from "../web/lote-apresentacao.js";
import { exemplosLote } from "../web/lote-exemplos.js";
import { exportarCsv } from "../src/lote/exportacao.js";

function loteMisto() {
  // 60 CPFs válidos iguais (duplicados), 55 textos inválidos e 1 e-mail único.
  const linhas = [
    ...Array.from({ length: 60 }, () => "529.982.247-25"),
    ...Array.from({ length: 55 }, () => "texto qualquer"),
    "p.ix@exemplo.com",
  ];
  return conferirPlanilha(["chave", ...linhas].join("\n"));
}

test("4.2 — a prévia mostra só as primeiras 50 linhas do filtro escolhido", () => {
  const lote = loteMisto();

  const todas = previa(lote, "todas");
  assert.equal(todas.totalNoFiltro, 116);
  assert.equal(todas.linhas.length, 50);
  assert.equal(todas.linhas[0].numero, 2);
  assert.equal(todas.ocultas, "Mostrando as primeiras 50 de 116 linhas. As demais estão no CSV anotado.");

  const invalidas = previa(lote, "invalidas");
  assert.equal(invalidas.totalNoFiltro, 55);
  assert.equal(invalidas.linhas.length, 50);
  assert.equal(invalidas.legenda, "Linhas que precisam de correção antes da importação.");
  assert.deepEqual(invalidas.linhas[0], {
    numero: 62,
    chave: "texto qualquer",
    vazia: false,
    tipoRotulo: "—",
    valida: false,
    normalizada: "—",
    formatada: "—",
    duplicada: false,
    duplicadaTexto: null,
    motivo: "formato de chave PIX não reconhecido",
  });

  const duplicadas = previa(lote, "duplicadas");
  assert.equal(duplicadas.totalNoFiltro, 60);
  assert.ok(duplicadas.linhas.every((linha) => linha.duplicadaTexto === "Duplicada · grupo A (60×)"));
});

test("4.2 — os filtros do protótipo trazem as quantidades do lote", () => {
  assert.deepEqual(botoesFiltro(loteMisto()), [
    { filtro: "todas", texto: "Todas · 116" },
    { filtro: "invalidas", texto: "Inválidas · 55" },
    { filtro: "duplicadas", texto: "Duplicadas · 60" },
  ]);
});

test("prévia — a linha é a linha física do arquivo, mesmo com quebra dentro de aspas", () => {
  const lote = conferirPlanilha('nota,chave\n"a\nb",52998224725\nc,\n');
  const { linhas } = previa(lote, "todas");

  assert.deepEqual(linhas.map((linha) => linha.numero), [2, 4]);
  assert.equal(linhas[1].vazia, true);
  assert.equal(linhas[1].motivo, "chave vazia");
});

test("2.4 — duplicadas recebem grupos A, B… na ordem da primeira ocorrência", () => {
  const lote = conferirPlanilha(
    ["chave", "p.ix@exemplo.com", "529.982.247-25", "P.IX@exemplo.com", "52998224725", "529.982.247-25"].join("\n"),
  );
  const { quantidade, porLinha } = gruposDuplicados(lote);

  assert.equal(quantidade, 2);
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((indice) => porLinha.get(indice)),
    [
      { grupo: "A", vezes: 2 },
      { grupo: "B", vezes: 3 },
      { grupo: "A", vezes: 2 },
      { grupo: "B", vezes: 3 },
      { grupo: "B", vezes: 3 },
    ],
  );
});

test("2.5 — o resumo mostra os totais e a contagem por tipo com as válidas de cada tipo", () => {
  const lote = conferirPlanilha(["chave", "529.982.247-25", "52998224725", "", "529.982.247-26", "p.ix@exemplo.com"].join("\n"));

  assert.deepEqual(itensResumo(lote), {
    totais: [
      { rotulo: "Entradas", valor: 5, detalhe: "linhas de dados", classe: "" },
      { rotulo: "Válidas", valor: 3, detalhe: "prontas para importar", classe: "valida" },
      { rotulo: "Inválidas", valor: 2, detalhe: "precisam de correção", classe: "invalida" },
      { rotulo: "Duplicadas", valor: 2, detalhe: "1 chave repetida", classe: "duplicada" },
    ],
    porTipo: [
      { rotulo: "CPF", valor: 3, detalhe: "2 válidas" },
      { rotulo: "CNPJ", valor: 0, detalhe: "0 válidas" },
      { rotulo: "E-mail", valor: 1, detalhe: "1 válida" },
      { rotulo: "Telefone", valor: 0, detalhe: "0 válidas" },
      { rotulo: "EVP", valor: 0, detalhe: "0 válidas" },
      { rotulo: "Sem tipo", valor: 1, detalhe: "vazias ou não reconhecidas" },
    ],
  });
});

test("textos — arquivo escolhido, progresso e conclusão seguem o protótipo", () => {
  assert.equal(descreverArquivo(98, "id;chave\r\n1;a\r\n2;b\r\n"), "98 bytes · 2 linhas de dados");
  assert.equal(descreverArquivo(2048, "chave\n"), "2,0 KB · 0 linhas de dados");
  assert.deepEqual(descreverProgresso(6200, 10000), { porcentagem: 62, texto: "6.200 de 10.000 linhas (62%)" });

  const lote = conferirPlanilha("id;chave\n1;529.982.247-25\n");
  assert.deepEqual(descreverLote(lote, "uma_chave.csv", 3.4), {
    status: "Lote conferido: 1 entrada. O resultado está logo abaixo.",
    meta: "uma_chave.csv · separador “;” · 1 entrada conferida em 3 ms, no seu navegador",
  });
  assert.deepEqual(exemploMascara(lote), { original: "529.982.247-25", mascarada: "***.982.247-**" });
});

test("4.2 e 4.6 — o download traz todas as linhas, sem máscara por padrão", () => {
  const lote = loteMisto();
  const arquivo = arquivoParaBaixar(lote, "fornecedores.csv");

  assert.equal(arquivo.nome, "fornecedores_anotado.csv");
  assert.equal(arquivo.conteudo, exportarCsv(lote));
  assert.equal(arquivo.conteudo.trimEnd().split("\n").length, 117);
  assert.ok(arquivo.conteudo.includes("529.982.247-25"));
});

test("4.6 — com a opção ligada, o download usa a mesma máscara da exportação da CLI", () => {
  const lote = loteMisto();
  const arquivo = arquivoParaBaixar(lote, "Fornecedores.CSV", { mascarar: true });

  assert.equal(arquivo.nome, "Fornecedores_anotado_mascarado.csv");
  assert.equal(arquivo.conteudo, exportarCsv(lote, { mascarar: true }));
  assert.equal(arquivo.conteudo.trimEnd().split("\n").length, 117);
  assert.ok(!arquivo.conteudo.includes("529.982.247-25"));
  assert.ok(arquivo.conteudo.includes("***.982.247-**"));
});

test("exemplos sintéticos — cada arquivo do protótipo produz o estado esperado", () => {
  const conteudo = Object.fromEntries(exemplosLote.map(({ nome, conteudo }) => [nome, conteudo()]));

  assert.equal(conferirPlanilha(conteudo["lote_dezembro.csv"]).resumo.total, 18);
  assert.equal(conferirPlanilha(conteudo["uma_chave.csv"]).resumo.total, 1);
  assert.throws(() => conferirPlanilha(conteudo["planilha_sem_coluna.csv"]), /coluna chave/);
  assert.throws(() => conferirPlanilha(conteudo["planilha_vazia.csv"]), /não tem linhas de dados/);

  const dezMil = conferirPlanilha(conteudo["lote_10mil.csv"]).resumo;
  assert.equal(dezMil.total, 10000);
  assert.ok(dezMil.invalidas > 0 && dezMil.duplicadas > 0);
});
