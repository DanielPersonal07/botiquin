// Service worker: la app funciona sin conexión.
// - Interfaz y datos: red primero y, sin red, la copia guardada.
// - Audio: solo se guarda lo que Daniel descarga a mano (caché «descargas», la gestiona la app). Lo demás llega del servidor.
const SHELL = 'shell-v15';
const ARCHIVOS = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest',
  'data/catalogo.json', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'img/inicio.jpg', 'img/guerrero.svg',
  'img/autopolaridad/p01.svg', 'img/autopolaridad/p02.svg', 'img/autopolaridad/p03.svg', 'img/autopolaridad/p04.svg', 'img/autopolaridad/p05.svg', 'img/autopolaridad/p06.svg', 'img/autopolaridad/p06b.svg', 'img/autopolaridad/p07.svg', 'img/autopolaridad/p08.svg', 'img/autopolaridad/p09.svg', 'img/autopolaridad/p09b.svg', 'img/autopolaridad/p10.svg', 'img/autopolaridad/p11.svg', 'img/autopolaridad/p12.svg', 'img/wayne-cook/w1.svg', 'img/wayne-cook/w2.svg', 'img/wayne-cook/w3.svg'];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(SHELL).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  // borra las versiones viejas de la interfaz y todas las copias de audio que se guardaron antes
  ev.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => (k.startsWith('shell-') && k !== SHELL) || k.startsWith('audio-')).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // los audios no se guardan en el móvil: siempre se piden al servidor
  if (url.pathname.includes('/audio/')) return;

  ev.respondWith((async () => {
    try {
      // "no-cache": pregunta siempre al servidor si hay versión nueva (GitHub deja copias de hasta 10 min en el navegador)
      const r = await fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }));
      if (r.ok) { const c = await caches.open(SHELL); c.put(req, r.clone()); }
      return r;
    } catch {
      return (await caches.match(req, { ignoreSearch: true })) || (await caches.match('index.html'));
    }
  })());
});
