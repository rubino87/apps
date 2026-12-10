// Sincronização com o Supabase. A chave "publishable" é pública; quem protege os dados é o RLS.
const Sync = (() => {
  const URL_PROJETO = 'https://uuumbkutwtopnmyfpewu.supabase.co';
  const CHAVE_PUBLICA = 'sb_publishable_LPpeAXJKUNj1udxAC8kF4w_NdUQn4_W';
  const BIBLIOTECA = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';

  let cliente = null, carregando = null, usuario = null, aoMudar = () => {};
  let ocupado = false, repetir = false, espera = null, situacao = 'Conectando…';

  function conectar() {
    if (cliente) return Promise.resolve(cliente);
    carregando ||= new Promise((ok, erro) => {
      const s = document.createElement('script');
      s.src = BIBLIOTECA;
      s.onload = () => { cliente = window.supabase.createClient(URL_PROJETO, CHAVE_PUBLICA); ok(cliente); };
      s.onerror = () => { s.remove(); carregando = null; erro(new Error('sem conexão')); };
      document.head.appendChild(s);
    });
    return carregando;
  }

  function mostrar(texto) { situacao = texto; desenhar(); }

  // Cartão "Sincronização" na aba Cardápio
  function desenhar() {
    const el = document.getElementById('sync');
    if (!el) return;
    const modo = usuario ? 'dentro' : 'fora';
    if (el.dataset.modo !== modo) { // não apaga o que está sendo digitado
      el.dataset.modo = modo;
      el.innerHTML = usuario
        ? `<small id="l-conta"></small><small id="l-situacao"></small>
           <div class="acoes"><button class="contorno" data-sync="sincronizar">Sincronizar agora</button>
           <button class="contorno" data-sync="sair">Sair</button></div>`
        : `<label>E-mail<input id="l-email" type="email" autocomplete="username" autocapitalize="off"></label>
           <label>Senha<input id="l-senha" type="password" autocomplete="current-password"></label>
           <button class="largo" data-sync="entrar">Entrar</button><small id="l-situacao"></small>`;
    }
    if (usuario) document.getElementById('l-conta').textContent = 'Conectado: ' + usuario.email;
    document.getElementById('l-situacao').textContent = situacao;
  }

  async function sincronizar() {
    if (ocupado) { repetir = true; return; }
    ocupado = true;
    try {
      const sb = await conectar();
      const { data: { session } } = await sb.auth.getSession();
      usuario = session?.user || null;
      if (!usuario) { mostrar('Entre para sincronizar entre iPhone e PC.'); return; }
      mostrar('Sincronizando…');

      const { data: linha, error } = await sb.from('marmitas_dados').select('dados').maybeSingle();
      if (error) throw error;
      const local = Dados.ler(); // lido depois da rede, para não perder o que acabou de ser salvo
      const junto = linha ? Dados.mesclar(local, linha.dados) : local;
      if (!Dados.iguais(local, junto)) { Dados.gravar(junto); aoMudar(); }
      if (!linha || !Dados.iguais(linha.dados, junto)) {
        const { error: erro } = await sb.from('marmitas_dados')
          .upsert({ user_id: usuario.id, dados: junto, atualizado_em: new Date().toISOString() });
        if (erro) throw erro;
      }
      mostrar('Sincronizado às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' ✅');
    } catch (e) {
      mostrar('Não sincronizou (' + (e.message || 'erro') + '). Os dados estão salvos neste aparelho.');
    } finally {
      ocupado = false;
      if (repetir) { repetir = false; agendar(); }
    }
  }

  function agendar() { clearTimeout(espera); espera = setTimeout(sincronizar, 1500); }

  async function entrar(email, senha) {
    if (!email || !senha) { mostrar('Preencha e-mail e senha.'); return; }
    mostrar('Entrando…');
    try {
      const sb = await conectar();
      const { error } = await sb.auth.signInWithPassword({ email, password: senha });
      if (error) { mostrar('Não entrou: confira e-mail e senha.'); return; }
      await sincronizar();
    } catch { mostrar('Sem conexão. Tente de novo.'); }
  }

  async function sair() {
    if (!confirm('Sair? Os dados continuam neste aparelho.')) return;
    try { await (await conectar()).auth.signOut({ scope: 'local' }); } catch { return; }
    usuario = null;
    mostrar('Entre para sincronizar entre iPhone e PC.');
  }

  function iniciar(callback) {
    aoMudar = callback;
    addEventListener('online', sincronizar);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizar(); });
    sincronizar();
  }

  return { iniciar, agendar, sincronizar, entrar, sair, desenhar };
})();
