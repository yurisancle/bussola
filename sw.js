const CACHE = 'bussola-v0.9';
const ARQ = ['./', 'index.html', 'estilo.css?v=0.9', 'app.js?v=0.9', 'bares-bh.json?v=0.9', 'compartilhado.js?v=0.9', 'sinucas.js?v=0.9', 'mapa.js?v=0.9', 'leaflet.js?v=1.9.4', 'leaflet.css?v=1.9.4', 'logica.js?v=0.9', 'declinacao.js?v=0.9', 'manifest.webmanifest', 'alfa.woff2', 'archivo.woff2', 'icone-192.png', 'icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQ)).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('bussola-') && n !== CACHE).map(n => caches.delete(n)))).then(() => clients.claim())));
// Rede primeiro (para pegar atualizações), cache quando estiver sem internet.
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request))); });
