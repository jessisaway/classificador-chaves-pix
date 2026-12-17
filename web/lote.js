import {
  arquivoParaBaixar,
  botoesFiltro,
  descreverArquivo,
  descreverLote,
  descreverProgresso,
  exemploMascara,
  formatarNumero,
  itensResumo,
  previa,
} from "./lote-apresentacao.js";
import { exemplosLote } from "./lote-exemplos.js";

const elemento = (id) => document.getElementById(id);

const camposArquivo = document.querySelectorAll("[data-arquivo]");
const semArquivo = elemento("sem-arquivo");
const comArquivo = elemento("com-arquivo");
const exemplos = elemento("exemplos-lote");
const botaoProcessar = elemento("botao-processar");
const progresso = elemento("lote-progresso");
const barra = elemento("barra-progresso");
const preenchimento = elemento("barra-preenchimento");
const erro = elemento("lote-erro");
const aviso = elemento("lote-aviso");
const concluido = elemento("lote-concluido");
const resultado = elemento("lote-resultado");
const mascarar = elemento("mascarar");
const baixar = elemento("baixar");
const downloadIniciado = elemento("download-iniciado");

// Estado da tela. Valores de chave ficam só na memória: nada vai para o
// console, para a rede ou para o armazenamento do navegador (critério 4.3).
let arquivoAtual = null;
let worker = null;
let inicio = 0;
let loteAtual = null;
let filtroAtual = "todas";

function mostrar(alvo, visivel) {
  alvo.hidden = !visivel;
}

function criar(tag, classe, texto) {
  const novo = document.createElement(tag);
  if (classe) novo.className = classe;
  if (texto !== undefined) novo.textContent = texto;
  return novo;
}

function limparResultado() {
  loteAtual = null;
  mostrar(erro, false);
  mostrar(aviso, false);
  mostrar(concluido, false);
  mostrar(resultado, false);
}

// Critério 4.5: durante o lote não dá para trocar o arquivo nem iniciar outro.
function emAndamento(ativo) {
  botaoProcessar.disabled = ativo || !arquivoAtual;
  botaoProcessar.textContent = ativo ? "Processando…" : "Processar CSV";
  for (const campo of camposArquivo) {
    campo.disabled = ativo;
    campo.closest("label").setAttribute("aria-disabled", String(ativo));
  }
  for (const botao of exemplos.querySelectorAll("button")) botao.disabled = ativo;
  mostrar(progresso, ativo);
}

function encerrarWorker() {
  worker?.terminate();
  worker = null;
  emAndamento(false);
}

async function escolherArquivo(arquivo) {
  arquivoAtual = arquivo;
  limparResultado();
  elemento("arquivo-nome").textContent = arquivo.name;
  elemento("arquivo-info").textContent = descreverArquivo(arquivo.size, await arquivo.text());
  mostrar(semArquivo, false);
  mostrar(comArquivo, true);
  botaoProcessar.disabled = false;
}

function atualizarProgresso(processadas, total) {
  const { porcentagem, texto } = descreverProgresso(processadas, total);
  preenchimento.style.width = `${porcentagem}%`;
  barra.setAttribute("aria-valuenow", String(porcentagem));
  elemento("texto-progresso").textContent = texto;
}

function mostrarErro(mensagem) {
  elemento("lote-erro-titulo").textContent = `Lote interrompido: ${mensagem}.`;
  mostrar(erro, true);
}

function preencherTotais({ totais, porTipo }) {
  elemento("resumo-totais").replaceChildren(
    ...totais.map(({ rotulo, valor, detalhe, classe }) => {
      const cartao = criar("div", classe ? `total total--${classe}` : "total");
      cartao.append(
        criar("span", "total__rotulo", rotulo),
        criar("span", "total__valor", formatarNumero(valor)),
        criar("span", "total__detalhe", detalhe),
      );
      return cartao;
    }),
  );
  elemento("resumo-tipos").replaceChildren(
    ...porTipo.map(({ rotulo, valor, detalhe }) => {
      const cartao = criar("div", "tipo");
      cartao.append(
        criar("span", "tipo__rotulo", rotulo),
        criar("span", "tipo__valor", formatarNumero(valor)),
        criar("span", "tipo__detalhe", detalhe),
      );
      return cartao;
    }),
  );
}

function celula(...filhos) {
  const td = document.createElement("td");
  td.append(...filhos);
  return td;
}

function linhaDaPrevia(linha) {
  const tr = document.createElement("tr");
  const chave = linha.vazia ? criar("span", "chave-vazia", "(vazia)") : criar("span", "mono", linha.chave);
  const situacao = linha.valida
    ? criar("span", "etiqueta etiqueta--valida", "Válida")
    : criar("span", "etiqueta etiqueta--invalida", "Inválida");
  const observacao = criar("div", "observacao");
  if (linha.duplicadaTexto) observacao.append(criar("span", "etiqueta etiqueta--duplicada", linha.duplicadaTexto));
  if (linha.motivo) observacao.append(criar("span", "observacao__motivo", linha.motivo));

  tr.append(
    celula(criar("span", "mono linha-numero", String(linha.numero))),
    celula(chave),
    celula(linha.tipoRotulo),
    celula(situacao),
    celula(criar("span", "mono", linha.normalizada)),
    celula(criar("span", "mono", linha.formatada)),
    celula(observacao),
  );
  return tr;
}

// Critério 4.2: até 50 linhas do filtro escolhido; as demais ficam no CSV.
function mostrarPrevia() {
  const { linhas, legenda, ocultas } = previa(loteAtual, filtroAtual);
  elemento("previa-corpo").replaceChildren(...linhas.map(linhaDaPrevia));
  elemento("previa-legenda").textContent = legenda;
  mostrar(elemento("previa-nenhuma"), linhas.length === 0);
  elemento("previa-ocultas").textContent = ocultas ?? "";
  mostrar(elemento("previa-ocultas"), Boolean(ocultas));

  elemento("filtros").replaceChildren(
    ...botoesFiltro(loteAtual).map(({ filtro, texto }) => {
      const botao = criar("button", "filtro", texto);
      botao.type = "button";
      botao.setAttribute("aria-pressed", String(filtro === filtroAtual));
      botao.addEventListener("click", () => {
        filtroAtual = filtro;
        mostrarPrevia();
      });
      return botao;
    }),
  );
}

// Critério 4.6: o nome do arquivo e o rótulo acompanham a opção de máscara.
function mostrarDownload() {
  const ligado = mascarar.getAttribute("aria-checked") === "true";
  const exemplo = exemploMascara(loteAtual);
  mostrar(elemento("previa-mascara"), ligado && Boolean(exemplo));
  if (exemplo) {
    elemento("previa-original").textContent = exemplo.original;
    elemento("previa-mascarada").textContent = exemplo.mascarada;
  }
  elemento("nome-saida").textContent = arquivoParaBaixar(loteAtual, arquivoAtual.name, { mascarar: ligado }).nome;
  elemento("rotulo-baixar").textContent = ligado ? "Baixar CSV mascarado" : "Baixar CSV anotado";
  mostrar(downloadIniciado, false);
}

function mostrarLote(lote, milissegundos) {
  loteAtual = lote;
  filtroAtual = "todas";
  const { status, meta } = descreverLote(lote, arquivoAtual.name, milissegundos);
  elemento("lote-concluido-texto").textContent = status;
  elemento("lote-meta").textContent = meta;
  elemento("separador-rotulo").textContent = `“${lote.separador}”`;
  preencherTotais(itensResumo(lote));
  mostrarPrevia();
  mostrarDownload();
  mostrar(concluido, true);
  mostrar(resultado, true);
}

function processar() {
  if (!arquivoAtual || worker) return;
  limparResultado();
  elemento("progresso-titulo").textContent = `Conferindo ${arquivoAtual.name}…`;
  atualizarProgresso(0, 0);
  elemento("texto-progresso").textContent = "Lendo a planilha…";
  emAndamento(true);
  inicio = performance.now();

  worker = new Worker(new URL("./lote-worker.js", import.meta.url), { type: "module" });
  worker.addEventListener("message", ({ data }) => {
    if (data.tipo === "progresso") {
      atualizarProgresso(data.processadas, data.total);
    } else if (data.tipo === "concluido") {
      encerrarWorker();
      mostrarLote(data.lote, performance.now() - inicio);
    } else {
      encerrarWorker();
      mostrarErro(data.mensagem);
    }
  });
  worker.addEventListener("error", () => {
    encerrarWorker();
    mostrarErro("não foi possível conferir a planilha. Recarregue a página e tente de novo");
  });
  worker.postMessage(arquivoAtual);
}

for (const campo of camposArquivo) {
  campo.addEventListener("change", () => {
    const [arquivo] = campo.files;
    campo.value = "";
    if (arquivo) escolherArquivo(arquivo);
  });
}

for (const { nome, conteudo } of exemplosLote) {
  const botao = criar("button", "chip chip--arquivo", nome);
  botao.type = "button";
  botao.addEventListener("click", () => escolherArquivo(new File([conteudo()], nome, { type: "text/csv" })));
  exemplos.append(botao);
}

botaoProcessar.addEventListener("click", processar);

// Cancelar descarta o lote inteiro: nenhum resultado parcial é mostrado.
elemento("cancelar-lote").addEventListener("click", () => {
  encerrarWorker();
  aviso.textContent = "Conferência cancelada. Nenhum resultado foi gerado.";
  mostrar(aviso, true);
  botaoProcessar.focus();
});

mascarar.addEventListener("click", () => {
  mascarar.setAttribute("aria-checked", String(mascarar.getAttribute("aria-checked") !== "true"));
  mostrarDownload();
});

// O download é gerado na própria página, sem enviar nada a um servidor.
baixar.addEventListener("click", () => {
  const ligado = mascarar.getAttribute("aria-checked") === "true";
  const { nome, conteudo } = arquivoParaBaixar(loteAtual, arquivoAtual.name, { mascarar: ligado });
  const url = URL.createObjectURL(new Blob([conteudo], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  downloadIniciado.textContent = `Download iniciado: ${nome}`;
  mostrar(downloadIniciado, true);
});
