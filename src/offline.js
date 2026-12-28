// build.py supplies V and FILES before this script.
const audioFiles = new Set(FILES.filter(path => path.startsWith('audio/')).map(path => new URL(path, self.registration.scope).href))

async function cacheAudio(cache, url) {
  const response = await fetch(url)
  if (response.status === 200 && !response.headers.get('content-type')?.includes('text/html')) {
    await cache.put(url, response)
    return true
  }
  return false
}

async function install() {
  const cache = await caches.open(V)
  await cache.addAll(FILES.filter(path => !path.startsWith('audio/')))
  // A missing recording should not prevent all other lessons from installing.
  const queue = [...audioFiles]
  await Promise.all(Array.from({ length: 10 }, async () => {
    while (queue.length) {
      const url = queue.pop()
      try {
        if (await cacheAudio(cache, url)) continue
      } catch { /* Retain the last working copy during a network failure. */ }
      const previous = await caches.match(url)
      if (previous?.status === 200) await cache.put(url, previous)
    }
  }))
  await self.skipWaiting()
}
self.addEventListener('install', event => event.waitUntil(install()))
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(k => k.startsWith('lisan-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())))

async function respond(request, url) {
  const cache = await caches.open(V)
  let response = await cache.match(url.href, { ignoreSearch: true })
  if (!response && audioFiles.has(url.href)) {
    if (await cacheAudio(cache, url.href)) response = await cache.match(url.href)
  }
  if (!response) return fetch(request)
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range'))
  if (!range || !(range[1] || range[2])) return response
  const data = await response.blob()
  const start = range[1] ? Number(range[1]) : Math.max(0, data.size - Number(range[2]))
  const end = range[1] && range[2] ? Math.min(Number(range[2]), data.size - 1) : data.size - 1
  if (start > end) return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + data.size}})
  return new Response(data.slice(start, end + 1, data.type), {status: 206, headers: {
    'Accept-Ranges': 'bytes', 'Content-Range': 'bytes ' + start + '-' + end + '/' + data.size,
    'Content-Length': String(end - start + 1), 'Content-Type': data.type
  }})
}
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== location.origin) return
  if (url.pathname === new URL(self.registration.scope).pathname) url.pathname += 'index.html'
  event.respondWith(respond(event.request, url))
})
