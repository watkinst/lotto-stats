// Saves each game's past draws in data/, so they outlast the Atlantic Lottery API, which drops a draw about a year
// after it was held. Run it with `npm run save-draws` every month or two, then commit the files.
//
// It skips recent draws, whose prizes may still be corrected, and any draw with results missing. If a saved draw has
// since been corrected, its file is updated. It never deletes a file.
/** @import { Draw } from '../public/js/types.js' */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { TWIST_NUMBERS } from '../public/js/add-ons.js'
import { getRecentDraws } from '../public/js/api.js'
import { GAMES } from '../public/js/games.js'

const DATA = join(import.meta.dirname, '..', 'data')
const DAY_MS = 24 * 60 * 60 * 1000

/** How old a draw must be to save, which leaves time for its prizes to be corrected */
export const MIN_AGE_DAYS = 7

/**
 * @typedef {object} Source A game or add-on whose draws are saved
 * @property {string} folder Its folder in data/, e.g. 'lotto-max'
 * @property {string} name e.g. 'Lotto Max'
 * @property {string} apiName The Atlantic Lottery API's name for it, e.g. 'LottoMax30'
 * @property {number} numberCount How many winning numbers a draw has
 * @property {boolean} addOn Whether it's an add-on, whose draws have no bonus number or Tag of their own
 */

/** @type {readonly Source[]} Every game, and Twist, whose results the API keeps separately from Lotto Max's */
export const SOURCES = GAMES.flatMap(({ id, name, apiName, pickCount, twistApiName }) => [
  { folder: id, name, apiName, numberCount: pickCount, addOn: false },
  ...twistApiName ? [{ folder: 'twist', name: 'Twist', apiName: twistApiName, numberCount: TWIST_NUMBERS, addOn: true }] : []
])

/**
 * The date a draw was held, which names its file
 * @param {Draw} draw
 * @returns {string} e.g. '2026-12-08'
 * @throws {Error} If the draw has no valid date
 */
const dateOf = (draw) => {
  const date = /^\d{4}-\d{2}-\d{2}(?=T)/.exec(draw.draw_date)?.[0]
  if (!date) throw new Error(`A ${draw.game} draw has an unexpected date: ${draw.draw_date}`)
  return date
}

/**
 * Finds what a draw's results are missing
 * @param {Source} source
 * @param {Draw} draw
 * @returns {string[]} e.g. ['prizes'], or an empty array if it has everything a draw's page needs
 */
export const missingResults = (source, { draw }) => [
  draw.winning_numbers?.length === source.numberCount ? '' : 'winning numbers',
  draw.prize_payouts?.length ? '' : 'prizes',
  source.addOn || draw.bonus_number ? '' : 'bonus number',
  source.addOn || draw.tag ? '' : 'Tag number',
  source.addOn || draw.tag_prize_payouts?.length ? '' : 'Tag prizes'
].filter(Boolean)

/**
 * Formats a draw as its file's contents. The API gives every past draw the next draw still to come, not the one that
 * followed it, so that's left out: it would be wrong, and would change every file after each draw.
 * @param {Draw} draw
 * @returns {string}
 */
const fileContents = (draw) => `${JSON.stringify({ ...draw, next_draw: null }, null, 2)}\n`

/**
 * @typedef {object} Plan What to do with a game's draws
 * @property {Map<string, string>} added Contents of the files to add, by the draw's date
 * @property {Map<string, string>} updated Contents of the files to replace, by the draw's date
 * @property {string[]} recent Dates of the draws that are too recent to save
 * @property {{ date: string, missing: string[] }[]} incomplete Draws left out because results are missing
 * @property {boolean} gap Whether draws may have been lost since the last save: the API no longer has any saved draw
 */

/**
 * Decides which of a game's draws to save
 * @param {Source} source
 * @param {readonly Draw[]} draws The draws the API has
 * @param {ReadonlyMap<string, string>} saved Contents of the files already saved, by the draw's date
 * @param {number} now The time now, in milliseconds
 * @returns {Plan}
 */
export const planSaves = (source, draws, saved, now) => {
  /** @type {Plan} */
  const plan = {
    added: new Map(),
    updated: new Map(),
    recent: [],
    incomplete: [],
    gap: saved.size > 0 && !draws.some(draw => saved.has(dateOf(draw)))
  }

  for (const draw of draws) {
    const date = dateOf(draw)
    const contents = fileContents(draw)
    const missing = missingResults(source, draw)

    if (now - Date.parse(draw.draw_date) < MIN_AGE_DAYS * DAY_MS) plan.recent.push(date)
    else if (missing.length) plan.incomplete.push({ date, missing })
    else if (!saved.has(date)) plan.added.set(date, contents)
    else if (saved.get(date) !== contents) plan.updated.set(date, contents)
  }

  return plan
}

/**
 * Reads the draws already saved for a game
 * @param {string} folder The path to its folder
 * @returns {Promise<Map<string, string>>} The files' contents by the draw's date, empty if there's no folder yet
 */
const readSaved = async (folder) => {
  await mkdir(folder, { recursive: true })
  const files = (await readdir(folder)).filter(file => file.endsWith('.json'))

  return new Map(await Promise.all(files.map(async file =>
    /** @type {[string, string]} */ ([file.slice(0, -'.json'.length), await readFile(join(folder, file), 'utf8')])
  )))
}

/**
 * Saves a game's draws, and reports what it did
 * @param {Source} source
 * @param {readonly Draw[]} draws The draws the API has
 * @returns {Promise<void>}
 */
const saveDraws = async (source, draws) => {
  const folder = join(DATA, source.folder)
  const saved = await readSaved(folder)
  const { added, updated, recent, incomplete, gap } = planSaves(source, draws, saved, Date.now())

  for (const [date, contents] of [...added, ...updated]) await writeFile(join(folder, `${date}.json`), contents)

  console.log(`${source.name}: ${added.size} added, ${updated.size} updated, ${saved.size + added.size} saved in all, ${recent.length} too recent`)
  if (updated.size) console.log(`  Updated: ${[...updated.keys()].join(', ')}`)
  for (const { date, missing } of incomplete) console.warn(`  Left out ${date}, which has no ${missing.join(' or ')}`)
  if (gap) console.warn('  The API no longer has any of the draws saved before, so some may have been lost since then')
}

if (import.meta.main) {
  // Every game's draws are loaded before any are saved, so a failed request changes nothing
  const draws = await Promise.all(SOURCES.map(getRecentDraws))
  for (const [i, source] of SOURCES.entries()) await saveDraws(source, draws[i])
}
