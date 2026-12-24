const CACHE = 'alma-v1.0';
const ARQ = ['./', 'index.html', 'estilo.css?v=1.0', 'app.js?v=1.0', 'logica.js?v=1.0', 'bares.js?v=1.0', 'declinacao.js?v=1.0', 'manifest.webmanifest', 'titulo.woff2', 'archivo.woff2', 'icone-192.png', 'icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQ)).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('alma-') && n !== CACHE).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }))); });
