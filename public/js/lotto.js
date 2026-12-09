// Rules that apply to any game in games.js: matching numbers to prizes, the odds, and Quick Pick
/** @import { Game, Tier } from './games.js' */

/**
 * @typedef {object} PlayerNumbers One set of a player's numbers
 * @property {ReadonlySet<number>} numbers The main numbers
 * @property {number | null} bonus The bonus number the player picked, for games where it's picked separately
 *   (e.g. Daily Grand's Grand Number), otherwise null
 */

/** @type {WeakMap<Game, Int8Array>} */
const TIER_TABLES = new WeakMap()

/**
 * A lookup table of prize levels, indexed by matches * 2 + (bonus matched ? 1 : 0). The simulator uses it
 * directly, since a table lookup is much faster than searching the tiers millions of times a second.
 * @param {Game} game
 * @returns {Int8Array} Indexes into game.tiers, or -1 for no prize
 */
export const tierTable = (game) => {
  let table = TIER_TABLES.get(game)

  if (!table) {
    table = new Int8Array((game.pickCount + 1) * 2)

    for (let matches = 0; matches <= game.pickCount; matches++) {
      for (const bonus of [false, true]) {
        table[matches * 2 + Number(bonus)] = game.tiers.findIndex(tier => tier.matches === matches && (tier.bonus === null || tier.bonus === bonus))
      }
    }

    TIER_TABLES.set(game, table)
  }

  return table
}

/**
 * Finds the prize level for a result
 * @param {Game} game
 * @param {number} matches Main numbers matched
 * @param {boolean} bonus Whether the bonus number was matched
 * @returns {number} Index into game.tiers, or -1 for no prize
 */
export const tierIndex = (game, matches, bonus) => tierTable(game)[matches * 2 + Number(bonus)]

/**
 * Counts how many of the player's numbers were drawn
 * @param {ReadonlySet<number>} picks The player's numbers
 * @param {readonly number[]} numbers The drawn numbers
 * @returns {number}
 */
export const countMatches = (picks, numbers) => numbers.filter(number => picks.has(number)).length

/**
 * Whether the player matched a draw's bonus number
 * @param {Game} game
 * @param {PlayerNumbers} player
 * @param {number | null} bonusNumber The draw's bonus number, if it has one
 * @returns {boolean}
 */
export const matchesBonus = (game, player, bonusNumber) => {
  if (bonusNumber === null) return false
  return game.bonus.kind === 'separate' ? player.bonus === bonusNumber : player.numbers.has(bonusNumber)
}

/**
 * Whether a player has picked all of their numbers, including a separately picked bonus number
 * @param {Game} game
 * @param {PlayerNumbers} player
 * @returns {boolean}
 */
export const isComplete = (game, player) => player.numbers.size === game.pickCount && (game.bonus.kind !== 'separate' || player.bonus !== null)

/**
 * The number of ways to choose k items from n
 * @param {number} n
 * @param {number} k
 * @returns {number}
 */
export const choose = (n, k) => {
  let result = 1
  for (let i = 1; i <= k; i++) result = result * (n - k + i) / i
  return Math.round(result)
}

/**
 * The exact chance of winning a prize level with one set of numbers
 * @param {Game} game
 * @param {Tier} tier
 * @returns {number} Between 0 and 1
 */
export const tierProbability = ({ pickCount, maxNumber, bonus: bonusRule }, { matches, bonus }) => {
  const notDrawn = maxNumber - pickCount
  const mainMatches = choose(pickCount, matches) * choose(notDrawn, pickCount - matches) / choose(maxNumber, pickCount)
  if (bonus === null) return mainMatches

  // A separate bonus number is a 1 in maxNumber chance. Otherwise the bonus is drawn from the numbers that
  // weren't, and the player's unmatched numbers are among them.
  const bonusChance = bonusRule.kind === 'separate' ? 1 / bonusRule.maxNumber : (pickCount - matches) / notDrawn
  return mainMatches * (bonus ? bonusChance : 1 - bonusChance)
}

/**
 * Picks random numbers, like a Quick Pick
 * @param {Game} game
 * @param {() => number} [random] Returns a number from 0 (inclusive) to 1 (exclusive)
 * @returns {{ numbers: number[], bonus: number | null }} pickCount different numbers from 1 to maxNumber, sorted,
 *   and a bonus number if the game has the player pick one
 */
export const quickPick = ({ pickCount, maxNumber, bonus }, random = Math.random) => {
  const numbers = Array.from({ length: maxNumber }, (_, i) => i + 1)

  // Partial Fisher-Yates shuffle: only the first pickCount positions need to be random
  for (let i = 0; i < pickCount; i++) {
    const j = i + Math.floor(random() * (maxNumber - i))
    ;[numbers[i], numbers[j]] = [numbers[j], numbers[i]]
  }

  return {
    numbers: numbers.slice(0, pickCount).sort((a, b) => a - b),
    bonus: bonus.kind === 'separate' ? 1 + Math.floor(random() * bonus.maxNumber) : null
  }
}
