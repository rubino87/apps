// Dados locais do app (ficam no aparelho). A sincronização fica em sync.js.
// Cada campo guarda em "mod" quando mudou; ao juntar dois aparelhos, vale o mais recente.
const Dados = (() => {
  const CHAVE = 'app:marmitas';
  const CAMPOS = ['atual', 'travados', 'historico', 'bloqueados', 'comprado', 'feito', 'timers', 'inicio', 'marmitas', 'melhorias', 'vagas', 'precos'];

  // Texto estável: o banco reordena as chaves dos objetos
  function assinatura(v) {
    if (Array.isArray(v)) return '[' + v.map(assinatura).join() + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => k + ':' + assinatura(v[k])).join() + '}';
    return JSON.stringify(v ?? null);
  }

  function ler() {
    try {
      const d = JSON.parse(localStorage.getItem(CHAVE)) || {};
      // Dados salvos antes da sincronização valem mais que os de um aparelho novo
      if (!d.mod && d.atual) d.mod = Object.fromEntries(CAMPOS.map(c => [c, 1]));
      return d;
    } catch { return {}; }
  }

  const gravar = dados => localStorage.setItem(CHAVE, JSON.stringify(dados));

  // Carimba só o que mudou em relação ao que estava salvo
  function salvar(dados) {
    const antes = ler(), agora = Date.now();
    dados.mod = { ...antes.mod };
    for (const c of CAMPOS) if (assinatura(antes[c]) !== assinatura(dados[c])) dados.mod[c] = agora;
    gravar(dados);
  }

  // Empate: vale "b" (o que está na nuvem). Histórico e melhorias somam o que há nos dois.
  function mesclar(a, b) {
    const r = { ...a, mod: { ...a.mod } };
    for (const c of CAMPOS) {
      const ma = a.mod?.[c] || 0, mb = b.mod?.[c] || 0;
      if (c in b && mb >= ma) { r[c] = b[c]; r.mod[c] = mb; }
    }
    const semanas = new Map();
    const [velho, novo] = (a.mod?.historico || 0) > (b.mod?.historico || 0) ? [b, a] : [a, b];
    for (const h of [...(velho.historico || []), ...(novo.historico || [])]) semanas.set(h.data, h);
    r.historico = [...semanas.values()].sort((x, y) => x.data.localeCompare(y.data)).slice(-12);
    // Preços: junta o histórico dos dois aparelhos, por data
    r.precos = {};
    for (const k of new Set([...Object.keys(a.precos || {}), ...Object.keys(b.precos || {})])) {
      const dias = new Map();
      for (const e of [...(a.precos?.[k] || []), ...(b.precos?.[k] || [])]) dias.set(e.d, e);
      r.precos[k] = [...dias.values()].sort((x, y) => x.d.localeCompare(y.d)).slice(-8);
    }
    // Nota removida em um aparelho continua removida (fica só a marca, sem o texto)
    const notas = new Map();
    for (const m of [...(a.melhorias || []), ...(b.melhorias || [])]) if (!notas.get(m.id)?.removida) notas.set(m.id, m);
    r.melhorias = [...notas.values()].sort((x, y) => x.id.localeCompare(y.id));
    return r;
  }

  const iguais = (a, b) => assinatura(a) === assinatura(b);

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
    if (!dados || !Array.isArray(dados.atual)) throw new Error('formato');
    salvar(dados);
    return ler();
  }

  // Pede ao navegador para não apagar os dados
  navigator.storage?.persist?.();

  return { ler, salvar, gravar, mesclar, iguais, exportar, importar };
})();
