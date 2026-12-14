// Marmitas — v9 (14/12/2026): 4 receitas trocadas por 12 novas. v8: preço por quantidade e unidade da compra (kg, g, L, unidade, dúzia). v7: etapa de picar, quantidades e timer em cada passo, lembretes de sal. v6: preços e estimativa de gasto. v5: quantidade de pratos por tipo. v4: anotações de melhorias. v3: sincronização com o Supabase. v2: visual "cozinha de casa". v1: cardápio, compras, preparo e receitas.
let VAGAS = []; // um tipo por prato do cardápio, ex.: ['p','p','c','f']
const TIPOS = { p: 'Proteína', c: 'Acompanhamento', f: 'Feijão', s: 'Salada / legume' };
const VAGAS_PADRAO = { p: 3, c: 2, f: 1, s: 2 };
const MAX_VAGAS = 4;
function montarVagas(v) {
  const q = { ...VAGAS_PADRAO, ...v };
  const lista = Object.keys(TIPOS).flatMap(t => Array(Math.min(MAX_VAGAS, Math.max(0, Math.round(+q[t]) || 0))).fill(t));
  return lista.length ? lista : montarVagas(VAGAS_PADRAO);
}
const EQUIP = { forno: 'Forno', air: 'Airfryer', pe: 'Pressão elétrica', pp: 'Panela de pressão', boca: 'Fogão' };
const CAPACIDADE = { forno: 1, air: 1, pe: 1, pp: 1, boca: 4 };
const LIMITE = 180; // minutos

const porId = Object.fromEntries(RECEITAS.map(r => [r.id, r]));
const PADRAO = { atual: [], travados: [], historico: [], bloqueados: [], comprado: {}, feito: {}, timers: {}, inicio: null, marmitas: 20, melhorias: [], vagas: { ...VAGAS_PADRAO }, precos: {} };
let estado = { ...structuredClone(PADRAO), ...Dados.ler() };
let aba = 'cardapio';
const coerente = () => estado.atual.length === VAGAS.length && estado.atual.every((id, i) => porId[id]?.tipo === VAGAS[i]);
function ajustar() { // vale depois de carregar, sincronizar ou importar dados
  VAGAS = montarVagas(estado.vagas);
  if (coerente()) return;
  // receita que saiu do caderno: troca só ela e mantém o resto do cardápio
  const vale = estado.atual.map((id, i) => porId[id]?.tipo === VAGAS[i]);
  const fixos = estado.travados.filter(i => vale[i]);
  estado.travados = vale.flatMap((v, i) => v && i < VAGAS.length ? [i] : []);
  sugerir(true);
  estado.travados = fixos;
  Dados.gravar(estado);
}

const $ = s => document.querySelector(s);
const salvar = () => { Dados.salvar(estado); Sync.agendar(); };
const sorteia = l => l[Math.floor(Math.random() * l.length)];
const duracao = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;

// ---------- Agenda do sábado (uma pessoa cozinhando, aparelhos em paralelo) ----------
// Itens picados de uma vez, antes de usar: [verbo, minutos por unidade]
const CORTES = { Alho: ['Picar o alho', .5], Cebola: ['Cortar a cebola', 2], 'Cheiro-verde': ['Picar o cheiro-verde', 6], Tomate: ['Cortar o tomate', 1.5] };

// Ingredientes das vagas pedidas, somados por nome, já com a parte do bebê
function somar(receitas, usa) {
  return usa.map(nome => {
    let q = 0, un = '';
    receitas.forEach(([r, n]) => r.ing.forEach(i => { if (i[0] === nome) { q += i[1] * comBebe(n); un = i[2]; } }));
    return { nome, q, un };
  });
}

// Quantidade para o preparo: unidades e maços arredondam de meio em meio
function medida(q, un) {
  if (un !== 'un' && un !== 'maço') return quantidade(q, un);
  const n = Math.max(.5, Math.ceil(q * 2 - 0.1) / 2);
  const texto = `${Math.floor(n) || ''}${n % 1 ? '½' : ''}`;
  return `${texto} ${n > 1 ? (un === 'maço' ? 'maços' : un) : un}`;
}

// Uma tarefa de corte por item, dizendo quanto vai para cada receita
function cortes(pratos) {
  return Object.entries(CORTES).flatMap(([nome, [titulo, porUn]]) => {
    const usam = pratos.filter(([r]) => r.ing.some(i => i[0] === nome));
    if (!usam.length) return [];
    const [{ q, un }] = somar(usam, [nome]);
    const partes = usam.map(([r, n]) => {
      const [p] = somar([[r, n]], [nome]);
      return `${r.nome}: ${medida(p.q, p.un)}${r.corte?.[nome] ? ' ' + r.corte[nome] : ''}`;
    });
    return [{ chave: `picar:${nome}`, nome, min: Math.max(3, Math.ceil(q * porUn) + 1), texto: titulo, itens: [medida(q, un) + ' no total'], partes }];
  });
}

function agendar(ids) {
  const pratos = ids.map((id, i) => [porId[id], porcoes(i)]);
  const filas = [
    ...cortes(pratos).map(c => ({ corte: c, r: { nome: 'Picar e cortar', passos: [[c.texto, c.min, 1, null, []]] }, i: 0, livre: 0 })),
    ...pratos.map(([r, n]) => ({ r, n, i: 0, livre: 0 })),
  ];
  const picado = Object.fromEntries(filas.filter(f => f.corte).map(f => [f.corte.nome, Infinity])); // minuto em que fica pronto
  const resta = f => f.corte ? 1000 : f.r.passos.slice(f.i).reduce((s, p) => s + p[1], 0);
  const ocupado = {};
  const agenda = [];
  let cozinheiro = 0, t = 0;
  while (filas.some(f => f.i < f.r.passos.length)) {
    const prontos = filas.filter(f => {
      if (f.i >= f.r.passos.length || f.livre > t) return false;
      const [, , ativo, eq, usa] = f.r.passos[f.i];
      if (ativo && cozinheiro > t) return false;
      if (usa.some(nome => picado[nome] > t)) return false;
      return !eq || (ocupado[eq] || []).filter(fim => fim > t).length < CAPACIDADE[eq];
    // primeiro o que roda sozinho (é só ligar), depois o corte e a receita mais demorada
    }).sort((a, b) => a.r.passos[a.i][2] - b.r.passos[b.i][2] || resta(b) - resta(a));
    if (!prontos.length) { t++; continue; }
    const f = prontos[0];
    const [texto, min, ativo, eq, usa] = f.r.passos[f.i];
    agenda.push({ chave: f.corte ? f.corte.chave : `${f.r.id}:${f.i}`, ini: t, min, ativo, eq, texto, receita: f.r.nome,
      itens: f.corte ? f.corte.itens : somar([[f.r, f.n]], usa).map(x => `${x.nome}: ${medida(x.q, x.un)}`),
      partes: f.corte?.partes });
    f.i++;
    f.livre = t + min;
    if (f.corte) picado[f.corte.nome] = t + min;
    if (ativo) cozinheiro = t + min;
    if (eq) (ocupado[eq] ||= []).push(t + min);
  }
  const fim = Math.max(0, ...agenda.map(a => a.ini + a.min));
  agenda.push({
    chave: 'montar', ini: fim, min: 20, ativo: 1, receita: 'Montagem', itens: [`${estado.marmitas} marmitas`],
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
      + (prot.length - new Set(prot).size) * 40
      + (carbo.length - new Set(carbo).size) * 30
      + rs.filter(r => r.familia === 'cozida').length * 15
      + ids.filter(id => recentes.includes(id) && porId[id].tipo !== 'f').length * 20
      + Math.random() * 10;
    if (pontos < nota) { melhor = ids; nota = pontos; }
  }
  estado.atual = melhor;
  estado.comprado = {};
  estado.feito = {};
  estado.timers = {};
  estado.inicio = null;
  if (automatico === true) Dados.gravar(estado);
  else salvar();
}

// Muda quantos pratos de um tipo entram no cardápio; mantém as receitas que já estavam
function mudarVagas(tipo, delta) {
  const q = { ...VAGAS_PADRAO, ...estado.vagas };
  const novo = Math.min(MAX_VAGAS, Math.max(0, q[tipo] + delta));
  if (novo === q[tipo] || (Object.values(q).reduce((s, n) => s + n, 0) + novo - q[tipo]) < 1) return;
  const fixos = estado.travados.map(i => estado.atual[i]);
  const porTipo = {};
  estado.atual.forEach((id, i) => (porTipo[VAGAS[i]] ||= []).push(id));
  estado.vagas = { ...q, [tipo]: novo };
  VAGAS = montarVagas(estado.vagas);
  estado.atual = VAGAS.map(t => (porTipo[t] || []).shift() || null);
  estado.travados = estado.atual.flatMap((id, i) => id ? [i] : []);
  sugerir(); // completa só as vagas novas
  estado.travados = estado.atual.flatMap((id, i) => fixos.includes(id) ? [i] : []);
  salvar();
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
  'iscas-acebolada': '🥩', 'lombo-forno': '🍖', 'linguica-forno': '🌭', 'tilapia-forno': '🐟', 'almondega-air': '🧆', 'frango-legumes': '🍗', escondidinho: '🥧', 'bife-panela': '🥩',
  'arroz-branco': '🍚', 'arroz-cenoura': '🍚', 'arroz-brocolis': '🍚', 'arroz-grega': '🍚', macarrao: '🍝', 'macarrao-tomate': '🍝', 'batata-rustica': '🍟', 'pure-batata': '🥔', mandioca: '🍠', 'pure-mandioquinha': '🥔', 'pure-abobora': '🎃', polenta: '🌽', 'farofa-cenoura': '🥕',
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

// ---------- Preços (histórico por item; preço por kg, litro ou unidade) ----------
const MOEDA = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const baseUn = un => un === 'g' ? { f: 1000, r: 'kg' } : un === 'ml' ? { f: 1000, r: 'L' } : { f: 1, r: un };

const SEM_PRECO = ['dente', 'folha']; // temperos de centavos: não vale controlar
// Peso médio de uma unidade, em gramas, para comparar quem compra por kg o que a receita conta por unidade
const PESO_UN = { Cebola: 150, Tomate: 120, 'Limão': 80, 'Pimentão': 150, Cenoura: 100, Beterraba: 150, Abobrinha: 250, 'Maçã': 150, Pepino: 200 };
// Unidades aceitas na compra: quanto cada uma vale na unidade em que o preço é guardado
const UNIDADES = { kg: [1, 'kg'], g: [.001, 'kg'], L: [1, 'L'], ml: [.001, 'L'], un: [1, 'un'], 'dúzia': [12, 'un'], 'maço': [1, 'maço'], 'pé': [1, 'pé'] };
function unidadesDe(nome, un) {
  if (un === 'g') return ['kg', 'g'];
  if (un === 'ml') return ['L', 'ml'];
  if (un === 'un') return PESO_UN[nome] ? ['un', 'kg', 'dúzia'] : ['un', 'dúzia'];
  return [un];
}
// Preço na unidade da lista (kg, L, un...). e.u = unidade em que o preço foi guardado
function precoBase(e, k) {
  const [nome, un] = k.split('|');
  return e.u === 'kg' && un === 'un' ? e.p * PESO_UN[nome] / 1000 : e.p;
}

function infoPreco(k, v) {
  const hist = estado.precos[k] || [];
  if (!hist.length) return '';
  const ult = hist.at(-1);
  let tend = '';
  if (hist.length > 1) {
    const ant = hist.slice(0, -1);
    const pct = (precoBase(ult, k) / (ant.reduce((s, e) => s + precoBase(e, k), 0) / ant.length) - 1) * 100;
    if (Math.abs(pct) >= 2) tend = ` · <em class="${pct > 0 ? 'alta' : 'baixa'}">${pct > 0 ? '▲ +' : '▼ '}${Math.round(pct)}%</em>`;
  }
  return `<small>${MOEDA(ult.p)}/${ult.u || baseUn(v.un).r} · ${diaMes(ult.d)}${tend} · ≈ ${MOEDA(v.q / baseUn(v.un).f * precoBase(ult, k))}</small>`;
}

function estimativa(soma) {
  let total = 0, faltam = 0;
  soma = Object.fromEntries(Object.entries(soma).filter(([, v]) => !SEM_PRECO.includes(v.un)));
  for (const [k, v] of Object.entries(soma)) {
    const ult = (estado.precos[k] || []).at(-1);
    if (ult) total += v.q / baseUn(v.un).f * precoBase(ult, k); else faltam++;
  }
  const n = Object.keys(soma).length;
  if (faltam === n) return '<p class="resumo">Ao marcar um item como comprado, informe quanto pagou e por qual quantidade. Assim o app compara com a última vez e estima o gasto.</p>';
  return `<div class="cartao estimativa"><small>Estimativa da compra</small><b>${MOEDA(total)}</b>
    ${faltam ? `<small>Faltam preços de ${faltam} de ${n} itens: o valor real tende a ser maior.</small>` : '<small>Baseada no último preço de cada item.</small>'}</div>`;
}

function abrirPreco(k) {
  const [nome, un] = k.split('|');
  const ult = (estado.precos[k] || []).at(-1);
  const opcoes = unidadesDe(nome, un);
  const atual = ult?.un || opcoes[0];
  abrir(`<h2>${escapar(nome)}</h2>
    <label class="campo">Quanto pagou? (R$)<input id="i-preco" type="text" inputmode="decimal" placeholder="Ex.: 12,90"></label>
    <div class="por">
      <label class="campo">Por quanto?<input id="i-qtd" type="text" inputmode="decimal" value="${String(ult?.q || (atual === 'g' || atual === 'ml' ? 500 : 1)).replace('.', ',')}"></label>
      <label class="campo">Unidade<select id="i-un">${opcoes.map(o => `<option ${o === atual ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
    </div>
    <p class="resumo" id="unitario"></p>
    ${ult ? `<p class="resumo">Última vez: ${MOEDA(ult.p)}/${ult.u || baseUn(un).r} em ${diaMes(ult.d)}.</p>` : ''}
    ${un === 'un' && PESO_UN[nome] ? `<p class="resumo">Se comprar por kg, a estimativa considera ${PESO_UN[nome]} g por unidade.</p>` : ''}
    <button class="largo" data-acao="salvarPreco" data-k="${escapar(k)}">Salvar preço</button>
    <button class="largo contorno" data-acao="pular">Pular</button>`);
}

const numero = txt => parseFloat(txt.includes(',') ? txt.replace(/\./g, '').replace(',', '.') : txt);
// Lê os campos da janela de preço e devolve o preço unitário (ou null se faltar algo)
function lerPreco() {
  const total = numero($('#i-preco').value.trim()), q = numero($('#i-qtd').value.trim()), un = $('#i-un').value;
  if (!(total > 0 && q > 0)) return null;
  const [f, u] = UNIDADES[un];
  return { p: Math.round(total / (q * f) * 10000) / 10000, u, q, un };
}
document.addEventListener('input', e => {
  if (!['i-preco', 'i-qtd', 'i-un'].includes(e.target.id)) return;
  const r = lerPreco();
  $('#unitario').innerHTML = r ? `Sai a <b>${MOEDA(r.p)}/${r.u}</b>` : '';
});

// ---------- Timers dos passos ----------
const relogio = ms => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const fimTimer = t => t.ini + t.min * 60000;
const restante = ms => {
  const s = Math.max(0, Math.ceil((ms - Date.now()) / 1000));
  return s ? `faltam ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '⏰ Tempo esgotado!';
};
function timerHtml(a) {
  const t = estado.timers[a.chave];
  if (!t) return estado.feito[a.chave] ? '' : `<button class="timer" data-timer="${a.chave}" data-min="${a.min}">▶ Iniciar ${a.min} min</button>`;
  if (t.fim) return `<p class="tempo">Começou ${relogio(t.ini)} · terminou ${relogio(t.fim)}</p>`;
  return `<p class="tempo">Começou ${relogio(t.ini)} · termina ${relogio(fimTimer(t))}</p>
    <b class="contagem ${fimTimer(t) <= Date.now() ? 'acabou' : ''}" data-fim="${fimTimer(t)}">${restante(fimTimer(t))}</b>
    <button class="secundario" data-timer="${a.chave}">Cancelar timer</button>`;
}

let som, tela;
const avisados = new Set();
const rodando = () => Object.entries(estado.timers).filter(([, t]) => !t.fim);
function apitar() {
  navigator.vibrate?.([300, 150, 300]);
  if (!som) return;
  som.resume();
  [0, .35, .7, 1.05].forEach(d => {
    const o = som.createOscillator(), g = som.createGain();
    o.frequency.value = 880;
    g.gain.value = .4;
    o.connect(g).connect(som.destination);
    o.start(som.currentTime + d);
    o.stop(som.currentTime + d + .22);
  });
}
// mantém a tela do celular acesa enquanto houver timer, para o alarme tocar
async function manterAcesa() {
  const precisa = rodando().some(([, t]) => fimTimer(t) > Date.now());
  if (precisa && !tela && navigator.wakeLock && !document.hidden) {
    tela = await navigator.wakeLock.request('screen').catch(() => null);
    tela?.addEventListener('release', () => { tela = null; });
  } else if (!precisa && tela) tela.release().catch(() => {});
}
setInterval(() => {
  document.querySelectorAll('.contagem').forEach(el => {
    el.textContent = restante(+el.dataset.fim);
    el.classList.toggle('acabou', +el.dataset.fim <= Date.now());
  });
  for (const [chave, t] of rodando()) {
    const id = `${chave}@${t.ini}`, passou = Date.now() - fimTimer(t);
    if (passou < 0 || avisados.has(id)) continue;
    avisados.add(id);
    if (passou < 120000) apitar();
  }
  manterAcesa();
}, 1000);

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
      <h2>Pratos no cardápio</h2>
      <div class="cartao">${Object.entries(TIPOS).map(([t, nome]) => {
        const n = VAGAS.filter(v => v === t).length;
        return `<div class="linha contador"><span>${nome}</span>
          <button class="redondo" data-vaga="${t}:-1" aria-label="Menos ${nome}" ${n < 1 ? 'disabled' : ''}>−</button><b>${n}</b>
          <button class="redondo" data-vaga="${t}:1" aria-label="Mais ${nome}" ${n >= MAX_VAGAS ? 'disabled' : ''}>+</button></div>`;
      }).join('')}</div>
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
          <input type="checkbox" data-comprado="${escapar(k)}" ${estado.comprado[k] ? 'checked' : ''}>
          <div class="item"><span>${v.nome}</span>${infoPreco(k, v)}</div><b>${quantidade(v.q, v.un)}</b>
          ${SEM_PRECO.includes(v.un) ? '' : `<button class="preco" data-preco="${escapar(k)}" aria-label="Registrar preço">R$</button>`}</label>`).join('');
      return linhas && `<h2>${s}</h2><div class="cartao">${linhas}</div>`;
    }).join('');
    const chaves = Object.keys(soma);
    return `${barra(chaves.filter(k => estado.comprado[k]).length, chaves.length, 'Já no carrinho')}
      ${estimativa(soma)}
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
      ${agenda.map(a => `<div class="cartao passo ${a.ativo ? 'maos' : 'sozinho'} ${estado.feito[a.chave] ? 'feito' : ''}">
        <input type="checkbox" data-feito="${a.chave}" aria-label="Passo feito" ${estado.feito[a.chave] ? 'checked' : ''}>
        <div><small><b>${hora(a.ini)}</b> · ${a.min} min · ${a.ativo ? '✋ mão na massa' : '⏲️ roda sozinho'}${a.eq ? ' · ' + EQUIP[a.eq] : ''}</small>
        <strong>${a.receita}</strong><p>${a.texto}</p>
        ${a.itens.length ? `<p class="itens">${a.itens.join(' · ')}</p>` : ''}
        ${a.partes ? `<ul class="partes">${a.partes.map(p => `<li>${p}</li>`).join('')}</ul>` : ''}
        ${timerHtml(a)}</div></div>`).join('')}`;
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
    estado.timers = {};
    salvar();
  },
  melhorias: abrirMelhorias,
  pular: () => $('#folha').close(),
  salvarPreco(b) {
    const r = lerPreco();
    if (!r) { alert('Digite quanto pagou e por qual quantidade, por exemplo 12,90 por 2 kg.'); return; }
    const k = b.dataset.k, hoje = new Date().toLocaleDateString('sv');
    const lista = [...(estado.precos[k] || []).filter(e => e.d !== hoje), { d: hoje, ...r }];
    estado.precos = { ...estado.precos, [k]: lista.slice(-8) };
    salvar();
    $('#folha').close();
  },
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
  if (d.timer) {
    som ||= new (window.AudioContext || window.webkitAudioContext)(); // o iPhone só libera som num toque
    som.resume();
    if (estado.timers[d.timer]) delete estado.timers[d.timer];
    else estado.timers[d.timer] = { ini: Date.now(), min: +d.min };
    salvar();
    manterAcesa();
  }
  else if (d.aba) { aba = d.aba; scrollTo(0, 0); }
  else if (d.acao) acoes[d.acao](b);
  else if (d.vaga) mudarVagas(d.vaga.split(':')[0], +d.vaga.split(':')[1]);
  else if (d.preco) return abrirPreco(d.preco);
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
    estado.timers = {};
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
  if (el.dataset.comprado) {
    const k = el.dataset.comprado;
    estado.comprado[k] = el.checked;
    // ao marcar, pergunta o preço (uma vez por dia)
    if (el.checked && !SEM_PRECO.includes(k.split('|')[1]) && !(estado.precos[k] || []).some(e => e.d === new Date().toLocaleDateString('sv'))) { salvar(); render(); abrirPreco(k); return; }
  }
  else if (el.dataset.feito) {
    estado.feito[el.dataset.feito] = el.checked;
    const t = estado.timers[el.dataset.feito];
    if (t) { if (el.checked) t.fim = Date.now(); else delete t.fim; }
  }
  else if (el.id === 'inp-marmitas') estado.marmitas = Math.min(60, Math.max(4, Math.round(+el.value) || 20));
  else if (el.id === 'inp-importar' && el.files[0]) {
    try {
      estado = { ...structuredClone(PADRAO), ...await Dados.importar(el.files[0]) };
      ajustar();
      alert('Backup importado.');
    } catch { alert('Arquivo inválido.'); }
  } else return;
  salvar();
  render();
});

// o iPhone ignora o user-scalable=no: a pinça é bloqueada aqui
document.addEventListener('gesturestart', e => e.preventDefault());

ajustar();
render();
Sync.iniciar(() => {
  estado = { ...structuredClone(PADRAO), ...Dados.ler() };
  ajustar();
  if (!$('#folha').open) render();
});
