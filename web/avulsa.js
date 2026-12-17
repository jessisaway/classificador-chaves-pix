import { descreverChave, exemplos } from "./apresentacao.js";

const formulario = document.getElementById("form-avulsa");
const campo = document.getElementById("campo-chave");
const areaExemplos = document.getElementById("exemplos");
const semResultado = document.getElementById("sem-resultado");
const resultado = document.getElementById("resultado");

const saida = {
  tipo: document.getElementById("res-tipo"),
  seloValida: document.getElementById("selo-valida"),
  seloInvalida: document.getElementById("selo-invalida"),
  linhaMotivo: document.getElementById("linha-motivo"),
  motivo: document.getElementById("res-motivo"),
  entrada: document.getElementById("res-entrada"),
  normalizada: document.getElementById("res-normalizada"),
  formatada: document.getElementById("res-formatada"),
};

// Substitui o resultado anterior pelo da chave atual.
function mostrar(descricao) {
  saida.tipo.textContent = descricao.tipoRotulo;
  saida.seloValida.hidden = !descricao.valida;
  saida.seloInvalida.hidden = descricao.valida;
  saida.linhaMotivo.hidden = descricao.valida;
  saida.motivo.textContent = descricao.motivo ?? "";
  saida.entrada.textContent = descricao.entrada || "(vazia)";
  saida.normalizada.textContent = descricao.normalizada;
  saida.formatada.textContent = descricao.formatada;

  semResultado.hidden = true;
  resultado.hidden = false;
}

function limparResultado() {
  resultado.hidden = true;
  semResultado.hidden = false;
}

// O submit cobre o clique no botão e o Enter no campo.
formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  mostrar(descreverChave(campo.value));
});

for (const exemplo of exemplos) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "chip";
  botao.textContent = exemplo.rotulo;
  botao.addEventListener("click", () => {
    campo.value = exemplo.chave;
    limparResultado();
    campo.focus();
  });
  areaExemplos.append(botao);
}

document.getElementById("fechar-aviso").addEventListener("click", () => {
  document.getElementById("aviso-sinteticos").hidden = true;
  campo.focus();
});
