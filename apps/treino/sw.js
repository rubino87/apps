// Cache offline. SUBA A VERSAO a cada publicação para o iPhone baixar a versão nova.
const VERSAO = 'treino-v12';
const ARQUIVOS = [
  './', 'index.html', 'style.css', 'app.js', 'storage.js', 'sync.js', 'exercicios.js', 'timer.js', 'grafico.js', 'manifest.webmanifest',
  'icones/icon-180.png', 'icones/icon-192.png', 'icones/icon-512.png'
];

// Fotos ficam num cache à parte, para não baixar tudo de novo a cada versão
importScripts('exercicios.js');
const CACHE_FOTOS = 'treino-fotos-1';
const FOTOS = EXERCICIOS.flatMap(e => [`img/${e.id}-0.jpg`, `img/${e.id}-1.jpg`]);
async function guardarFotos() {
  const c = await caches.open(CACHE_FOTOS);
  await Promise.all(FOTOS.map(async u => { if (!await c.match(u)) await c.add(u).catch(() => {}); }));
}

self.addEventListener('install', e => {
  e.waitUntil(Promise.all([guardarFotos(),
    caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' }))))]));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO && k !== CACHE_FOTOS).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

// Rede primeiro (pega atualização quando tem internet); cache quando está offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  if (e.request.url.endsWith('.jpg')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
    return;
  }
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
