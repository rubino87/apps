// Timer de descanso. Conta pelo horário de término, então não atrasa se o app for para o fundo.
const Timer = (() => {
  const CHAVE = 'treino-timer';
  const OPCOES = [[45, '45s'], [60, '1 min'], [90, '1:30'], [120, '2 min'], [180, '3 min']];
  let fim = 0, relogio = null, audio = null, trava = null;

  const restante = () => Math.max(0, Math.ceil((fim - Date.now()) / 1000));
  const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // O iOS só libera som se o áudio for criado durante um toque.
  function prepararSom() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state !== 'running') audio.resume();
    } catch {}
  }
  function apitar() {
    if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);
    if (!audio) return;
    [0, 0.3, 0.6].forEach(t => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 880;
      g.gain.value = 0.4;
      o.connect(g).connect(audio.destination);
      o.start(audio.currentTime + t);
      o.stop(audio.currentTime + t + 0.18);
    });
  }

  // Mantém a tela acesa durante o descanso (quando o aparelho permite).
  async function acender() {
    try { if (!trava && navigator.wakeLock) { trava = await navigator.wakeLock.request('screen'); trava.onrelease = () => { trava = null; }; } } catch {}
  }
  function apagar() { if (trava) trava.release().catch(() => {}); trava = null; }

  function html() {
    if (!fim) return `<div class="rotulo">⏱️ Descanso</div><div class="tempos">${OPCOES.map(([s, t]) =>
      `<button class="contorno" data-acao="timer-iniciar" data-seg="${s}">${t}</button>`).join('')}</div>`;
    const s = restante();
    return `<div class="contagem ${s ? '' : 'acabou'}">
      <strong>${s ? '⏱️ ' + fmt(s) : '🔔 Bora!'}</strong>
      ${s ? '<button data-acao="timer-mais">+15s</button>' : ''}
      <button data-acao="timer-parar">${s ? 'Parar' : 'OK'}</button></div>`;
  }

  // Redesenha o timer da folha e o flutuante, só quando algo mudou.
  function desenhar() {
    const h = html();
    document.querySelectorAll('.timer').forEach(el => {
      const conteudo = el.id === 'timer-flutuante' && !fim ? '' : h;
      if (el.dataset.html !== conteudo) { el.innerHTML = conteudo; el.dataset.html = conteudo; }
    });
    document.body.classList.toggle('com-timer', !!fim);
  }

  function tique() {
    if (fim && !restante() && relogio) {
      clearInterval(relogio); relogio = null;
      localStorage.removeItem(CHAVE);
      apagar();
      if (Date.now() - fim < 5000) apitar(); // voltou muito depois: só mostra o aviso
    }
    desenhar();
  }

  function rodar(ate) {
    fim = ate;
    localStorage.setItem(CHAVE, String(fim));
    clearInterval(relogio);
    relogio = setInterval(tique, 250);
    acender();
    desenhar();
  }

  return {
    desenhar,
    iniciar(seg) { prepararSom(); rodar(Date.now() + seg * 1000); },
    mais() { prepararSom(); rodar(Math.max(fim, Date.now()) + 15000); },
    parar() { clearInterval(relogio); relogio = null; fim = 0; localStorage.removeItem(CHAVE); apagar(); desenhar(); },
    retomar() {
      const salvo = Number(localStorage.getItem(CHAVE));
      if (salvo > Date.now()) rodar(salvo); else localStorage.removeItem(CHAVE);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible' || !fim) return;
        if (restante()) acender();
        tique();
      });
    },
  };
})();
