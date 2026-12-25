/* Önce internetten tazesini ister, bağlantı yoksa son kaydedilen hâli açar. */
const CACHE = 'damlaya-50a721ed6a';
const FILES = ['./', 'uygulama/acilis.js', 'uygulama/ceviri.js', 'uygulama/eglence.js', 'uygulama/gelecek.js', 'uygulama/harcama.js', 'uygulama/hesap.js', 'uygulama/istatistik.js', 'uygulama/markalar.js', 'uygulama/pencereler.js', 'uygulama/sayfalar.js', 'uygulama/sayilar.js', 'uygulama/stil.css', 'uygulama/telefon.js', 'uygulama/yazi-tipi.css', 'gizlilik.html', 'manifest.webmanifest', 'simge-192.png', 'simge-512.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('damlaya-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const home = new URL('./', location.href).pathname, path = new URL(e.request.url).pathname;
  const key = path === home || path === home + 'index.html' ? './' : path;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return r;
  }).catch(async () => await caches.match(key) || Response.error()));
});

/* Uygulama hatırlatma listesini hazır bırakır; tarayıcı uygun bulduğunda burası uyanır, vakti gelenleri bir kez gösterir. */
self.addEventListener('periodicsync', e => { if (e.tag === 'odeme') e.waitUntil(remind()); });
async function remind() {
  const box = await caches.open('hatirlatma'), read = async n => { const r = await box.match(n); return r ? r.json() : []; };
  const now = Date.now(), shown = await read('gosterilen.json');
  const due = (await read('hatirlatma.json')).filter(x => { const at = Date.parse(x.at); return at <= now && now - at < 36 * 36e5 && !shown.includes(x.key); });
  for (const x of due) await self.registration.showNotification(x.title, { body: x.body, tag: x.key, icon: 'simge-192.png' });
  if (due.length) await box.put('gosterilen.json', new Response(JSON.stringify([...shown, ...due.map(x => x.key)].slice(-300))));
}
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(all => all.length ? all[0].focus() : self.clients.openWindow('./')));
});
