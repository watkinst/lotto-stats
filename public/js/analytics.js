// Counts visits with Cloudflare Web Analytics, which uses no cookies and nothing that identifies a visitor (see the
// privacy policy). It's left out when running locally, so development doesn't count as visits.
import { ANALYTICS_TOKEN, IS_LOCAL } from './config.js'

const BEACON_URL = 'https://static.cloudflareinsights.com/beacon.min.js'

if (ANALYTICS_TOKEN && !IS_LOCAL) {
  const script = document.createElement('script')
  script.src = BEACON_URL
  script.defer = true
  script.dataset.cfBeacon = JSON.stringify({ token: ANALYTICS_TOKEN })
  document.head.append(script)
}
