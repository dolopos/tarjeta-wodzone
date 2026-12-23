// wodzone-tarjeta: guarda la tarjeta para que abra sin internet y muestra los avisos.
const CAJA = 'wodzone-3'
const COSAS = ['./', 'toro.png', 't-cuerpo.webp', 't-aro.webp', 't-arriba.webp', 't-abajo.webp', 't-ojos.webp', 'icono-192.png', 'icono-180.png', 'insignia.png', 'anton.woff2', 'bc500.woff2', 'bc700.woff2']
self.addEventListener('install', (e) => e.waitUntil(caches.open(CAJA).then((c) => c.addAll(COSAS)).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((l) => Promise.all(l.filter((k) => k.startsWith('wodzone-') && k !== CAJA && k !== 'wodzone-datos').map((k) => caches.delete(k))))
  .then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return
  // Abre al instante con lo guardado y por detras baja lo nuevo, que se ve la siguiente vez
  const llave = e.request.mode === 'navigate' ? './' : e.request
  const nuevo = fetch(e.request).then(async (r) => {
    if (r.ok) await (await caches.open(CAJA)).put(llave, r.clone())
    return r
  })
  e.waitUntil(nuevo.catch(() => {}))
  e.respondWith(caches.match(llave, { ignoreSearch: true }).then((r) => r || nuevo))
})
self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data.json() } catch { /* aviso sin texto */ }
  const tag = d.tipo || 'llegada'
  e.waitUntil(Promise.all([
    quitarAnterior(tag).then(() => self.registration.showNotification(d.titulo || 'WodZone CrossFit', {
      body: d.texto || 'Saca tu tarjeta.', icon: 'icono-192.png', badge: 'insignia.png', tag, renotify: true, lang: 'es-MX',
    })),
    anotar(),
  ]))
})
/** El iPhone no siempre reemplaza el aviso anterior: se quita aqui para que nunca se vean dos. */
async function quitarAnterior(tag) {
  try { for (const n of await self.registration.getNotifications({ tag })) n.close() } catch { /* se muestra igual */ }
}
/** Si llego un aviso, el celular ya quedo unido con el box. */
async function anotar() {
  await (await caches.open('wodzone-datos')).put('unida', new Response('1'))
  for (const v of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) v.postMessage('unida')
}
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil((async () => {
    const v = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find((x) => x.url.startsWith(self.registration.scope))
    return v ? v.focus() : self.clients.openWindow(self.registration.scope)
  })())
})
