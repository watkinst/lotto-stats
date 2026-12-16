// Counts visits with Cloudflare Web Analytics and Umami, neither of which uses cookies or anything that identifies a
// visitor (see the privacy policy). Cloudflare also measures how quickly pages load, and Umami shows visits as they
// happen. Both are left out when running locally, so development doesn't count as visits.
import { ANALYTICS_TOKEN, IS_LOCAL, SITE_URL, UMAMI_WEBSITE_ID } from './config.js'

const BEACON_URL = 'https://static.cloudflareinsights.com/beacon.min.js'
const UMAMI_URL = 'https://cloud.umami.is/script.js'

/**
 * Adds a script that loads after the page has been read.
 * @param {string} src The script's address
 * @param {Record<string, string>} data Its data- attributes, by dataset name
 */
const addScript = (src, data) => {
  const script = document.createElement('script')
  script.src = src
  script.defer = true
  Object.assign(script.dataset, data)
  document.head.append(script)
}

if (!IS_LOCAL) {
  if (ANALYTICS_TOKEN) addScript(BEACON_URL, { cfBeacon: JSON.stringify({ token: ANALYTICS_TOKEN }) })
  // data-domains keeps Umami from counting copies of the site served anywhere else, such as the host's own address
  if (UMAMI_WEBSITE_ID) addScript(UMAMI_URL, { websiteId: UMAMI_WEBSITE_ID, domains: new URL(SITE_URL).hostname })
}
