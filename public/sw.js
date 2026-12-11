const CACHE_NAME = 'dayloop-shell-v1'

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(['./', './index.html', './icon.svg']))
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  // Only cache same-origin app shell requests; never intercept Supabase API calls
  if (url.origin !== self.location.origin) return

  if (event.request.mode === 'navigate') {
    const isAuthCallback =
      url.searchParams.has('code') ||
      url.searchParams.has('error') ||
      url.searchParams.has('token_hash') ||
      url.searchParams.get('type') === 'recovery'

    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (!isAuthCallback && res.ok) {
            const copy = res.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy))
          }
          return res
        })
        .catch(() => caches.match(event.request).then((m) => m || caches.match('./index.html')))
    )
  }
})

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
      icon: './icon.svg',
      badge: './icon.svg',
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
