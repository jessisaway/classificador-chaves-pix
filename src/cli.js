import { readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";

import { classificarChave } from "./core/index.js";
import { mensagens } from "./core/mensagens.js";
import { exportarCsv, exportarJson, lerCsv, processarLote } from "./lote/index.js";

const uso = [
  'Uso: node src/cli.js validar "<chave>"',
  "     node src/cli.js lote <arquivo> [-o <destino>] [--json] [--strict] [--mascarar]",
].join("\n");

// Critério 2.7: a CLI aceita até 100 mil linhas de dados.
export const limiteCli = 100000;

// Códigos de saída do lote (critérios 3.1–3.3).
const concluido = 0;
const falha = 1;
const invalidasNoModoEstrito = 2;

// Falha de arquivo, argumento ou estrutura: a mensagem vai para stderr e o
// lote termina com código 1, sem saída parcial.
class FalhaDoLote extends Error {}

function plural(quantidade, singular, pluralizado) {
  return `${quantidade} ${quantidade === 1 ? singular : pluralizado}`;
}

function validar(chave) {
  const resultado = classificarChave(chave);
  console.log(`Tipo: ${resultado.tipo ?? "desconhecido"}`);
  console.log(`Válida: ${resultado.valida ? "sim" : "não"}`);

  if (resultado.valida) {
    console.log(`Normalizada: ${resultado.normalizada}`);
    console.log(`Formatada: ${resultado.formatada}`);
  } else {
    console.log(`Motivo: ${mensagens[resultado.motivo]}`);
  }
}

function lerOpcoes(argumentos) {
  try {
    const { values, positionals } = parseArgs({
      args: argumentos,
      allowPositionals: true,
      options: {
        o: { type: "string", short: "o" },
        json: { type: "boolean" },
        strict: { type: "boolean" },
        mascarar: { type: "boolean" },
      },
    });
    if (positionals.length === 0) throw new FalhaDoLote("informe o arquivo CSV");
    if (positionals.length > 1) throw new FalhaDoLote("informe um único arquivo CSV");
    return { arquivo: positionals[0], ...values };
  } catch (erro) {
    if (erro instanceof FalhaDoLote) throw erro;
    if (erro.code === "ERR_PARSE_ARGS_INVALID_OPTION_VALUE") {
      throw new FalhaDoLote("a opção -o precisa do caminho de destino");
    }
    const opcao = erro.message.match(/'([^']+)'/)?.[1] ?? "";
    throw new FalhaDoLote(`opção desconhecida: ${opcao}`);
  }
}

function lerArquivo(arquivo) {
  try {
    return readFileSync(arquivo, "utf8");
  } catch (erro) {
    if (erro.code === "ENOENT") throw new FalhaDoLote(`arquivo não encontrado: ${arquivo}`);
    throw new FalhaDoLote(`não foi possível ler o arquivo ${arquivo}`);
  }
}

// Grava num temporário ao lado do destino e renomeia ao concluir: quem lê o
// destino nunca vê um arquivo pela metade, e uma falha não apaga o anterior.
function gravar(destino, conteudo) {
  const temporario = `${destino}.${process.pid}.tmp`;
  try {
    writeFileSync(temporario, conteudo, "utf8");
    renameSync(temporario, destino);
  } catch {
    rmSync(temporario, { force: true });
    throw new FalhaDoLote(`não foi possível gravar o resultado em ${destino}`);
  }
}

// O resumo e os avisos têm só contagens: nenhum valor de chave vai para stderr.
function descreverResumo({ total, validas, invalidas, duplicadas, porTipo }) {
  const tipos = Object.entries(porTipo).map(([tipo, quantidade]) => `${tipo} ${quantidade}`);
  return [
    `Resumo: ${plural(total, "entrada", "entradas")}, ${plural(validas, "válida", "válidas")}, ` +
      `${plural(invalidas, "inválida", "inválidas")}, ${plural(duplicadas, "duplicada", "duplicadas")}`,
    `Por tipo: ${tipos.join(", ")}`,
  ].join("\n");
}

// Critério 4.4: o mesmo aviso da Web. Vai para stderr para não misturar com o
// resultado; o lote continua normalmente.
const avisoSinteticos =
  "Use apenas dados sintéticos. A ferramenta não bloqueia dados reais, mas recomenda não usá-los nas conferências.";

function lote(argumentos) {
  console.error(avisoSinteticos);
  const opcoes = lerOpcoes(argumentos);
  const conteudo = lerArquivo(opcoes.arquivo);

  let processado;
  try {
    processado = processarLote(lerCsv(conteudo, { limite: limiteCli }));
  } catch (erro) {
    // As mensagens da leitura trazem linha e motivo, nunca o valor da chave.
    throw new FalhaDoLote(erro.message);
  }

  const exportar = opcoes.json ? exportarJson : exportarCsv;
  const saida = exportar(processado, { mascarar: opcoes.mascarar });

  if (opcoes.o) {
    gravar(opcoes.o, saida);
  } else {
    process.stdout.write(saida);
  }

  // Na saída CSV o resumo vai para stderr; no JSON ele já integra o documento.
  if (!opcoes.json) console.error(descreverResumo(processado.resumo));
  if (opcoes.o) console.error(`Resultado gravado em ${opcoes.o}`);

  const { invalidas } = processado.resumo;
  if (invalidas > 0) {
    console.error(`Aviso: ${plural(invalidas, "chave inválida", "chaves inválidas")} no lote.`);
    if (opcoes.strict) return invalidasNoModoEstrito;
  }
  return concluido;
}

// Quem lê a saída pode fechá-la antes do fim (por exemplo, `| head`): não é
// erro do lote, então o processo termina sem rastreamento de pilha.
process.stdout.on("error", (erro) => {
  if (erro.code !== "EPIPE") throw erro;
});

const [comando, ...argumentos] = process.argv.slice(2);

if (comando === "validar" && argumentos.length === 1) {
  validar(argumentos[0]);
} else if (comando === "lote") {
  try {
    process.exitCode = lote(argumentos);
  } catch (erro) {
    if (!(erro instanceof FalhaDoLote)) throw erro;
    console.error(`Erro: ${erro.message}.`);
    console.error(uso);
    process.exitCode = falha;
  }
} else if (argumentos.length === 0 && (comando === "--help" || comando === "-h")) {
  console.log(uso);
} else {
  console.error(uso);
  process.exitCode = falha;
}
