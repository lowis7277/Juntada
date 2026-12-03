// Service worker: deja la app instalable y que abra rápido. Primero intenta la red
// (así siempre llega la última versión) y si no hay conexión usa lo último que guardó.
// Los archivos compilados llevan un hash en el nombre, así que no hace falta listarlos.
const CACHE = 'juntada-v3';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mine = url.origin === location.origin;
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname.endsWith('gstatic.com');
  if (!mine && !fonts) return;
  // La página siempre se pide sin caché del navegador: así "Actualizar" trae la última versión
  // (los demás archivos llevan un hash en el nombre, así que nunca quedan viejos).
  const isPage = req.mode === 'navigate';
  e.respondWith(
    fetch(isPage ? new Request(req, { cache: 'no-cache' }) : req)
      .then((res) => {
        if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      // Sin red: lo guardado. La página de inicio solo reemplaza a una página, nunca a una imagen o un script.
      .catch(() => caches.match(req, { ignoreSearch: mine }).then((r) => r || (isPage ? caches.match('./') : Response.error())))
  );
});
