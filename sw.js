// Service worker do Hefesto Web — recebe push do Cloudflare Worker (Fase 7).
// Precisa estar registrado e a PWA instalada na tela inicial para o push funcionar no iOS.

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let dados = { title: 'Hefesto', body: 'Você tem um aviso novo.' }
  try {
    if (event.data) dados = { ...dados, ...event.data.json() }
  } catch (e) {
    if (event.data) dados.body = event.data.text()
  }

  event.waitUntil(
    self.registration.showNotification(dados.title, {
      body: dados.body,
      icon: './assets/icon-192.png',
      badge: './assets/icon-192.png',
      tag: dados.tag || 'hefesto',
      data: { url: dados.url || './' }
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const alvo = (event.notification.data && event.notification.data.url) || './'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
      for (const c of lista) {
        if ('focus' in c) { c.navigate(alvo); return c.focus() }
      }
      return self.clients.openWindow(alvo)
    })
  )
})
