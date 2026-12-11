// Writes the home page, a page for each game, the About and privacy pages, the guides, the page for missing addresses
// (404.html), the sitemap and the web app manifests (see manifest.js) into public/, from the templates in templates/,
// the game definitions in public/js/games.js and the text in public/js/text/. The About and privacy pages' and the
// guides' text is written by hand, in templates/prose/. Each page is written in English, at the site's root, and in
// French, under fr/; 404.html has both languages on one page.
// Each game gets its own page so that search engines see its title, headings and text without running any JavaScript.
// Each page's head also has structured data for search engines (see structured-data.js), and the sitemap dates each
// game page with its latest draw.
//
// Each game's page also holds its latest results: the winning numbers, the next jackpot, how often each number was
// drawn, the prizes won and the Atlantic Canada winners. The build gets them from the proxy and renders them with the
// same views the browser uses, so search engines and link previews see them too. The page's script then updates
// them as usual. If the proxy can't be reached or its results look wrong, the build fails rather than write pages
// without them, so the host keeps serving the last good version.
//
// The pages aren't committed: the host runs this on every deploy (`npm run build`), and a scheduled GitHub Action
// redeploys after each draw. Run it locally before `npm run dev`, which does so for you.
/** @import { Game } from '../public/js/games.js' */
/** @import { Language } from '../public/js/languages.js' */
/** @import { Draw } from '../public/js/types.js' */
/** @import { LatestNumbers, NextJackpot } from '../public/js/text/en.js' */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { getLatestDraw, getLatestTwist, getRecentDraws } from '../public/js/api.js'
import { API_BASE_URL, SITE_URL } from '../public/js/config.js'
import { formatDayDate, formatLongDate, formatMillions, formatShortDate } from '../public/js/format.js'
import { GAMES, localizeGame } from '../public/js/games.js'
import { LANGUAGES, LOCALES } from '../public/js/languages.js'
import { setLanguage, t, TEXTS } from '../public/js/text.js'
import { renderAtlanticWinners } from '../public/js/views/atlantic.js'
import { renderLatest } from '../public/js/views/latest.js'
import { renderFrequency, renderPrizes } from '../public/js/views/statistics.js'
import { htmlOf, installStaticDocument, staticContainer, styleOf } from './static-dom.js'
import { MANIFEST_FILE, manifest } from './manifest.js'
import { importedModules } from './module-graph.js'
import { previewSvg, renderPng } from './preview-images.js'
import { breadcrumbData, faqData, jsonLdHtml, websiteData } from './structured-data.js'

const ROOT = join(import.meta.dirname, '..')
const PUBLIC = join(ROOT, 'public')
const TEMPLATES = join(ROOT, 'templates')
const OG_IMAGE_WIDTH = 1200
const OG_IMAGE_HEIGHT = 630
/** Where the preview images drawn with the latest numbers go, from the site's root (see preview-images.js) */
const DRAWN_IMAGES = 'images/og/draws'

/** @type {Record<Language, string>} Where each language's pages are, from the site's root */
const PREFIXES = { en: '', fr: 'fr/' }

/** Who the footer's copyright notice names, and the year the site was first published */
const COPYRIGHT_OWNER = 'Trevor Watkinson'
const COPYRIGHT_START = 2026

/** The guides, written by hand in templates/prose/ like the pages below, and listed on the home page */
const GUIDES = /** @type {const} */ (['odds', 'jackpot', 'hotCold'])

/** The pages written by hand in templates/prose/, one file per language, e.g. about.fr.html */
const PROSE_PAGES = /** @type {const} */ (['privacy', 'about', ...GUIDES])

/** @typedef {typeof PROSE_PAGES[number]} ProsePage */

/**
 * A page's path in each language, within that language's folder
 * @param {string} path The same in both languages, e.g. 'lotto-649/'
 * @returns {Record<Language, string>}
 */
const samePath = (path) => ({ en: path, fr: path })

/**
 * A prose page's path in each language, within that language's folder
 * @param {ProsePage} page
 * @returns {Record<Language, string>} e.g. { en: 'about.html', fr: 'a-propos.html' }
 */
const prosePaths = (page) => ({ en: TEXTS.en.prosePages[page].path, fr: TEXTS.fr.prosePages[page].path })

/**
 * A page's full address
 * @param {Language} language
 * @param {string} path The page's path within that language's folder, e.g. 'lotto-649/'
 * @returns {string}
 */
const pageUrl = (language, path) => `${SITE_URL}/${PREFIXES[language]}${path}`

/**
 * The breadcrumbs from the home page to a page, in the current language
 * @param {Language} language
 * @param {string} name The page's name
 * @param {string} path The page's path within that language's folder
 * @returns {Record<string, unknown>}
 */
const breadcrumbsTo = (language, name, path) => breadcrumbData([
  { name: t.siteName, url: pageUrl(language, '') },
  { name, url: pageUrl(language, path) }
])

/**
 * Escapes text for use in HTML, including in attribute values
 * @param {string | number} text
 * @returns {string}
 */
const escapeHtml = (text) => String(text)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')

/**
 * Fills in a template's placeholders: {{name}} with escaped text, and {{{name}}} with HTML as is. A name can be a
 * path into an object, e.g. {{t.heading}}.
 * @param {string} template
 * @param {Record<string, unknown>} values
 * @returns {string}
 * @throws {Error} If the template uses a placeholder that has no text
 */
const fill = (template, values) => template.replace(/\{\{(\{?)([\w.]+)\}?\}\}/g, (_match, raw, name) => {
  /** @type {unknown} */
  const value = name.split('.').reduce((/** @type {any} */ object, /** @type {string} */ key) => object?.[key], values)
  if (typeof value !== 'string' && typeof value !== 'number') throw new Error(`No text for the template placeholder ${name}`)
  return raw ? String(value) : escapeHtml(value)
})

/**
 * Indents each line of some HTML
 * @param {string} html
 * @param {number} spaces
 * @returns {string}
 */
const indent = (html, spaces) => html.split('\n').map(line => line ? ' '.repeat(spaces) + line : line).join('\n')

/**
 * The other language
 * @param {Language} language
 * @returns {Language}
 */
const otherLanguage = (language) => language === 'en' ? 'fr' : 'en'

/**
 * The tags that tell search engines a page's one true address and its other languages, and describe it for
 * shared links
 * @param {object} page
 * @param {Language} page.language
 * @param {Record<Language, string>} page.paths The page's path in each language, within that language's folder
 * @param {string} page.title
 * @param {string} page.description
 * @param {string} page.image The preview image's path from the site's root
 * @param {string} page.imageAlt
 * @param {Record<string, unknown>[]} [page.structuredData] What the page is, for search engines: see structured-data.js
 * @returns {string}
 */
const headHtml = ({ language, paths, title, description, image, imageAlt, structuredData = [] }) => {
  /** @param {Language} lang */
  const url = (lang) => pageUrl(lang, paths[lang])

  return indent([
    `<link rel="canonical" href="${escapeHtml(url(language))}">`,
    ...LANGUAGES.map(lang => `<link rel="alternate" hreflang="${LOCALES[lang]}" href="${escapeHtml(url(lang))}">`),
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(url('en'))}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${escapeHtml(t.siteName)}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(url(language))}">`,
    `<meta property="og:image" content="${escapeHtml(`${SITE_URL}/${image}`)}">`,
    `<meta property="og:image:width" content="${OG_IMAGE_WIDTH}">`,
    `<meta property="og:image:height" content="${OG_IMAGE_HEIGHT}">`,
    `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}">`,
    `<meta property="og:locale" content="${TEXTS[language].page.ogLocale}">`,
    `<meta property="og:locale:alternate" content="${TEXTS[otherLanguage(language)].page.ogLocale}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    ...structuredData.map(jsonLdHtml)
  ].join('\n'), 2)
}

/**
 * A link to the same page in the other language
 * @param {Language} language The page's language
 * @param {string} root The path from the page to the site's root, e.g. '../'
 * @param {Record<Language, string>} paths The page's path in each language, within that language's folder
 * @returns {string}
 */
const languageSwitchHtml = (language, root, paths) => {
  const other = otherLanguage(language)

  return indent(`<nav class="language-switch" aria-label="${escapeHtml(t.page.languageNav)}">
  <a href="${root}${PREFIXES[other]}${paths[other]}" lang="${LOCALES[other]}" hreflang="${LOCALES[other]}">${escapeHtml(TEXTS[other].language)}</a>
</nav>`, 6)
}

/**
 * The years for the copyright notice, from when the site was first published to the year it's built
 * @param {number} [year] The current year
 * @returns {string} e.g. '2026' or '2026–2028'
 */
const copyrightYears = (year = new Date().getFullYear()) => year > COPYRIGHT_START ? `${COPYRIGHT_START}–${year}` : String(COPYRIGHT_START)

/**
 * The page footer
 * @param {Language} language
 * @param {string} root The path from the page to the site's root, e.g. '../'
 * @returns {string}
 */
const footerHtml = (language, root) => {
  // The home page in the page's language. From a page at the site's root, that's './', not ''.
  const home = `${root}${PREFIXES[language]}` || './'

  return indent(`<footer class="site-footer">
  <div class="container">
    <p>${escapeHtml(t.tagline)}. ${escapeHtml(t.page.notAffiliated)}</p>
    <p>
      <a href="${home}#guides">${escapeHtml(t.page.guides)}</a> ·
      <a href="${root}${PREFIXES[language]}${t.prosePages.about.path}">${escapeHtml(t.prosePages.about.name)}</a> ·
      <a href="${root}${PREFIXES[language]}${t.prosePages.privacy.path}">${escapeHtml(t.prosePages.privacy.name)}</a> ·
      <a href="https://github.com/watkinst/lotto-stats">${escapeHtml(t.page.sourceCode)}</a> ·
      <a href="https://github.com/watkinst/atlantic-lottery-node-proxy-server">${escapeHtml(t.page.proxy)}</a>
    </p>
    <p>© ${copyrightYears()} ${COPYRIGHT_OWNER}</p>
  </div>
</footer>`, 2)
}

/**
 * @typedef {object} Results A game's results, as the page's script gets them from the proxy
 * @property {Draw} latest
 * @property {Draw[]} draws Every draw the proxy has, newest first
 * @property {Draw | null} twist The latest draw of the game's Twist add-on, or null if it has none or it couldn't be loaded
 */

/**
 * Checks that a draw has the numbers the game draws
 * @param {Game} game
 * @param {Draw} draw
 * @returns {boolean}
 */
const isComplete = (game, draw) => draw?.draw?.winning_numbers?.length === game.pickCount && typeof draw.draw_date === 'string'

/**
 * Gets a game's results from the proxy
 * @param {Game} game
 * @returns {Promise<Results>}
 * @throws {Error} If they can't be loaded, or a draw is missing its numbers
 */
const loadResults = async (game) => {
  const [latest, draws, twist] = await Promise.all([getLatestDraw(game), getRecentDraws(game), getLatestTwist(game)])

  if (!isComplete(game, latest)) throw new Error(`The latest ${game.name} draw has no winning numbers`)
  if (!draws.length || !draws.every(draw => isComplete(game, draw))) throw new Error(`Some past ${game.name} draws have no winning numbers`)

  return { latest, draws, twist }
}

/**
 * Renders a game's results in the current language, with the views the page's script uses
 * @param {Game} game Localized
 * @param {Results} results
 * @returns {Record<string, string>} HTML for each of the template's result placeholders
 */
const resultsHtml = (game, { latest, draws, twist }) => {
  const latestDraw = staticContainer()
  const chart = staticContainer()
  const hotCold = staticContainer()
  const prizeRows = staticContainer('tbody')
  const prizeTotals = staticContainer('tfoot')
  const atlantic = staticContainer()

  renderLatest(latestDraw, game, latest, { live: false, twist })
  // Counted from the main draw, with no numbers picked, as the page first shows it
  renderFrequency({ chart, hotCold }, game, draws, 'main', { numbers: new Set(), bonus: null })
  renderPrizes(prizeRows, prizeTotals, game, draws)
  renderAtlanticWinners(atlantic, game, draws)

  return {
    latestDrawDate: latest.draw_date.slice(0, 10),
    latestHtml: htmlOf(latestDraw),
    statisticsIntro: t.statisticsIntro(game, draws.length, formatShortDate(draws.at(-1)?.draw_date ?? ''), formatShortDate(draws[0]?.draw_date ?? '')),
    frequencyChartStyle: styleOf(chart),
    frequencyChartHtml: htmlOf(chart),
    hotColdHtml: htmlOf(hotCold),
    prizeRowsHtml: htmlOf(prizeRows),
    prizeTotalsHtml: htmlOf(prizeTotals),
    atlanticHtml: htmlOf(atlantic)
  }
}

/**
 * Builds a game's page in the current language
 * @param {string} template
 * @param {Language} language
 * @param {Game} englishGame
 * @param {Results} results
 * @param {string | null} image Its preview image with the latest numbers, from the site's root, or null to use the
 *   game's fixed image
 * @returns {string}
 */
const gamePage = (template, language, englishGame, results, image) => {
  const game = localizeGame(englishGame, language)
  const latest = latestNumbers(results)
  const text = t.gamePage(game, nextJackpot(game, results), latest)
  const root = language === 'en' ? '../' : '../../'
  const path = `${game.id}/`
  const note = t.checkerNote(game)

  return fill(template, {
    ...resultsHtml(game, results),
    t: text,
    p: t.page,
    lang: LOCALES[language],
    root,
    manifestPath: `${PREFIXES[language]}${MANIFEST_FILE}`,
    siteName: t.siteName,
    homeHref: '../',
    gameId: game.id,
    modulePreloadHtml: GAME_MODULES.map(path => `  <link rel="modulepreload" href="${root}js/${path}">`).join('\n'),
    socialHtml: headHtml({
      language,
      paths: samePath(path),
      title: text.ogTitle,
      description: text.description,
      image: image ?? `images/og/${PREFIXES[language]}${game.id}.png`,
      imageAlt: image ? t.latest.shareText(game, latest.date, latest.numbers, latest.bonus) : text.imageAlt,
      structuredData: [breadcrumbsTo(language, game.name, path), faqData(t.faq(game))]
    }),
    languageSwitchHtml: languageSwitchHtml(language, root, samePath(path)),
    tabsHtml: indent(GAMES.map(other =>
      `<a class="game-tabs__tab" href="../${other.id}/"${other === englishGame ? ' aria-current="page"' : ''}>${escapeHtml(localizeGame(other, language).name)}</a>`
    ).join('\n'), 10),
    bonusName: game.bonusName,
    bonusHiddenAttribute: game.bonus.kind === 'separate' ? '' : ' hidden',
    checkerNoteHtml: note ? indent(`<p class="section__intro">${escapeHtml(note)}</p>`, 8) : '',
    frequencyHiddenAttribute: game.extraDraws.length ? '' : ' hidden',
    faqHtml: indent(t.faq(game).map(({ question, answer }) => `<details>
  <summary>${escapeHtml(question)}</summary>
  <p>${escapeHtml(answer)}</p>
</details>`).join('\n\n'), 10),
    footerHtml: footerHtml(language, root)
  })
}

/**
 * The next draw's jackpot, in the current language, for a game whose jackpot grows from draw to draw. Lotto 6/49's
 * Gold Ball jackpot is the one that grows; its classic jackpot is always $5 million.
 * @param {Game} game
 * @param {Results} results
 * @returns {NextJackpot | null} null for a game whose jackpot doesn't change, or if the next draw isn't known yet
 */
const nextJackpot = (game, { latest }) => {
  const next = latest.next_draw
  if (!game.growingJackpot || !next?.jackpot) return null

  return { amount: formatMillions(next.jackpot), date: formatLongDate(next.draw_date), goldBall: Boolean(next.classic_jackpot) }
}

/**
 * The latest draw's winning numbers, in the current language
 * @param {Results} results
 * @returns {LatestNumbers}
 */
const latestNumbers = ({ latest }) => ({
  date: formatLongDate(latest.draw_date),
  // The results have the numbers as text, e.g. '07'
  numbers: latest.draw.winning_numbers.map(Number),
  bonus: latest.draw.bonus_number ? Number(latest.draw.bonus_number) : null
})

/**
 * Draws a game page's preview image with the latest winning numbers, in the current language. The file is named
 * after the draw, so apps that remember a preview by its address show each new draw's.
 * @param {Language} language
 * @param {Game} englishGame
 * @param {Results} results
 * @returns {Promise<string | null>} The image's path from the site's root, or null if it couldn't be drawn, in which
 *   case the page uses the game's fixed image
 */
const drawPreviewImage = async (language, englishGame, results) => {
  const game = localizeGame(englishGame, language)
  const { date, numbers, bonus } = latestNumbers(results)
  const jackpot = nextJackpot(game, results)
  const path = `${DRAWN_IMAGES}/${PREFIXES[language]}${game.id}-${results.latest.draw_date.slice(0, 10)}.png`

  try {
    const png = await renderPng(previewSvg({
      game,
      subtitle: t.ogImage.drawSubtitle(date),
      numbers,
      bonus,
      fact: jackpot ? t.ogImage.nextJackpot(jackpot.amount, jackpot.goldBall) : t.ogImage.jackpotOdds(t.jackpotOdds(game))
    }))
    await mkdir(dirname(join(PUBLIC, path)), { recursive: true })
    await writeFile(join(PUBLIC, path), png)
    return path
  } catch (error) {
    console.warn(`Couldn't draw the preview image for ${game.name}, so its page uses the fixed one:`, error)
    return null
  }
}

/**
 * The prize a game's home page card shows for its next draw: the jackpot, Lotto 6/49's Gold Ball jackpot (its
 * classic jackpot is always $5 million), or Daily Grand's top prize, which is paid over time
 * @param {Language} language
 * @param {Results} results
 * @returns {{ label: string, amount: string, date: string } | null} null if the next draw isn't known yet
 */
const nextPrize = (language, { latest }) => {
  const next = latest.next_draw
  if (!next) return null

  // Kept on one line, e.g. 'Sat, Dec 12' rather than 'Sat, Dec' and '12'
  const date = formatDayDate(next.draw_date).replaceAll(' ', '\u00a0')
  const topPrize = language === 'fr' ? next.guaranteed_prize_french : next.guaranteed_prize_english
  if (next.classic_jackpot) return { label: t.latest.goldBallJackpot, amount: formatMillions(next.jackpot), date }
  if (topPrize) return { label: t.latest.topPrize, amount: topPrize, date }
  if (next.jackpot) return { label: t.latest.jackpot, amount: formatMillions(next.jackpot), date }
  return null
}

/**
 * The part of a home page card about the game's next draw. Empty when it isn't known, so the cards' rows still line
 * up.
 * @param {Language} language
 * @param {Results} results
 * @returns {string}
 */
const nextDrawHtml = (language, results) => {
  const prize = nextPrize(language, results)
  if (!prize) return '<div class="game-card__next"></div>'

  return `<div class="game-card__next">
  <p class="game-card__prize-label">${escapeHtml(prize.label)}</p>
  <p class="game-card__prize">${escapeHtml(prize.amount)}</p>
  <p class="game-card__date">${escapeHtml(t.home.nextDraw(prize.date))}</p>
</div>`
}

/**
 * Builds the home page in the current language
 * @param {string} template
 * @param {Language} language
 * @param {Map<Game, Results>} results Each game's, for its next draw
 * @returns {string}
 */
const homePage = (template, language, results) => {
  const games = GAMES.map(game => localizeGame(game, language))
  const root = language === 'en' ? '' : '../'
  const { home } = t

  return fill(template, {
    t: home,
    p: t.page,
    lang: LOCALES[language],
    root,
    manifestPath: `${PREFIXES[language]}${MANIFEST_FILE}`,
    siteName: t.siteName,
    title: home.title,
    description: home.description(games),
    socialHtml: headHtml({
      language,
      paths: samePath(''),
      title: home.title,
      description: home.description(games),
      image: `images/og/${PREFIXES[language]}home.png`,
      imageAlt: home.imageAlt,
      structuredData: [websiteData({ name: t.siteName, url: pageUrl(language, ''), locale: LOCALES[language] })]
    }),
    languageSwitchHtml: languageSwitchHtml(language, root, samePath('')),
    gameCardsHtml: indent(games.map((game, i) => `<a class="game-card" href="${game.id}/">
  <h3 class="game-card__name">${escapeHtml(game.name)}</h3>
${indent(nextDrawHtml(language, /** @type {Results} */ (results.get(GAMES[i]))), 2)}
  <p class="game-card__description">${escapeHtml(game.description)}</p>
  <dl class="game-card__facts">
    <div><dt>${escapeHtml(home.drawn)}</dt><dd>${escapeHtml(game.drawDays)}</dd></div>
    <div><dt>${escapeHtml(home.jackpotOdds)}</dt><dd>${escapeHtml(t.jackpotOdds(game))}</dd></div>
  </dl>
  <span class="game-card__link">${escapeHtml(home.seeResults)} <span aria-hidden="true">→</span></span>
</a>`).join('\n'), 10),
    featuresHtml: indent(home.features.map(feature => `<li class="feature">
  <h3 class="feature__name">${escapeHtml(feature.name)}</h3>
  <p class="feature__description">${escapeHtml(feature.description)}</p>
</li>`).join('\n'), 10),
    guidesHtml: indent(GUIDES.map(guide => `<li class="feature">
  <h3 class="feature__name"><a href="${t.prosePages[guide].path}">${escapeHtml(t.prosePages[guide].name)}</a></h3>
  <p class="feature__description">${escapeHtml(t.prosePages[guide].description)}</p>
</li>`).join('\n'), 10),
    footerHtml: footerHtml(language, root)
  })
}

/**
 * Builds the page shown for an address with nothing at it. The host serves it at whatever address was asked for, so
 * its links start at the site's root, and it has both languages on it, English first, since it can't tell which one
 * the visitor reads.
 * @param {string} template
 * @returns {string}
 */
const notFoundPage = (template) => {
  const parts = LANGUAGES.map((language, index) => {
    setLanguage(language)
    const { notFound } = t
    const heading = index === 0 ? 'h1' : 'h2'
    const links = [
      `<a class="game-tabs__tab" href="/${PREFIXES[language]}">${escapeHtml(notFound.home)}</a>`,
      ...GAMES.map(game =>
        `<a class="game-tabs__tab" href="/${PREFIXES[language]}${game.id}/">${escapeHtml(localizeGame(game, language).name)}</a>`)
    ]

    return indent(`<section class="not-found__part" lang="${LOCALES[language]}">
  <${heading} class="hero__title">${escapeHtml(notFound.heading)}</${heading}>
  <p class="hero__intro">${escapeHtml(notFound.intro)}</p>
  <nav class="game-tabs" aria-label="${escapeHtml(notFound.nav)}">
${indent(links.join('\n'), 4)}
  </nav>
</section>`, 6)
  })

  setLanguage('en')

  return fill(template, {
    p: t.page,
    lang: LOCALES.en,
    siteName: t.siteName,
    title: `${LANGUAGES.map(language => TEXTS[language].notFound.heading).join(' · ')} | ${t.siteName}`,
    partsHtml: parts.join('\n\n'),
    footerHtml: footerHtml('en', '/')
  })
}

/**
 * Builds a page written by hand in templates/prose/, in the current language, with the site's header and footer
 * @param {string} template The prose pages' shared template
 * @param {string} article The page's own text, as HTML
 * @param {Language} language
 * @param {ProsePage} page
 * @returns {string}
 */
const prosePage = (template, article, language, page) => {
  const root = language === 'en' ? '' : '../'
  const paths = prosePaths(page)
  const { name, title, description } = t.prosePages[page]
  const otherGuides = GUIDES.filter(guide => guide !== page)
  // A guide ends with links to the others
  const moreGuidesHtml = otherGuides.length < GUIDES.length ? `

<h2>${escapeHtml(t.page.moreGuides)}</h2>
<ul>
${otherGuides.map(guide => `  <li><a href="${t.prosePages[guide].path}">${escapeHtml(t.prosePages[guide].name)}</a></li>`).join('\n')}
</ul>` : ''

  return fill(template, {
    p: t.page,
    lang: LOCALES[language],
    root,
    manifestPath: `${PREFIXES[language]}${MANIFEST_FILE}`,
    siteName: t.siteName,
    title,
    description,
    socialHtml: headHtml({
      language,
      paths,
      title,
      description,
      image: `images/og/${PREFIXES[language]}home.png`,
      imageAlt: t.home.imageAlt,
      structuredData: [breadcrumbsTo(language, name, paths[language])]
    }),
    languageSwitchHtml: languageSwitchHtml(language, root, paths),
    articleHtml: fill(article, { privacyHref: t.prosePages.privacy.path }).trimEnd() + indent(moreGuidesHtml, 6),
    footerHtml: footerHtml(language, root)
  })
}

/**
 * Lists every page for search engines, with each page's other language. A game page's entry is dated with its latest
 * draw, the last time its content changed, so search engines know to fetch it again after a draw; the home page's,
 * whose cards show each game's next draw, with the latest draw of any game. The other pages have no date, since the
 * build can't tell when their content last changed, and a wrong date is worse than none.
 * @param {Map<Game, Results>} results Each game's results
 * @returns {string}
 */
const sitemap = (results) => {
  const latestDraws = GAMES.map(game => results.get(game)?.latest.draw_date.slice(0, 10) ?? '')
  // The dates are YYYY-MM-DD, so the latest sorts last
  const latestOfAll = latestDraws.toSorted().at(-1) || undefined

  /** @type {{ paths: Record<Language, string>, lastmod?: string }[]} Each page's path in each language */
  const pages = [
    { paths: { en: '', fr: 'fr/' }, lastmod: latestOfAll },
    ...GAMES.map((game, i) => ({
      paths: { en: `${game.id}/`, fr: `fr/${game.id}/` },
      lastmod: latestDraws[i] || undefined
    })),
    ...PROSE_PAGES.map(page => {
      const paths = prosePaths(page)
      return { paths: { en: paths.en, fr: `fr/${paths.fr}` } }
    })
  ]

  const entries = pages.flatMap(({ paths, lastmod }) => LANGUAGES.map(language => [
    '  <url>',
    `    <loc>${escapeHtml(`${SITE_URL}/${paths[language]}`)}</loc>`,
    ...lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : [],
    ...LANGUAGES.map(lang => `    <xhtml:link rel="alternate" hreflang="${LOCALES[lang]}" href="${escapeHtml(`${SITE_URL}/${paths[lang]}`)}"/>`),
    '  </url>'
  ].join('\n')))

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`
}

installStaticDocument()

const [gameTemplate, homeTemplate, notFoundTemplate, proseTemplate] = await Promise.all(
  ['game.html', 'home.html', '404.html', 'prose.html'].map(name => readFile(join(TEMPLATES, name), 'utf8'))
)

/** @type {Map<string, string>} Each prose page's own text, by its name and language, e.g. 'about.fr' */
const ARTICLES = new Map(await Promise.all(PROSE_PAGES.flatMap(page => LANGUAGES.map(async language =>
  /** @type {[string, string]} */ ([`${page}.${language}`, await readFile(join(TEMPLATES, 'prose', `${page}.${language}.html`), 'utf8')])
))))

const gameResults = await Promise.all(GAMES.map(loadResults)).catch(error => {
  throw new Error(`Couldn't get the results from ${API_BASE_URL}, so no pages were written: ${error.message}`, { cause: error })
})

/** @type {Map<Game, Results>} */
const RESULTS = new Map(GAMES.map((game, i) => [game, /** @type {Results} */ (gameResults[i])]))

/** The script files the game pages' main.js imports, which each game page lists so they download at once */
const GAME_MODULES = await importedModules(join(PUBLIC, 'js'), 'main.js')

/** @type {Map<string, string>} Contents by path */
const pages = new Map()

// Images from earlier builds are for older draws
await rm(join(PUBLIC, DRAWN_IMAGES), { recursive: true, force: true })

for (const language of LANGUAGES) {
  setLanguage(language)
  const folder = join(PUBLIC, PREFIXES[language])

  pages.set(join(folder, 'index.html'), homePage(homeTemplate, language, RESULTS))
  pages.set(join(folder, MANIFEST_FILE), `${JSON.stringify(manifest(language), null, 2)}\n`)
  for (const game of GAMES) {
    const results = /** @type {Results} */ (RESULTS.get(game))
    const image = await drawPreviewImage(language, game, results)
    pages.set(join(folder, game.id, 'index.html'), gamePage(gameTemplate, language, game, results, image))
  }
  for (const page of PROSE_PAGES) {
    pages.set(join(folder, prosePaths(page)[language]), prosePage(proseTemplate, /** @type {string} */ (ARTICLES.get(`${page}.${language}`)), language, page))
  }
}

pages.set(join(PUBLIC, '404.html'), notFoundPage(notFoundTemplate))
setLanguage('en')
pages.set(join(PUBLIC, 'sitemap.xml'), sitemap(RESULTS))

for (const [path, contents] of pages) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, contents)
}

console.log(`Wrote ${pages.size} pages, with results up to ${GAMES.map(game => `${game.name} ${RESULTS.get(game)?.latest.draw_date.slice(0, 10)}`).join(', ')}`)
