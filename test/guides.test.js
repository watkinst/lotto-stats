import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { GAMES } from '../public/js/games.js'
import { tierProbability } from '../public/js/lotto.js'

const PROSE = join(import.meta.dirname, '..', 'templates', 'prose')

/**
 * A game's jackpot odds, as the number after "1 in", written in each language
 * @param {import('../public/js/games.js').Game} game
 * @returns {{ en: string, fr: string }} e.g. { en: '13,983,816', fr: '13&nbsp;983&nbsp;816' }
 */
const jackpotOdds = (game) => {
  const ways = Math.round(1 / tierProbability(game, game.tiers[0]))
  return { en: ways.toLocaleString('en-CA'), fr: ways.toLocaleString('en-CA').replaceAll(',', '&nbsp;') }
}

// The guides are written by hand, so these catch a figure left behind if a game's rules change
describe('the odds guide', () => {
  for (const language of /** @type {const} */ (['en', 'fr'])) {
    it(`gives each game's jackpot odds as the game's rules work them out, in ${language}`, async () => {
      const guide = await readFile(join(PROSE, `odds.${language}.html`), 'utf8')
      for (const game of GAMES) assert.ok(guide.includes(`1 ${language === 'en' ? 'in' : 'sur'} ${jackpotOdds(game)[language]}`), game.name)
    })
  }
})
