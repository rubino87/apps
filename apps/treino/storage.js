// Dados locais do app (ficam no aparelho). A sincronização fica em sync.js.
const Dados = (() => {
  const CHAVE = 'app:treino';
  const PADRAO = {
    versao: 1,
    sessoes: [],          // { id, data:'AAAA-MM-DD', exId, series:[{ carga, reps }] }
    natacao: [],          // { id, data, metros, minutos, estilo, obs }
    cardio: [],           // { id, data, tipo, minutos, km, obs, ficha? }
    metas: { treinosSemana: 4, metrosMes: 8000, cargas: {} }, // cargas: { exId: kg }
    melhorias: [],        // { id, data, tela, texto }
    meusExercicios: [],   // { id, nome, outros, grupo, como:[], dica }
    fichas: [],           // { id:'A'|'B'|'C', nome, itens:[{ exId, series, reps }] }
    notas: [],            // { id:'nota-<exId>', texto } anotação fixa do exercício
    excluidos: {},        // { id: quando } para a exclusão valer nos outros aparelhos
  };
  const LISTAS = ['sessoes', 'natacao', 'cardio', 'melhorias', 'meusExercicios', 'fichas', 'notas'];

  // Garante que dados antigos ou importados tenham todos os campos
  function completar(d) {
    const p = structuredClone(PADRAO);
    if (!d || typeof d !== 'object') return p;
    return {
      ...p, ...d,
      metas: { ...p.metas, ...(d.metas || {}), cargas: { ...(d.metas?.cargas || {}) } },
      sessoes: Array.isArray(d.sessoes) ? d.sessoes : [],
      natacao: Array.isArray(d.natacao) ? d.natacao : [],
      cardio: Array.isArray(d.cardio) ? d.cardio : [],
      melhorias: Array.isArray(d.melhorias) ? d.melhorias : [],
      meusExercicios: Array.isArray(d.meusExercicios) ? d.meusExercicios : [],
      fichas: Array.isArray(d.fichas) ? d.fichas : [],
      notas: Array.isArray(d.notas) ? d.notas : [],
      excluidos: { ...(d.excluidos || {}) },
    };
  }

  function ler() {
    try { return completar(JSON.parse(localStorage.getItem(CHAVE))); }
    catch { return structuredClone(PADRAO); }
  }

  const gravar = dados => localStorage.setItem(CHAVE, JSON.stringify(dados));

  // Texto estável (o banco reordena as chaves), ignorando o carimbo "mod"
  function assinatura(v) {
    if (Array.isArray(v)) return '[' + v.map(assinatura).join() + ']';
    if (v && typeof v === 'object') {
      return '{' + Object.keys(v).filter(k => k !== 'mod').sort().map(k => k + ':' + assinatura(v[k])).join() + '}';
    }
    return JSON.stringify(v);
  }

  // Compara com o que estava salvo e carimba o que mudou ou foi excluído
  function salvar(dados) {
    const antes = ler(), agora = Date.now();
    for (const lista of LISTAS) {
      const velhos = new Map(antes[lista].map(x => [x.id, x]));
      for (const item of dados[lista]) {
        const v = velhos.get(item.id);
        item.mod = v && assinatura(v) === assinatura(item) ? v.mod || 0 : agora;
        velhos.delete(item.id);
        delete dados.excluidos[item.id];
      }
      for (const id of velhos.keys()) dados.excluidos[id] = agora;
    }
    dados.metas.mod = assinatura(antes.metas) === assinatura(dados.metas) ? antes.metas.mod || 0 : agora;
    gravar(dados);
  }

  // Junta dois conjuntos de dados: vale a versão mais recente de cada registro
  function mesclar(a, b) {
    a = completar(a); b = completar(b);
    const r = completar(a);
    for (const [id, quando] of Object.entries(b.excluidos)) r.excluidos[id] = Math.max(quando, r.excluidos[id] || 0);
    for (const lista of LISTAS) {
      const mapa = new Map(a[lista].map(x => [x.id, x]));
      for (const x of b[lista]) {
        const atual = mapa.get(x.id);
        if (!atual || (x.mod || 0) > (atual.mod || 0)) mapa.set(x.id, x);
      }
      r[lista] = [...mapa.values()].filter(x => !(x.id in r.excluidos) || (x.mod || 0) > r.excluidos[x.id]);
    }
    const ma = a.metas.mod || 0, mb = b.metas.mod || 0;
    const padrao = assinatura(a.metas) === assinatura(completar(null).metas);
    if (mb > ma || (mb === ma && padrao)) r.metas = b.metas;
    return r;
  }

  // Mesmo conteúdo, sem importar a ordem dos registros
  function iguais(a, b) {
    const normal = d => {
      const c = completar(d);
      for (const l of LISTAS) c[l] = [...c[l]].sort((x, y) => String(x.id).localeCompare(String(y.id)));
      return assinatura(c);
    };
    return normal(a) === normal(b);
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
    // Soma o backup ao que já existe (inclusive trazendo de volta o que foi excluído)
    const backup = completar(bruto);
    const dados = ler();
    for (const lista of LISTAS) {
      const ids = new Set(backup[lista].map(x => x.id));
      dados[lista] = [...dados[lista].filter(x => !ids.has(x.id)), ...backup[lista]];
    }
    dados.metas = backup.metas;
    salvar(dados);
    return ler();
  }

  // Pede ao navegador para não apagar os dados
  navigator.storage?.persist?.();

  return { ler, salvar, gravar, mesclar, iguais, exportar, importar };
})();
