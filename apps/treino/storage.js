// Dados locais do app (ficam no aparelho). Na v2 entra a sincronização (Supabase).
const Dados = (() => {
  const CHAVE = 'app:treino';
  const PADRAO = {
    versao: 1,
    sessoes: [],          // { id, data:'AAAA-MM-DD', exId, series:[{ carga, reps }] }
    natacao: [],          // { id, data, metros, minutos, estilo, obs }
    metas: { treinosSemana: 4, metrosMes: 8000, cargas: {} }, // cargas: { exId: kg }
    melhorias: [],        // { id, data, tela, texto }
    meusExercicios: [],   // { id, nome, outros, grupo, como:[], dica }
  };

  // Garante que dados antigos ou importados tenham todos os campos
  function completar(d) {
    const p = structuredClone(PADRAO);
    if (!d || typeof d !== 'object') return p;
    return {
      ...p, ...d,
      metas: { ...p.metas, ...(d.metas || {}), cargas: { ...(d.metas?.cargas || {}) } },
      sessoes: Array.isArray(d.sessoes) ? d.sessoes : [],
      natacao: Array.isArray(d.natacao) ? d.natacao : [],
      melhorias: Array.isArray(d.melhorias) ? d.melhorias : [],
      meusExercicios: Array.isArray(d.meusExercicios) ? d.meusExercicios : [],
    };
  }

  function ler() {
    try { return completar(JSON.parse(localStorage.getItem(CHAVE))); }
    catch { return structuredClone(PADRAO); }
  }

  function salvar(dados) {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  }

  async function exportar() {
    const texto = JSON.stringify(ler(), null, 2);
    const nome = `treino-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
    const bruto = JSON.parse(await file.text());
    if (!bruto || !Array.isArray(bruto.sessoes)) throw new Error('formato');
    const dados = completar(bruto);
    salvar(dados);
    return dados;
  }

  // Pede ao navegador para não apagar os dados
  navigator.storage?.persist?.();

  return { ler, salvar, exportar, importar };
})();
