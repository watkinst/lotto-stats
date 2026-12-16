const LOCAL_HOSTNAMES = ['localhost', '127.0.0.1']

/** Where the site is published, for the addresses search engines and shared links use. No trailing slash. */
export const SITE_URL = 'https://lottery.tdub.ca'

/** Whether the page is running locally, for development */
export const IS_LOCAL = LOCAL_HOSTNAMES.includes(globalThis.location?.hostname)

/** The Atlantic Lottery API proxy: a local copy during development, otherwise the hosted one */
export const API_BASE_URL = IS_LOCAL ? 'http://localhost:3001' : 'https://lottery-api.tdub.ca'

// Long enough to cover a hosting platform waking the proxy from sleep
export const REQUEST_TIMEOUT_MS = 60 * 1000

// Google AdSense. Until these are filled in, no ads load: the ad spots stay hidden, or show as placeholders when
// running locally. ADSENSE_CLIENT is the publisher ID from AdSense (Account → Account information), and each
// spot needs the ID of a display ad unit created for it in AdSense (Ads → By ad unit), with its size set to
// Responsive. styles.css gives each spot an exact standard size for the screen, which AdSense uses.

/**
 * The site's Cloudflare Web Analytics token, from the snippet Cloudflare gives for the site. It isn't a secret: it
 * only lets pages report visits. Empty to count nothing.
 */
export const ANALYTICS_TOKEN = '4e3d3186ef8c4825b37b6118c65fb0b3'

/**
 * The site's Umami website ID, from the tracking code Umami gives for the site (Settings → Websites). It isn't a
 * secret: it only lets pages report visits. Empty to count nothing.
 */
export const UMAMI_WEBSITE_ID = '6f7f8233-ed6a-40ad-8afc-1cd0cc95eb37'

/** e.g. 'ca-pub-1234567890123456' */
export const ADSENSE_CLIENT = 'ca-pub-4988291228335260'

/** @type {Record<string, string>} Ad unit IDs, e.g. '1234567890', for the spots marked data-ad-spot on the pages */
export const AD_SLOTS = {
  top: '', // Leaderboard: 728 × 90, or 320 × 100 on phones
  middle: '', // Leaderboard: 728 × 90, or 320 × 100 on phones
  faq: '', // Medium rectangle: 300 × 250
  draw: '' // On each draw's page. Leaderboard: 728 × 90, or 320 × 100 on phones
}
