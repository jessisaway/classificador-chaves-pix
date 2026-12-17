// Planilhas sintéticas do protótipo (docs/prototipo/), para testar a tela sem
// precisar de um arquivo. Nenhum valor corresponde a pessoa ou empresa real.

function linhas(lista) {
  return `${lista.join("\r\n")}\r\n`;
}

const loteDezembro = linhas([
  "id;cliente;chave",
  "1;Cliente A;529.982.247-25",
  "2;Cliente B;52998224725",
  "3;Cliente C;p.ix+tag@exemplo.com",
  "4;Cliente D;+55 (61) 91234-5678",
  "5;Cliente E;+5561912345678",
  "6;Cliente F;123E4567-E89B-12D3-A456-426655440000",
  "7;Cliente G;529.982.247-26",
  "8;Cliente H;",
  "9;Cliente I;11.222.333/0001-81",
  "10;Cliente J;61912345678",
  "11;Cliente K;josé@exemplo.com",
  "12;Cliente L;fulano@exemplo.com, beltrano@exemplo.com",
  "13;Cliente M;P.IX+TAG@Exemplo.com",
  "14;Cliente N;+551133334444",
  "15;Cliente O;123e4567e89b12d3a456426655440000",
  "16;Cliente P;11222333000181",
  "17;Cliente Q;+55 (20) 91234-5678",
  "18;Cliente R;12.ABC.345/01DE-35",
]);

const semColuna = linhas([
  "id;cliente;pix",
  "1;Cliente A;529.982.247-25",
  "2;Cliente B;p.ix+tag@exemplo.com",
  "3;Cliente C;+55 (61) 91234-5678",
]);

const vazia = linhas(["id;cliente;chave"]);

const umaChave = linhas(["id;cliente;chave", "1;Cliente A;529.982.247-25"]);

function cpf(base) {
  const n = String(base).padStart(9, "0").split("").map(Number);
  for (let t = 9; t < 11; t += 1) {
    let soma = 0;
    for (let i = 0; i < t; i += 1) soma += n[i] * (t + 1 - i);
    n.push(((soma * 10) % 11) % 10);
  }
  const d = n.join("");
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function cnpj(base) {
  const n = `${String(base).padStart(8, "0")}0001`.split("").map(Number);
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  for (let tamanho = 12; tamanho < 14; tamanho += 1) {
    let soma = 0;
    for (let i = 0; i < tamanho; i += 1) soma += n[i] * pesos[i + 13 - tamanho];
    const resto = soma % 11;
    n.push(resto < 2 ? 0 : 11 - resto);
  }
  return n.join("");
}

function hexadecimal(semente, tamanho) {
  let texto = "";
  let x = (semente * 2654435761) >>> 0;
  while (texto.length < tamanho) {
    x = (x * 1103515245 + 12345) >>> 0;
    texto += (x >>> 8).toString(16).padStart(6, "0");
  }
  return texto.slice(0, tamanho);
}

// 10 mil linhas com todos os tipos, inválidas e repetidas, como no protótipo.
function dezMil() {
  const saida = ["id;cliente;chave"];
  const chaves = [];
  for (let i = 1; i <= 10000; i += 1) {
    let chave;
    if (i % 250 === 0) chave = chaves[i - 101];
    else if (i % 97 === 0) {
      const certo = cpf(100000000 + i * 7919);
      chave = certo.slice(0, -1) + (certo.slice(-1) === "0" ? "1" : "0");
    } else if (i % 131 === 0) chave = `+55 (20) 9${String(10000000 + i).slice(-8)}`;
    else if (i % 5 === 0) chave = cpf(100000000 + i * 7919);
    else if (i % 5 === 1) chave = `cliente${i}@exemplo.com`;
    else if (i % 5 === 2) chave = `+55619${String(10000000 + i * 37).slice(-8)}`;
    else if (i % 5 === 3) {
      const h = hexadecimal(i, 32);
      chave = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20)}`;
    } else chave = cnpj(10000000 + i * 613);
    chaves.push(chave);
    saida.push(`${i};Cliente ${i};${chave}`);
  }
  return linhas(saida);
}

export const exemplosLote = [
  { nome: "lote_dezembro.csv", conteudo: () => loteDezembro },
  { nome: "planilha_sem_coluna.csv", conteudo: () => semColuna },
  { nome: "planilha_vazia.csv", conteudo: () => vazia },
  { nome: "uma_chave.csv", conteudo: () => umaChave },
  { nome: "lote_10mil.csv", conteudo: dezMil },
];
