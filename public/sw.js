// Service worker del ente: la app abre aunque la red falle (lo ya visitado queda guardado).
// - Páginas: primero la red (siempre la versión nueva) y, sin conexión, la guardada.
// - /assets (con hash), /models y /mediapipe: de la caché en cuanto se han descargado una vez.
// - /api: nunca se guarda nada (conversación, voz, fotos).
const VERSION = 'ente-v3';
const SHELL = ['/', '/ente.webmanifest', '/ente-icon.svg', '/ente-192.png'];

const esEnte = (c) => /^\/(debug\/?)?$/.test(new URL(c.url).pathname); // no Mark ni la página de privacidad

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(SHELL))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// --- Avisos (Web Push): recordatorios y precios, aunque la app esté cerrada ---
// Si la app está abierta y a la vista, el aviso se le pasa a ella (lo dice el ente) en vez de
// enseñar una notificación encima.
self.addEventListener('push', (e) => {
  let data = {};
  try {
    data = e.data ? e.data.json() : {};
  } catch {
    data = { titulo: 'Ente', cuerpo: e.data ? e.data.text() : '' };
  }
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const visible = list.filter((c) => c.visibilityState === 'visible' && esEnte(c));
      if (visible.length && data.aviso) {
        for (const c of visible) c.postMessage({ tipo: 'aviso', id: data.id, aviso: data.aviso });
        return undefined;
      }
      return self.registration.showNotification(data.titulo || 'Ente', {
        body: data.cuerpo || '',
        icon: '/ente-192.png',
        badge: '/ente-192.png',
        tag: data.id || 'ente',
        data: { id: data.id, aviso: data.aviso },
      });
    }),
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const { id, aviso } = e.notification.data || {};
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const app = list.find((c) => esEnte(c));
      if (app) {
        if (aviso) app.postMessage({ tipo: 'aviso', id, aviso });
        return app.focus();
      }
      // al abrirse, la app pregunta al servidor por lo avisado (y el ente lo cuenta)
      return self.clients.openWindow('/');
    }),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            void caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('/'))),
    );
    return;
  }

  if (/^\/(assets|models|mediapipe)\//.test(url.pathname) || SHELL.includes(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok && res.status === 200) {
              const copy = res.clone();
              void caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
