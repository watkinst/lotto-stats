// Renders a page for each Atlantic province, such as /new-brunswick-lottery-winners/, with the biggest prizes won there,
// the latest ones and where the tickets were sold. Also renders the links to them on the other pages.
/** @import { Game } from '../public/js/games.js' */
/** @import { Language } from '../public/js/languages.js' */
/** @import { PageDetails } from './page-parts.js' */
/** @import { ProvinceText } from './province-text/en.js' */
/** @import { Province, ProvinceFacts, ProvinceWin } from './province-wins.js' */
import { el } from '../public/js/dom.js'
import { formatCount, formatMoney, formatShortDate, isOnline } from '../public/js/format.js'
import { language, t } from '../public/js/text.js'
import { breadcrumbs, pageHtml, section, table } from './page-parts.js'
import { PROVINCE_EN } from './province-text/en.js'
import { PROVINCE_FR } from './province-text/fr.js'
import { PROVINCES } from './province-wins.js'
import { htmlOf, staticContainer } from './static-dom.js'

/** @type {Record<Language, ProvinceText>} */
export const PROVINCE_TEXTS = { en: PROVINCE_EN, fr: PROVINCE_FR }

/** How many of the biggest wins a page lists */
const BIGGEST_WINS = 25
/** How many of the latest wins it lists, if there are some that aren't among the biggest */
const NEWEST_WINS = 10

/**
 * A province's page's path in each language, within that language's folder
 * @param {Province} province
 * @returns {Record<Language, string>} e.g. { en: 'nova-scotia-lottery-winners/', fr: 'gagnants-loterie-nouvelle-ecosse/' }
 */
export const provincePaths = (province) => ({ en: PROVINCE_EN.paths[province], fr: PROVINCE_FR.paths[province] })

/**
 * Links to the provinces' pages, in the current language
 * @param {readonly Province[]} provinces
 * @param {string} home The path to the language's home page, e.g. '../'
 * @returns {{ name: string, href: string }[]}
 */
export const provinceLinks = (provinces, home) => {
  const text = PROVINCE_TEXTS[language]
  return provinces.map(province => ({ name: text.link(province), href: `${home}${text.paths[province]}` }))
}

/**
 * A list of wins, each linked to its draw's page
 * @param {ProvinceText} text
 * @param {string} label What it lists, for screen readers
 * @param {readonly ProvinceWin[]} wins
 * @returns {HTMLElement}
 */
const winsTable = (text, label, wins) => table(text.tableLabel(label), [
  { text: text.game },
  { text: text.prize },
  { text: text.amount, numeric: true },
  { text: text.draw },
  { text: text.soldIn }
], wins.map(({ game, prize, jackpot, amount, paidOverTime, date, drawnWith, location }) => el('tr', { class: amount >= 1_000_000 ? 'table__row--highlight' : null },
  el('th', { scope: 'row', class: 'table__key' }, game),
  el('td', { class: 'table__meta' }, jackpot ? t.atlantic.jackpot(prize) : prize),
  el('td', { class: 'numeric table__lead' }, paidOverTime ?? formatMoney(amount)),
  el('td', { class: 'table__meta table__date' }, drawnWith ? el('a', { href: `../${drawnWith.id}/${date}/` }, formatShortDate(date)) : formatShortDate(date)),
  el('td', { class: 'table__meta' },
    (isOnline(location) ? text.online : location.city ? text.placeName(location.city) : text.noPlace) +
    (location.number_of_prizes > 1 ? t.atlantic.winners(location.number_of_prizes) : ''))
)))

/**
 * Where the winning tickets were sold, with how many and the biggest
 * @param {ProvinceText} text
 * @param {ProvinceFacts} facts
 * @returns {HTMLElement}
 */
const placesTable = (text, { places }) => table(text.tableLabel(text.placesHeading), [
  { text: text.place(places) },
  { text: text.winningTickets, numeric: true },
  { text: text.biggestWin, numeric: true }
], places.map(({ location, count, biggest }) => el('tr', {},
  el('th', { scope: 'row', class: 'table__key' }, text.placeName(location.city ?? '')),
  el('td', { class: 'numeric table__lead', 'data-label': text.winningTickets }, formatCount(count)),
  el('td', { class: 'numeric table__meta', 'data-label': text.biggestWin }, biggest.paidOverTime ?? formatMoney(biggest.amount))
)))

/**
 * Builds a province's page in the current language
 * @param {ProvinceFacts} facts
 * @param {Omit<PageDetails, 'language'> & { games: readonly Game[], since: { from: string, games: Game[] }[] }} details
 *   games: every game, localized. since: how far back the results go, from resultsSince.
 * @returns {string}
 */
export const provincePage = (facts, { template, image, games, since }) => {
  const text = PROVINCE_TEXTS[language]
  const { province, wins, newest } = facts
  const biggest = wins.slice(0, BIGGEST_WINS)
  const biggestHeading = text.biggestHeading(biggest.length, wins.length)
  const links = [
    ...provinceLinks(PROVINCES.filter(other => other !== province), '../'),
    ...games.map(game => ({ name: text.gameLink(game), href: `../${game.id}/` }))
  ]

  return pageHtml({
    template,
    language,
    image,
    title: text.heading(province),
    headTitle: text.title(province),
    description: text.description(facts),
    imageAlt: t.home.imageAlt,
    paths: provincePaths(province),
    crumbs: [{ name: text.shortName(province), path: text.paths[province] }],
    main: [
      el('section', { id: 'top', class: 'hero hero--draw', 'aria-labelledby': 'province-heading' }, el('div', { class: 'container' },
        breadcrumbs(text.breadcrumbs, [{ name: text.home, href: '../' }], text.shortName(province)),
        el('h1', { id: 'province-heading', class: 'hero__title' }, text.heading(province)),
        text.intro(facts, since[0].from).map(paragraph => el('p', { class: 'hero__intro' }, paragraph))
      )),
      section('biggest-wins', biggestHeading, [text.biggestIntro], el('div', { class: 'card card--wins' }, winsTable(text, biggestHeading, biggest))),
      ...biggest.length < wins.length
        ? [section('latest-wins', text.newestHeading, [text.newestIntro], el('div', { class: 'card card--wins' }, winsTable(text, text.newestHeading, newest.slice(0, NEWEST_WINS))))]
        : [],
      section('places', text.placesHeading, [text.placesIntro(facts)],
        el('div', { class: 'card card--narrow' }, placesTable(text, facts)),
        el('p', { class: 'responsible-note' }, text.random)),
      section('about', text.aboutHeading, text.about(since, biggest.find(({ paidOverTime }) => paidOverTime))),
      section('more', text.moreHeading, [],
        el('ul', { class: 'draw-links' }, links.map(({ name, href }) => el('li', {}, el('a', { href }, name)))),
        el('p', { class: 'section__note' }, text.disclaimer))
    ]
  })
}

/**
 * The provinces for the home page, each with its biggest win, in the current language
 * @param {readonly ProvinceFacts[]} provinces
 * @returns {string} List items, as HTML
 */
export const homeProvinces = (provinces) => {
  const text = PROVINCE_TEXTS[language]
  const container = staticContainer('ul')

  for (const { province, wins: [biggest] } of provinces) {
    container.append(el('li', { class: 'feature' },
      el('h3', { class: 'feature__name' }, el('a', { href: text.paths[province] }, text.names[province])),
      el('p', { class: 'feature__description' }, text.homeBiggest(biggest))
    ), '\n')
  }

  return htmlOf(container).trimEnd()
}

/**
 * The links to the provinces' pages for a game's page, in the current language
 * @returns {string} As HTML
 */
export const gameProvinces = () => {
  const text = PROVINCE_TEXTS[language]
  const container = staticContainer()

  container.append(el('nav', { class: 'province-links', 'aria-label': text.gameNav },
    el('p', {}, text.gameNav),
    el('ul', { class: 'draw-links' }, PROVINCES.map(province => el('li', {}, el('a', { href: `../${text.paths[province]}` }, text.names[province]))))
  ))

  return htmlOf(container)
}
