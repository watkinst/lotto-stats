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
// Every past draw with all its results has a page too, and so does each year (see draw-pages.js). Their results are the
// ones saved in data/ and the ones the proxy has (see draw-history.js). Each Atlantic province has a page with the
// biggest prizes won there in those draws (see province-pages.js).
//
// The pages aren't committed: the host runs this on every deploy (`npm run build`), and the proxy asks the host to
// redeploy after each draw. Run it locally before `npm run dev`, which does so for you.
/** @import { Game } from '../public/js/games.js' */
/** @import { Language } from '../public/js/languages.js' */
/** @import { Draw } from '../public/js/types.js' */
/** @import { History } from './draw-history.js' */
/** @import { ProvinceFacts } from './province-wins.js' */
/** @import { LatestNumbers, NextJackpot } from '../public/js/text/en.js' */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { getLatestDraw, getLatestTwist, getRecentDraws } from '../public/js/api.js'
import { API_BASE_URL, SITE_URL } from '../public/js/config.js'
import { formatDate, formatDayDate, formatLongDate, formatMillions, formatShortDate, withSiteName } from '../public/js/format.js'
import { GAMES, localizeGame } from '../public/js/games.js'
import { LANGUAGES, LOCALES } from '../public/js/languages.js'
import { setLanguage, t, TEXTS } from '../public/js/text.js'
import { renderAtlanticWinners } from '../public/js/views/atlantic.js'
import { renderLatest } from '../public/js/views/latest.js'
import { renderFrequency, renderPrizes } from '../public/js/views/statistics.js'
import { drawFacts, yearFacts } from './draw-facts.js'
import { GUIDE_UPDATED, GUIDES } from './guides.js'
import { drawDate, drawHistory, readSavedDraws } from './draw-history.js'
import { DRAW_TEXTS, drawPage, drawPath, gamesSameNight, pastResults, yearPage, yearPath } from './draw-pages.js'
import { htmlOf, installStaticDocument, staticContainer, styleOf } from './static-dom.js'
import { MANIFEST_FILE, manifest } from './manifest.js'
import { importedModules } from './module-graph.js'
import { breadcrumbsTo, escapeHtml, fill, footerHtml, headHtml, indent, languageSwitchHtml, pageUrl, PREFIXES, samePath } from './page-html.js'
import { previewSvg, renderPng } from './preview-images.js'
import { gameProvinces, homeProvinces, PROVINCE_TEXTS, provincePage, provincePaths } from './province-pages.js'
import { provinceFacts, PROVINCES, provinceWins, resultsSince } from './province-wins.js'
import { SOURCES } from './save-draws.js'
import { faqData, websiteData } from './structured-data.js'

const ROOT = join(import.meta.dirname, '..')
const PUBLIC = join(ROOT, 'public')
const TEMPLATES = join(ROOT, 'templates')
/** The saved draws (see save-draws.js) */
const DATA = join(ROOT, 'data')
const DAY_MS = 24 * 60 * 60 * 1000
/** Where the preview images drawn with the latest numbers go, from the site's root (see preview-images.js) */
const DRAWN_IMAGES = 'images/og/draws'
/** How old a draw can be for its own page to get a preview image with its numbers. Links to it are mostly shared while
 *  it's new, and the images take the build longer than the pages do. Older draws use their game's fixed image. */
const DRAWN_IMAGE_DAYS = 14

/** The pages written by hand in templates/prose/, one file per language, e.g. about.fr.html */
const PROSE_PAGES = /** @type {const} */ (['privacy', 'about', ...GUIDES])

/** @typedef {typeof PROSE_PAGES[number]} ProsePage */

/**
 * Whether a page written by hand is one of the guides
 * @param {ProsePage} page
 * @returns {page is import('./guides.js').Guide}
 */
const isGuide = (page) => /** @type {readonly string[]} */ (GUIDES).includes(page)

/**
 * A prose page's path in each language, within that language's folder
 * @param {ProsePage} page
 * @returns {Record<Language, string>} e.g. { en: 'about.html', fr: 'a-propos.html' }
 */
const prosePaths = (page) => ({ en: TEXTS.en.prosePages[page].path, fr: TEXTS.fr.prosePages[page].path })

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
 * The years a game has draws for
 * @param {History} history
 * @returns {number[]} Newest first
 */
const yearsOf = ({ draws }) => [...new Set(draws.map(draw => Number(draw.draw_date.slice(0, 4))))].reverse()

/**
 * Builds a game's page in the current language
 * @param {string} template
 * @param {Language} language
 * @param {Game} englishGame
 * @param {Results} results
 * @param {string | null} image Its preview image with the latest numbers, from the site's root, or null to use the
 *   game's fixed image
 * @param {History} history The draws with a page
 * @returns {string}
 */
const gamePage = (template, language, englishGame, results, image, history) => {
  const game = localizeGame(englishGame, language)
  const latest = latestNumbers(results)
  const text = t.gamePage(game, nextJackpot(game, results), { ...latest, date: formatDate(results.latest.draw_date) })
  const root = language === 'en' ? '../' : '../../'
  const path = `${game.id}/`
  const note = t.checkerNote(game)

  return fill(template, {
    ...resultsHtml(game, results),
    ...pastResults(game, history.draws, yearsOf(history), language),
    provincesHtml: gameProvinces(),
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
      structuredData: [breadcrumbsTo(language, [{ name: game.name, path }]), faqData(t.faq(game))]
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

  return { amount: formatMillions(next.jackpot), date: formatDayDate(next.draw_date), goldBall: Boolean(next.classic_jackpot) }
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
 * Draws a preview image with a draw's winning numbers
 * @param {string} path Where it goes, from the site's root
 * @param {Parameters<typeof previewSvg>[0]} preview
 * @returns {Promise<string | null>} Its path, or null if it couldn't be drawn, in which case the page uses the game's
 *   fixed image
 */
const drawImage = async (path, preview) => {
  try {
    const png = await renderPng(previewSvg(preview))
    await mkdir(dirname(join(PUBLIC, path)), { recursive: true })
    await writeFile(join(PUBLIC, path), png)
    return path
  } catch (error) {
    console.warn(`Couldn't draw the preview image ${path}, so its page uses the fixed one:`, error)
    return null
  }
}

/**
 * Draws a game page's preview image with the latest winning numbers, in the current language. The file is named
 * after the draw, so apps that remember a preview by its address show each new draw's.
 * @param {Language} language
 * @param {Game} englishGame
 * @param {Results} results
 * @returns {Promise<string | null>} The image's path from the site's root, or null if it couldn't be drawn
 */
const drawPreviewImage = (language, englishGame, results) => {
  const game = localizeGame(englishGame, language)
  const { date, numbers, bonus } = latestNumbers(results)
  const jackpot = nextJackpot(game, results)

  return drawImage(`${DRAWN_IMAGES}/${PREFIXES[language]}${game.id}-${results.latest.draw_date.slice(0, 10)}.png`, {
    game,
    subtitle: t.ogImage.drawSubtitle(date),
    numbers,
    bonus,
    fact: jackpot ? t.ogImage.nextJackpot(jackpot.amount, jackpot.goldBall) : t.ogImage.jackpotOdds(t.jackpotOdds(game))
  })
}

/**
 * Builds the pages about a game's past draws, in the current language: one for each draw, and one for each year
 * @param {string} template
 * @param {Language} language
 * @param {Game} englishGame
 * @param {ReadonlyMap<Game, History>} histories Each game's
 * @returns {Promise<Map<string, string>>} Contents by the page's path within its language's folder
 */
const pastDrawPages = async (template, language, englishGame, histories) => {
  const game = localizeGame(englishGame, language)
  const history = /** @type {History} */ (histories.get(englishGame))
  const { draws } = history
  const drawsByGame = new Map([...histories].map(([other, { draws }]) => [other, draws]))
  const fixedImage = `images/og/${PREFIXES[language]}${game.id}.png`
  /** @type {Map<string, string>} */
  const built = new Map()

  for (const [index, draw] of draws.entries()) {
    const facts = drawFacts(game, draws, index)
    const isRecent = Date.now() - Date.parse(draw.draw_date) < DRAWN_IMAGE_DAYS * DAY_MS
    const image = isRecent
      ? await drawImage(`${DRAWN_IMAGES}/${PREFIXES[language]}${game.id}-${facts.date}-results.png`, {
        game,
        subtitle: t.ogImage.drawSubtitle(formatLongDate(facts.date)),
        numbers: facts.numbers,
        bonus: facts.bonus,
        fact: DRAW_TEXTS[language].imageFact(game, facts) ?? ''
      })
      : null

    built.set(drawPath(game, facts.date), drawPage(game, facts, {
      template,
      language,
      image: image ?? fixedImage,
      hasOwnImage: image !== null,
      sameNight: gamesSameNight(englishGame, facts.date, drawsByGame, language)
    }))
  }

  for (const facts of yearFacts(game, draws)) {
    built.set(yearPath(game, facts.year), yearPage(game, facts, { template, language, image: fixedImage, years: yearsOf(history) }))
  }

  return built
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
 * @param {readonly ProvinceFacts[]} provinces
 * @returns {string}
 */
const homePage = (template, language, results, provinces) => {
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
    provincesNav: PROVINCE_TEXTS[language].homeNav,
    provincesHeading: PROVINCE_TEXTS[language].homeHeading,
    provincesHtml: indent(homeProvinces(provinces), 10),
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
    title: withSiteName(LANGUAGES.map(language => TEXTS[language].notFound.heading).join(' · ')),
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
  const updated = isGuide(page) ? GUIDE_UPDATED[page] : null
  // A guide says under its heading when it last changed
  const articleHtml = updated
    ? article.replace('</h1>\n', `</h1>\n      <p class="prose__updated">${escapeHtml(t.page.updated)} <time datetime="${updated}">${escapeHtml(formatDate(updated))}</time></p>\n`)
    : article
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
      structuredData: [breadcrumbsTo(language, [{ name, path: paths[language] }])]
    }),
    languageSwitchHtml: languageSwitchHtml(language, root, paths),
    articleHtml: fill(articleHtml, { privacyHref: t.prosePages.privacy.path }).trimEnd() + indent(moreGuidesHtml, 6),
    footerHtml: footerHtml(language, root)
  })
}

/**
 * Lists every page for search engines, with each page's other language. A game page's entry is dated with its latest
 * draw, the last time its content changed, so search engines know to fetch it again after a draw; the home page's,
 * whose cards show each game's next draw, with the latest draw of any game. A guide's is dated as it says it was last
 * changed (see guides.js), a past draw's page with its draw, a year's with the last draw it lists, and a province's with
 * its latest win. The About pages and the privacy policies have no date, since the build can't tell when their content
 * last changed, and a wrong date is worse than none.
 * @param {Map<Game, Results>} results Each game's results
 * @param {ReadonlyMap<Game, History>} histories Each game's draws with a page
 * @param {readonly ProvinceFacts[]} provinces
 * @returns {string}
 */
const sitemap = (results, histories, provinces) => {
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
      return { paths: { en: paths.en, fr: `fr/${paths.fr}` }, lastmod: isGuide(page) ? GUIDE_UPDATED[page] : undefined }
    }),
    ...provinces.map(({ province, newest }) => {
      const paths = provincePaths(province)
      return { paths: { en: paths.en, fr: `fr/${paths.fr}` }, lastmod: newest[0].date }
    }),
    ...[...histories].flatMap(([game, { draws }]) => [
      ...yearFacts(game, draws).map(({ year, to }) => ({ path: yearPath(game, year), lastmod: to })),
      ...draws.map(draw => ({ path: drawPath(game, drawDate(draw)), lastmod: drawDate(draw) })).reverse()
    ]).map(({ path, lastmod }) => ({ paths: { en: path, fr: `fr/${path}` }, lastmod }))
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

/**
 * Gets Twist's draws, the saved ones and the proxy's. If the proxy's can't be loaded, the saved ones are used alone,
 * so only the latest wins are left out until the next build.
 * @returns {Promise<Draw[]>}
 */
const loadTwistDraws = async () => {
  const source = SOURCES.find(({ folder }) => folder === 'twist')
  if (!source) return []

  const live = await getRecentDraws(source).catch(error => {
    console.warn("Couldn't load the Twist draws, so the provinces' wins have only the saved ones:", error)
    return /** @type {Draw[]} */ ([])
  })
  return drawHistory(source, await readSavedDraws(join(DATA, source.folder)), live, Date.now()).draws
}

installStaticDocument()

const [gameTemplate, homeTemplate, notFoundTemplate, proseTemplate, drawTemplate] = await Promise.all(
  ['game.html', 'home.html', '404.html', 'prose.html', 'draw.html'].map(name => readFile(join(TEMPLATES, name), 'utf8'))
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

/** @type {Map<Game, History>} Each game's draws with a page */
const HISTORIES = new Map(await Promise.all(GAMES.map(async game => {
  const { latest, draws } = /** @type {Results} */ (RESULTS.get(game))
  const source = SOURCES.find(({ folder }) => folder === game.id)
  if (!source) throw new Error(`No saved draws for ${game.name}`)
  return /** @type {[Game, History]} */ ([game, drawHistory(source, await readSavedDraws(join(DATA, game.id)), [...draws, latest], Date.now())])
})))

/** @type {Map<Game, Draw[]>} */
const DRAWS = new Map([...HISTORIES].map(([game, { draws }]) => [game, draws]))

/** Twist's draws, for the provinces' biggest wins */
const TWIST_DRAWS = await loadTwistDraws()

/**
 * The biggest wins in each province, in the current language
 * @returns {ProvinceFacts[]}
 */
const biggestWins = () => {
  const wins = provinceWins(DRAWS, TWIST_DRAWS)
  return PROVINCES.map(province => provinceFacts(province, wins))
}

for (const [{ name }, { incomplete, unsaved }] of HISTORIES) {
  for (const { date, missing } of incomplete) console.warn(`No page for the ${name} draw of ${date} yet: it has no ${missing.join(' or ')}`)
  if (unsaved.length) console.warn(`${unsaved.length} ${name} draws since ${unsaved[0]} aren't saved, and the API will drop them soon: run npm run save-draws and commit data/`)
}

/** The script files the game pages' main.js imports, which each game page lists so they download at once */
const GAME_MODULES = await importedModules(join(PUBLIC, 'js'), 'main.js')

/** @type {Map<string, string>} Contents by path */
const pages = new Map()

// Images from earlier builds are for older draws, and the games' folders hold only pages, which are written again below
await rm(join(PUBLIC, DRAWN_IMAGES), { recursive: true, force: true })
for (const language of LANGUAGES) {
  for (const { id } of GAMES) await rm(join(PUBLIC, PREFIXES[language], id), { recursive: true, force: true })
}

for (const language of LANGUAGES) {
  setLanguage(language)
  const folder = join(PUBLIC, PREFIXES[language])

  const provinces = biggestWins()

  pages.set(join(folder, 'index.html'), homePage(homeTemplate, language, RESULTS, provinces))
  for (const facts of provinces) {
    pages.set(join(folder, provincePaths(facts.province)[language], 'index.html'), provincePage(facts, {
      template: drawTemplate,
      image: `images/og/${PREFIXES[language]}home.png`,
      games: GAMES.map(game => localizeGame(game, language)),
      since: resultsSince(DRAWS)
    }))
  }
  pages.set(join(folder, MANIFEST_FILE), `${JSON.stringify(manifest(language), null, 2)}\n`)
  for (const game of GAMES) {
    const results = /** @type {Results} */ (RESULTS.get(game))
    const image = await drawPreviewImage(language, game, results)
    const history = /** @type {History} */ (HISTORIES.get(game))
    pages.set(join(folder, game.id, 'index.html'), gamePage(gameTemplate, language, game, results, image, history))
    for (const [path, html] of await pastDrawPages(drawTemplate, language, game, HISTORIES)) pages.set(join(folder, path, 'index.html'), html)
  }
  for (const page of PROSE_PAGES) {
    pages.set(join(folder, prosePaths(page)[language]), prosePage(proseTemplate, /** @type {string} */ (ARTICLES.get(`${page}.${language}`)), language, page))
  }
}

pages.set(join(PUBLIC, '404.html'), notFoundPage(notFoundTemplate))
setLanguage('en')
pages.set(join(PUBLIC, 'sitemap.xml'), sitemap(RESULTS, HISTORIES, biggestWins()))

for (const [path, contents] of pages) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, contents)
}

console.log(`Wrote ${pages.size} pages, with results up to ${GAMES.map(game => `${game.name} ${RESULTS.get(game)?.latest.draw_date.slice(0, 10)}`).join(', ')}`)
