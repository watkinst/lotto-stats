// Checks whether the live site shows each game's latest draw, by comparing the draw the proxy has with the one the
// live game page was built with (its data-latest-draw attribute). The scheduled deploy workflow runs it after draws
// and redeploys only when a page is out of date. Run it yourself with `node scripts/check-live.js`.
//
// In GitHub Actions it writes outdated=true or outdated=false to the step's outputs. If the proxy or the site can't
// be reached, that game counts as up to date: a redeploy couldn't get the results either, and the uptime monitor
// reports outages.
/** @import { Game } from '../public/js/games.js' */
import { appendFile } from 'node:fs/promises'
import { getLatestDraw } from '../public/js/api.js'
import { SITE_URL } from '../public/js/config.js'
import { GAMES } from '../public/js/games.js'

/**
 * Reads the date of the draw a game page was built with
 * @param {string} html The page
 * @returns {string | null} e.g. '2026-12-08', or null for a page built before pages held results
 */
export const builtDrawDate = (html) => /<html[^>]*\sdata-latest-draw="(\d{4}-\d{2}-\d{2})"/.exec(html)?.[1] ?? null

/**
 * Whether a game's live page shows its latest draw
 * @param {Game} game
 * @returns {Promise<boolean>} false if the page is out of date
 */
const isUpToDate = async (game) => {
  try {
    const [latest, response] = await Promise.all([getLatestDraw(game), fetch(`${SITE_URL}/${game.id}/`)])
    if (!response.ok) throw new Error(`The live ${game.name} page returned ${response.status}`)

    const live = builtDrawDate(await response.text())
    const newest = latest.draw_date.slice(0, 10)
    console.log(`${game.name}: live page shows ${live ?? 'no draw'}, latest draw is ${newest}`)

    return live === newest
  } catch (error) {
    console.warn(`${game.name}: couldn't check, so leaving it: ${/** @type {Error} */ (error).message}`)
    return true
  }
}

if (import.meta.main) {
  const outdated = (await Promise.all(GAMES.map(isUpToDate))).includes(false)
  console.log(outdated ? 'A page is out of date: redeploy.' : 'Every page is up to date.')

  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `outdated=${outdated}\n`)
}
