// Guarda la app para abrirla sin conexión. Con señal, usa siempre la versión publicada.
const CACHE = 'mi-gym';
const FILES = ['./', 'css/styles.css', 'vendor/supabase.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-180.png',
  ...['app', 'auth', 'charts', 'config', 'exercises', 'logic', 'picker', 'store', 'sync', 'ui', 'views/calendar', 'views/day', 'views/progress', 'views/routines', 'views/settings'].map((f) => `js/${f}.js`)];

self.addEventListener('install', (e) => e.waitUntil(
  caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // los datos nunca pasan por aquí
  const key = e.request.mode === 'navigate' ? './' : e.request;
  const online = fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' })).then(async (r) => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(online.catch(() => {}));
  e.respondWith((async () => {
    const saved = () => caches.match(key);
    const slow = new Promise((ok) => setTimeout(ok, 2500)).then(saved);
    try { return (await Promise.race([online, slow])) || (await online); }
    catch { return (await saved()) || Response.error(); }
  })());
});
