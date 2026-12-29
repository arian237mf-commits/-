// Generated from the same recordings as the single-file build.
const audioFiles = new Map(Object.entries(AUDIO_DIGESTS).map(([path, hash]) =>
  [new URL(path, self.registration.scope).href, hash]))

async function verified(response, url) {
  if (response?.status !== 200 || response.headers.get('content-type')?.includes('text/html')) return false
  const hash = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer())
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('') === audioFiles.get(url)
}

async function cacheAudio(cache, url) {
  const response = await fetch(url, {cache:'reload'})
  if (!await verified(response, url)) return false
  await cache.put(url, response)
  return true
}

async function checkBank(port) {
  const cache = await caches.open(V)
  const queue = [...audioFiles.keys()], missing = []
  let checked = 0, fixed = 0
  function report() { port.postMessage({checked, fixed, total:audioFiles.size, missing}) }
  await Promise.all(Array.from({length:5}, async () => {
    while (queue.length) {
      const url = queue.pop()
      try {
        if (!await verified(await cache.match(url), url)) {
          await cache.delete(url)
          if (!await cacheAudio(cache, url)) throw Error('audio')
          fixed++
        }
      } catch { missing.push(url.split('/').pop()) }
      if (++checked % 50 === 0) report()
    }
  }))
  report()
}
self.addEventListener('message', event => {
  const port = event.ports[0]
  if (event.data === 'verify-audio' && port) event.waitUntil(checkBank(port).catch(() => port.postMessage({error:true})))
})

async function install() {
  const cache = await caches.open(V)
  await cache.addAll(FILES.filter(path => !path.startsWith('audio/')))
  // A missing recording should not prevent all other lessons from installing.
  const queue = [...audioFiles.keys()]
  await Promise.all(Array.from({ length: 10 }, async () => {
    while (queue.length) {
      const url = queue.pop()
      try {
        if (await cacheAudio(cache, url)) continue
      } catch { /* Retain the last working copy during a network failure. */ }
      const previous = await caches.match(url)
      try {
        if (await verified(previous, url)) await cache.put(url, previous)
      } catch { /* Leave unavailable if the old copy is damaged or storage is full. */ }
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
    try {
      if (await cacheAudio(cache, url.href)) response = await cache.match(url.href)
      else return new Response(null, {status:502})
    } catch { return fetch(request) }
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
