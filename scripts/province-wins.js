// Gathers the biggest prizes won in each Atlantic province, from every game and from the Tag and Twist add-ons, for its
// page (see province-pages.js). The results give the place a ticket was sold for every prize this big, but never who won.
/** @import { Game } from '../public/js/games.js' */
/** @import { AtlanticBreakdown, Draw } from '../public/js/types.js' */
import { TAG_TIERS, TWIST_NUMBERS, TWIST_TIERS } from '../public/js/add-ons.js'
import { isOnline } from '../public/js/format.js'
import { localizeGame } from '../public/js/games.js'
import { atlanticWinners } from '../public/js/stats.js'
import { language, t } from '../public/js/text.js'
import { drawDate } from './draw-history.js'

/** The smallest prize listed, in dollars */
export const MIN_PRIZE = 10_000

/** The provinces, by the results' codes for them, in the order the pages list them */
export const PROVINCES = /** @type {const} */ (['NB', 'NS', 'PE', 'NL'])

/** @typedef {typeof PROVINCES[number]} Province */

/**
 * @typedef {object} ProvinceWin A prize won in one of the provinces
 * @property {string} date The draw's, e.g. '2026-11-06'
 * @property {string} game The game's name, or the add-on's, e.g. 'Lotto Max' or 'Tag'
 * @property {string} prize The prize's name, e.g. '7/7'
 * @property {boolean} jackpot Whether it's the main draw's top prize
 * @property {number} amount What each winning ticket received, in dollars. For a prize paid over time, its cash value.
 * @property {string | null} paidOverTime How it's paid, if it's paid over time
 * @property {AtlanticBreakdown} location
 * @property {Game | null} drawnWith The game whose page for this date has the draw, or null if there's none
 */

/**
 * Lists every prize of MIN_PRIZE or more won in the provinces, in the current language
 * @param {ReadonlyMap<Game, readonly Draw[]>} drawsByGame Each game's draws with a page
 * @param {readonly Draw[]} twistDraws
 * @returns {ProvinceWin[]} Largest first, and the newest first among equals
 */
export const provinceWins = (drawsByGame, twistDraws) => {
  /** @type {ProvinceWin[]} */
  const wins = []
  /** @type {Map<string, Game>} The first game drawn each night, whose page has the night's Tag number */
  const gameByDate = new Map()

  for (const [englishGame, draws] of drawsByGame) {
    const game = localizeGame(englishGame, language)
    for (const { drawDate: date, prizeLabel, ...win } of atlanticWinners(game, draws)) {
      wins.push({ ...win, date: date.slice(0, 10), game: game.name, prize: prizeLabel, drawnWith: game })
    }

    for (const draw of draws) {
      const date = drawDate(draw)
      // One Tag number is drawn each night for every game, so each game's results have the same winners
      if (gameByDate.has(date)) continue
      gameByDate.set(date, game)

      for (const { type, matches } of TAG_TIERS) {
        for (const payout of draw.draw.tag_prize_payouts?.filter(payout => payout.type === type) ?? []) {
          for (const location of payout.atlantic_breakdowns ?? []) {
            wins.push({ date, game: t.latest.tagLabel, prize: t.latest.tagMatch(matches), jackpot: false, amount: payout.prize_value, paidOverTime: null, location, drawnWith: game })
          }
        }
      }
    }
  }

  const twistGame = [...drawsByGame.keys()].find(({ twistApiName }) => twistApiName)
  const twistDates = new Set(twistGame && drawsByGame.get(twistGame)?.map(drawDate))
  for (const draw of twistDraws) {
    const date = drawDate(draw)
    for (const { type, matches } of TWIST_TIERS) {
      for (const payout of draw.draw.prize_payouts.filter(payout => payout.type === type)) {
        for (const location of payout.atlantic_breakdowns ?? []) {
          wins.push({
            date,
            game: t.latest.twist,
            prize: t.latest.twistMatch(matches, TWIST_NUMBERS),
            jackpot: false,
            amount: payout.prize_value,
            paidOverTime: null,
            location,
            drawnWith: twistGame && twistDates.has(date) ? twistGame : null
          })
        }
      }
    }
  }

  return wins.filter(({ amount }) => amount >= MIN_PRIZE).sort((a, b) => b.amount - a.amount || b.date.localeCompare(a.date))
}

/**
 * @typedef {object} Place Somewhere that winning tickets were sold
 * @property {AtlanticBreakdown} location
 * @property {number} count How many winning tickets
 * @property {ProvinceWin} biggest
 */

/**
 * Whether some of the places are counties, which the results give in New Brunswick, Nova Scotia and Prince Edward Island
 * @param {readonly Place[]} places
 * @returns {boolean}
 */
export const hasCounties = (places) => places.some(({ location }) => location.city?.endsWith(' Co.'))

/**
 * @typedef {object} ProvinceFacts
 * @property {Province} province
 * @property {ProvinceWin[]} wins Largest first
 * @property {ProvinceWin[]} newest The same wins, newest first
 * @property {number} count How many winning tickets
 * @property {number} millions How many won $1 million or more
 * @property {number} hundredThousands How many won $100,000 or more
 * @property {number} online How many were sold online
 * @property {Place[]} places The towns and counties, with the most winning tickets first. Online sales, and tickets the
 *   results give no place for, aren't in it.
 */

/**
 * Works out the facts for one province
 * @param {Province} province
 * @param {readonly ProvinceWin[]} allWins From provinceWins
 * @returns {ProvinceFacts}
 */
export const provinceFacts = (province, allWins) => {
  const wins = allWins.filter(({ location }) => location.province === province)
  /** @param {readonly ProvinceWin[]} some */
  const tickets = (some) => some.reduce((sum, { location }) => sum + location.number_of_prizes, 0)
  const byPlace = Map.groupBy(wins.filter(({ location }) => location.city && !isOnline(location)), ({ location }) => location.city?.toUpperCase())

  return {
    province,
    wins,
    newest: wins.toSorted((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount),
    count: tickets(wins),
    millions: tickets(wins.filter(({ amount }) => amount >= 1_000_000)),
    hundredThousands: tickets(wins.filter(({ amount }) => amount >= 100_000)),
    online: tickets(wins.filter(({ location }) => isOnline(location))),
    // The wins are sorted, so each place's first is its biggest
    places: [...byPlace.values()]
      .map(places => ({ location: places[0].location, count: tickets(places), biggest: places[0] }))
      .sort((a, b) => b.count - a.count || b.biggest.amount - a.biggest.amount)
  }
}

/**
 * How far back the results go, grouped by date since some games start on the same one
 * @param {ReadonlyMap<Game, readonly Draw[]>} drawsByGame Each game's draws, oldest first
 * @returns {{ from: string, games: Game[] }[]} Earliest first, with the games in the current language
 */
export const resultsSince = (drawsByGame) => [...Map.groupBy(
  [...drawsByGame].filter(([, draws]) => draws.length),
  ([, draws]) => drawDate(draws[0])
)]
  .map(([from, games]) => ({ from, games: games.map(([game]) => localizeGame(game, language)) }))
  .sort((a, b) => a.from.localeCompare(b.from))
