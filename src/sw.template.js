const CACHE = 'aga-__VERSION__'
const FILES = __FILES__
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('aga-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return
  const key = e.request.mode === 'navigate' ? './' : e.request
  // ignoreVary: pelayan boleh menghantar "Vary: Origin", manakala skrip modul diminta dengan pengepala berbeza.
  e.respondWith(caches.match(key, { ignoreVary: true }).then((r) => r || fetch(e.request)))
})
