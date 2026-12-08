// Cache offline. SUBA A VERSAO a cada publicação para o iPhone baixar a versão nova.
const VERSAO = 'treino-v7';
const ARQUIVOS = [
  './', 'index.html', 'style.css', 'app.js', 'storage.js', 'sync.js', 'exercicios.js', 'timer.js', 'grafico.js', 'manifest.webmanifest',
  'icones/icon-180.png', 'icones/icon-192.png', 'icones/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

// Rede primeiro (pega atualização quando tem internet); cache quando está offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(r => {
        const copia = r.clone();
        caches.open(VERSAO).then(c => c.put(e.request, copia));
        return r;
      })
      .catch(() => caches.match(e.request))
  );
});
