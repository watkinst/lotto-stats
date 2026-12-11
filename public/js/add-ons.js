/** @import { Draw, PrizePayout } from './types.js' */
// Atlantic Lottery's add-ons to the games: Tag, a six-digit number drawn once a night for every game, and Twist,
// Lotto Max's add-on, matched against its 7 winning numbers and Bonus. Both are sold only in Atlantic Canada, so
// their winner counts are for Atlantic Canada.

/**
 * @typedef {object} AddOnTier
 * @property {string} type The Atlantic Lottery API's prize type, e.g. 'TAG_Last5'
 * @property {number} matches Digits (Tag) or numbers (Twist) matched
 */

/** @type {readonly AddOnTier[]} Tag's prizes, from all 6 digits in order down to the last digit */
export const TAG_TIERS = [
  { type: 'TAG_All6', matches: 6 },
  { type: 'TAG_Last5', matches: 5 },
  { type: 'TAG_Last4', matches: 4 },
  { type: 'TAG_Last3', matches: 3 },
  { type: 'TAG_Last2', matches: 2 },
  { type: 'TAG_Last1', matches: 1 }
]

/** @type {readonly AddOnTier[]} Twist's prizes, for matching 7 down to 3 of its 8 numbers */
export const TWIST_TIERS = [
  { type: 'LottoMaxTwist_7of8', matches: 7 },
  { type: 'LottoMaxTwist_6of8', matches: 6 },
  { type: 'LottoMaxTwist_5of8', matches: 5 },
  { type: 'LottoMaxTwist_4of8', matches: 4 },
  { type: 'LottoMaxTwist_3of8', matches: 3 }
]

/** How many numbers Twist draws: the main game's 7 and its Bonus */
export const TWIST_NUMBERS = 8

/**
 * @typedef {object} AddOnPrize One prize level's results
 * @property {number} matches
 * @property {number} prize Each winner's prize, in dollars
 * @property {number} winners
 */

/**
 * An add-on's prizes in one draw, in the order of its tiers. Prize levels the results don't have are left out.
 * @param {readonly AddOnTier[]} tiers
 * @param {readonly PrizePayout[] | null | undefined} payouts
 * @returns {AddOnPrize[]}
 */
const addOnPrizes = (tiers, payouts) => tiers.flatMap(({ type, matches }) => {
  const payout = payouts?.find(payout => payout.type === type)
  return payout ? [{ matches, prize: payout.prize_value, winners: payout.number_of_prizes }] : []
})

/**
 * A draw's Tag number and prizes
 * @param {Draw} draw
 * @returns {{ number: string, prizes: AddOnPrize[] } | null} null if the draw has no Tag
 */
export const tagResults = (draw) => {
  const number = draw.draw.tag
  return number ? { number, prizes: addOnPrizes(TAG_TIERS, draw.draw.tag_prize_payouts) } : null
}

/**
 * The Twist prizes for a draw
 * @param {Draw} draw The main game's draw
 * @param {Draw | null} twist The latest Twist draw
 * @returns {AddOnPrize[] | null} null if there's no Twist draw for this draw, such as before its results are published
 */
export const twistResults = (draw, twist) => {
  if (!twist || twist.draw_date.slice(0, 10) !== draw.draw_date.slice(0, 10)) return null

  const prizes = addOnPrizes(TWIST_TIERS, twist.draw.prize_payouts)
  return prizes.length ? prizes : null
}
