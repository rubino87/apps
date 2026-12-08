// Lógica do app. Comece por aqui.
let estado = Dados.ler();

function render() {
  const main = document.getElementById('conteudo');
  if (!estado.itens.length) {
    main.innerHTML = '<p class="vazio">Nada por aqui ainda.</p>';
    return;
  }
  main.innerHTML = estado.itens
    .map(i => `<div class="cartao">${escapar(i.texto)}</div>`)
    .join('');
}

function escapar(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

document.getElementById('btn-exportar').onclick = () => Dados.exportar();
document.getElementById('inp-importar').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    estado = await Dados.importar(f);
    render();
    alert('Backup importado.');
  } catch {
    alert('Arquivo inválido.');
  }
  e.target.value = '';
};

render();
