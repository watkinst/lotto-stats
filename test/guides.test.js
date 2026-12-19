import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { describe, it } from 'node:test'
import { GAMES } from '../public/js/games.js'
import { tierProbability } from '../public/js/lotto.js'
import { GUIDE_UPDATED, GUIDES } from '../scripts/guides.js'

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

/**
 * Runs git in the repository
 * @param {string[]} args
 * @returns {string | null} Its output, trimmed, or null if git isn't there to run
 */
const git = (args) => {
  try {
    return execFileSync('git', args, { cwd: join(import.meta.dirname, '..'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return null
  }
}

describe('the guides', () => {
  it('each have a date they were last updated', () => {
    for (const guide of GUIDES) assert.match(GUIDE_UPDATED[guide], /^\d{4}-\d{2}-\d{2}$/, guide)
  })

  it('each have one heading, which their date goes under', async () => {
    for (const guide of GUIDES) {
      for (const language of ['en', 'fr']) {
        const text = await readFile(join(PROSE, `${guide}.${language}.html`), 'utf8')
        assert.equal(text.split('</h1>\n').length, 2, `${guide}.${language}.html`)
      }
    }
  })

  // A shallow clone, like the one CI checks out, has only the latest commit, so every file would seem to have changed in it
  const history = git(['rev-parse', '--is-shallow-repository']) === 'false'

  it('are dated no earlier than the last commit that changed them', { skip: history ? false : 'needs the full git history' }, () => {
    for (const guide of GUIDES) {
      const files = ['en', 'fr'].map(language => `templates/prose/${guide}.${language}.html`)
      // The commit date in the committer's time zone, e.g. 2026-12-19. A guide not committed yet has none.
      const committed = git(['log', '-1', '--format=%cs', '--', ...files])
      if (committed) assert.ok(GUIDE_UPDATED[guide] >= committed, `${guide} was changed on ${committed}: update its date in scripts/guides.js`)
    }
  })
})
