/* Service worker di BirdLine
   - salva le pagine dell'app per aprirle velocemente e anche senza internet
   - le pagine si aggiornano da sole quando c'è connessione (prima la rete, poi la copia salvata)
   - non salva mai le chiamate a Supabase (login e dati), che devono essere sempre aggiornate */

const CACHE = 'birdline-v7';   // cambia il numero quando pubblichi una nuova versione
const FILES = [
  './',
  './ui.js',
  './lang/en.js',
  './lang/es.js',
  './lang/fr.js',
  './lang/de.js',
  './lang/pt.js',
  './lang/ar.js',
  './lang/zh.js',
  './index.html',
  './hub.html',
  './index-volatili.html',
  './paco.js',
  './config.js',
  './app-common.js',
  './migrate.js',
  './storico.html',
  './index-cani.html',
  './index-gatti.html',
  './index-rettili.html',
  './index-roditori.html',
  './index-pesci.html',
  './index-invertebrati.html',
  './img/birdline-logo.png',
  './img/birdline-splash.png',
  './img/voliera-logo.png',
  './img/favicon-192.png',
  './img/favicon-512.png',
  './img/apple-touch.png',
  './img/firma.png',
  './manifest.json',
  './icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Supabase: sempre dalla rete, mai dalla cache
  if (url.hostname.endsWith('supabase.co')) return;

  // libreria supabase-js dal CDN: prima la copia salvata, così l'app parte anche offline
  if (url.hostname === 'cdn.jsdelivr.net') {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      }))
    );
    return;
  }

  // file dell'app: prima la rete (versione aggiornata), se non c'è internet la copia salvata
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html')))
    );
  }
});

// notifica push dal server (promemoria, note, compleanni, timer) anche ad app chiusa
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(d.title || 'BirdLine', {
    body: d.body || '',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: d.tag || undefined,
    vibrate: [200, 100, 200],
    data: { url: d.url || './hub.html' }
  }));
});

// tocco sulla notifica: riapre l'app nella pagina giusta
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || './hub.html', self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url === url && 'focus' in client) return client.focus();
      }
      for (const client of list) {
        if ('navigate' in client && 'focus' in client) return client.navigate(url).then((c) => (c || client).focus());
      }
      return self.clients.openWindow(url);
    })
  );
});
