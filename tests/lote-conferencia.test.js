import { test } from "node:test";
import assert from "node:assert/strict";

import { conferirLote } from "../src/lote/index.js";

const planilha = "﻿nome;chave\nPessoa A;529.982.247-25\nPessoa B;52998224725\nPessoa C;\n";

test("integração — leitura, processamento e exportação no mesmo fluxo", () => {
  const { csv, resumo, lote } = conferirLote(planilha);

  assert.equal(lote.separador, ";");
  assert.deepEqual(resumo, {
    total: 3,
    validas: 2,
    invalidas: 1,
    duplicadas: 2,
    porTipo: { CPF: 2, CNPJ: 0, EMAIL: 0, TELEFONE: 0, EVP: 0, NAO_RECONHECIDO: 1 },
  });
  assert.equal(
    csv,
    [
      "nome;chave;tipo;valida;chave_normalizada;chave_formatada;motivo_erro;duplicada",
      "Pessoa A;529.982.247-25;CPF;sim;52998224725;529.982.247-25;;sim",
      "Pessoa B;52998224725;CPF;sim;52998224725;529.982.247-25;;sim",
      "Pessoa C;;;não;;;chave vazia;não",
      "",
    ].join("\n"),
  );
});

test("3.5 — a máscara não muda o resumo", () => {
  const aberto = conferirLote(planilha);
  const mascarado = conferirLote(planilha, { mascarar: true });

  assert.deepEqual(mascarado.resumo, aberto.resumo);
  assert.match(mascarado.csv, /Pessoa A;\*\*\*\.982\.247-\*\*;CPF;sim;\*\*\*982247\*\*;\*\*\*\.982\.247-\*\*;;sim/);
});

test("2.6 e 2.7 — erros de estrutura e limite interrompem antes de gerar saída", () => {
  assert.throws(() => conferirLote("nome\nPessoa A\n"), /linha 1: a planilha deve ter a coluna chave/);
  assert.throws(() => conferirLote(planilha, { limite: 2 }), /limite de 2 linhas/);
});
