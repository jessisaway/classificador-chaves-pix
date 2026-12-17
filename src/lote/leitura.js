function erroNaLinha(linha, motivo) {
  return new Error(`linha ${linha}: ${motivo}`);
}

function* lerRegistros(texto, separador) {
  let campos = [];
  let campo = "";
  let emAspas = false;
  let aspasFechadas = false;
  let linha = 1;
  let linhaRegistro = 1;
  let linhaAbertura = 1;

  for (let indice = 0; indice < texto.length; indice += 1) {
    const caractere = texto[indice];
    const crlf = caractere === "\r" && texto[indice + 1] === "\n";
    const quebra = caractere === "\n" || caractere === "\r";

    if (emAspas) {
      if (caractere === '"') {
        if (texto[indice + 1] === '"') {
          campo += '"';
          indice += 1;
        } else {
          emAspas = false;
          aspasFechadas = true;
        }
      } else {
        campo += crlf ? "\r\n" : caractere;
        if (crlf) {
          indice += 1;
        }
        if (quebra) {
          linha += 1;
        }
      }
      continue;
    }

    if (caractere === separador || quebra) {
      campos.push(campo);
      campo = "";
      aspasFechadas = false;

      if (quebra) {
        yield { campos, linha: linhaRegistro };
        campos = [];
        linha += 1;
        linhaRegistro = linha;
        if (crlf) {
          indice += 1;
        }
      }
      continue;
    }

    if (aspasFechadas) {
      throw erroNaLinha(linha, "conteúdo inesperado após fechar aspas");
    }

    if (caractere === '"') {
      if (campo !== "") {
        throw erroNaLinha(linha, "aspas em campo não delimitado");
      }
      emAspas = true;
      linhaAbertura = linha;
    } else {
      campo += caractere;
    }
  }

  if (emAspas) {
    throw erroNaLinha(linhaAbertura, "campo com aspas não fechadas");
  }
  if (campos.length > 0 || campo !== "" || aspasFechadas) {
    campos.push(campo);
    yield { campos, linha: linhaRegistro };
  }
}

function lerCabecalho(texto) {
  let erroDeSintaxe;
  let encontrouCabecalho = false;

  for (const separador of [",", ";"]) {
    const linhas = lerRegistros(texto, separador);
    try {
      const { campos: cabecalho } = linhas.next().value;
      encontrouCabecalho = true;

      if (cabecalho.includes("chave")) {
        return { cabecalho, separador, linhas };
      }
    } catch (erro) {
      erroDeSintaxe ??= erro;
    }
  }

  if (!encontrouCabecalho) {
    throw erroDeSintaxe;
  }
  throw erroNaLinha(1, "a planilha deve ter a coluna chave");
}

export function lerCsv(conteudo, { limite = Infinity } = {}) {
  const texto = conteudo.replace(/^\uFEFF/, "");
  if (texto.trim() === "") {
    throw new Error("planilha não tem linhas de dados");
  }

  const { cabecalho, separador, linhas } = lerCabecalho(texto);
  const registros = [];
  // Linha física de cada registro no arquivo, para a tela citar a mesma
  // numeração das mensagens de erro (o cabeçalho é a linha 1).
  const linhasFisicas = [];

  for (const { campos, linha } of linhas) {
    if (campos.length !== cabecalho.length) {
      throw erroNaLinha(linha, `esperadas ${cabecalho.length} colunas, encontradas ${campos.length}`);
    }
    if (registros.length >= limite) {
      throw erroNaLinha(linha, `a planilha excede o limite de ${limite} linhas de dados`);
    }

    registros.push(campos);
    linhasFisicas.push(linha);
  }

  if (registros.length === 0) {
    throw new Error("planilha não tem linhas de dados");
  }
  return { separador, cabecalho, registros, linhas: linhasFisicas };
}
