// Dados locais do app (ficam no aparelho). Uma chave por app.
const Dados = (() => {
  const CHAVE = 'app:marmitas';
  const PADRAO = { versao: 1, itens: [] };

  function ler() {
    try { return JSON.parse(localStorage.getItem(CHAVE)) || structuredClone(PADRAO); }
    catch { return structuredClone(PADRAO); }
  }

  function salvar(dados) {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  }

  async function exportar() {
    const texto = JSON.stringify(ler(), null, 2);
    const nome = `marmitas-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const arquivo = new File([texto], nome, { type: 'application/json' });
    // No iPhone abre a folha de compartilhar (salvar em Arquivos, AirDrop etc.)
    if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
      try { await navigator.share({ files: [arquivo] }); return; } catch { /* cancelado */ }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(arquivo);
    a.download = nome;
    a.click();
  }

  async function importar(file) {
    const dados = JSON.parse(await file.text());
    salvar(dados);
    return dados;
  }

  // Pede ao navegador para não apagar os dados
  navigator.storage?.persist?.();

  return { ler, salvar, exportar, importar };
})();
