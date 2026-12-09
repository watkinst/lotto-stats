// Runs the draw simulator in a background thread, so it can use a whole CPU core without slowing down the page.
// The page sends a StartMessage to start, and terminates the worker to stop it.
/** @import { SimulationResults } from './simulation.js' */
import { findGame } from './games.js'
import { PROGRESS_INTERVAL_MS, runUntilJackpot } from './simulation.js'

/**
 * @typedef {object} StartMessage
 * @property {string} gameId
 * @property {number[]} numbers The player's main numbers
 * @property {number | null} bonus The player's separately picked bonus number, if the game has one
 * @property {SimulationResults} results Where to start from
 */

/**
 * The parts of a worker's global scope this file uses. The project's types describe the page, not workers,
 * so they're declared here.
 * @typedef {object} WorkerScope
 * @property {(message: SimulationResults) => void} postMessage Sends a message to the page
 * @property {((event: MessageEvent<StartMessage>) => void) | null} onmessage
 */

const scope = /** @type {WorkerScope} */ (/** @type {unknown} */ (globalThis))

scope.onmessage = ({ data: { gameId, numbers, bonus, results } }) => {
  const game = findGame(gameId)
  if (!game) throw new Error(`Unknown game: ${gameId}`) // Reported to the page as an error event

  runUntilJackpot(game, { numbers: new Set(numbers), bonus }, results, {
    onProgress: (progress) => scope.postMessage(progress),
    intervalMs: PROGRESS_INTERVAL_MS
  })
}
