// Google AdSense ads, in the spots marked data-ad-spot on the game pages (templates/game.html) and the draw pages
// (draw-pages.js). The spots sit between sections, away from the number picker, the simulator and the links between
// pages, so ads don't get in the way of using the page or invite accidental clicks.
import { ADSENSE_CLIENT, AD_SLOTS, IS_LOCAL } from './config.js'
import { el } from './dom.js'

const ADSENSE_SCRIPT_URL = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'

/** @type {Record<string, string>} The standard AdSense sizes each kind of spot uses, set in styles.css */
const AD_SIZES = {
  leaderboard: '728 × 90, or 320 × 100 on phones',
  rectangle: '300 × 250'
}

/**
 * The queue AdSense's script reads ad requests from. It can be used before the script has loaded.
 * @returns {object[]}
 */
const adsenseQueue = () => {
  const scope = /** @type {{ adsbygoogle?: object[] }} */ (/** @type {unknown} */ (globalThis))
  scope.adsbygoogle ??= []
  return scope.adsbygoogle
}

/** Loads AdSense's script, which fills each ad unit on the page */
const loadAdsense = () => {
  document.head.append(el('script', {
    async: true,
    src: `${ADSENSE_SCRIPT_URL}?client=${encodeURIComponent(ADSENSE_CLIENT)}`,
    crossorigin: 'anonymous'
  }))
}

/**
 * Fills each ad spot with an AdSense ad unit, if AdSense is set up in config.js. Otherwise the spots stay hidden,
 * except when running locally, where they show placeholders so the layout can be checked.
 */
export const setUpAds = () => {
  const spots = /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-ad-spot]'))
  let loaded = false

  for (const spot of spots) {
    const name = spot.dataset.adSpot ?? ''
    const size = spot.dataset.adSize ?? ''
    const slot = AD_SLOTS[name]

    if (ADSENSE_CLIENT && slot) {
      // Without data-ad-format, AdSense requests an ad of the exact size styles.css gives the unit for this screen
      spot.append(el('ins', { class: `adsbygoogle ad-unit ad-unit--${size}`, 'data-ad-client': ADSENSE_CLIENT, 'data-ad-slot': slot }))
      spot.hidden = false
      adsenseQueue().push({})

      if (!loaded) {
        loadAdsense()
        loaded = true
      }
    } else if (IS_LOCAL) {
      spot.append(el('div', { class: `ad-unit ad-unit--${size} ad-unit--placeholder` }, `Ad spot "${name}": ${AD_SIZES[size] ?? size}`))
      spot.hidden = false
    }
  }
}
