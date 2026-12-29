// Added to the service worker: opens the right screen when a reminder is tapped,
// and shows reminders sent by the push server (step 5, part 2).
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of all) {
      if ('focus' in c) { await c.focus(); if ('navigate' in c) await c.navigate(url); return }
    }
    await self.clients.openWindow(url)
  })())
})

self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { title: 'Subwise', body: event.data && event.data.text() } }
  event.waitUntil(self.registration.showNotification(data.title || 'Subwise', {
    body: data.body || '', tag: data.id, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: data.url || '/notifications' },
  }))
})
