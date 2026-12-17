import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { exportarCsv } from "../src/lote/exportacao.js";
import { lerCsv } from "../src/lote/leitura.js";
import { processarLote } from "../src/lote/processamento.js";

const cli = fileURLToPath(new URL("../src/cli.js", import.meta.url));

// Dados sintéticos: um CPF repetido em duas escritas, um CPF com DV errado,
// uma célula vazia e um e-mail.
const planilha = [
  "nome;chave",
  "Pessoa A;529.982.247-25",
  "Pessoa B;52998224725",
  "Pessoa C;529.982.247-26",
  "Pessoa D;",
  "Pessoa E;p.ix@exemplo.com",
  "",
].join("\n");

const planilhaValida = ["chave", "p.ix@exemplo.com", "11.222.333/0001-81", ""].join("\n");

function pastaTemporaria(t) {
  const pasta = mkdtempSync(join(tmpdir(), "cli-lote-"));
  t.after(() => rmSync(pasta, { recursive: true, force: true }));
  return pasta;
}

function arquivo(pasta, nome, conteudo) {
  const caminho = join(pasta, nome);
  writeFileSync(caminho, conteudo, "utf8");
  return caminho;
}

function executarCli(...argumentos) {
  const { status, stdout, stderr, error } = spawnSync(process.execPath, [cli, "lote", ...argumentos], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  assert.ifError(error);
  return { codigo: status, saida: stdout, erros: stderr };
}

test("3.1 — lote com inválidas: CSV na saída padrão, resumo e aviso em stderr, código 0", (t) => {
  const entrada = arquivo(pastaTemporaria(t), "fornecedores.csv", planilha);
  const { codigo, saida, erros } = executarCli(entrada);

  assert.equal(codigo, 0);
  assert.equal(saida, exportarCsv(processarLote(lerCsv(planilha))));
  assert.match(erros, /Resumo: 5 entradas, 3 válidas, 2 inválidas, 2 duplicadas/);
  assert.match(erros, /Por tipo: CPF 3, CNPJ 0, EMAIL 1, TELEFONE 0, EVP 0, NAO_RECONHECIDO 1/);
  assert.match(erros, /Aviso: 2 chaves inválidas no lote/);
});

test("3.1 — lote só com válidas não emite aviso", (t) => {
  const entrada = arquivo(pastaTemporaria(t), "validas.csv", planilhaValida);
  const { codigo, erros } = executarCli(entrada);

  assert.equal(codigo, 0);
  assert.doesNotMatch(erros, /Aviso/);
});

test("3.2 — --strict encerra com código 2 e mantém o resultado completo", (t) => {
  const entrada = arquivo(pastaTemporaria(t), "fornecedores.csv", planilha);
  const { codigo, saida, erros } = executarCli(entrada, "--strict");

  assert.equal(codigo, 2);
  assert.equal(saida, exportarCsv(processarLote(lerCsv(planilha))));
  assert.match(erros, /Aviso: 2 chaves inválidas no lote/);
});

test("3.2 — --strict sem inválidas encerra com código 0", (t) => {
  const entrada = arquivo(pastaTemporaria(t), "validas.csv", planilhaValida);
  assert.equal(executarCli(entrada, "--strict").codigo, 0);
});

for (const [nome, argumentos, mensagem] of [
  ["arquivo inexistente", (pasta) => [join(pasta, "nao-existe.csv")], /Erro: arquivo não encontrado/],
  ["opção desconhecida", (pasta) => [arquivo(pasta, "a.csv", planilha), "--xpto"], /Erro: opção desconhecida: --xpto/],
  ["sem arquivo", () => [], /Erro: informe o arquivo CSV/],
  ["dois arquivos", (pasta) => [arquivo(pasta, "a.csv", planilha), "b.csv"], /Erro: informe um único arquivo/],
  ["-o sem destino", (pasta) => [arquivo(pasta, "a.csv", planilha), "-o"], /Erro: a opção -o precisa do caminho de destino/],
  ["CSV sem a coluna chave", (pasta) => [arquivo(pasta, "a.csv", "nome\nPessoa A\n")], /Erro: linha 1: a planilha deve ter a coluna chave/],
  ["CSV com linha quebrada", (pasta) => [arquivo(pasta, "a.csv", "chave,nome\n52998224725\n")], /Erro: linha 2: esperadas 2 colunas/],
  ["CSV só com cabeçalho", (pasta) => [arquivo(pasta, "a.csv", "chave\n")], /Erro: planilha não tem linhas de dados/],
]) {
  test(`3.3 — ${nome}: diagnóstico em stderr, código 1 e nenhuma saída`, (t) => {
    const { codigo, saida, erros } = executarCli(...argumentos(pastaTemporaria(t)));

    assert.equal(codigo, 1);
    assert.equal(saida, "");
    assert.match(erros, mensagem);
  });
}

test("2.7 — acima de 100 mil linhas o lote é recusado sem saída", (t) => {
  const linhas = ["chave", ...Array.from({ length: 100001 }, () => "52998224725"), ""].join("\n");
  const entrada = arquivo(pastaTemporaria(t), "grande.csv", linhas);
  const { codigo, saida, erros } = executarCli(entrada);

  assert.equal(codigo, 1);
  assert.equal(saida, "");
  assert.match(erros, /limite de 100000 linhas/);
});

test("2.7 — exatamente 100 mil linhas são aceitas", (t) => {
  const linhas = ["chave", ...Array.from({ length: 100000 }, () => "52998224725"), ""].join("\n");
  const entrada = arquivo(pastaTemporaria(t), "grande.csv", linhas);
  const { codigo, erros } = executarCli(entrada);

  assert.equal(codigo, 0);
  assert.match(erros, /Resumo: 100000 entradas/);
});

test("3.4 — --json traz um registro por linha com as colunas originais e o resumo", (t) => {
  const entrada = arquivo(pastaTemporaria(t), "fornecedores.csv", planilha);
  const { codigo, saida, erros } = executarCli(entrada, "--json");
  const documento = JSON.parse(saida);

  assert.equal(codigo, 0);
  assert.deepEqual(documento.resumo, processarLote(lerCsv(planilha)).resumo);
  assert.equal(documento.resultados.length, 5);
  assert.deepEqual(documento.resultados[0], {
    linha: 1,
    colunas: { nome: "Pessoa A", chave: "529.982.247-25" },
    tipo: "CPF",
    valida: true,
    chave_normalizada: "52998224725",
    chave_formatada: "529.982.247-25",
    motivo_erro: null,
    duplicada: true,
  });
  assert.deepEqual(documento.resultados[3], {
    linha: 4,
    colunas: { nome: "Pessoa D", chave: "" },
    tipo: null,
    valida: false,
    chave_normalizada: null,
    chave_formatada: null,
    motivo_erro: "chave vazia",
    duplicada: false,
  });
  assert.doesNotMatch(erros, /Resumo:/);
  assert.match(erros, /Aviso: 2 chaves inválidas no lote/);
});

test("3.4 — o JSON tem os mesmos campos que o CSV e não recebe a proteção contra fórmulas", (t) => {
  const conteudo = ["chave", "=1+1@exemplo.com", "+55 (61) 91234-5678", ""].join("\n");
  const entrada = arquivo(pastaTemporaria(t), "formulas.csv", conteudo);
  const { resultados } = JSON.parse(executarCli(entrada, "--json").saida);
  const csv = lerCsv(executarCli(entrada).saida).registros;

  assert.equal(resultados[0].colunas.chave, "=1+1@exemplo.com");
  assert.equal(resultados[1].chave_normalizada, "+5561912345678");
  resultados.forEach((resultado, i) => {
    const semProtecao = (valor) => valor.replace(/^'/, "");
    assert.equal(semProtecao(csv[i][0]), resultado.colunas.chave);
    assert.equal(csv[i][1], resultado.tipo ?? "");
    assert.equal(semProtecao(csv[i][3]), resultado.chave_normalizada ?? "");
    assert.equal(semProtecao(csv[i][4]), resultado.chave_formatada ?? "");
  });
});

test("3.5 — --mascarar mascara as chaves no CSV e no JSON sem mudar o resumo", (t) => {
  const entrada = arquivo(pastaTemporaria(t), "fornecedores.csv", planilha);
  const csv = executarCli(entrada, "--mascarar");
  const json = JSON.parse(executarCli(entrada, "--json", "--mascarar").saida);

  assert.equal(csv.saida, exportarCsv(processarLote(lerCsv(planilha)), { mascarar: true }));
  assert.match(csv.erros, /Resumo: 5 entradas, 3 válidas, 2 inválidas, 2 duplicadas/);
  assert.deepEqual(json.resultados[0].colunas, { nome: "Pessoa A", chave: "***.982.247-**" });
  assert.equal(json.resultados[0].chave_normalizada, "***982247**");
  assert.equal(json.resultados[4].chave_formatada, "p***@exemplo.com");
  assert.deepEqual(json.resumo, processarLote(lerCsv(planilha)).resumo);
});

test("privacidade — stderr não contém valores de chave", (t) => {
  const entrada = arquivo(pastaTemporaria(t), "fornecedores.csv", planilha);
  for (const opcoes of [[], ["--strict"], ["--json"], ["--mascarar"]]) {
    const { erros } = executarCli(entrada, ...opcoes);
    assert.doesNotMatch(erros, /529|982|p\.ix|exemplo/);
  }
});

test("-o grava o arquivo completo, sem saída padrão e sem temporário restante", (t) => {
  const pasta = pastaTemporaria(t);
  const entrada = arquivo(pasta, "fornecedores.csv", planilha);
  const destino = join(pasta, "resultado.csv");
  const { codigo, saida, erros } = executarCli(entrada, "-o", destino);

  assert.equal(codigo, 0);
  assert.equal(saida, "");
  assert.equal(readFileSync(destino, "utf8"), exportarCsv(processarLote(lerCsv(planilha))));
  assert.match(erros, /Resultado gravado em .*resultado\.csv/);
  assert.deepEqual(readdirSync(pasta).sort(), ["fornecedores.csv", "resultado.csv"]);
});

test("-o com --json e --strict grava o resultado e encerra com código 2", (t) => {
  const pasta = pastaTemporaria(t);
  const entrada = arquivo(pasta, "fornecedores.csv", planilha);
  const destino = join(pasta, "resultado.json");
  const { codigo } = executarCli(entrada, "--json", "--strict", "-o", destino);

  assert.equal(codigo, 2);
  assert.equal(JSON.parse(readFileSync(destino, "utf8")).resultados.length, 5);
});

test("-o com CSV malformado não cria arquivo nem temporário", (t) => {
  const pasta = pastaTemporaria(t);
  const entrada = arquivo(pasta, "quebrado.csv", 'chave\n"529.982.247-25\n');
  const destino = join(pasta, "resultado.csv");
  const { codigo } = executarCli(entrada, "-o", destino);

  assert.equal(codigo, 1);
  assert.equal(existsSync(destino), false);
  assert.deepEqual(readdirSync(pasta), ["quebrado.csv"]);
});

test("-o preserva o destino anterior quando a gravação falha", (t) => {
  const pasta = pastaTemporaria(t);
  const entrada = arquivo(pasta, "fornecedores.csv", planilha);
  const destino = join(pasta, "pasta-inexistente", "resultado.csv");
  const { codigo, erros } = executarCli(entrada, "-o", destino);

  assert.equal(codigo, 1);
  assert.match(erros, /Erro: não foi possível gravar/);
  assert.deepEqual(readdirSync(pasta), ["fornecedores.csv"]);
});

test("ajuda lista o comando de lote", () => {
  const { status, stdout } = spawnSync(process.execPath, [cli, "--help"], { encoding: "utf8" });
  assert.equal(status, 0);
  assert.match(stdout, /node src\/cli\.js lote <arquivo> \[-o <destino>\] \[--json\] \[--strict\] \[--mascarar\]/);
});

test("4.4 — o lote mostra em stderr a recomendação de usar só dados sintéticos e continua", (t) => {
  const entrada = arquivo(pastaTemporaria(t), "fornecedores.csv", planilha);

  for (const opcoes of [[], ["--json"]]) {
    const { codigo, saida, erros } = executarCli(entrada, ...opcoes);
    assert.equal(codigo, 0);
    assert.match(erros, /Use apenas dados sintéticos/);
    assert.doesNotMatch(saida, /sintéticos/);
  }
});
