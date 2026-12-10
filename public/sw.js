self.addEventListener('push', (event) => {
  if (!event.data) return
  let payload = { title: 'DayLoop Reminder', body: 'Time for your habit!', url: '/dayloop/' }
  try {
    payload = { ...payload, ...event.data.json() }
  } catch {
    payload.body = event.data.text()
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/dayloop/favicon.svg',
      badge: '/dayloop/favicon.svg',
      data: { url: payload.url || '/dayloop/' },
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const targetUrl = event.notification.data?.url || '/dayloop/'
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) return client.focus()
      }
      if (clients.openWindow) return clients.openWindow(targetUrl)
    })
  )
})
