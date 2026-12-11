// Marmitas — v4 (11/12/2026): anotações de melhorias. v3: sincronização com o Supabase. v2: visual "cozinha de casa". v1: cardápio, compras, preparo e receitas.
const VAGAS = ['p', 'p', 'p', 'c', 'c', 'f', 's', 's'];
const TIPOS = { p: 'Proteína', c: 'Acompanhamento', f: 'Feijão', s: 'Salada / legume' };
const EQUIP = { forno: 'Forno', air: 'Airfryer', pe: 'Pressão elétrica', pp: 'Panela de pressão', boca: 'Fogão' };
const CAPACIDADE = { forno: 1, air: 1, pe: 1, pp: 1, boca: 4 };
const LIMITE = 180; // minutos

const porId = Object.fromEntries(RECEITAS.map(r => [r.id, r]));
const PADRAO = { atual: [], travados: [], historico: [], bloqueados: [], comprado: {}, feito: {}, inicio: null, marmitas: 20, melhorias: [] };
let estado = { ...structuredClone(PADRAO), ...Dados.ler() };
let aba = 'cardapio';

const $ = s => document.querySelector(s);
const salvar = () => { Dados.salvar(estado); Sync.agendar(); };
const sorteia = l => l[Math.floor(Math.random() * l.length)];
const duracao = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;

// ---------- Agenda do sábado (uma pessoa cozinhando, aparelhos em paralelo) ----------
function agendar(ids) {
  const filas = ids.map(id => ({ r: porId[id], i: 0, livre: 0 }));
  const resta = f => f.r.passos.slice(f.i).reduce((s, p) => s + p[1], 0);
  const ocupado = {};
  const agenda = [];
  let cozinheiro = 0, t = 0;
  while (filas.some(f => f.i < f.r.passos.length)) {
    const prontos = filas.filter(f => {
      if (f.i >= f.r.passos.length || f.livre > t) return false;
      const [, , ativo, eq] = f.r.passos[f.i];
      if (ativo && cozinheiro > t) return false;
      return !eq || (ocupado[eq] || []).filter(fim => fim > t).length < CAPACIDADE[eq];
    // primeiro o que roda sozinho (é só ligar), depois a receita mais demorada
    }).sort((a, b) => a.r.passos[a.i][2] - b.r.passos[b.i][2] || resta(b) - resta(a));
    if (!prontos.length) { t++; continue; }
    const f = prontos[0];
    const [texto, min, ativo, eq] = f.r.passos[f.i];
    agenda.push({ chave: `${f.r.id}:${f.i}`, ini: t, min, ativo, eq, texto, receita: f.r.nome });
    f.i++;
    f.livre = t + min;
    if (ativo) cozinheiro = t + min;
    if (eq) (ocupado[eq] ||= []).push(t + min);
  }
  const fim = Math.max(0, ...agenda.map(a => a.ini + a.min));
  agenda.push({
    chave: 'montar', ini: fim, min: 20, ativo: 1, receita: 'Montagem',
    texto: 'Espere amornar e monte as marmitas. 2ª e 3ª na geladeira; 4ª a 6ª no congelador. Salada crua vai em pote separado, sem tempero.',
  });
  return { agenda, total: fim + 20 };
}

// ---------- Sugestão de cardápio ----------
function sugerir(automatico) {
  const recentes = estado.historico.slice(-2).flatMap(h => h.ids);
  const livres = tipo => RECEITAS.filter(r => r.tipo === tipo && !estado.bloqueados.includes(r.id));
  let melhor = null, nota = Infinity;
  for (let n = 0; n < 300; n++) {
    const ids = VAGAS.map((_, i) => estado.travados.includes(i) ? estado.atual[i] : null);
    for (let i = 0; i < VAGAS.length; i++) {
      if (ids[i]) continue;
      const op = livres(VAGAS[i]).filter(r => !ids.includes(r.id));
      ids[i] = (sorteia(op) || sorteia(RECEITAS.filter(r => r.tipo === VAGAS[i]))).id;
    }
    const rs = ids.map(id => porId[id]);
    const prot = rs.filter(r => r.tipo === 'p').map(r => r.familia);
    const carbo = rs.filter(r => r.tipo === 'c').map(r => r.familia);
    const total = agendar(ids).total;
    const pontos = Math.max(0, total - LIMITE) * 3
      + (3 - new Set(prot).size) * 40
      + (2 - new Set(carbo).size) * 30
      + rs.filter(r => r.familia === 'cozida').length * 15
      + ids.filter(id => recentes.includes(id) && porId[id].tipo !== 'f').length * 20
      + Math.random() * 10;
    if (pontos < nota) { melhor = ids; nota = pontos; }
  }
  estado.atual = melhor;
  estado.comprado = {};
  estado.feito = {};
  estado.inicio = null;
  if (automatico === true) Dados.gravar(estado);
  else salvar();
}

// Quantas porções cada vaga rende: divide as marmitas entre as receitas do mesmo tipo
function porcoes(i) {
  const tipo = VAGAS[i];
  const n = VAGAS.filter(v => v === tipo).length;
  const pos = VAGAS.slice(0, i).filter(v => v === tipo).length;
  return Math.floor(estado.marmitas / n) + (pos < estado.marmitas % n ? 1 : 0);
}
// +10% para a porção do bebê
const comBebe = p => p * 1.1;

function quantidade(q, un) {
  if (un === 'g' || un === 'ml') {
    if (q >= 1000) return `${(q / 1000).toFixed(1).replace('.', ',')} ${un === 'g' ? 'kg' : 'L'}`;
    return `${Math.max(5, Math.ceil(q / 5) * 5)} ${un}`;
  }
  const n = Math.ceil(q - 0.05) || 1;
  const plural = { dente: 'dentes', maço: 'maços', folha: 'folhas', pé: 'pés' };
  return `${n} ${n > 1 ? plural[un] || un : un}`;
}

// ---------- Visual ----------
const EMOJI = {
  'frango-desfiado': '🍗', 'sobrecoxa-air': '🍗', 'frango-cremoso': '🍛', 'carne-moida': '🥘', 'carne-panela': '🍲',
  'iscas-acebolada': '🥩', 'lombo-forno': '🍖', 'linguica-forno': '🌭', 'tilapia-forno': '🐟', 'almondega-air': '🧆', 'omelete-forno': '🍳',
  'arroz-branco': '🍚', 'arroz-integral': '🍚', macarrao: '🍝', 'batata-rustica': '🍟', 'batata-doce': '🍠', 'pure-batata': '🥔', cuscuz: '🌾',
  feijao: '🫘', 'feijao-preto': '🫘', lentilha: '🥣',
  vinagrete: '🍅', 'cenoura-ralada': '🥕', repolho: '🥬', 'pepino-tomate': '🥒', folhas: '🥗', 'legumes-forno': '🎃', brocolis: '🥦',
};
const icone = id => `<span class="ic" aria-hidden="true">${EMOJI[id] || '🍽️'}</span>`;

function semana() {
  const seg = new Date();
  seg.setDate(seg.getDate() + ((8 - seg.getDay()) % 7 || 7));
  const sex = new Date(seg);
  sex.setDate(sex.getDate() + 4);
  const f = d => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '').replace(' de ', ' ');
  return `Semana de ${f(seg)} a ${f(sex)}`;
}
const CABECALHO = {
  cardapio: () => [semana(), 'O que vamos cozinhar?'],
  compras: () => ['Antes de ir ao mercado', 'Lista de compras'],
  preparo: () => ['Sábado na cozinha', 'Mãos à obra'],
  receitas: () => [`${RECEITAS.length} opções no caderno`, 'Receitas'],
};
const barra = (feitos, total, texto) => `<div class="progresso"><span>${texto}</span><b>${feitos} de ${total}</b>
  <i><i style="width:${total ? Math.round(feitos / total * 100) : 0}%"></i></i></div>`;

// ---------- Telas ----------
const telas = {
  cardapio() {
    const { total } = agendar(estado.atual);
    let anterior = '';
    const itens = estado.atual.map((id, i) => {
      const r = porId[id];
      const travado = estado.travados.includes(i);
      const titulo = r.tipo !== anterior ? `<h2>${TIPOS[r.tipo]}</h2>` : '';
      anterior = r.tipo;
      return `${titulo}<div class="cartao prato ${travado ? 'fixo' : ''}">
        <button class="abrir" data-ver="${id}">${icone(id)}<span><strong>${r.nome}</strong><small>${porcoes(i)} porções</small></span></button>
        <button class="redondo ${travado ? 'ativo' : ''}" data-travar="${i}" aria-label="${travado ? 'Liberar' : 'Fixar'}">${travado ? '🔒' : '🔓'}</button>
        <button class="redondo" data-trocar="${i}" aria-label="Trocar">⇄</button></div>`;
    }).join('');
    return `<div class="quadro">
        <div><b>${estado.marmitas}</b><small>marmitas</small></div>
        <div><b>${duracao(total)}</b><small>de preparo</small></div>
        <div><b>${Math.ceil(estado.marmitas / 4)}</b><small>dias</small></div></div>
      ${total > LIMITE + 10 ? '<p class="aviso">Este cardápio passa de 3 horas.</p>' : ''}
      ${itens}
      <button class="largo" data-acao="confirmar">Vou fazer esse cardápio</button>
      <button class="largo contorno" data-acao="sugerir">🎲 Sugerir outro</button>
      <label class="campo">Marmitas na semana
        <input type="number" inputmode="numeric" min="4" max="60" value="${estado.marmitas}" id="inp-marmitas"></label>
      <h2>Sincronização</h2>
      <div class="cartao" id="sync"></div>
      <div class="rodape">
        <button class="secundario" data-acao="exportar">Exportar backup</button>
        <label class="secundario botao">Importar<input id="inp-importar" type="file" accept="application/json" hidden></label>
      </div>`;
  },

  compras() {
    const soma = {};
    estado.atual.forEach((id, i) => porId[id].ing.forEach(([nome, q, un, secao]) => {
      const k = `${nome}|${un}`;
      soma[k] ||= { nome, un, secao, q: 0 };
      soma[k].q += q * comBebe(porcoes(i));
    }));
    const secoes = [H, A, F, M].map(s => {
      const linhas = Object.entries(soma).filter(([, v]) => v.secao === s)
        .sort((a, b) => a[1].nome.localeCompare(b[1].nome, 'pt-BR'))
        .map(([k, v]) => `<label class="linha ${estado.comprado[k] ? 'feito' : ''}">
          <input type="checkbox" data-comprado="${k}" ${estado.comprado[k] ? 'checked' : ''}>
          <span>${v.nome}</span><b>${quantidade(v.q, v.un)}</b></label>`).join('');
      return linhas && `<h2>${s}</h2><div class="cartao">${linhas}</div>`;
    }).join('');
    const chaves = Object.keys(soma);
    return `${barra(chaves.filter(k => estado.comprado[k]).length, chaves.length, 'Já no carrinho')}
      <p class="resumo">Marque o que já tem em casa. Inclui 10% a mais para o bebê; sal e óleo ficam de fora.</p>${secoes}
      <button class="largo contorno" data-acao="enviar">Compartilhar o que falta</button>`;
  },

  preparo() {
    const { agenda, total } = agendar(estado.atual);
    const hora = m => estado.inicio
      ? new Date(estado.inicio + m * 60000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      : `+${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
    return `${barra(agenda.filter(a => estado.feito[a.chave]).length, agenda.length, 'Passos feitos')}
      <p class="resumo">Siga de cima para baixo. Total estimado: <b>${duracao(total)}</b>${estado.inicio ? `, até ${hora(total)}` : ''}.</p>
      <button class="largo" data-acao="comecar">${estado.inicio ? '↺ Zerar preparo' : '▶️ Começar agora'}</button>
      ${agenda.map(a => `<label class="cartao passo ${a.ativo ? 'maos' : 'sozinho'} ${estado.feito[a.chave] ? 'feito' : ''}">
        <input type="checkbox" data-feito="${a.chave}" ${estado.feito[a.chave] ? 'checked' : ''}>
        <div><small><b>${hora(a.ini)}</b> · ${a.min} min · ${a.ativo ? '✋ mão na massa' : '⏲️ roda sozinho'}${a.eq ? ' · ' + EQUIP[a.eq] : ''}</small>
        <strong>${a.receita}</strong><p>${a.texto}</p></div></label>`).join('')}`;
  },

  receitas() {
    return Object.entries(TIPOS).map(([t, titulo]) => `<h2>${titulo}</h2><div class="cartao">${
      RECEITAS.filter(r => r.tipo === t).map(r => `<button class="linha" data-ver="${r.id}">
        ${icone(r.id)}<span>${estado.bloqueados.includes(r.id) ? '🚫 ' : ''}${r.nome}</span><b>›</b></button>`).join('')}</div>`).join('');
  },
};

function render() {
  const [sub, titulo] = CABECALHO[aba]();
  $('#sub').textContent = sub;
  $('#titulo').textContent = titulo;
  $('#conteudo').innerHTML = telas[aba]();
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('ativo', b.dataset.aba === aba));
  Sync.desenhar();
}

// ---------- Janelas ----------
function abrir(html) {
  $('#folha-corpo').innerHTML = html;
  const d = $('#folha');
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}

function verReceita(id) {
  const r = porId[id];
  const i = estado.atual.indexOf(id);
  const n = i >= 0 ? porcoes(i) : 10;
  const bloq = estado.bloqueados.includes(id);
  abrir(`<div class="capa">${icone(id)}<h2>${r.nome}</h2></div>
    <small>Para ${n} porções (+ 10% do bebê)</small>
    <ul>${r.ing.map(([nome, q, un]) => `<li>${nome}: <b>${quantidade(q * comBebe(n), un)}</b></li>`).join('')}</ul>
    <ol>${r.passos.map(([texto, min]) => `<li>${texto} <small>(${min} min)</small></li>`).join('')}</ol>
    <p class="dica">🧂 O bebê (2 anos) come junto: use pouco sal e evite temperos prontos.</p>
    ${r.bebe ? `<p class="dica">👶 ${r.bebe}</p>` : ''}
    ${r.naoCongela ? '<p class="dica">Não congela bem: coma nos primeiros dias.</p>' : ''}
    <button class="largo contorno" data-bloquear="${id}">${bloq ? 'Voltar a sugerir' : '🚫 Não sugerir mais'}</button>`);
}

function escolher(i) {
  abrir(`<h2>Trocar ${TIPOS[VAGAS[i]].toLowerCase()}</h2>${
    RECEITAS.filter(r => r.tipo === VAGAS[i] && !estado.atual.includes(r.id)).map(r => {
      const teste = [...estado.atual];
      teste[i] = r.id;
      return `<button class="linha" data-escolher="${i}:${r.id}">${icone(r.id)}<span>${r.nome}</span><small>total ${duracao(agendar(teste).total)}</small></button>`;
    }).join('')}`);
}

// ---------- Melhorias (anotações sobre o app) ----------
const escapar = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const diaMes = data => data.slice(8) + '/' + data.slice(5, 7);
const notas = () => estado.melhorias.filter(m => !m.removida);
const textoMelhorias = () => 'Melhorias do app Marmitas:\n' +
  notas().map(m => `- (${diaMes(m.data)}, ${m.tela}) ${m.texto}`).join('\n');

function abrirMelhorias() {
  const lista = notas().reverse();
  abrir(`<h2>💡 Melhorias do app</h2>
    <label>O que melhorar ou o que faltou?<textarea id="i-texto" rows="3" placeholder="Ex.: o arroz sobrou"></textarea></label>
    <button class="largo" data-acao="anotar">Anotar</button>
    ${lista.map(m => `<div class="cartao nota"><div><small>${diaMes(m.data)} · ${m.tela}</small><p>${escapar(m.texto)}</p></div>
      <button class="redondo" data-acao="removerNota" data-id="${m.id}" aria-label="Remover">✕</button></div>`).join('')
      || '<p class="resumo">Nenhuma anotação ainda.</p>'}
    ${lista.length ? '<button class="largo contorno" data-acao="copiarNotas">📋 Copiar tudo</button>' : ''}`);
}

// ---------- Eventos ----------
const acoes = {
  sugerir,
  confirmar() {
    const hoje = new Date().toISOString().slice(0, 10);
    estado.historico = [...estado.historico.filter(h => h.data !== hoje), { data: hoje, ids: [...estado.atual] }].slice(-12);
    salvar();
    aba = 'compras';
    scrollTo(0, 0);
  },
  comecar() {
    if (estado.inicio && !confirm('Zerar o preparo e desmarcar os passos?')) return;
    estado.inicio = estado.inicio ? null : Date.now();
    estado.feito = {};
    salvar();
  },
  melhorias: abrirMelhorias,
  anotar() {
    const texto = $('#i-texto').value.trim();
    if (!texto) return;
    const agora = new Date();
    estado.melhorias = [...estado.melhorias, { id: `${agora.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
      data: agora.toLocaleDateString('sv'), tela: $('nav .ativo span').textContent, texto }];
    salvar();
    abrirMelhorias();
  },
  removerNota(b) {
    if (!confirm('Remover esta anotação?')) return;
    estado.melhorias = estado.melhorias.map(m => m.id === b.dataset.id ? { id: m.id, removida: true } : m);
    salvar();
    abrirMelhorias();
  },
  copiarNotas() {
    const texto = textoMelhorias();
    navigator.clipboard.writeText(texto).then(() => alert('Copiado! Agora é só colar no Claude.'))
      .catch(() => prompt('Copie o texto:', texto));
  },
  exportar: () => Dados.exportar(),
  enviar() {
    const falta = [...document.querySelectorAll('.linha:not(.feito)')]
      .map(l => `• ${l.querySelector('span').textContent}: ${l.querySelector('b').textContent}`);
    const text = `Compras das marmitas\n${falta.join('\n')}`;
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else navigator.clipboard.writeText(text).then(() => alert('Lista copiada.'));
  },
};

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.sync) { // não redesenha a tela, para não apagar o que foi digitado
    if (d.sync === 'entrar') Sync.entrar($('#l-email').value.trim(), $('#l-senha').value);
    else Sync[d.sync]();
    return;
  }
  if (d.aba) { aba = d.aba; scrollTo(0, 0); }
  else if (d.acao) acoes[d.acao](b);
  else if (d.ver) return verReceita(d.ver);
  else if (d.trocar) return escolher(+d.trocar);
  else if (d.travar) {
    const i = +d.travar;
    estado.travados = estado.travados.includes(i) ? estado.travados.filter(x => x !== i) : [...estado.travados, i];
    salvar();
  } else if (d.escolher) {
    const [i, id] = d.escolher.split(':');
    estado.atual[i] = id;
    estado.comprado = {};
    estado.feito = {};
    salvar();
    $('#folha').close();
  } else if (d.bloquear) {
    const id = d.bloquear;
    estado.bloqueados = estado.bloqueados.includes(id) ? estado.bloqueados.filter(x => x !== id) : [...estado.bloqueados, id];
    salvar();
    verReceita(id);
  } else if (b.id === 'fechar') $('#folha').close();
  else return;
  render();
});

document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.comprado) estado.comprado[el.dataset.comprado] = el.checked;
  else if (el.dataset.feito) estado.feito[el.dataset.feito] = el.checked;
  else if (el.id === 'inp-marmitas') estado.marmitas = Math.min(60, Math.max(4, Math.round(+el.value) || 20));
  else if (el.id === 'inp-importar' && el.files[0]) {
    try {
      estado = { ...structuredClone(PADRAO), ...await Dados.importar(el.files[0]) };
      alert('Backup importado.');
    } catch { alert('Arquivo inválido.'); }
  } else return;
  salvar();
  render();
});

if (estado.atual.length !== VAGAS.length || estado.atual.some(id => !porId[id])) sugerir(true);
render();
Sync.iniciar(() => {
  estado = { ...structuredClone(PADRAO), ...Dados.ler() };
  if (!$('#folha').open) render();
});
