/** @import { Game } from '../public/js/games.js' */
/** @import { AtlanticBreakdown, Draw, PrizePayout } from '../public/js/types.js' */
import { findGame } from '../public/js/games.js'

/**
 * Finds a game that the tests rely on
 * @param {string} id e.g. 'lotto-max'
 * @returns {Game}
 */
export const game = (id) => {
  const found = findGame(id)
  if (!found) throw new Error(`No game ${id}`)
  return found
}

export const LOTTO_MAX = game('lotto-max')
export const LOTTO_649 = game('lotto-649')
export const DAILY_GRAND = game('daily-grand')
export const ATLANTIC_49 = game('atlantic-49')

/**
 * Formats a number the way the Atlantic Lottery API does
 * @param {number} number e.g. 7
 * @returns {string} e.g. '07'
 */
const pad = (number) => String(number).padStart(2, '0')

/**
 * Builds a prize payout
 * @param {string} type Prize type, e.g. 'LottoMax_4of7Bonus'
 * @param {number} winners
 * @param {number} value
 * @param {AtlanticBreakdown[] | null} [atlantic]
 * @returns {PrizePayout}
 */
export const payout = (type, winners, value, atlantic = null) => ({
  type,
  number_of_prizes: winners,
  prize_value: value,
  atlantic_breakdowns: atlantic
})

/**
 * Builds a draw as the proxy returns it
 * @param {object} options
 * @param {string} [options.game] The API's name for the game
 * @param {string} options.date YYYY-MM-DD
 * @param {number[]} options.numbers
 * @param {number} options.bonus
 * @param {PrizePayout[]} [options.payouts]
 * @param {{ numbers: number[], payout: PrizePayout }[]} [options.extras] Extra draws, e.g. Maxmillions
 * @param {PrizePayout[]} [options.selections] Payouts of selection-number draws, e.g. the Gold Ball draw
 * @returns {Draw}
 */
export const drawFixture = ({ game = 'LottoMax30', date, numbers, bonus, payouts = [], extras = [], selections = [] }) => ({
  game,
  draw_date: `${date}T23:29:59.000-04:00`,
  draw: { winning_numbers: numbers.map(pad), bonus_number: pad(bonus), prize_payouts: payouts },
  promotional_draws: extras.length
    ? extras.map(({ numbers, payout }) => ({ winning_numbers: numbers.map(pad), prize_payouts: [payout] }))
    : null,
  guaranteed_draws: selections.length
    ? selections.map((payout, i) => ({ winning_number: String(i).padStart(10, '0'), prize_payouts: [payout] }))
    : null,
  next_draw: null
})

/**
 * A seeded random number generator (mulberry32), so tests that use randomness always get the same results
 * @param {number} seed
 * @returns {() => number} Returns numbers from 0 (inclusive) to 1 (exclusive)
 */
export const seededRandom = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
