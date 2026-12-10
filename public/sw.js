// The service worker, which lets the site open without a connection, showing the last results it loaded.
//
// Every request still goes to the network first, so a visitor who's online always gets the latest pages and results,
// exactly as without it. Each answer is also kept in the browser, and when the network can't be reached, the kept copy
// is used instead. Pages that were never opened fall back to the home page in the same language.
//
// It handles requests for the site itself and for the results server (named in the address it's registered with, see
// offline.js), and leaves everything else, such as ads, to the browser.

/** Changing the name starts a fresh copy, and the old one is deleted once this version takes over */
const CACHE_NAME = 'lotto-stats-v1'

// The host sends Vary: Origin, so a copy kept from a request without an Origin header wouldn't match a request with
// one, such as a script's. Only one copy of each address is kept, so the copies are looked up with ignoreVary.

/** The results server's origin, e.g. 'https://lottery-api.tdub.ca' */
const API_ORIGIN = new URL(self.location.href).searchParams.get('api') ?? ''

/**
 * Whether a request is one this worker keeps a copy of
 * @param {Request} request
 * @returns {boolean}
 */
const isHandled = (request) => {
  if (request.method !== 'GET') return false
  const { origin } = new URL(request.url)
  return origin === self.location.origin || origin === API_ORIGIN
}

/**
 * Keeps a copy of a successful answer
 * @param {Request | string} request
 * @param {Response} response
 * @returns {Promise<void>}
 */
const keep = async (request, response) => {
  if (!response.ok) return
  const cache = await caches.open(CACHE_NAME)
  await cache.put(request, response)
}

/**
 * The kept copy to use for a page that can't be loaded: the page itself, whatever its address's query (a shared
 * simulator link adds one), or else the home page in its language, or else the English one
 * @param {Request} request
 * @returns {Promise<Response | undefined>}
 */
const offlinePage = async (request) => {
  const cache = await caches.open(CACHE_NAME)
  const home = new URL(request.url).pathname.startsWith('/fr/') ? '/fr/' : '/'
  return (await cache.match(request, { ignoreSearch: true, ignoreVary: true })) ??
    (await cache.match(home, { ignoreVary: true })) ??
    cache.match('/', { ignoreVary: true })
}

/**
 * Asks the network, keeps a copy of the answer, and falls back to the kept copy when the network can't be reached
 * @param {FetchEvent} event
 * @returns {Promise<Response>}
 */
const networkFirst = async (event) => {
  const { request } = event

  try {
    const response = await fetch(request)
    event.waitUntil(keep(request, response.clone()))
    return response
  } catch (error) {
    const kept = request.mode === 'navigate' ? await offlinePage(request) : await caches.match(request, { ignoreVary: true })
    if (kept) return kept
    throw error
  }
}

self.addEventListener('install', () => {
  self.skipWaiting()
})

// Deletes copies made by earlier versions, and starts handling the pages that are already open
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name => name !== CACHE_NAME).map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  if (isHandled(event.request)) event.respondWith(networkFirst(event))
})

// A page sends the addresses of everything it loaded before this worker was handling it, the first time it's
// opened, so that page works offline too. They usually come from the browser's own cache, so this costs little.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'keep' || !Array.isArray(event.data.urls)) return

  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)
    for (const url of event.data.urls) {
      if (typeof url !== 'string' || !isHandled(new Request(url)) || await cache.match(url, { ignoreVary: true })) continue
      try {
        await keep(url, await fetch(url))
      } catch {
        // Not reachable now; it's kept the next time it loads
      }
    }
  })())
})
