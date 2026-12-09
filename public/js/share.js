// Links that open a game's simulator with someone's numbers. The message shared with them is in the text modules.
// It has no browser dependencies, so it can be tested in Node.
/** @import { Game } from './games.js' */
/** @import { PlayerNumbers } from './lotto.js' */
import { isComplete } from './lotto.js'

const NUMBERS_PARAM = 'numbers'
const BONUS_PARAM = 'bonus'
const NUMBER_SEPARATOR = '-' // Unlike commas, dashes are never escaped in a link

/**
 * A link to a game's page that opens the simulator with a player's numbers
 * @param {Game} game
 * @param {PlayerNumbers} player
 * @param {string} pageUrl The game page's address, without a query or fragment
 * @returns {string} e.g. 'https://lottery.tdub.ca/daily-grand/?numbers=3-13-18-20-43&bonus=1#simulator'
 */
export const shareUrl = (game, player, pageUrl) => {
  const params = new URLSearchParams({ [NUMBERS_PARAM]: [...player.numbers].sort((a, b) => a - b).join(NUMBER_SEPARATOR) })
  if (game.bonus.kind === 'separate' && player.bonus !== null) params.set(BONUS_PARAM, String(player.bonus))

  return `${pageUrl}?${params}#simulator`
}

/**
 * Reads the numbers from a link made by shareUrl
 * @param {Game} game
 * @param {URLSearchParams} params The link's query
 * @returns {{ numbers: number[], bonus: number | null } | null} The numbers, or null if the link has none or they
 *   aren't a complete, valid set for the game
 */
export const sharedNumbers = (game, params) => {
  const text = params.get(NUMBERS_PARAM)
  if (!text) return null

  const numbers = text.split(NUMBER_SEPARATOR).map(Number)
  const bonusText = params.get(BONUS_PARAM)
  const bonus = game.bonus.kind === 'separate' && bonusText ? Number(bonusText) : null

  const valid = numbers.length === game.pickCount && numbers.every(n => Number.isInteger(n) && n >= 1 && n <= game.maxNumber) &&
    (bonus === null || (game.bonus.kind === 'separate' && Number.isInteger(bonus) && bonus >= 1 && bonus <= game.bonus.maxNumber))

  return valid && isComplete(game, { numbers: new Set(numbers), bonus }) ? { numbers, bonus } : null
}
