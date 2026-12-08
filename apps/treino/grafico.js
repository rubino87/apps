// Gráfico de evolução de carga (SVG puro): maior carga de cada dia.
const Grafico = (() => {
  const ALT = 170, M = { cima: 12, dir: 12, baixo: 22, esq: 34 };

  // [{data, kg}] em ordem de data; dias sem carga ficam de fora
  function pontos(sessoes) {
    const dias = {};
    sessoes.forEach(s => {
      const kg = cargaMax(s);
      if (kg > 0) dias[s.data] = Math.max(kg, dias[s.data] || 0);
    });
    return Object.keys(dias).sort().slice(-30).map(data => ({ data, kg: dias[data] }));
  }

  // Marcas "redondas" que cobrem do mínimo ao máximo
  function escala(min, max) {
    const bruto = Math.max(max - min, 5) / 3;
    const passo = [1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200].find(p => p >= bruto) || 500;
    const de = Math.max(0, Math.floor((min - passo / 4) / passo) * passo);
    const ate = Math.ceil((max + passo / 4) / passo) * passo;
    const marcas = [];
    for (let v = de; v <= ate + 1e-9; v += passo) marcas.push(v);
    return { de, ate: marcas[marcas.length - 1], marcas };
  }

  function desenhar(caixa, sessoes, alvo) {
    const p = pontos(sessoes);
    caixa.hidden = !p.length;
    if (!p.length) return;
    if (p.length < 2) {
      caixa.innerHTML = '<small>O gráfico aparece a partir do 2º dia com carga registrada.</small>';
      return;
    }
    const larg = caixa.clientWidth - 16;
    const kgs = p.map(x => x.kg).concat(alvo ? [alvo] : []);
    const y = escala(Math.min(...kgs), Math.max(...kgs));
    const t0 = paraData(p[0].data), dur = paraData(p[p.length - 1].data) - t0;
    const px = x => M.esq + (paraData(x.data) - t0) / dur * (larg - M.esq - M.dir);
    const py = kg => M.cima + (y.ate - kg) / (y.ate - y.de) * (ALT - M.cima - M.baixo);

    const dif = p[p.length - 1].kg - p[0].kg;
    const resumo = `${dif > 0 ? '+' : ''}${fmtNum(dif)} kg desde ${fmtData(p[0].data)}`;

    caixa.innerHTML = `
      <div class="linha"><strong class="g-valor"></strong><small>${resumo}</small></div>
      <svg width="${larg}" height="${ALT}" role="img" aria-label="Evolução da carga máxima: ${resumo}">
        ${y.marcas.map(v => `<line class="g-grade" x1="${M.esq}" x2="${larg - M.dir}" y1="${py(v)}" y2="${py(v)}"/>
          <text x="${M.esq - 6}" y="${py(v) + 4}" text-anchor="end">${fmtNum(v)}</text>`).join('')}
        ${alvo ? `<line class="g-meta" x1="${M.esq}" x2="${larg - M.dir}" y1="${py(alvo)}" y2="${py(alvo)}"/>
          <text x="${M.esq + 4}" y="${py(alvo) - 4}">meta ${fmtNum(alvo)}</text>` : ''}
        <line class="g-guia" y1="${M.cima}" y2="${ALT - M.baixo}"/>
        <polyline class="g-linha" points="${p.map(x => `${px(x)},${py(x.kg)}`).join(' ')}"/>
        ${p.map(x => `<circle class="g-ponto" cx="${px(x)}" cy="${py(x.kg)}" r="4"/>`).join('')}
        <text x="${M.esq}" y="${ALT - 6}">${fmtData(p[0].data)}</text>
        <text x="${larg - M.dir}" y="${ALT - 6}" text-anchor="end">${fmtData(p[p.length - 1].data)}</text>
      </svg>`;

    const svg = caixa.querySelector('svg'), guia = svg.querySelector('.g-guia');
    const bolas = [...svg.querySelectorAll('.g-ponto')];
    const marcar = i => {
      bolas.forEach((b, n) => b.setAttribute('r', n === i ? 6 : 4));
      guia.setAttribute('x1', px(p[i]));
      guia.setAttribute('x2', px(p[i]));
      caixa.querySelector('.g-valor').textContent = `${fmtNum(p[i].kg)} kg em ${fmtData(p[i].data)}`;
    };
    // Toque ou mouse em qualquer lugar escolhe o dia mais próximo
    const tocar = e => {
      const x = e.clientX - svg.getBoundingClientRect().left;
      let perto = 0;
      p.forEach((v, i) => { if (Math.abs(px(v) - x) < Math.abs(px(p[perto]) - x)) perto = i; });
      marcar(perto);
    };
    svg.addEventListener('pointerdown', tocar);
    svg.addEventListener('pointermove', tocar);
    marcar(p.length - 1);
  }

  return { desenhar };
})();
