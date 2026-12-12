// Puts together every draw a game has results for: the ones saved in data/, which outlast the Atlantic Lottery API (see
// save-draws.js), and the ones the API still has, which are the most up to date.
/** @import { Draw } from '../public/js/types.js' */
/** @import { Source } from './save-draws.js' */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { missingResults } from './save-draws.js'

const DAY_MS = 24 * 60 * 60 * 1000
/** How old an unsaved draw can be before the build warns about it. The API drops draws after about 54 weeks. */
export const UNSAVED_WARNING_DAYS = 270

/**
 * The date a draw was held, which names its page
 * @param {Draw} draw
 * @returns {string} e.g. '2026-12-08'
 */
export const drawDate = (draw) => draw.draw_date.slice(0, 10)

/**
 * Reads a game's saved draws
 * @param {string} folder Its folder in data/
 * @returns {Promise<Draw[]>}
 */
export const readSavedDraws = async (folder) => {
  const files = (await readdir(folder)).filter(file => file.endsWith('.json'))
  return Promise.all(files.map(async file => JSON.parse(await readFile(join(folder, file), 'utf8'))))
}

/**
 * @typedef {object} History
 * @property {Draw[]} draws Every draw with all its results, oldest first
 * @property {{ date: string, missing: string[] }[]} incomplete The draws left out because results are missing, such as
 *   the latest one before its prizes are published
 * @property {string[]} unsaved Dates of the draws that should be saved soon, before the API drops them
 */

/**
 * Puts together a game's saved draws and the API's. The API's version of a draw wins, since it may have been corrected.
 * @param {Source} source
 * @param {readonly Draw[]} saved
 * @param {readonly Draw[]} live The API's draws, in any order, which can have the same draw twice
 * @param {number} now The time now, in milliseconds
 * @returns {History}
 */
export const drawHistory = (source, saved, live, now) => {
  const savedDates = new Set(saved.map(drawDate))
  /** @type {Map<string, Draw>} */
  const byDate = new Map()
  /** @type {Map<string, string[]>} */
  const incomplete = new Map()

  for (const draw of [...saved, ...live]) {
    const missing = missingResults(source, draw)
    if (missing.length) incomplete.set(drawDate(draw), missing)
    else byDate.set(drawDate(draw), draw)
  }

  return {
    draws: [...byDate.values()].sort((a, b) => a.draw_date.localeCompare(b.draw_date)),
    incomplete: [...incomplete].filter(([date]) => !byDate.has(date)).map(([date, missing]) => ({ date, missing })),
    unsaved: [...byDate.values()]
      .filter(draw => !savedDates.has(drawDate(draw)) && now - Date.parse(draw.draw_date) > UNSAVED_WARNING_DAYS * DAY_MS)
      .map(drawDate)
  }
}
