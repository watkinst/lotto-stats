// Renders the pages about past draws: one for each draw, at /lotto-max/2026-12-11/, and one for each year, at
// /lotto-max/2026/, which lists its draws. Also renders the list of recent draws on each game's page.
//
// Each draw's page is about that draw alone, so that search engines see a page worth showing rather than copies of one
// another: the numbers are only the start of it, and the rest comes from that draw's facts (see draw-facts.js).
/** @import { Game, PrizeDrawType } from '../public/js/games.js' */
/** @import { Language } from '../public/js/languages.js' */
/** @import { Draw, PrizePayout } from '../public/js/types.js' */
/** @import { DrawFacts, YearFacts } from './draw-facts.js' */
/** @import { DrawText } from './draw-text/en.js' */
import { ball, el } from '../public/js/dom.js'
import { formatCount, formatLocation, formatLongDate, formatMoney, formatShortDate } from '../public/js/format.js'
import { localizeGame } from '../public/js/games.js'
import { LOCALES } from '../public/js/languages.js'
import { bonusNumber, paidOverTime, toNumbers } from '../public/js/stats.js'
import { t } from '../public/js/text.js'
import { drawCard } from '../public/js/views/latest.js'
import { regionsOf } from './draw-facts.js'
import { DRAW_EN } from './draw-text/en.js'
import { DRAW_FR } from './draw-text/fr.js'
import { MANIFEST_FILE } from './manifest.js'
import { breadcrumbsTo, fill, footerHtml, headHtml, indent, languageSwitchHtml, PREFIXES, samePath } from './page-html.js'
import { htmlOf, staticContainer } from './static-dom.js'

/** @type {Record<Language, DrawText>} */
export const DRAW_TEXTS = { en: DRAW_EN, fr: DRAW_FR }

/** How many recent draws each game's page lists */
const RECENT_DRAWS = 10
/** An extra draw with more winning sets of numbers than this, such as MaxPlus, has its list closed until it's opened */
const MAX_OPEN_EXTRAS = 15

/**
 * A draw page's path within its language's folder
 * @param {Game} game
 * @param {string} date e.g. '2026-12-11'
 * @returns {string} e.g. 'lotto-max/2026-12-11/'
 */
export const drawPath = (game, date) => `${game.id}/${date}/`

/**
 * A year page's path within its language's folder
 * @param {Game} game
 * @param {number} year
 * @returns {string} e.g. 'lotto-max/2026/'
 */
export const yearPath = (game, year) => `${game.id}/${year}/`

/**
 * Keeps the game's name on one line of a heading
 * @param {string} heading
 * @param {Game} game
 * @returns {string}
 */
const unbroken = (heading, game) => heading.replace(game.name, game.name.replaceAll(' ', '\u00a0'))

/**
 * A table that can scroll sideways, and so can take the keyboard's focus. On narrow screens each row becomes a card.
 * @param {string} label For screen readers
 * @param {{ text: string, numeric?: boolean }[]} columns
 * @param {(HTMLElement | false)[]} rows
 * @param {HTMLElement} [footer]
 * @returns {HTMLElement}
 */
const table = (label, columns, rows, footer) => el('div', { class: 'table-wrapper', role: 'region', 'aria-label': label, tabindex: 0 },
  el('table', { class: 'table table--stack' },
    el('thead', {}, el('tr', {}, columns.map(({ text, numeric }) => el('th', { scope: 'col', class: numeric ? 'numeric' : null }, text)))),
    el('tbody', {}, rows),
    footer && el('tfoot', {}, footer)
  )
)

/**
 * A section of the page, with its heading and introduction
 * @param {string} id
 * @param {string} heading
 * @param {(string | false | null)[]} paragraphs
 * @param {...(Node | string | null | false)} contents
 * @returns {HTMLElement}
 */
const section = (id, heading, paragraphs, ...contents) => el('section', { id, class: 'section section--draw', 'aria-labelledby': `${id}-heading` },
  el('div', { class: 'container' },
    el('h2', { id: `${id}-heading` }, heading),
    paragraphs.filter(Boolean).map(paragraph => el('p', { class: 'section__intro' }, paragraph)),
    contents
  )
)

/**
 * The way to the page from the home page
 * @param {DrawText} text
 * @param {{ name: string, href: string }[]} links
 * @param {string} current The page's own name
 * @returns {HTMLElement}
 */
const breadcrumbs = (text, links, current) => el('nav', { class: 'breadcrumbs', 'aria-label': text.breadcrumbs }, el('ol', {},
  links.map(({ name, href }) => el('li', {}, el('a', { href }, name))),
  el('li', { 'aria-current': 'page' }, current)
))

/**
 * Links to the draws before and after
 * @param {DrawText} text
 * @param {DrawFacts} facts
 * @returns {HTMLElement | false}
 */
const drawNav = (text, { previous, next }) => (previous !== null || next !== null) && el('nav', { class: 'draw-nav', 'aria-label': text.drawNav },
  [{ draw: previous, label: text.previousDraw, rel: 'prev' }, { draw: next, label: text.nextDraw, rel: 'next' }].map(({ draw, label, rel }) =>
    draw && el('a', { class: `draw-nav__link draw-nav__link--${rel}`, href: `../${draw.draw_date.slice(0, 10)}/`, rel },
      el('span', { class: 'eyebrow' }, label), ' ', el('span', {}, formatShortDate(draw.draw_date))
    ))
)

/**
 * How many tickets won each prize, and where across Canada
 * @param {DrawText} text
 * @param {Game} game
 * @param {DrawFacts} facts
 * @returns {HTMLElement}
 */
const prizesTable = (text, game, { draw }) => {
  const regions = game.region === 'national' ? text.regions : []
  const levels = game.tiers.flatMap(tier => {
    const payout = draw.draw.prize_payouts.find(({ type }) => type === tier.type)
    return payout ? [{ tier, payout, counts: new Map(regionsOf(payout).map(({ region, count }) => [region, count])) }] : []
  })

  /** @param {string} region */
  const regionTotal = (region) => levels.reduce((sum, { counts }) => sum + (counts.get(region) ?? 0), 0)

  return table(text.prizesTable, [
    { text: text.prize },
    { text: text.amount, numeric: true },
    { text: text.winners, numeric: true },
    ...regions.map(([, name]) => ({ text: name, numeric: true }))
  ], levels.map(({ tier, payout, counts }, i) => el('tr', { class: i === 0 && payout.number_of_prizes > 0 ? 'table__row--highlight' : null },
    el('th', { scope: 'row', class: 'table__key' }, tier.label),
    el('td', { class: 'numeric table__lead' }, paidOverTime(payout) ?? formatMoney(payout.prize_value)),
    el('td', { class: 'numeric table__meta', 'data-label': text.winners }, formatCount(payout.number_of_prizes)),
    // Phones leave the regions out of a prize that nobody won
    regions.map(([region, name]) => el('td', { class: `numeric table__meta${payout.number_of_prizes ? '' : ' table__meta--none'}`, 'data-label': name }, formatCount(counts.get(region) ?? 0)))
  )), el('tr', {},
    el('th', { scope: 'row', class: 'table__key' }, text.total),
    el('td', { class: 'numeric table__lead' }, formatMoney(Math.round(levels.reduce((sum, { payout }) => sum + payout.number_of_prizes * payout.prize_value, 0)))),
    el('td', { class: 'numeric table__meta', 'data-label': text.winners }, formatCount(levels.reduce((sum, { payout }) => sum + payout.number_of_prizes, 0))),
    regions.map(([region, name]) => el('td', { class: 'numeric table__meta', 'data-label': name }, formatCount(regionTotal(region))))
  ))
}

/**
 * Whether an extra draw's prize was won, and where
 * @param {DrawText} text
 * @param {PrizePayout} payout
 * @returns {string}
 */
const wonWhere = (text, payout) => payout.number_of_prizes
  ? text.wonIn({ winners: payout.number_of_prizes, regions: regionsOf(payout), atlantic: payout.atlantic_breakdowns ?? [] })
  : text.notWon

/**
 * The extra draws of one kind, such as Maxmillions, with their numbers, the ones that were won first
 * @param {DrawText} text
 * @param {PrizeDrawType} kind
 * @param {Draw} draw
 * @returns {HTMLElement | null} null if the draw had none
 */
const extraDraws = (text, kind, draw) => {
  const extras = (draw.promotional_draws ?? []).flatMap(extra =>
    extra.prize_payouts.filter(({ type }) => type === kind.type).map(payout => ({ numbers: toNumbers(extra.winning_numbers), payout })))
  if (!extras.length) return null

  const won = extras.filter(({ payout }) => payout.number_of_prizes > 0)
  const title = text.extraDraws(kind, extras.length, won.length)
  const list = table(title, [{ text: text.winningNumbers }, { text: text.amount, numeric: true }, { text: text.result }],
    [...won, ...extras.filter(extra => !won.includes(extra))].map(({ numbers, payout }) => el('tr', { class: payout.number_of_prizes ? 'table__row--highlight' : null },
      el('td', { class: 'table__key' }, numbers.join(', ')),
      el('td', { class: 'numeric table__lead' }, paidOverTime(payout) ?? formatMoney(payout.prize_value)),
      el('td', { class: 'table__meta' }, wonWhere(text, payout))
    )))

  return extras.length > MAX_OPEN_EXTRAS
    ? el('details', { class: 'draw-extras' }, el('summary', {}, title), list)
    : el('div', { class: 'card' }, el('h3', { class: 'draw-extras__heading' }, title), list)
}

/**
 * The prizes won by the selection number on a ticket, such as the Gold Ball draw's
 * @param {DrawText} text
 * @param {Game} game
 * @param {Draw} draw
 * @returns {HTMLElement | null} null if the draw had none
 */
const selectionDraws = (text, game, draw) => {
  const rows = game.selectionDraws.flatMap(kind => (draw.guaranteed_draws ?? []).flatMap(selection =>
    selection.prize_payouts.filter(({ type }) => type === kind.type).map(payout => el('tr', {},
      el('td', { class: 'table__key' }, kind.drawName.charAt(0).toUpperCase() + kind.drawName.slice(1)),
      el('td', { class: 'numeric table__lead' }, formatMoney(payout.prize_value)),
      el('td', { class: 'table__meta', 'data-label': text.selectionNumber }, selection.winning_number),
      el('td', { class: 'table__meta' }, wonWhere(text, payout))
    ))))
  if (!rows.length) return null

  return el('div', { class: 'card' }, table(text.selectionTable, [
    { text: text.prize },
    { text: text.amount, numeric: true },
    { text: text.selectionNumber },
    { text: text.result }
  ], rows))
}

/**
 * The bigger prizes won in Atlantic Canada, with where
 * @param {DrawText} text
 * @param {DrawFacts} facts
 * @returns {HTMLElement | null} null if there were none
 */
const atlanticTable = (text, { atlanticWins }) => atlanticWins.length
  ? el('div', { class: 'card' }, table(text.atlanticTable, [{ text: text.prize }, { text: text.amount, numeric: true }, { text: text.soldIn }],
    atlanticWins.map(win => el('tr', { class: win.jackpot ? 'table__row--highlight' : null },
      el('td', { class: 'table__key' }, win.jackpot ? t.atlantic.jackpot(win.prizeLabel) : win.prizeLabel),
      el('td', { class: 'numeric table__lead' }, win.paidOverTime ?? formatMoney(win.amount)),
      el('td', { class: 'table__meta' }, formatLocation(win.location) + (win.location.number_of_prizes > 1 ? t.atlantic.winners(win.location.number_of_prizes) : ''))
    ))))
  : null

/**
 * When each of the numbers was last drawn, and how often
 * @param {DrawText} text
 * @param {DrawFacts} facts
 * @returns {HTMLElement | null} null if there are no earlier draws to look in
 */
const numbersTable = (text, { numberFacts, compared }) => compared
  ? el('div', { class: 'card' }, table(text.numbersTable, [
    { text: text.number },
    { text: text.lastDrawn },
    { text: text.earlier, numeric: true },
    { text: text.timesDrawn(compared), numeric: true }
  ], numberFacts.map(({ number, last, count }) => el('tr', {},
    el('th', { scope: 'row', class: 'table__key' }, ball(number, { small: true })),
    el('td', { class: 'table__meta', 'data-label': text.lastDrawn }, last ? formatShortDate(last.date) : text.notDrawn),
    el('td', { class: 'numeric table__meta', 'data-label': text.earlier }, last ? formatCount(last.drawsAgo) : '—'),
    el('td', { class: 'numeric table__meta', 'data-label': text.timesDrawn(compared) }, formatCount(count))
  ))))
  : null

/**
 * A list of draws with their numbers and whether their jackpots were won, each linked to its page
 * @param {DrawText} text
 * @param {Game} game Localized
 * @param {readonly Draw[]} draws
 * @param {object} options
 * @param {string} options.label For screen readers
 * @param {string} options.root The path from the page to the game's folder, e.g. '../'
 * @returns {HTMLElement}
 */
const drawList = (text, game, draws, { label, root }) => table(label, [{ text: text.draw }, { text: text.winningNumbers }, { text: text.topPrizes(game) }],
  draws.map(draw => {
    const bonus = bonusNumber(draw)

    return el('tr', {},
      el('th', { scope: 'row', class: 'table__key' }, el('a', { href: `${root}${draw.draw_date.slice(0, 10)}/` }, formatShortDate(draw.draw_date))),
      el('td', { class: 'table__numbers' }, el('div', { class: 'balls balls--row' },
        toNumbers(draw.draw.winning_numbers).map(number => ball(number, { small: true })),
        bonus !== null && ball(bonus, { small: true, bonus: game.bonusName })
      )),
      el('td', { class: 'table__results' }, text.topResults(game, draw).map(({ name, result, won }) =>
        el('span', { class: `top-result${won ? ' top-result--won' : ''}` }, `${name} `, el('span', { class: 'top-result__status' }, result))))
    )
  }))

/**
 * @typedef {object} PageDetails What the build knows about a page that goes into it
 * @property {string} template templates/draw.html
 * @property {Language} language The current one
 * @property {string} image The preview image's path from the site's root
 */

/**
 * Fills in the template for a draw's or a year's page
 * @param {PageDetails & { title: string, headTitle?: string, description: string, imageAlt: string, path: string, crumbs: { name: string, path: string }[], main: HTMLElement[] }} page
 *   headTitle: a shorter title for search results, if there is one. path: the page's path within its language's folder. crumbs: the pages after the home page, ending with this one.
 * @returns {string}
 */
const pageHtml = ({ template, language, image, title, headTitle = title, description, imageAlt, path, crumbs, main }) => {
  const root = language === 'en' ? '../../' : '../../../'
  const container = staticContainer()
  for (const element of main) container.append(element, '\n')

  return fill(template, {
    p: t.page,
    lang: LOCALES[language],
    root,
    manifestPath: `${PREFIXES[language]}${MANIFEST_FILE}`,
    siteName: t.siteName,
    title: headTitle,
    description,
    socialHtml: headHtml({
      language,
      paths: samePath(path),
      title,
      description,
      image,
      imageAlt,
      structuredData: [breadcrumbsTo(language, crumbs)]
    }),
    languageSwitchHtml: languageSwitchHtml(language, root, samePath(path)),
    mainHtml: indent(htmlOf(container).trimEnd(), 4),
    footerHtml: footerHtml(language, root)
  })
}

/**
 * Builds a draw's page in the current language
 * @param {Game} game Localized
 * @param {DrawFacts} facts
 * @param {PageDetails & { hasOwnImage: boolean, sameNight: readonly Game[] }} details hasOwnImage: whether the preview
 *   image shows this draw's numbers. sameNight: the other games with a page for the same date, localized.
 * @returns {string}
 */
export const drawPage = (game, facts, { template, language, image, hasOwnImage, sameNight }) => {
  const text = DRAW_TEXTS[language]
  const { draw, date, bonus, numbers } = facts
  const year = Number(date.slice(0, 4))
  const title = text.title(game, facts)
  const extras = game.selectionDraws.length
    ? [selectionDraws(text, game, draw)]
    : game.extraDraws.map(kind => extraDraws(text, kind, draw))

  const main = [
    el('section', { id: 'top', class: 'hero hero--draw', 'aria-labelledby': 'draw-heading' }, el('div', { class: 'container' },
      breadcrumbs(text, [
        { name: text.home, href: '../../' },
        { name: game.name, href: '../' },
        { name: String(year), href: `../${year}/` }
      ], formatShortDate(date)),
      el('h1', { id: 'draw-heading', class: 'hero__title' }, unbroken(title, game)),
      drawCard(game, draw, { twist: draw }),
      drawNav(text, facts)
    )),
    section('jackpot', text.jackpotHeading(game, facts), text.jackpotText(game, facts)),
    section('prizes', text.prizesHeading(game), [text.prizesIntro(game)], el('div', { class: `card${game.region === 'national' ? ' draw-prizes' : ''}` }, prizesTable(text, game, facts))),
    ...extras.some(Boolean) ? [section('extra-draws', text.extrasHeading(game), [text.extrasIntro(game)], ...extras)] : [],
    section('atlantic-winners', text.atlanticHeading, [text.atlanticText(game, facts)], atlanticTable(text, facts)),
    section('numbers', text.numbersHeading, [text.numbersText(facts)],
      numbersTable(text, facts),
      el('p', { class: 'responsible-note' }, text.random, ' ', el('a', { href: `../../${t.prosePages.hotCold.path}` }, t.prosePages.hotCold.name))
    ),
    section('more', text.moreHeading, [], el('ul', { class: 'draw-links' },
      [
        { name: text.checkTicket(game), href: '../#your-numbers' },
        { name: text.latestLink(game), href: '../' },
        { name: text.yearLink(game, year), href: `../${year}/` },
        ...sameNight.map(other => ({ name: text.sameNight(other, date), href: `../../${drawPath(other, date)}` }))
      ].map(({ name, href }) => el('li', {}, el('a', { href }, name)))
    ), el('p', { class: 'section__note' }, text.disclaimer))
  ]

  return pageHtml({
    template,
    language,
    image,
    title,
    headTitle: text.shortTitle(game, facts),
    description: text.description(game, facts),
    imageAlt: hasOwnImage ? t.latest.shareText(game, formatLongDate(date), numbers, bonus) : t.gamePage(game).imageAlt,
    path: drawPath(game, date),
    crumbs: [
      { name: game.name, path: `${game.id}/` },
      { name: String(year), path: yearPath(game, year) },
      { name: formatLongDate(date), path: drawPath(game, date) }
    ],
    main
  })
}

/**
 * Groups draws by month
 * @param {readonly Draw[]} draws
 * @returns {[string, Draw[]][]} By the month, e.g. '2026-12', in the order of the draws
 */
const byMonth = (draws) => [...Map.groupBy(draws, draw => draw.draw_date.slice(0, 7))]

/**
 * Builds the page that lists a game's draws in one year, in the current language
 * @param {Game} game Localized
 * @param {YearFacts} facts
 * @param {PageDetails & { years: readonly number[] }} details years: every year that has a page, newest first
 * @returns {string}
 */
export const yearPage = (game, facts, { template, language, image, years }) => {
  const text = DRAW_TEXTS[language]
  const title = text.yearTitle(game, facts)
  const monthName = new Intl.DateTimeFormat(LOCALES[language], { month: 'long', year: 'numeric', timeZone: 'UTC' })

  return pageHtml({
    template,
    language,
    image,
    title,
    description: text.yearDescription(game, facts),
    imageAlt: t.gamePage(game).imageAlt,
    path: yearPath(game, facts.year),
    crumbs: [{ name: game.name, path: `${game.id}/` }, { name: String(facts.year), path: yearPath(game, facts.year) }],
    main: [
      el('section', { id: 'top', class: 'hero hero--draw', 'aria-labelledby': 'year-heading' }, el('div', { class: 'container' },
        breadcrumbs(text, [{ name: text.home, href: '../../' }, { name: game.name, href: '../' }], String(facts.year)),
        el('h1', { id: 'year-heading', class: 'hero__title' }, unbroken(title, game)),
        text.yearText(game, facts).map(paragraph => el('p', { class: 'hero__intro' }, paragraph)),
        years.length > 1 && el('nav', { class: 'game-tabs', 'aria-label': text.yearNav }, years.map(year =>
          el('a', { class: 'game-tabs__tab', href: `../${year}/`, 'aria-current': year === facts.year ? 'page' : null }, year)))
      )),
      ...byMonth(facts.draws).map(([month, draws]) => {
        const name = monthName.format(new Date(`${month}-01T00:00:00Z`))
        return section(`month-${month}`, name.charAt(0).toUpperCase() + name.slice(1), [], el('div', { class: 'card' }, drawList(text, game, draws, { label: text.monthTable(name), root: '../' })))
      })
    ]
  })
}

/**
 * The recent draws and the years, for a game's own page, in the current language
 * @param {Game} game Localized
 * @param {readonly Draw[]} draws Every draw with a page, oldest first
 * @param {readonly number[]} years Newest first
 * @param {Language} language
 * @returns {{ pastNav: string, pastHeading: string, pastIntro: string, pastHtml: string, fullResultsHref: string, fullResults: string }}
 */
export const pastResults = (game, draws, years, language) => {
  const text = DRAW_TEXTS[language]
  const newest = /** @type {Draw} */ (draws.at(-1)).draw_date.slice(0, 10)
  const container = staticContainer()

  container.append(
    el('div', { class: 'card' }, drawList(text, game, draws.slice(-RECENT_DRAWS).reverse(), { label: text.pastTable, root: '' })),
    el('ul', { class: 'draw-links' }, years.map(year => el('li', {}, el('a', { href: `${year}/` }, text.yearLink(game, year)))))
  )

  return {
    pastNav: text.pastNav,
    pastHeading: text.pastHeading(game),
    pastIntro: text.pastIntro(game),
    pastHtml: htmlOf(container),
    fullResultsHref: `${newest}/`,
    fullResults: text.fullResults(newest)
  }
}

/**
 * The games other than one that have a draw on the same night
 * @param {Game} game
 * @param {string} date
 * @param {ReadonlyMap<Game, readonly Draw[]>} histories Each game's draws
 * @param {Language} language
 * @returns {Game[]} Localized
 */
export const gamesSameNight = (game, date, histories, language) => [...histories]
  .filter(([other, draws]) => other !== game && draws.some(draw => draw.draw_date.startsWith(date)))
  .map(([other]) => localizeGame(other, language))
