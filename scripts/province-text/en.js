// The English text of the pages about each province's biggest wins, and of the links to them. Like draw-text/, it's only
// used when the site is built. fr.js has the same text in French.
/** @import { Game } from '../../public/js/games.js' */
/** @import { AtlanticBreakdown } from '../../public/js/types.js' */
/** @import { Place, Province, ProvinceFacts, ProvinceWin } from '../province-wins.js' */
import { fitDescription, formatCount, formatDate, formatLongDate, formatMillions, formatMoney, isOnline, toTitleCase } from '../../public/js/format.js'
import { EN } from '../../public/js/text/en.js'
import { hasCounties, MIN_PRIZE } from '../province-wins.js'

const { list } = EN

/** @type {Record<Province, string>} */
const NAMES = {
  NB: 'New Brunswick',
  NS: 'Nova Scotia',
  PE: 'Prince Edward Island',
  NL: 'Newfoundland and Labrador'
}

/**
 * A town or county, as the results give it
 * @param {string} city e.g. 'HALIFAX' or 'DIGBY Co.'
 * @returns {string} e.g. 'Halifax' or 'Digby County'
 */
const placeName = (city) => toTitleCase(city).replace(/ Co\.$/, ' County')

/**
 * Where tickets were sold, after "sold"
 * @param {AtlanticBreakdown} location
 * @returns {string} e.g. 'in Digby County', 'online' or, if the results give no place, 'in Nova Scotia'
 */
const sold = (location) => isOnline(location) ? 'online' : `in ${location.city ? placeName(location.city) : NAMES[/** @type {Province} */ (location.province)]}`

/**
 * @param {ProvinceWin} win
 * @returns {string} e.g. '$50 million' or '$25,000 a year for life'
 */
const prizeAmount = ({ amount, paidOverTime }) => paidOverTime ?? formatMillions(amount)

/**
 * @param {number} count
 * @param {string} singular
 * @returns {string} e.g. '1 prize' or '95 prizes'
 */
const countOf = (count, singular) => `${formatCount(count)} ${singular}${count === 1 ? '' : 's'}`

/** @param {number} count @returns {string} e.g. 'was' or 'were' */
const was = (count) => count === 1 ? 'was' : 'were'

export const PROVINCE_EN = {
  names: NAMES,
  /** @type {Record<Province, string>} Each page's path within its language's folder */
  paths: {
    NB: 'new-brunswick-lottery-winners/',
    NS: 'nova-scotia-lottery-winners/',
    PE: 'prince-edward-island-lottery-winners/',
    NL: 'newfoundland-and-labrador-lottery-winners/'
  },
  breadcrumbs: 'Breadcrumb',
  home: 'Home',
  /** For breadcrumbs @param {Province} province */
  shortName: (province) => `${NAMES[province]} winners`,

  /** @param {Province} province */
  heading: (province) => `Biggest recent lottery wins in ${NAMES[province]}`,
  /** For the page's title in search results @param {Province} province */
  title: (province) => `${NAMES[province]} lottery winners: biggest recent wins`,
  /** @param {ProvinceFacts} facts */
  description: ({ province, count, wins: [biggest] }) => fitDescription([
    [`The biggest recent lottery wins in ${NAMES[province]}, led by ${prizeAmount(biggest)} from ${biggest.game}.`],
    [
      `See all ${formatCount(count)} of ${formatMoney(MIN_PRIZE)} or more and where the tickets were sold.`,
      `See all ${formatCount(count)} of ${formatMoney(MIN_PRIZE)} or more, and where.`,
      'See where the tickets were sold.'
    ]
  ]),
  /** @param {ProvinceFacts} facts @param {string} since The date of the earliest results @returns {string[]} Paragraphs */
  intro: ({ province, wins, newest: [latest], count, millions, hundredThousands, online }, since) => {
    const [biggest] = wins
    const equals = wins.filter(({ amount }) => amount === biggest.amount).length
    const ticket = `a ticket sold ${sold(biggest.location)} for the draw of ${formatLongDate(biggest.date)}`
    return [
      equals === 1
        ? `The biggest lottery prize won in ${NAMES[province]} in our results is ${prizeAmount(biggest)}, from ${biggest.game}. It was won by ${ticket}.`
        : `The biggest lottery prize won in ${NAMES[province]} in our results is ${prizeAmount(biggest)}. It has been won ${equals === 2 ? 'twice' : `${formatCount(equals)} times`}, most recently from ${biggest.game} by ${ticket}.`,
      `Since ${formatDate(since)}, tickets sold in the province have won ${countOf(count, 'prize')} of ${formatMoney(MIN_PRIZE)} or more: ${formatCount(hundredThousands)} of them ${was(hundredThousands)} worth $100,000 or more, and ${formatCount(millions)} ${was(millions)} worth $1 million or more. ${formatCount(online)} of the winning tickets ${was(online)} bought online.`,
      `The latest is ${prizeAmount(latest)} from ${latest.game}, won on ${formatLongDate(latest.date)} by a ticket sold ${sold(latest.location)}.`
    ]
  },

  /** @param {number} shown @param {number} all */
  biggestHeading: (shown, all) => shown < all ? `The ${formatCount(shown)} biggest wins` : `Every win of ${formatMoney(MIN_PRIZE)} or more`,
  biggestIntro: 'Largest first. Each date links to that draw’s full results.',
  newestHeading: `The latest wins of ${formatMoney(MIN_PRIZE)} or more`,
  newestIntro: 'Newest first, from every game.',
  /** For screen readers @param {string} heading The section's */
  tableLabel: (heading) => `Table: ${heading}`,
  game: 'Game',
  prize: 'Prize',
  amount: 'Amount',
  draw: 'Draw',
  soldIn: 'Sold in',
  online: 'Online',
  noPlace: 'Place not given',
  placeName,

  placesHeading: 'Where the winning tickets were sold',
  /** @param {ProvinceFacts} facts */
  placesIntro: ({ province, count, online, places }) => {
    const unknown = count - online - places.reduce((sum, place) => sum + place.count, 0)
    const [first, second] = places
    const most = first.count > (second?.count ?? 0) ? ` ${placeName(first.location.city ?? '')} had the most, with ${formatCount(first.count)}.` : ''
    return `The shops in ${NAMES[province]} that sold tickets winning ${formatMoney(MIN_PRIZE)} or more, by ${hasCounties(places) ? 'town. The results sometimes give only the county' : 'community'}.${most}${unknown ? ` The results give no place at all for ${formatCount(unknown)} ${unknown === 1 ? 'ticket' : 'tickets'}.` : ''}`
  },
  /** @param {readonly Place[]} places @returns {string} */
  place: (places) => hasCounties(places) ? 'Town or county' : 'Community',
  winningTickets: 'Winning tickets',
  biggestWin: 'Biggest win',

  aboutHeading: 'About these wins',
  /** @param {{ from: string, games: Game[] }[]} since @param {ProvinceWin | undefined} annuity The biggest listed prize that's paid over time @returns {string[]} Paragraphs */
  about: (since, annuity) => [
    `These are the biggest wins in the results we have, not of all time. They go back ${since.map(({ from, games }, i) => `${i && i === since.length - 1 ? 'and ' : ''}to ${formatDate(from)} for ${list(games.map(({ name }) => name))}`).join(', ')}. Wins are added after each draw.`,
    'The results say where a winning ticket was sold, not who won or where they live. When more than one ticket wins a prize, the amount is what each one received.',
    ...annuity ? [`The prize of ${annuity.paidOverTime} is ranked by its cash value in the results, ${formatMoney(annuity.amount)}.`] : []
  ],
  random: 'Every draw is random, so a place that sold a winning ticket is no luckier than any other.',

  moreHeading: 'More winners and results',
  /** For links to the page @param {Province} province */
  link: (province) => `Biggest recent wins in ${NAMES[province]}`,
  /** @param {Game} game */
  gameLink: (game) => `Latest ${game.name} numbers`,
  disclaimer: 'Unofficial. Always check your ticket with Atlantic Lottery or a retailer.',

  // The section of the home page that links to the pages
  homeNav: 'Winners',
  homeHeading: 'Biggest recent wins by province',
  /** @param {ProvinceWin} win */
  homeBiggest: (win) => `${prizeAmount(win)} from ${win.game}, sold ${sold(win.location)}, on ${formatDate(win.date)}.`,
  // And of each game's page
  gameNav: 'Biggest wins by province, from every game'
}

/** @typedef {typeof PROVINCE_EN} ProvinceText */
