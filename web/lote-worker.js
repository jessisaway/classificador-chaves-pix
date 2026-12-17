import { conferirPlanilha } from "./lote-execucao.js";

// Roda fora da thread da página para a tela continuar respondendo.
// O arquivo é lido aqui e fica só na memória do navegador (critério 4.3).
// Para cancelar, a página encerra o Worker e descarta tudo (critério 4.5).
self.addEventListener("message", async ({ data: arquivo }) => {
  try {
    const texto = await arquivo.text();
    const lote = conferirPlanilha(texto, {
      aoProgredir: (processadas, total) => self.postMessage({ tipo: "progresso", processadas, total }),
    });
    self.postMessage({ tipo: "concluido", lote });
  } catch (erro) {
    self.postMessage({ tipo: "erro", mensagem: erro.message });
  }
});
