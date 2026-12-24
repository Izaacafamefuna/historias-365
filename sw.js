// Guarda la app en el teléfono para que abra sin internet. Con internet, usa siempre la versión más nueva.
const CAJA = 'historias-v2';
const ARCHIVOS = ["./", "index.html", "app.css", "dibujos.css", "lanita.woff", "datos.js", "motor.js", "sonido.js", "mundo.js", "escenas.js", "juegos.js", "app.js", "manifest.webmanifest", "icono-192.png", "icono-512.png", "icono-180.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('historias-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CAJA).then(c => c.put(url.origin + url.pathname, copia))); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
