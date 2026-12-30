// Garde l'application (jamais les données) pour l'ouvrir sans internet. La version en ligne est prioritaire.
const NOM = 'mes-comptes-app', F = ['./', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'application.webmanifest']
self.addEventListener('install', e => e.waitUntil(caches.open(NOM).then(c => c.addAll(F)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(NOM).then(c => c.put(e.request, k))) } return r }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())))) })
