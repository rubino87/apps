// Treino: musculação, cardio e natação, com metas e motivação.
let estado = Dados.ler();
let aba = 'hoje';

const $ = id => document.getElementById(id);
const folha = $('folha');

// ---------- Utilidades ----------
function escapar(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const fmtNum = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');

function paraData(s) { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); }
function paraTexto(dt) {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
const hoje = () => paraTexto(new Date());
const fmtData = s => { const [, m, d] = s.split('-'); return `${d}/${m}`; };
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const fmtDia = s => `${DIAS[paraData(s).getDay()]}, ${fmtData(s)}`;
function inicioSemana(s) { // segunda-feira
  const dt = paraData(s);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
  return paraTexto(dt);
}
function somarDias(s, n) { const dt = paraData(s); dt.setDate(dt.getDate() + n); return paraTexto(dt); }

function salvar() { Dados.salvar(estado); Sync.agendar(); }

function avisar(msg) {
  const el = $('aviso');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(avisar.t);
  avisar.t = setTimeout(() => { el.hidden = true; }, 3800);
}

// ---------- Exercícios ----------
const todosEx = () => [...EXERCICIOS, ...estado.meusExercicios];
const exPorId = id => todosEx().find(e => e.id === id) || { id, nome: '(exercício removido)', grupo: '', como: [] };

// Fotos de início e fim do movimento (só os exercícios da biblioteca têm)
const temFoto = id => EXERCICIOS.some(e => e.id === id);
const miniatura = id => temFoto(id) ? `<img class="mini-foto" src="img/${id}-1.jpg" alt="" loading="lazy">` : '';
const animacao = id => temFoto(id) ? `<div class="anim" role="img" aria-label="Início e fim do movimento">
  <img src="img/${id}-0.jpg" alt=""><img src="img/${id}-1.jpg" alt=""></div>` : '';

function opcoesExercicios(selecionado) {
  const lista = todosEx();
  return GRUPOS.map(g => {
    const doGrupo = lista.filter(e => e.grupo === g).sort((a, b) => a.nome.localeCompare(b.nome));
    if (!doGrupo.length) return '';
    return `<optgroup label="${g}">${doGrupo.map(e =>
      `<option value="${e.id}" ${e.id === selecionado ? 'selected' : ''}>${escapar(e.nome)}</option>`).join('')}</optgroup>`;
  }).join('');
}

// ---------- Busca de exercício ----------
// "triceps" acha "Tríceps"; as palavras podem vir em qualquer ordem
const semAcento = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const combina = (texto, busca) => semAcento(busca).split(/\s+/).every(p => semAcento(texto).includes(p));

const textoBusca = e => `${e.outros || ''} ${APELIDOS[e.id] || ''}`;

// Troca a lista do <select> por um botão que abre a busca. O select continua guardando o valor.
function comBusca(select) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'escolher';
  const mostrar = () => { botao.textContent = select.selectedOptions[0].textContent; };
  botao.onclick = () => abrirSeletor(select, mostrar);
  select.hidden = true;
  select.after(botao);
  mostrar();
}
function abrirSeletor(select, aoEscolher) {
  const caixa = $('seletor'), busca = $('sel-busca'), lista = $('sel-lista');
  const opcoes = [...select.options].map(o => ({
    id: o.value, nome: o.textContent, grupo: o.parentElement.label,
    outros: tipoCardio(o.value) ? 'cardio' : textoBusca(exPorId(o.value)),
  }));
  const listar = () => {
    const q = busca.value.trim();
    let grupo = '';
    lista.innerHTML = opcoes.filter(o => !q || combina(`${o.nome} ${o.outros} ${o.grupo}`, q)).map(o => {
      const titulo = o.grupo === grupo ? '' : `<h2>${escapar(grupo = o.grupo)}</h2>`;
      return `${titulo}<button type="button" class="cartao item ${o.id === select.value ? 'atual' : ''}" data-id="${escapar(o.id)}">
        ${miniatura(o.id)}<strong>${escapar(o.nome)}</strong></button>`;
    }).join('') || '<p class="vazio">Nenhum exercício encontrado.<br>Dá para criar um na aba Exercícios.</p>';
  };
  lista.onclick = e => {
    const item = e.target.closest('[data-id]');
    if (!item) return;
    caixa.close();
    select.value = item.dataset.id;
    aoEscolher();
    select.dispatchEvent(new Event('change'));
  };
  $('sel-fechar').onclick = () => caixa.close();
  busca.value = '';
  busca.oninput = listar;
  listar();
  caixa.showModal();
  caixa.scrollTop = 0;
}

const sessoesOrdenadas =() => [...estado.sessoes].sort((a, b) => b.data.localeCompare(a.data));
const cargaMax = s => Math.max(0, ...s.series.map(x => num(x.carga)));

function recorde(exId, ignorarId) {
  return Math.max(0, ...estado.sessoes.filter(s => s.exId === exId && s.id !== ignorarId).map(cargaMax));
}
function ultimaVez(exId, ignorarId) {
  return sessoesOrdenadas().find(s => s.exId === exId && s.id !== ignorarId);
}
const notaDe = exId => estado.notas.find(n => n.id === 'nota-' + exId)?.texto || '';
// Apagar o texto guarda a nota vazia, para valer também nos outros aparelhos
function salvarNota(exId, texto) {
  texto = texto.trim();
  if (texto === notaDe(exId)) return;
  const n = estado.notas.find(x => x.id === 'nota-' + exId);
  if (n) n.texto = texto; else estado.notas.push({ id: 'nota-' + exId, texto });
  salvar();
  avisar('📝 Anotação salva.');
}
const campoNota = exId => `<label>📝 Anotação deste exercício<input id="f-nota" type="text" value="${escapar(notaDe(exId))}" placeholder="Ex.: banco no furo 3"></label>`;
const textoSeries = series => series.map(x => `${fmtNum(num(x.carga))} kg × ${x.reps}`).join(' · ');

// ---------- Contagens e metas ----------
function diasTreinados() {
  return new Set([...estado.sessoes.map(s => s.data), ...estado.natacao.map(n => n.data), ...estado.cardio.map(c => c.data)]);
}
function treinosPorSemana() {
  const mapa = {};
  diasTreinados().forEach(d => { const w = inicioSemana(d); mapa[w] = (mapa[w] || 0) + 1; });
  return mapa;
}
function sequenciaSemanas() {
  const mapa = treinosPorSemana(), meta = estado.metas.treinosSemana;
  let w = inicioSemana(hoje()), n = 0;
  if ((mapa[w] || 0) < meta) w = somarDias(w, -7); // semana atual ainda em andamento
  while ((mapa[w] || 0) >= meta) { n++; w = somarDias(w, -7); }
  return n;
}
function melhorSequencia() {
  const mapa = treinosPorSemana(), meta = estado.metas.treinosSemana;
  const semanas = Object.keys(mapa).sort();
  if (!semanas.length) return 0;
  let w = semanas[0], fim = inicioSemana(hoje()), atual = 0, melhor = 0;
  while (w <= fim) {
    if ((mapa[w] || 0) >= meta) { atual++; melhor = Math.max(melhor, atual); } else atual = 0;
    w = somarDias(w, 7);
  }
  return melhor;
}
const metrosNoMes = ym => estado.natacao.filter(n => n.data.startsWith(ym)).reduce((t, n) => t + num(n.metros), 0);
const totalMetros = () => estado.natacao.reduce((t, n) => t + num(n.metros), 0);
function contarRecordes() {
  const max = {}; let n = 0;
  [...estado.sessoes].sort((a, b) => a.data.localeCompare(b.data)).forEach(s => {
    const c = cargaMax(s);
    if (s.exId in max && c > max[s.exId]) n++;
    max[s.exId] = Math.max(max[s.exId] ?? 0, c);
  });
  return n;
}

function anel(p, r, w) {
  const d = (r + w) * 2, c = 2 * Math.PI * r, f = Math.min(1, Math.max(0, p));
  return `<svg width="${d}" height="${d}" viewBox="0 0 ${d} ${d}" aria-hidden="true">
    <circle cx="${d / 2}" cy="${d / 2}" r="${r}" fill="none" stroke="var(--cor)" stroke-opacity=".16" stroke-width="${w}"/>
    <circle cx="${d / 2}" cy="${d / 2}" r="${r}" fill="none" stroke="var(--cor)" stroke-width="${w}" stroke-linecap="round"
      stroke-dasharray="${c * f} ${c}" transform="rotate(-90 ${d / 2} ${d / 2})"/></svg>`;
}
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const fmtEyebrow = s => { const dt = paraData(s); return `${DIAS_LONGOS[dt.getDay()]} · ${dt.getDate()} ${MESES[dt.getMonth()]}`; };
function volumeSemana(ini) {
  const fim = somarDias(ini, 6);
  return estado.sessoes.filter(s => s.data >= ini && s.data <= fim)
    .reduce((t, s) => t + s.series.reduce((u, x) => u + num(x.carga) * num(x.reps), 0), 0);
}
const fmtVolume = kg => kg >= 1000 ? `${fmtNum(kg / 1000)}<span> t</span>` : `${fmtNum(kg)}<span> kg</span>`;
function resumoSemana() {
  const ini = inicioSemana(diaSel || hoje()), fim = somarDias(ini, 6), ant = somarDias(ini, -7);
  const noPeriodo = (d, i, f) => d >= i && d <= f;
  const sess = estado.sessoes.filter(s => noPeriodo(s.data, ini, fim));
  const card = estado.cardio.filter(c => noPeriodo(c.data, ini, fim));
  const nat = estado.natacao.filter(n => noPeriodo(n.data, ini, fim));
  if (!sess.length && !card.length && !nat.length) return '';
  const dias = [...diasTreinados()].filter(d => noPeriodo(d, ini, fim)).length;
  const meta = estado.metas.treinosSemana;
  const vol = volumeSemana(ini), volAnt = volumeSemana(ant);
  const series = sess.reduce((t, s) => t + s.series.length, 0);
  const minCardio = card.reduce((t, c) => t + num(c.minutos), 0);
  const metros = nat.reduce((t, n) => t + num(n.metros), 0);
  let recordes = 0;
  sess.forEach(s => {
    const antes = estado.sessoes.filter(x => x.exId === s.exId && x.data < s.data);
    if (antes.length && cargaMax(s) > Math.max(...antes.map(cargaMax))) recordes++;
  });
  const grupos = {};
  sess.forEach(s => { const g = exPorId(s.exId).grupo; if (g) grupos[g] = (grupos[g] || 0) + 1; });
  const listaGrupos = Object.entries(grupos).sort((a, b) => b[1] - a[1]).map(([g, n]) => `${g} (${n})`).join(' · ');
  let comp = '';
  if (volAnt > 0 && vol > 0) {
    const p = Math.round((vol / volAnt - 1) * 100);
    comp = p === 0 ? 'Mesmo volume da semana anterior.' : `${p > 0 ? '▲' : '▼'} ${Math.abs(p)}% de volume vs. semana anterior.`;
  }
  const itens = [
    [`${dias}<span>/${meta}</span>`, 'dias de treino'],
    [series, 'séries'],
    [fmtVolume(vol), 'volume'],
    minCardio ? [`${fmtNum(minCardio)}<span> min</span>`, 'cardio'] : null,
    metros ? [`${fmtNum(metros)}<span> m</span>`, 'natação'] : null,
    recordes ? [recordes, recordes === 1 ? 'recorde 🏆' : 'recordes 🏆'] : null,
  ].filter(Boolean);
  return `<div class="cartao resumo"><h3>Resumo da semana</h3>
    <div class="resumo-grade">${itens.map(([v, r]) => `<p><b>${v}</b><small>${r}</small></p>`).join('')}</div>
    ${listaGrupos ? `<small>💪 ${escapar(listaGrupos)}</small>` : ''}
    ${comp ? `<small class="comp">${comp}</small>` : ''}</div>`;
}
let mesSel = null; // primeiro dia do mês aberto na folha do calendário mensal
function telaMes() {
  const hj = hoje(), base = mesSel || hj.slice(0, 8) + '01';
  const treinados = diasTreinados(), porSemana = treinosPorSemana(), meta = estado.metas.treinosSemana;
  const dt = paraData(base), ym = base.slice(0, 7);
  const ultimo = paraTexto(new Date(dt.getFullYear(), dt.getMonth() + 1, 0));
  const diasMes = [...treinados].filter(d => d.startsWith(ym)).length;
  const semanasOk = new Set();
  let linhas = '', ini = inicioSemana(base);
  while (ini <= ultimo) {
    const n = porSemana[ini] || 0, ok = n >= meta;
    if (ok) semanasOk.add(ini);
    let cel = '';
    for (let i = 0; i < 7; i++) {
      const d = somarDias(ini, i);
      cel += d.startsWith(ym)
        ? `<button data-acao="sel-dia-mes" data-dia="${d}" class="${treinados.has(d) ? 'feito' : ''} ${d === hj ? 'hoje' : ''}">${paraData(d).getDate()}</button>`
        : '<span></span>';
    }
    linhas += `<div class="mes-linha">${cel}<em class="${ok ? 'ok' : ''}">${n}/${meta}</em></div>`;
    ini = somarDias(ini, 7);
  }
  abrirFolha(`
    <div class="semana-nav"><button data-acao="mes-ant" aria-label="Mês anterior">‹</button>
      <span>${MESES[dt.getMonth()]} ${dt.getFullYear()}</span>
      <button data-acao="mes-prox" aria-label="Próximo mês">›</button></div>
    <div class="cartao mes">
      <div class="mes-linha cab">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(l => `<small>${l}</small>`).join('')}<em>sem.</em></div>
      ${linhas}</div>
    <small>${diasMes} ${diasMes === 1 ? 'dia treinado' : 'dias treinados'} no mês · ${semanasOk.size} ${semanasOk.size === 1 ? 'semana' : 'semanas'} com a meta batida. Toque num dia para ver os registros.</small>
    <div class="acoes"><button class="contorno" data-acao="fechar">Fechar</button></div>`);
}
let diaSel = null; // dia aberto no calendário (null = hoje)
function calendarioSemana() {
  const sel = diaSel || hoje(), ini = inicioSemana(sel), treinados = diasTreinados();
  const letras = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  const fim = somarDias(ini, 6), a = paraData(ini), z = paraData(fim);
  const titulo = a.getMonth() === z.getMonth() ? `${a.getDate()} – ${z.getDate()} ${MESES[z.getMonth()]}` : `${a.getDate()} ${MESES[a.getMonth()]} – ${z.getDate()} ${MESES[z.getMonth()]}`;
  const naAtual = ini === inicioSemana(hoje());
  return `<div class="semana-nav"><button data-acao="sem-ant" aria-label="Semana anterior">‹</button>
    <span>${titulo}</span>
    ${naAtual && !diaSel ? '' : `<button class="hoje-btn" data-acao="sem-hoje">Hoje</button>`}
    <button class="hoje-btn" data-acao="mes">Mês</button>
    <button data-acao="sem-prox" aria-label="Próxima semana">›</button></div>
  <div class="cartao semana">${letras.map((l, i) => {
    const d = somarDias(ini, i);
    return `<button data-acao="sel-dia" data-dia="${d}" class="${treinados.has(d) ? 'feito' : ''} ${d === hoje() ? 'hoje' : ''} ${d === sel ? 'sel' : ''}"><small>${l}</small><b>${paraData(d).getDate()}</b><i></i></button>`;
  }).join('')}</div>`;
}

function barra(valor, meta) {
  const p = meta > 0 ? Math.min(100, Math.round((valor / meta) * 100)) : 0;
  return `<div class="barra"><div style="width:${p}%"></div></div>`;
}

// ---------- Motivação ----------
const FRASES = [
  'Disciplina é fazer mesmo quando não está com vontade.',
  'Um treino ruim ainda é melhor que treino nenhum.',
  'Você não precisa ser extremo, só consistente.',
  'O corpo alcança o que a mente acredita.',
  'Cada repetição conta. Cada dia conta.',
  'Progresso, não perfeição.',
  'Daqui a 3 meses você vai agradecer por ter começado hoje.',
  'A dor de hoje é a força de amanhã.',
  'Não pare quando cansar. Pare quando terminar.',
  'Pequenos avanços todo dia viram grandes resultados.',
  'Motivação te faz começar. Hábito te faz continuar.',
  'Seu único adversário é quem você foi ontem.',
  'Mais 1 kg ou mais 1 repetição: isso é evoluir.',
  'Água, sono e constância. O resto vem.',
  'O difícil é sair de casa. Lá dentro você resolve.',
  'Quem treina com metas não treina no escuro.',
  'Respeite o descanso, mas não negocie com a preguiça.',
  'Cada braçada te deixa mais leve.',
  'Hoje é um bom dia para bater um recorde.',
  'Você já venceu a parte mais difícil: decidir ir.',
];
const ELOGIOS = ['Boa! 💪', 'Mandou bem! 🔥', 'Registrado. Segue firme! 👊', 'Mais um pra conta! ✅', 'Isso aí! 🚀'];
function fraseDoDia() {
  const d = paraData(hoje());
  const diaDoAno = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  return FRASES[diaDoAno % FRASES.length];
}
const sortear = lista => lista[Math.floor(Math.random() * lista.length)];

// ---------- Fichas A/B/C ----------
const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'];
// A e B aparecem sempre; as outras só depois de montadas (pelo botão +)
const fichaPorId = id => estado.fichas.find(f => f.id === id) || { id, nome: '', itens: [] };
// Na ficha, cardio entra como exId 'cardio-<tipo>' com minutos no lugar de séries × reps
const CARDIOS = { esteira: ['🏃', 'Esteira'], bicicleta: ['🚴', 'Bicicleta (bike vertical)'], eliptico: ['🚶', 'Elíptico (Transport)'], escada: ['🪜', 'Escada'], outro: ['❤️', 'Outro cardio'] };
const tipoCardio = exId => String(exId).startsWith('cardio-') ? exId.slice(7) : null;
const infoCardio = tipo => CARDIOS[tipo] || CARDIOS.outro;
const opcoesCardio = selecionado => `<optgroup label="Cardio">${Object.entries(CARDIOS).map(([t, [, nome]]) =>
  `<option value="cardio-${t}" ${'cardio-' + t === selecionado ? 'selected' : ''}>${nome}</option>`).join('')}</optgroup>`;
const feitoHoje = exId => {
  const tipo = tipoCardio(exId);
  return tipo ? estado.cardio.some(c => c.data === hoje() && c.tipo === tipo)
    : estado.sessoes.some(s => s.data === hoje() && s.exId === exId);
};

// A de hoje, se já começou; senão, a seguinte à última treinada
function fichaDaVez() {
  const montadas = LETRAS.filter(l => fichaPorId(l).itens.length);
  const ultima = [...estado.sessoes, ...estado.cardio].filter(s => s.ficha)
    .sort((a, b) => b.data.localeCompare(a.data) || (b.mod || 0) - (a.mod || 0))[0];
  if (!ultima) return montadas[0];
  if (ultima.data === hoje()) return ultima.ficha;
  const i = LETRAS.indexOf(ultima.ficha);
  return LETRAS.map((_, n) => LETRAS[(i + n + 1) % LETRAS.length]).find(l => montadas.includes(l));
}

function blocoFichas() {
  const vez = fichaDaVez();
  const f = vez && fichaPorId(vez);
  const feitos = f ? f.itens.filter(x => feitoHoje(x.exId)).length : 0;
  const card = f && f.itens.length ? `<div class="vez-card">
      <small>Ficha da vez</small>
      <h3><span>${vez}</span> ${escapar(f.nome || 'Treino ' + vez)}</h3>
      <small style="text-transform:none;letter-spacing:0;font-size:13px">${f.itens.length} exercícios${feitos ? ` · ${feitos} feitos hoje` : ''}</small>
      <button class="comecar" data-acao="ver-ficha" data-id="${vez}">${feitos === f.itens.length ? 'Treino concluído ✅' : feitos ? '▶ Continuar treino' : '▶ Começar treino'}</button></div>` : '';
  const visiveis = LETRAS.filter(l => l === 'A' || l === 'B' || fichaPorId(l).itens.length);
  const nova = LETRAS.find(l => !visiveis.includes(l));
  return `${card}<div class="fichas">${visiveis.map(l => {
    const f = fichaPorId(l);
    return `<button class="${l === vez ? 'vez' : ''}" data-acao="ver-ficha" data-id="${l}">
      <strong>${l}</strong><small>${f.itens.length ? escapar(f.nome || f.itens.length + ' exerc.') : 'Montar'}</small></button>`;
  }).join('')}${nova ? `<button class="nova-ficha" data-acao="editar-ficha" data-id="${nova}" aria-label="Nova ficha">+</button>` : ''}</div>`;
}

function abrirFicha(id) {
  const f = fichaPorId(id);
  if (!f.itens.length) { editarFicha(id); return; }
  const feitos = f.itens.filter(x => feitoHoje(x.exId)).length;
  abrirFolha(`
    <h2>Ficha ${id}${f.nome ? ' · ' + escapar(f.nome) : ''}</h2>
    <small>${feitos === f.itens.length ? 'Ficha completa hoje! 🎉' : `${feitos} de ${f.itens.length} feitos hoje. Toque para registrar.`}</small>
    ${barra(feitos, f.itens.length)}
    ${f.itens.map((x, i) => {
      const tipo = tipoCardio(x.exId);
      if (tipo) return `<button class="cartao item" data-acao="registrar-da-ficha" data-id="${id}" data-i="${i}">
        <strong>${feitoHoje(x.exId) ? '✅ ' : ''}${infoCardio(tipo).join(' ')}</strong>
        <small>${x.minutos ? x.minutos + ' min' : 'Cardio'}</small></button>`;
      const u = ultimaVez(x.exId);
      return `<button class="cartao item" data-acao="registrar-da-ficha" data-id="${id}" data-i="${i}">
        ${miniatura(x.exId)}<strong>${feitoHoje(x.exId) ? '✅ ' : ''}${escapar(exPorId(x.exId).nome)}</strong>
        <small>${x.series} × ${x.reps || '—'}${u ? ` · última carga: ${fmtNum(cargaMax(u))} kg` : ''}</small>
        ${notaDe(x.exId) ? `<small>📝 ${escapar(notaDe(x.exId))}</small>` : ''}</button>`;
    }).join('')}
    <div class="timer" id="timer-folha"></div>
    <div class="acoes">
      <button class="contorno" data-acao="editar-ficha" data-id="${id}">Editar ficha</button>
      <button class="contorno" data-acao="fechar">Fechar</button>
    </div>`);
  Timer.desenhar();
}

let edicaoFicha = null;
function editarFicha(id) {
  edicaoFicha = structuredClone(fichaPorId(id));
  abrirFolha(`
    <h2>Montar ficha ${id}</h2>
    <label>Nome (opcional)<input id="fi-nome" type="text" value="${escapar(edicaoFicha.nome)}" placeholder="Ex.: Peito e tríceps"></label>
    <div id="fi-itens"></div>
    <button class="contorno largo" data-acao="ficha-adicionar">+ Exercício</button>
    <div class="acoes">
      <button data-acao="salvar-ficha">Salvar</button>
      <button class="contorno" data-acao="fechar">Cancelar</button>
    </div>`);
  desenharItens();
}
function desenharItens() {
  $('fi-itens').innerHTML = edicaoFicha.itens.map((x, i) => `<div class="cartao ficha-item" data-i="${i}">
    <select class="fi-ex" aria-label="Exercício">${opcoesExercicios(x.exId)}${opcoesCardio(x.exId)}</select>
    <div class="ficha-linha ${tipoCardio(x.exId) ? 'de-cardio' : ''}">
      <input class="fi-series" type="text" inputmode="numeric" value="${escapar(x.series ?? 3)}" aria-label="Séries">
      <span class="fi-vezes">×</span>
      <input class="fi-reps" type="text" inputmode="numeric" value="${escapar(x.reps ?? 12)}" aria-label="Repetições">
      <input class="fi-min" type="text" inputmode="numeric" value="${escapar(x.minutos ?? '')}" placeholder="minutos" aria-label="Minutos">
      <button class="mini" data-acao="ficha-subir" aria-label="Subir">↑</button>
      <button class="mini" data-acao="ficha-remover" aria-label="Remover">✕</button>
    </div></div>`).join('') || '<p class="vazio">Adicione os exercícios desta ficha.</p>';
  document.querySelectorAll('.fi-ex').forEach(sel => {
    sel.onchange = () => sel.parentElement.querySelector('.ficha-linha').classList.toggle('de-cardio', !!tipoCardio(sel.value));
    comBusca(sel);
  });
}
function lerItens() {
  return [...document.querySelectorAll('.ficha-item')].map(l => ({
    exId: l.querySelector('.fi-ex').value,
    series: l.querySelector('.fi-series').value.trim(), reps: l.querySelector('.fi-reps').value.trim(),
    minutos: l.querySelector('.fi-min').value.trim(),
  }));
}
function mexerItens(fn) {
  edicaoFicha.itens = lerItens();
  fn(edicaoFicha.itens);
  desenharItens();
}
function salvarFicha() {
  const itens = lerItens().map(x => tipoCardio(x.exId) ? { exId: x.exId, minutos: num(x.minutos) || '' } : {
    exId: x.exId, series: Math.min(10, Math.max(1, Math.round(num(x.series)) || 3)), reps: Math.round(num(x.reps)) || '',
  });
  const reg = { id: edicaoFicha.id, nome: $('fi-nome').value.trim(), itens };
  const i = estado.fichas.findIndex(f => f.id === reg.id);
  if (i >= 0) estado.fichas[i] = reg; else estado.fichas.push(reg);
  salvar();
  avisar(`Ficha ${reg.id} salva.`);
  if (itens.length) { render(); abrirFicha(reg.id); } else fecharFolha();
}

// Séries já preenchidas: repetições da ficha e carga da última vez
function registrarDaFicha(id, i) {
  const x = fichaPorId(id).itens[i];
  const tipo = tipoCardio(x.exId);
  if (tipo) { abrirCardio(null, { tipo, minutos: x.minutos, ficha: id }); return; }
  const u = ultimaVez(x.exId);
  const series = Array.from({ length: x.series }, (_, n) => ({
    carga: u ? (u.series[n] || u.series[u.series.length - 1]).carga : '', reps: x.reps,
  }));
  abrirRegistro(null, x.exId, { ficha: id, series });
}
function voltarOuFechar() {
  if (edicao?.voltar) { const id = edicao.voltar; edicao = null; render(); abrirFicha(id); }
  else fecharFolha();
}

// ---------- Telas ----------
const TITULOS = { hoje: 'Hoje', exercicios: 'Exercícios', natacao: 'Natação', metas: 'Metas' };

function render() {
  $('titulo').textContent = TITULOS[aba];
  $('eyebrow').textContent = aba === 'hoje' ? fmtEyebrow(hoje()) : '';
  $('eyebrow').hidden = aba !== 'hoje';
  document.querySelectorAll('#abas button').forEach(b => b.classList.toggle('ativa', b.dataset.aba === aba));
  ({ hoje: telaHoje, exercicios: telaExercicios, natacao: telaNatacao, metas: telaMetas })[aba]();
}

function cartaoSessao(s) {
  const ex = exPorId(s.exId);
  const c = cargaMax(s);
  const trofeu = c > 0 && c >= recorde(s.exId) ? ' <span title="Recorde">🏆</span>' : '';
  return `<button class="cartao item" data-acao="editar-sessao" data-id="${s.id}">
    <strong>${escapar(ex.nome)}${trofeu}</strong>
    <small>${textoSeries(s.series)}</small></button>`;
}
function cartaoNatacao(n) {
  const ritmo = num(n.metros) > 0 && num(n.minutos) > 0 ? ` · ${fmtNum(num(n.minutos) / (num(n.metros) / 100))} min/100 m` : '';
  return `<button class="cartao item" data-acao="editar-natacao" data-id="${n.id}">
    <strong>🏊 ${fmtNum(num(n.metros))} m${n.estilo ? ' · ' + escapar(n.estilo) : ''}</strong>
    <small>${n.minutos ? fmtNum(num(n.minutos)) + ' min' : ''}${ritmo}${n.obs ? ' · ' + escapar(n.obs) : ''}</small></button>`;
}

function cartaoCardio(c) {
  const [icone, nome] = infoCardio(c.tipo);
  return `<button class="cartao item" data-acao="editar-cardio" data-id="${c.id}">
    <strong>${icone} ${nome} · ${fmtNum(num(c.minutos))} min</strong>
    <small>${[c.km ? fmtNum(num(c.km)) + ' km' : '', c.obs ? escapar(c.obs) : ''].filter(Boolean).join(' · ')}</small></button>`;
}

function telaHoje() {
  const d = hoje(), sel = diaSel || d;
  const semana = treinosPorSemana()[inicioSemana(d)] || 0;
  const meta = estado.metas.treinosSemana;
  const faltam = Math.max(0, meta - semana);
  const seq = sequenciaSemanas();
  const msgSemana = faltam === 0 ? 'Meta da semana batida! 🎉' :
    faltam === 1 ? 'Falta só 1 treino para bater a meta da semana!' : `Faltam ${faltam} treinos para bater a meta da semana.`;

  const sessHoje = estado.sessoes.filter(s => s.data === sel);
  const natHoje = estado.natacao.filter(n => n.data === sel);
  const cardioHoje = estado.cardio.filter(c => c.data === sel);
  const anteriores = [...diasTreinados()].filter(x => x < d).sort().reverse().slice(0, 5);

  const vol = volumeSemana(inicioSemana(d));
  $('conteudo').innerHTML = `
    ${calendarioSemana()}
    <div class="painel">
      <div class="anel">${anel(meta ? semana / meta : 0, 58, 12)}<p><b>${semana}<span>/${meta}</span></b><small>TREINOS</small></p></div>
      <div class="numeros">
        <p><b>${seq}</b><small>${seq === 1 ? 'semana seguida' : 'semanas seguidas'}</small></p>
        <p><b>${fmtVolume(vol)}</b><small>volume na semana</small></p>
      </div>
    </div>
    <small class="msg-semana">${msgSemana}</small>
    ${resumoSemana()}
    <div class="acoes">
      <button data-acao="novo-exercicio">+ Exercício</button>
      <button data-acao="novo-cardio" class="contorno">+ Cardio</button>
      <button data-acao="nova-natacao" class="contorno">+ Natação</button>
    </div>
    ${blocoFichas()}
    <h2 class="dia">${sel === d ? fmtDia(d) : fmtDia(sel) + ' · histórico'}</h2>
    ${sessHoje.length || cardioHoje.length || natHoje.length
      ? sessHoje.map(cartaoSessao).join('') + cardioHoje.map(cartaoCardio).join('') + natHoje.map(cartaoNatacao).join('')
      : `<p class="vazio">${sel === d ? 'Nenhum registro hoje. Bora? 💪' : sel > d ? 'Dia ainda não chegou.' : 'Nenhum registro neste dia.'}</p>`}
    <div class="cartao frase">${fraseDoDia()}</div>
    ${anteriores.length ? `<h2 class="dia">Treinos anteriores</h2>${anteriores.map(dia => {
      const nomes = estado.sessoes.filter(s => s.data === dia).map(s => exPorId(s.exId).nome);
      estado.cardio.filter(c => c.data === dia).forEach(c => nomes.push(`${infoCardio(c.tipo)[1]} ${fmtNum(num(c.minutos))} min`));
      const m = estado.natacao.filter(n => n.data === dia).reduce((t, n) => t + num(n.metros), 0);
      if (m) nomes.push(`Natação ${fmtNum(m)} m`);
      return `<button class="cartao item" data-acao="ver-dia" data-dia="${dia}"><strong>${fmtDia(dia)}</strong><small>${escapar(nomes.join(', '))}</small></button>`;
    }).join('')}` : ''}`;
}

function telaDia(dia) {
  abrirFolha(`
    <h2>${fmtDia(dia)}</h2>
    ${estado.sessoes.filter(s => s.data === dia).map(cartaoSessao).join('')}
    ${estado.cardio.filter(c => c.data === dia).map(cartaoCardio).join('')}
    ${estado.natacao.filter(n => n.data === dia).map(cartaoNatacao).join('')}
    <div class="acoes"><button class="contorno" data-acao="fechar">Fechar</button></div>`);
}

function telaExercicios() {
  $('conteudo').innerHTML = `
    <input id="busca" type="search" placeholder="Buscar exercício (nome ou apelido)" autocomplete="off">
    <div id="lista-ex"></div>
    <div class="acoes"><button class="contorno" data-acao="criar-exercicio">+ Criar exercício</button></div>`;
  const listar = () => {
    const q = $('busca').value.trim();
    const lista = todosEx().filter(e => !q || combina(e.nome + ' ' + textoBusca(e), q));
    $('lista-ex').innerHTML = GRUPOS.map(g => {
      const doGrupo = lista.filter(e => e.grupo === g).sort((a, b) => a.nome.localeCompare(b.nome));
      if (!doGrupo.length) return '';
      return `<h2>${g}</h2>` + doGrupo.map(e => {
        const r = recorde(e.id);
        return `<button class="cartao item" data-acao="ver-exercicio" data-id="${e.id}">
          ${miniatura(e.id)}<strong>${escapar(e.nome)}${r ? ` <span class="chip">🏆 ${fmtNum(r)} kg</span>` : ''}</strong>
          ${e.outros ? `<small>${escapar(e.outros)}</small>` : ''}</button>`;
      }).join('');
    }).join('') || '<p class="vazio">Nenhum exercício encontrado.</p>';
  };
  $('busca').oninput = listar;
  listar();
}

function telaNatacao() {
  const ym = hoje().slice(0, 7);
  const doMes = estado.natacao.filter(n => n.data.startsWith(ym));
  const metros = metrosNoMes(ym), meta = estado.metas.metrosMes;
  const minutos = doMes.reduce((t, n) => t + num(n.minutos), 0);
  const lista = [...estado.natacao].sort((a, b) => b.data.localeCompare(a.data));
  const msg = metros >= meta ? 'Meta do mês batida! 🌊🎉' : `Faltam ${fmtNum(meta - metros)} m para a meta do mês.`;
  $('conteudo').innerHTML = `
    <div class="cartao">
      <div class="linha"><strong>Mês: ${fmtNum(metros)} / ${fmtNum(meta)} m</strong><span class="chip">${doMes.length} ${doMes.length === 1 ? 'treino' : 'treinos'} ·${fmtNum(minutos)} min</span></div>
      ${barra(metros, meta)}
      <small>${msg}</small>
    </div>
    <div class="acoes"><button data-acao="nova-natacao">+ Registrar natação</button></div>
    ${lista.length ? lista.map(n => `<div class="rotulo">${fmtDia(n.data)}</div>${cartaoNatacao(n)}`).join('')
      : '<p class="vazio">Nenhum treino de natação ainda. 🏊</p>'}`;
}

function telaMetas() {
  const m = estado.metas;
  const cargas = Object.entries(m.cargas);
  const dias = diasTreinados().size, km = totalMetros() / 1000, recs = contarRecordes(), melhor = melhorSequencia();
  const conquistas = [
    ['🥇', 'Primeiro treino', dias >= 1], ['💪', '10 treinos', dias >= 10], ['🏅', '50 treinos', dias >= 50],
    ['👑', '100 treinos', dias >= 100], ['✅', 'Semana completa', melhor >= 1], ['🔥', '4 semanas seguidas', melhor >= 4],
    ['🏆', 'Primeiro recorde', recs >= 1], ['🚀', '10 recordes', recs >= 10], ['🌊', '1 km nadado', km >= 1],
    ['🐬', '10 km nadados', km >= 10], ['🦈', '42 km nadados', km >= 42],
  ];
  $('conteudo').innerHTML = `
    <div class="cartao">
      <label>Treinos por semana (academia, cardio e natação)
        <input id="m-semana" type="number" inputmode="numeric" min="1" max="14" value="${m.treinosSemana}"></label>
      <label>Natação: metros por mês
        <input id="m-metros" type="number" inputmode="numeric" min="0" step="100" value="${m.metrosMes}"></label>
    </div>
    <h2>Metas de carga</h2>
    ${cargas.length ? cargas.map(([exId, alvo]) => {
      const r = recorde(exId);
      return `<div class="cartao">
        <div class="linha"><strong>${escapar(exPorId(exId).nome)}</strong><button class="mini" data-acao="remover-meta" data-id="${exId}" aria-label="Remover">✕</button></div>
        ${barra(r, alvo)}<small>${r >= alvo ? '🎯 Meta batida! Hora de subir a meta.' : `${fmtNum(r)} de ${fmtNum(alvo)} kg`}</small></div>`;
    }).join('') : '<p class="vazio">Defina uma carga-alvo para um exercício.</p>'}
    <div class="cartao">
      <select id="m-ex">${opcoesExercicios()}</select>
      <div class="linha gap"><input id="m-kg" type="text" inputmode="decimal" placeholder="Meta em kg">
      <button data-acao="adicionar-meta">Adicionar</button></div>
    </div>
    <h2>Conquistas</h2>
    <div class="conquistas">${conquistas.map(([i, t, ok]) =>
      `<div class="medalha ${ok ? '' : 'bloqueada'}"><span>${i}</span>${t}</div>`).join('')}</div>
    <h2>Sincronização</h2>
    <div class="cartao" id="sync"></div>
    <h2>Backup</h2>
    <div class="cartao">
      <small>Mesmo com a sincronização, vale exportar um backup de vez em quando.</small>
      <div class="acoes">
        <button class="contorno" data-acao="exportar">Exportar</button>
        <label class="botao contorno">Importar<input id="inp-importar" type="file" accept="application/json" hidden></label>
      </div>
    </div>`;
  Sync.desenhar();
  comBusca($('m-ex'));
  $('m-semana').onchange = e => { estado.metas.treinosSemana = Math.max(1, Math.round(num(e.target.value))); salvar(); avisar('Meta semanal atualizada.'); };
  $('m-metros').onchange = e => { estado.metas.metrosMes = Math.max(0, num(e.target.value)); salvar(); avisar('Meta de natação atualizada.'); };
  $('inp-importar').onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    try { estado = await Dados.importar(f); Sync.agendar(); render(); avisar('Backup importado.'); }
    catch { alert('Arquivo inválido.'); }
    e.target.value = '';
  };
}

// ---------- Folha (janela por cima) ----------
function abrirFolha(html) {
  $('folha-conteudo').innerHTML = html;
  if (!folha.open) folha.showModal();
  folha.scrollTop = 0;
}
function fecharFolha() { edicao = null; folha.close(); render(); }

// Registrar / editar exercício
function linhaSerie(i, x = {}) {
  return `<div class="serie"><span>${i + 1}ª</span>
    <input class="s-carga" type="text" inputmode="decimal" placeholder="kg" value="${escapar(x.carga ?? '')}">
    <span>×</span>
    <input class="s-reps" type="text" inputmode="numeric" placeholder="reps" value="${escapar(x.reps ?? '')}">
    <button class="mini" data-acao="remover-serie" aria-label="Remover série">✕</button></div>`;
}
function lerSeries() {
  return [...document.querySelectorAll('#f-series .serie')].map(l => ({
    carga: l.querySelector('.s-carga').value.trim(), reps: l.querySelector('.s-reps').value.trim(),
  }));
}
function desenharSeries(series) {
  $('f-series').innerHTML = series.map((x, i) => linhaSerie(i, x)).join('');
}

function infoExercicio(exId, ignorarId) {
  const u = ultimaVez(exId, ignorarId), r = recorde(exId, ignorarId), alvo = estado.metas.cargas[exId];
  if (!u) return `<small>Primeira vez neste exercício. Comece leve e capriche na execução.</small>`;
  return `<small>Última vez (${fmtData(u.data)}): ${textoSeries(u.series)}</small>
    <small>🏆 Recorde: ${fmtNum(r)} kg${alvo ? ` · 🎯 Meta: ${fmtNum(alvo)} kg` : ''}</small>
    <button class="link" data-acao="repetir-ultima">↺ Repetir a última vez</button>`;
}

let edicao = null; // sessão em edição
function abrirRegistro(id, exIdInicial, daFicha) {
  const s = estado.sessoes.find(x => x.id === id);
  const ultimoEx = sessoesOrdenadas()[0]?.exId;
  edicao = s ? structuredClone(s) : { id: null, data: hoje(), exId: exIdInicial || ultimoEx || EXERCICIOS[0].id, series: [{}, {}, {}] };
  if (daFicha) Object.assign(edicao, daFicha, { voltar: daFicha.ficha });
  // Registro novo fora da ficha já vem com as séries da última vez
  const seriesIniciais = exId => ultimaVez(exId)?.series || [{}, {}, {}];
  if (!s && !daFicha) edicao.series = seriesIniciais(edicao.exId);
  abrirFolha(`
    <h2>${s ? 'Editar' : 'Registrar'} exercício</h2>
    <label>Exercício<select id="f-ex">${opcoesExercicios(edicao.exId)}</select></label>
    <button class="link" data-acao="como-fazer">❓ Como fazer este exercício?</button>
    <div id="f-como" class="info" hidden></div>
    <div id="f-info" class="info"></div>
    <div id="f-nota-caixa"></div>
    <label>Data<input id="f-data" type="date" value="${edicao.data}"></label>
    <div class="rotulo">Séries (carga × repetições)</div>
    <div id="f-series"></div>
    <button class="contorno largo" data-acao="adicionar-serie">+ Série</button>
    <div class="timer" id="timer-folha"></div>
    <div class="acoes">
      <button data-acao="salvar-sessao">Salvar</button>
      <button class="contorno" data-acao="cancelar-registro">Cancelar</button>
    </div>
    ${s ? '<button class="perigo largo" data-acao="excluir-sessao">Excluir registro</button>' : ''}`);
  desenharSeries(edicao.series);
  comBusca($('f-ex'));
  Timer.desenhar();
  let preenchido = JSON.stringify(lerSeries());
  const atualizarInfo = () => {
    const exId = $('f-ex').value;
    $('f-info').innerHTML = infoExercicio(exId, edicao.id);
    $('f-como').hidden = true;
    $('f-nota-caixa').innerHTML = campoNota(exId);
    $('f-nota').onchange = e => salvarNota(exId, e.target.value);
  };
  // Ao trocar o exercício, só substitui as séries se você ainda não mexeu nelas
  $('f-ex').onchange = () => {
    if (!s && JSON.stringify(lerSeries()) === preenchido) {
      desenharSeries(seriesIniciais($('f-ex').value));
      preenchido = JSON.stringify(lerSeries());
    }
    atualizarInfo();
  };
  atualizarInfo();
}

function salvarSessao() {
  const exId = $('f-ex').value, data = $('f-data').value || hoje();
  const series = lerSeries().filter(x => num(x.reps) > 0 || num(x.carga) > 0)
    .map(x => ({ carga: num(x.carga), reps: Math.round(num(x.reps)) }));
  if (!series.length) { alert('Preencha pelo menos uma série.'); return; }

  const antes = recorde(exId, edicao.id), primeira = !ultimaVez(exId, edicao.id);
  const semanaAntes = treinosPorSemana()[inicioSemana(data)] || 0;
  const reg = { id: edicao.id || uid(), data, exId, series };
  if (edicao.ficha) reg.ficha = edicao.ficha;
  const i = estado.sessoes.findIndex(x => x.id === reg.id);
  if (i >= 0) estado.sessoes[i] = reg; else estado.sessoes.push(reg);
  salvar();

  const nova = cargaMax(reg), alvo = estado.metas.cargas[exId], nome = exPorId(exId).nome;
  const semanaDepois = treinosPorSemana()[inicioSemana(data)] || 0;
  if (alvo && nova >= alvo && antes < alvo) avisar(`🎯 Meta batida no ${nome}: ${fmtNum(nova)} kg!`);
  else if (!primeira && nova > antes) avisar(`🏆 Novo recorde no ${nome}: ${fmtNum(nova)} kg!`);
  else if (semanaAntes < estado.metas.treinosSemana && semanaDepois >= estado.metas.treinosSemana) avisar('🎉 Meta da semana batida!');
  else if (primeira) avisar(`Primeiro registro de ${nome}. Bom começo! 💪`);
  else avisar(sortear(ELOGIOS));
  voltarOuFechar();
}

// Detalhe do exercício
function abrirExercicio(id) {
  const e = exPorId(id);
  const hist = sessoesOrdenadas().filter(s => s.exId === id).slice(0, 10);
  const r = recorde(id), alvo = estado.metas.cargas[id];
  const video = 'https://www.youtube.com/results?search_query=' + encodeURIComponent('como fazer ' + e.nome + ' academia');
  const proprio = estado.meusExercicios.some(x => x.id === id);
  abrirFolha(`
    <h2>${escapar(e.nome)}</h2>
    <div class="linha"><span class="chip">${escapar(e.grupo)}</span>${e.outros ? `<small>${escapar(e.outros)}</small>` : ''}</div>
    ${animacao(id)}
    ${campoNota(id)}
    ${e.como?.length ? `<ol class="passos">${e.como.map(p => `<li>${escapar(p)}</li>`).join('')}</ol>` : ''}
    ${e.dica ? `<p class="dica">💡 ${escapar(e.dica)}</p>` : ''}
    <a class="botao contorno largo" href="${video}" target="_blank" rel="noopener">▶️ Ver vídeo de exemplo</a>
    <div id="grafico" class="cartao grafico"></div>
    <div class="rotulo">Seu histórico${r ? ` · 🏆 ${fmtNum(r)} kg` : ''}${alvo ? ` · 🎯 ${fmtNum(alvo)} kg` : ''}</div>
    ${hist.length ? hist.map(s => `<div class="hist"><span>${fmtData(s.data)}</span><small>${textoSeries(s.series)}</small></div>`).join('')
      : '<p class="vazio">Ainda sem registros.</p>'}
    <div class="acoes">
      <button data-acao="registrar-este" data-id="${id}">Registrar agora</button>
      <button class="contorno" data-acao="fechar">Fechar</button>
    </div>
    ${proprio ? `<button class="perigo largo" data-acao="excluir-exercicio" data-id="${id}">Excluir exercício</button>` : ''}`);
  $('f-nota').onchange = ev => salvarNota(id, ev.target.value);
  Grafico.desenhar($('grafico'), estado.sessoes.filter(s => s.exId === id), alvo);
}

function abrirCriarExercicio() {
  abrirFolha(`
    <h2>Criar exercício</h2>
    <label>Nome<input id="c-nome" type="text" placeholder="Ex.: Remada na máquina"></label>
    <label>Grupo<select id="c-grupo">${GRUPOS.map(g => `<option>${g}</option>`).join('')}</select></label>
    <label>Como fazer (um passo por linha)<textarea id="c-como" rows="4"></textarea></label>
    <div class="acoes">
      <button data-acao="salvar-exercicio">Salvar</button>
      <button class="contorno" data-acao="fechar">Cancelar</button>
    </div>`);
}

// Cardio
let edicaoCardio = null;
function abrirCardio(id, daFicha) {
  const c = estado.cardio.find(x => x.id === id);
  edicaoCardio = c ? { ...c } : { id: null, data: hoje(), tipo: 'esteira', minutos: '', km: '', obs: '', ...daFicha, voltar: daFicha?.ficha };
  abrirFolha(`
    <h2>${c ? 'Editar' : 'Registrar'} cardio</h2>
    <label>Aparelho<select id="k-tipo">${Object.entries(CARDIOS).map(([t, [, nome]]) =>
      `<option value="${t}" ${t === edicaoCardio.tipo ? 'selected' : ''}>${nome}</option>`).join('')}</select></label>
    <div class="linha gap">
      <label>Tempo (min)<input id="k-min" type="text" inputmode="decimal" value="${escapar(edicaoCardio.minutos)}" placeholder="20"></label>
      <label>Distância (km)<input id="k-km" type="text" inputmode="decimal" value="${escapar(edicaoCardio.km)}" placeholder="opcional"></label>
    </div>
    <label>Data<input id="k-data" type="date" value="${edicaoCardio.data}"></label>
    <label>Observação<input id="k-obs" type="text" value="${escapar(edicaoCardio.obs)}" placeholder="Ex.: inclinação 5, carga 8"></label>
    <div class="acoes">
      <button data-acao="salvar-cardio">Salvar</button>
      <button class="contorno" data-acao="cancelar-cardio">Cancelar</button>
    </div>
    ${c ? '<button class="perigo largo" data-acao="excluir-cardio">Excluir registro</button>' : ''}`);
}
function voltarDoCardio() {
  const id = edicaoCardio?.voltar;
  if (id) { render(); abrirFicha(id); } else fecharFolha();
}
function salvarCardio() {
  const minutos = num($('k-min').value);
  if (minutos <= 0) { alert('Informe o tempo em minutos.'); return; }
  const data = $('k-data').value || hoje();
  const semanaAntes = treinosPorSemana()[inicioSemana(data)] || 0;
  const reg = { id: edicaoCardio.id || uid(), data, tipo: $('k-tipo').value, minutos, km: num($('k-km').value) || '', obs: $('k-obs').value.trim() };
  if (edicaoCardio.ficha) reg.ficha = edicaoCardio.ficha;
  const i = estado.cardio.findIndex(x => x.id === reg.id);
  if (i >= 0) estado.cardio[i] = reg; else estado.cardio.push(reg);
  salvar();
  const semanaDepois = treinosPorSemana()[inicioSemana(data)] || 0;
  if (semanaAntes < estado.metas.treinosSemana && semanaDepois >= estado.metas.treinosSemana) avisar('🎉 Meta da semana batida!');
  else avisar(sortear(ELOGIOS));
  voltarDoCardio();
}

// Natação
let edicaoNat = null;
const ESTILOS = ['Crawl', 'Costas', 'Peito', 'Borboleta', 'Medley', 'Misto', 'Educativos'];
function abrirNatacao(id) {
  const n = estado.natacao.find(x => x.id === id);
  edicaoNat = n || { id: null, data: hoje(), metros: '', minutos: '', estilo: 'Crawl', obs: '' };
  abrirFolha(`
    <h2>${n ? 'Editar' : 'Registrar'} natação</h2>
    <label>Data<input id="n-data" type="date" value="${edicaoNat.data}"></label>
    <div class="linha gap">
      <label>Distância (m)<input id="n-metros" type="text" inputmode="numeric" value="${escapar(edicaoNat.metros)}" placeholder="1000"></label>
      <label>Tempo (min)<input id="n-min" type="text" inputmode="decimal" value="${escapar(edicaoNat.minutos)}" placeholder="40"></label>
    </div>
    <label>Estilo principal<select id="n-estilo">${ESTILOS.map(s => `<option ${s === edicaoNat.estilo ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
    <label>Observação<input id="n-obs" type="text" value="${escapar(edicaoNat.obs)}" placeholder="Ex.: 10 × 100 m, intervalo 20 s"></label>
    <div class="acoes">
      <button data-acao="salvar-natacao">Salvar</button>
      <button class="contorno" data-acao="fechar">Cancelar</button>
    </div>
    ${n ? '<button class="perigo largo" data-acao="excluir-natacao">Excluir registro</button>' : ''}`);
}
function salvarNatacao() {
  const metros = num($('n-metros').value);
  if (metros <= 0) { alert('Informe a distância em metros.'); return; }
  const data = $('n-data').value || hoje();
  const ym = data.slice(0, 7), meta = estado.metas.metrosMes;
  const mesAntes = metrosNoMes(ym) - (edicaoNat.id ? num(edicaoNat.metros) : 0);
  const semanaAntes = treinosPorSemana()[inicioSemana(data)] || 0;
  const reg = { id: edicaoNat.id || uid(), data, metros, minutos: num($('n-min').value), estilo: $('n-estilo').value, obs: $('n-obs').value.trim() };
  const i = estado.natacao.findIndex(x => x.id === reg.id);
  if (i >= 0) estado.natacao[i] = reg; else estado.natacao.push(reg);
  salvar();
  const mesDepois = metrosNoMes(ym);
  const semanaDepois = treinosPorSemana()[inicioSemana(data)] || 0;
  if (meta && mesAntes < meta && mesDepois >= meta) avisar('🌊 Meta de natação do mês batida!');
  else if (semanaAntes < estado.metas.treinosSemana && semanaDepois >= estado.metas.treinosSemana) avisar('🎉 Meta da semana batida!');
  else avisar(`🏊 ${fmtNum(metros)} m registrados. No mês: ${fmtNum(mesDepois)} m.`);
  fecharFolha();
}

// ---------- Melhorias (anotações sobre o app) ----------
function abrirMelhorias() {
  const lista = [...estado.melhorias].reverse();
  abrirFolha(`
    <h2>💡 Melhorias do app</h2>
    <label>O que melhorar ou o que faltou?<textarea id="i-texto" rows="3" placeholder="Ex.: queria um timer de descanso"></textarea></label>
    <button class="largo" data-acao="salvar-melhoria">Anotar</button>
    ${lista.map(m => `<div class="cartao"><div class="linha"><small>${fmtData(m.data)} · ${escapar(m.tela)}</small>
      <button class="mini" data-acao="remover-melhoria" data-id="${m.id}" aria-label="Remover">✕</button></div>
      <div>${escapar(m.texto)}</div></div>`).join('') || '<p class="vazio">Nenhuma anotação ainda.</p>'}
    <div class="acoes">
      ${lista.length ? '<button data-acao="copiar-melhorias">📋 Copiar tudo</button>' : ''}
      <button class="contorno" data-acao="fechar">Fechar</button>
    </div>`);
}
const textoMelhorias = () => 'Melhorias do app Treino:\n' +
  estado.melhorias.map(m => `- (${fmtData(m.data)}, ${m.tela}) ${m.texto}`).join('\n');

// ---------- Ações (cliques) ----------
const ACOES = {
  'melhorias': abrirMelhorias,
  'salvar-melhoria': () => {
    const texto = $('i-texto').value.trim();
    if (!texto) return;
    estado.melhorias.push({ id: uid(), data: hoje(), tela: TITULOS[aba], texto });
    salvar(); abrirMelhorias(); avisar('Anotado! 💡');
  },
  'remover-melhoria': el => {
    if (!confirm('Remover esta anotação?')) return;
    estado.melhorias = estado.melhorias.filter(m => m.id !== el.dataset.id);
    salvar(); abrirMelhorias();
  },
  'copiar-melhorias': async () => {
    try { await navigator.clipboard.writeText(textoMelhorias()); alert('Copiado! Agora é só colar no Claude.'); }
    catch { prompt('Copie o texto:', textoMelhorias()); }
  },
  'novo-exercicio': () => abrirRegistro(null),
  'nova-natacao': () => abrirNatacao(null),
  'novo-cardio': () => abrirCardio(null),
  'editar-cardio': el => abrirCardio(el.dataset.id),
  'salvar-cardio': salvarCardio,
  'cancelar-cardio': voltarDoCardio,
  'excluir-cardio': () => {
    if (!confirm('Excluir este registro?')) return;
    estado.cardio = estado.cardio.filter(x => x.id !== edicaoCardio.id);
    salvar(); fecharFolha();
  },
  'editar-sessao': el => abrirRegistro(el.dataset.id),
  'editar-natacao': el => abrirNatacao(el.dataset.id),
  'sel-dia': el => { diaSel = el.dataset.dia === hoje() ? null : el.dataset.dia; render(); },
  'sem-ant': () => { diaSel = somarDias(diaSel || hoje(), -7); render(); },
  'sem-prox': () => { const n = somarDias(diaSel || hoje(), 7); diaSel = inicioSemana(n) === inicioSemana(hoje()) ? null : n; render(); },
  'mes': () => { mesSel = (diaSel || hoje()).slice(0, 8) + '01'; telaMes(); },
  'mes-ant': () => { const d = paraData(mesSel); d.setMonth(d.getMonth() - 1); mesSel = paraTexto(d); telaMes(); },
  'mes-prox': () => { const d = paraData(mesSel); d.setMonth(d.getMonth() + 1); mesSel = paraTexto(d); telaMes(); },
  'sel-dia-mes': el => { diaSel = el.dataset.dia === hoje() ? null : el.dataset.dia; fecharFolha(); },
  'sem-hoje': () => { diaSel = null; render(); },
  'ver-dia': el => telaDia(el.dataset.dia),
  'ver-exercicio': el => abrirExercicio(el.dataset.id),
  'registrar-este': el => abrirRegistro(null, el.dataset.id),
  'criar-exercicio': abrirCriarExercicio,
  'fechar': fecharFolha,
  'cancelar-registro': voltarOuFechar,
  'ver-ficha': el => abrirFicha(el.dataset.id),
  'editar-ficha': el => editarFicha(el.dataset.id),
  'registrar-da-ficha': el => registrarDaFicha(el.dataset.id, Number(el.dataset.i)),
  'ficha-adicionar': () => mexerItens(l => l.push({ exId: EXERCICIOS[0].id, series: 3, reps: 12 })),
  'ficha-remover': el => { const i = Number(el.closest('.ficha-item').dataset.i); mexerItens(l => l.splice(i, 1)); },
  'ficha-subir': el => { const i = Number(el.closest('.ficha-item').dataset.i); if (i) mexerItens(l => l.splice(i - 1, 0, ...l.splice(i, 1))); },
  'salvar-ficha': salvarFicha,
  'adicionar-serie': () => {
    const s = lerSeries();
    s.push({ ...(s[s.length - 1] || {}) }); // copia a série anterior
    desenharSeries(s);
  },
  'remover-serie': el => {
    const linhas = [...document.querySelectorAll('#f-series .serie')];
    const s = lerSeries();
    s.splice(linhas.indexOf(el.closest('.serie')), 1);
    desenharSeries(s.length ? s : [{}]);
  },
  'repetir-ultima': () => {
    const u = ultimaVez($('f-ex').value, edicao.id);
    if (u) desenharSeries(u.series);
  },
  'como-fazer': () => {
    const box = $('f-como');
    if (!box.hidden) { box.hidden = true; return; }
    const e = exPorId($('f-ex').value);
    const video = 'https://www.youtube.com/results?search_query=' + encodeURIComponent('como fazer ' + e.nome + ' academia');
    box.innerHTML = `${animacao(e.id)}${e.como?.length ? `<ol class="passos">${e.como.map(p => `<li>${escapar(p)}</li>`).join('')}</ol>` : ''}
      ${e.dica ? `<p class="dica">💡 ${escapar(e.dica)}</p>` : ''}
      <a class="link" href="${video}" target="_blank" rel="noopener">▶️ Ver vídeo de exemplo</a>`;
    box.hidden = false;
  },
  'timer-iniciar': el => Timer.iniciar(Number(el.dataset.seg)),
  'timer-mais': () => Timer.mais(),
  'timer-parar': () => Timer.parar(),
  'salvar-sessao': salvarSessao,
  'excluir-sessao': () => {
    if (!confirm('Excluir este registro?')) return;
    estado.sessoes = estado.sessoes.filter(x => x.id !== edicao.id);
    salvar(); fecharFolha();
  },
  'salvar-natacao': salvarNatacao,
  'excluir-natacao': () => {
    if (!confirm('Excluir este registro?')) return;
    estado.natacao = estado.natacao.filter(x => x.id !== edicaoNat.id);
    salvar(); fecharFolha();
  },
  'salvar-exercicio': () => {
    const nome = $('c-nome').value.trim();
    if (!nome) { alert('Dê um nome ao exercício.'); return; }
    estado.meusExercicios.push({
      id: 'meu-' + uid(), nome, outros: 'Criado por você', grupo: $('c-grupo').value,
      como: $('c-como').value.split('\n').map(x => x.trim()).filter(Boolean), dica: '',
    });
    salvar(); avisar('Exercício criado.'); fecharFolha();
  },
  'excluir-exercicio': el => {
    if (!confirm('Excluir este exercício? Os registros dele continuam no histórico.')) return;
    estado.meusExercicios = estado.meusExercicios.filter(x => x.id !== el.dataset.id);
    salvar(); fecharFolha();
  },
  'adicionar-meta': () => {
    const kg = num($('m-kg').value);
    if (kg <= 0) { alert('Informe a meta em kg.'); return; }
    estado.metas.cargas[$('m-ex').value] = kg;
    salvar(); render(); avisar('Meta de carga adicionada. 🎯');
  },
  'remover-meta': el => { delete estado.metas.cargas[el.dataset.id]; salvar(); render(); },
  'exportar': () => Dados.exportar(),
  'entrar': () => Sync.entrar($('l-email').value.trim(), $('l-senha').value),
  'sair': () => Sync.sair(),
  'sincronizar': () => Sync.sincronizar(),
};

document.addEventListener('click', e => {
  const aBtn = e.target.closest('#abas button');
  if (aBtn) { aba = aBtn.dataset.aba; render(); window.scrollTo(0, 0); return; }
  const el = e.target.closest('[data-acao]');
  if (el && ACOES[el.dataset.acao]) { e.preventDefault(); ACOES[el.dataset.acao](el); }
});
// Toque fora da folha fecha
folha.addEventListener('click', e => { if (e.target === folha && !$('fi-itens')) fecharFolha(); });
folha.addEventListener('cancel', e => { e.preventDefault(); fecharFolha(); });

render();
Timer.retomar();
Sync.iniciar(() => { estado = Dados.ler(); if (!folha.open) render(); });
