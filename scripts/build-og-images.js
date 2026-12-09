// Makes the preview images shown when a page is shared (Open Graph images): one for the home page and one for each
// game, in public/images/og/ for English and public/images/og/fr/ for French. Each is drawn as HTML and screenshotted with headless Chrome at 1200 × 630.
//
// The images are committed, so this only needs to run when a game or the design changes: `npm run og-images`.
// It needs Google Chrome. Set CHROME_PATH if it isn't in the usual place for macOS.
/** @import { Game } from '../public/js/games.js' */
/** @import { Language } from '../public/js/languages.js' */
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { SITE_URL } from '../public/js/config.js'
import { GAMES, localizeGame } from '../public/js/games.js'
import { LANGUAGES, LOCALES } from '../public/js/languages.js'
import { quickPick } from '../public/js/lotto.js'
import { setLanguage, t } from '../public/js/text.js'

const CHROME_PATH = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const OUTPUT = join(import.meta.dirname, '..', 'public', 'images', 'og')

/** @type {Record<Language, string>} Where each language's images go, within OUTPUT */
const FOLDERS = { en: '', fr: 'fr' }
const WIDTH = 1200
const HEIGHT = 630
const SITE_HOST = new URL(SITE_URL).host

/**
 * A seeded random number generator (mulberry32), so each image shows the same numbers every time it's made
 * @param {number} seed
 * @returns {() => number}
 */
const seededRandom = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/**
 * Escapes text for use in HTML
 * @param {string} text
 * @returns {string}
 */
const escapeHtml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

/**
 * A row of lottery balls, as on the site: white main numbers and a gold bonus number
 * @param {Game} game
 * @param {number} seed
 * @returns {string}
 */
const ballsHtml = (game, seed) => {
  const random = seededRandom(seed)
  const { numbers } = quickPick(game, random)
  const bonus = game.bonus.kind === 'separate'
    ? 1 + Math.floor(random() * game.bonus.maxNumber)
    : Array.from({ length: game.maxNumber }, (_, i) => i + 1).filter(n => !numbers.includes(n))[Math.floor(random() * (game.maxNumber - game.pickCount))]

  return `<div class="balls">${numbers.map(n => `<span class="ball">${n}</span>`).join('')}<span class="plus">+</span><span class="ball ball--bonus">${bonus}</span></div>`
}

/**
 * The HTML for one image
 * @param {object} content
 * @param {string} content.title
 * @param {string} content.subtitle
 * @param {string} content.middle HTML shown between the subtitle and the footer
 * @param {string} content.fact HTML shown at the bottom right
 * @param {Language} content.language
 * @returns {string}
 */
const imageHtml = ({ title, subtitle, middle, fact, language }) => `<!DOCTYPE html>
<html lang="${LOCALES[language]}">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; }
  html, body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; }
  body {
    display: flex;
    flex-direction: column;
    padding: 64px 72px 56px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    color: #f4f7fb;
    background:
      radial-gradient(700px 420px at 92% 0%, rgb(45 212 191 / 0.22), transparent 60%),
      radial-gradient(650px 420px at 0% 100%, rgb(56 132 255 / 0.24), transparent 60%),
      linear-gradient(160deg, #0b1526 0%, #0f1f38 100%);
  }
  .eyebrow { font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 22px; font-weight: 600; letter-spacing: 0.14em; color: #5eead4; }
  h1 { margin-top: 26px; font-size: 92px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.02; }
  .subtitle { margin-top: 18px; font-size: 34px; color: #a9b7cc; }
  .middle { margin-top: auto; margin-bottom: auto; }
  .balls { display: flex; gap: 16px; align-items: center; }
  .ball {
    display: grid; width: 84px; height: 84px; place-items: center; border-radius: 50%;
    font-size: 34px; font-weight: 800; color: #0f1f38;
    background: radial-gradient(circle at 32% 28%, #fff 0%, #eef2f7 38%, #b8c3d3 100%);
    box-shadow: 0 8px 18px rgb(0 0 0 / 0.4), inset 0 -4px 8px rgb(0 0 0 / 0.12);
  }
  .ball--bonus { color: #3a2400; background: radial-gradient(circle at 32% 28%, #fff6d6 0%, #fbbf24 45%, #c98a06 100%); }
  .plus { font-size: 44px; font-weight: 300; color: #a9b7cc; }
  .chips { display: flex; flex-wrap: wrap; gap: 14px; }
  .chip { padding: 12px 26px; border: 2px solid rgb(255 255 255 / 0.14); border-radius: 999px; font-size: 30px; font-weight: 700; background: rgb(255 255 255 / 0.05); }
  footer { display: flex; justify-content: space-between; align-items: baseline; font-size: 26px; color: #a9b7cc; }
  .brand { font-weight: 800; color: #f4f7fb; }
  .brand span { color: #5eead4; }
  .fact strong { color: #fbbf24; }
</style>
</head>
<body>
  <p class="eyebrow">${escapeHtml(t.ogImage.eyebrow)}</p>
  <h1>${escapeHtml(title)}</h1>
  <p class="subtitle">${escapeHtml(subtitle)}</p>
  <div class="middle">${middle}</div>
  <footer>
    <span><span class="brand">Lotto <span>Stats</span></span> · ${SITE_HOST}</span>
    <span class="fact">${fact}</span>
  </footer>
</body>
</html>`

/**
 * The images for one language
 * @param {Language} language
 * @returns {{ name: string, html: string }[]}
 */
const imagesIn = (language) => {
  setLanguage(language)
  const games = GAMES.map(game => localizeGame(game, language))

  return [
    {
      name: join(FOLDERS[language], 'home'),
      html: imageHtml({
        language,
        title: t.siteName,
        subtitle: t.ogImage.homeSubtitle,
        middle: `<div class="chips">${games.map(game => `<span class="chip">${escapeHtml(game.name)}</span>`).join('')}</div>`,
        fact: escapeHtml(t.ogImage.homeFact)
      })
    },
    // The same numbers in both languages, so the images match
    ...games.map((game, i) => ({
      name: join(FOLDERS[language], game.id),
      html: imageHtml({
        language,
        title: game.name,
        subtitle: t.ogImage.gameSubtitle,
        middle: ballsHtml(game, 2026 + i),
        fact: t.ogImage.jackpotOdds(escapeHtml(t.jackpotOdds(game)))
      })
    }))
  ]
}

const images = LANGUAGES.flatMap(imagesIn)

const run = promisify(execFile)
const work = await mkdtemp(join(tmpdir(), 'og-images-'))
for (const folder of Object.values(FOLDERS)) await mkdir(join(OUTPUT, folder), { recursive: true })

try {
  for (const { name, html } of images) {
    const page = join(work, `${name.replaceAll('/', '-')}.html`)
    const output = join(OUTPUT, `${name}.png`)
    await writeFile(page, html)

    await run(CHROME_PATH, [
      '--headless=new',
      `--user-data-dir=${join(work, 'profile')}`,
      '--no-first-run',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--window-size=${WIDTH},${HEIGHT}`,
      `--screenshot=${output}`,
      pathToFileURL(page).href
    ])

    console.log(`Wrote public/images/og/${name}.png`)
  }
} finally {
  await rm(work, { recursive: true, force: true })
}
