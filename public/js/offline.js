// Starts the service worker (sw.js), which lets the site open without a connection, on every page that loads this.
import { API_BASE_URL } from './config.js'

const ORIGINS = [location.origin, new URL(API_BASE_URL).origin]

/**
 * The addresses the service worker keeps a copy of, without the part after # (a page's sections share one copy)
 * @param {string[]} urls
 * @returns {string[]}
 */
const keepable = (urls) => [...new Set(urls.map(url => url.split('#')[0]))].filter(url => ORIGINS.includes(new URL(url).origin))

/**
 * Registers the service worker. The first time, the page loaded before the worker was running, so the page sends it
 * the addresses of the page and of everything it loads, as it loads them, for the worker to keep. It also sends the
 * home page in the page's language, which is where the app saved to a home screen opens, and the simulator's script,
 * which only loads when the simulator is started.
 */
const startOfflineSupport = async () => {
  if (!('serviceWorker' in navigator)) return

  const firstTime = !navigator.serviceWorker.controller
  const params = new URLSearchParams({ api: new URL(API_BASE_URL).origin })

  try {
    await navigator.serviceWorker.register(`/sw.js?${params}`)
  } catch (error) {
    console.warn("Couldn't start offline support:", error)
    return
  }

  if (!firstTime) return

  const { active } = await navigator.serviceWorker.ready
  /** @param {string[]} urls */
  const keep = (urls) => active?.postMessage({ type: 'keep', urls: keepable(urls) })

  keep([
    location.href,
    new URL(document.documentElement.lang.startsWith('fr') ? '/fr/' : '/', location.origin).href,
    new URL('./simulator-worker.js', import.meta.url).href
  ])

  // buffered: true includes what had already loaded. The results load later, so it keeps listening.
  new PerformanceObserver(list => keep(list.getEntries().map(entry => entry.name)))
    .observe({ type: 'resource', buffered: true })
}

startOfflineSupport()
