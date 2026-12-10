// The web app manifest, which tells a phone or browser the site's name, colours and icons when someone saves it to
// their home screen or installs it as an app. Each language has its own, which opens that language's home page.
// The build writes them to manifest.webmanifest and fr/manifest.webmanifest; the icons are made by build-icons.js.
/** @import { Language } from '../public/js/languages.js' */
import { GAMES, localizeGame } from '../public/js/games.js'
import { LOCALES } from '../public/js/languages.js'
import { TEXTS } from '../public/js/text.js'

/** The site's background, also the colour of the browser's bar on the pages (their theme-color) */
const BACKGROUND_COLOR = '#0b1526'

/** @type {Record<Language, string>} Each language's home page, from the site's root */
const START_URLS = { en: '/', fr: '/fr/' }

/** Where the manifest goes within each language's folder */
export const MANIFEST_FILE = 'manifest.webmanifest'

/**
 * The manifest for one language
 * @param {Language} language
 * @returns {Record<string, unknown>}
 */
export const manifest = (language) => {
  const text = TEXTS[language]

  return {
    // Each language is its own app, so saving one doesn't replace the other
    id: START_URLS[language],
    name: text.siteName,
    short_name: text.siteName,
    description: text.home.description(GAMES.map(game => localizeGame(game, language))),
    lang: LOCALES[language],
    dir: 'ltr',
    start_url: START_URLS[language],
    // Every page, so that switching languages stays in the app
    scope: '/',
    display: 'standalone',
    background_color: BACKGROUND_COLOR,
    theme_color: BACKGROUND_COLOR,
    icons: [
      { src: '/images/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/images/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/images/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  }
}
