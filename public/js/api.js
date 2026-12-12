/** @import { Game } from './games.js' */
/** @import { Draw } from './types.js' */
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from './config.js'
import { t } from './text.js'

/**
 * Requests JSON from the proxy
 * @param {string} path e.g. '/latest/LottoMax30'
 * @returns {Promise<any>} The parsed response
 * @throws {Error} With a message that can be shown to the user
 */
const fetchJson = async (path) => {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  } catch (error) {
    throw new Error(t.errors.unreachable, { cause: error })
  }

  if (!response.ok) {
    // The proxy describes errors as { "error": message }, in English
    const body = await response.json().catch(() => null)
    throw new Error(body?.error ?? t.errors.server(response.status))
  }

  return response.json()
}

/**
 * Gets a game's most recent draw
 * @param {Pick<Game, 'apiName'>} game
 * @returns {Promise<Draw>}
 */
export const getLatestDraw = (game) => fetchJson(`/latest/${game.apiName}`)

/**
 * Gets the most recent draw of a game's Twist add-on, if it has one
 * @param {Game} game
 * @returns {Promise<Draw | null>} null if the game has no Twist, or its results can't be loaded, which leaves them
 *   off the page rather than holding up the game's own
 */
export const getLatestTwist = async (game) => {
  if (!game.twistApiName) return null

  try {
    return await getLatestDraw({ apiName: game.twistApiName })
  } catch (error) {
    console.warn(`Couldn't load the ${game.name} Twist results:`, error)
    return null
  }
}

/**
 * Gets every draw of a game that the Atlantic Lottery API has results for, newest first
 * @param {Pick<Game, 'apiName'>} game
 * @returns {Promise<Draw[]>}
 */
export const getRecentDraws = async (game) => {
  /** @type {string[]} */
  const drawDates = await fetchJson(`/draw_dates/${game.apiName}`)
  return fetchJson(`/draws/${game.apiName}/${drawDates.length}`)
}
