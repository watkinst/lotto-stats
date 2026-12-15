/** @import { Game } from '../public/js/games.js' */
/** @import { Language } from '../public/js/languages.js' */
/** @import { Draw } from '../public/js/types.js' */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, describe, it } from 'node:test'
import { MAX_DESCRIPTION, MAX_TITLE } from '../public/js/format.js'
import { GAMES, localizeGame } from '../public/js/games.js'
import { LANGUAGES } from '../public/js/languages.js'
import { toNumbers } from '../public/js/stats.js'
import { setLanguage } from '../public/js/text.js'
import { consecutiveRuns, drawFacts, goldBall, goldBallJackpot, yearFacts } from '../scripts/draw-facts.js'
import { drawHistory, readSavedDraws, UNSAVED_WARNING_DAYS } from '../scripts/draw-history.js'
import { drawPage, pastResults, yearPage } from '../scripts/draw-pages.js'
import { SOURCES } from '../scripts/save-draws.js'
import { installStaticDocument } from '../scripts/static-dom.js'
import { DAILY_GRAND, drawFixture, LOTTO_649, LOTTO_MAX, payout } from './fixtures.js'

const ROOT = join(import.meta.dirname, '..')
const SAVED = new Map(await Promise.all(GAMES.map(async game =>
  /** @type {[Game, Draw[]]} */ ([game, (await readSavedDraws(join(ROOT, 'data', game.id))).sort((a, b) => a.draw_date.localeCompare(b.draw_date))]))))
const TEMPLATE = await readFile(join(ROOT, 'templates', 'draw.html'), 'utf8')

/**
 * A Lotto Max draw whose jackpot was won or not
 * @param {string} date YYYY-MM-DD
 * @param {number} winners
 * @param {number[]} [numbers]
 * @returns {Draw}
 */
const maxDraw = (date, winners, numbers = [1, 2, 3, 4, 5, 6, 7]) =>
  drawFixture({ date, numbers, bonus: 8, payouts: [payout('LottoMax_7of7', winners, 10_000_000)] })

/**
 * Builds the page of every saved draw of a game
 * @param {Language} language
 * @param {Game} game
 * @returns {string[]}
 */
const savedPages = (language, game) => {
  const draws = SAVED.get(game) ?? []
  const localized = localizeGame(game, language)
  return draws.map((_draw, i) => drawPage(localized, drawFacts(localized, draws, i), { template: TEMPLATE, language, image: 'x.png', hasOwnImage: false, sameNight: [] }))
}

/**
 * Finds the one match of a pattern in a page
 * @param {string} html
 * @param {RegExp} pattern With one group
 * @returns {string}
 */
const only = (html, pattern) => {
  const matches = [...html.matchAll(new RegExp(pattern, 'gs'))]
  assert.equal(matches.length, 1, `${pattern} should match once`)
  return matches[0][1]
}

/**
 * A page's text, without its tags
 * @param {string} html
 * @param {string} id A section's id
 * @returns {string}
 */
const sectionText = (html, id) => only(html, new RegExp(`<section id="${id}"(.*?)</section>`)).replace(/<[^>]*>/g, ' ')

before(installStaticDocument)
after(() => setLanguage('en'))

describe('drawHistory', () => {
  const source = /** @type {import('../scripts/save-draws.js').Source} */ (SOURCES.find(({ folder }) => folder === 'lotto-max'))
  const now = Date.parse('2026-12-12T12:00:00-04:00')
  /** @param {string} date @param {number} [winners] */
  const complete = (date, winners = 0) => {
    const draw = maxDraw(date, winners)
    return { ...draw, draw: { ...draw.draw, tag: '143389', tag_prize_payouts: [payout('TAG_All6', 0, 100000)] } }
  }

  it("puts saved and live draws together, oldest first, with the API's version of a draw", () => {
    const { draws } = drawHistory(source, [complete('2025-12-05'), complete('2026-12-01')], [complete('2026-12-08'), complete('2026-12-01', 1), complete('2026-12-08')], now)
    assert.deepEqual(draws.map(draw => draw.draw_date.slice(0, 10)), ['2025-12-05', '2026-12-01', '2026-12-08'])
    assert.equal(draws[1].draw.prize_payouts[0].number_of_prizes, 1)
  })

  it('leaves out a draw until it has all its results', () => {
    const { draws, incomplete } = drawHistory(source, [], [maxDraw('2026-12-11', 0), complete('2026-12-08')], now)
    assert.equal(draws.length, 1)
    assert.deepEqual(incomplete, [{ date: '2026-12-11', missing: ['Tag number', 'Tag prizes'] }])
  })

  it('names the unsaved draws that the API will drop soon', () => {
    const old = new Date(now - (UNSAVED_WARNING_DAYS + 5) * 86400000).toISOString().slice(0, 10)
    assert.deepEqual(drawHistory(source, [], [complete(old), complete('2026-12-08')], now).unsaved, [old])
    assert.deepEqual(drawHistory(source, [complete(old)], [complete(old)], now).unsaved, [])
  })
})

describe('drawFacts', () => {
  it('counts the draws since the jackpot was last won', () => {
    const draws = [maxDraw('2026-12-01', 1), maxDraw('2026-12-04', 0), maxDraw('2026-12-08', 0)]
    assert.deepEqual(drawFacts(LOTTO_MAX, draws, 2).lastWon, { date: '2026-12-01', drawsAgo: 2 })
    assert.equal(drawFacts(LOTTO_MAX, draws, 0).lastWon, null)
  })

  it("doesn't count past a gap in the draws", () => {
    const draws = [maxDraw('2026-11-03', 1), maxDraw('2026-12-04', 0), maxDraw('2026-12-08', 0)]
    const facts = drawFacts(LOTTO_MAX, draws, 2)
    assert.equal(facts.lastWon, null)
    assert.equal(facts.before, 1)
  })

  it('multiplies a shared jackpot back up, since the results give each share', () => {
    assert.deepEqual(drawFacts(LOTTO_MAX, [maxDraw('2026-12-01', 2)], 0).top?.jackpot, 20_000_000)
  })

  it('finds when each number was last drawn, and the ones repeated from the draw before', () => {
    const draws = [maxDraw('2026-12-01', 0, [1, 2, 3, 4, 5, 6, 7]), maxDraw('2026-12-04', 0, [7, 11, 12, 13, 14, 15, 16]), maxDraw('2026-12-08', 0, [1, 7, 20, 21, 30, 40, 50])]
    const facts = drawFacts(LOTTO_MAX, draws, 2)
    assert.deepEqual(facts.numberFacts.slice(0, 3), [
      { number: 1, last: { date: '2026-12-01', drawsAgo: 2 }, count: 1 },
      { number: 7, last: { date: '2026-12-04', drawsAgo: 1 }, count: 2 },
      { number: 20, last: null, count: 0 }
    ])
    assert.deepEqual(facts.repeated, [7])
    assert.deepEqual(facts.consecutive, [[20, 21]])
  })

  it("takes the next jackpot from the draw that followed, not from a past draw's own next draw", () => {
    /** @param {Draw} draw */
    const withNext = (draw) => ({ ...draw, next_draw: { draw_date: '2026-12-15T22:30:00.000-04:00', jackpot: 70_000_000 } })
    const draws = [withNext(maxDraw('2026-12-08', 0)), withNext(maxDraw('2026-12-11', 0))]
    assert.deepEqual(drawFacts(LOTTO_MAX, draws, 0).nextJackpot, { date: '2026-12-11', amount: 10_000_000, goldBall: false, held: true })
    assert.deepEqual(drawFacts(LOTTO_MAX, draws, 1).nextJackpot, { date: '2026-12-15', amount: 70_000_000, goldBall: false, held: false })
  })

  it("stays the same once the next draw is known, so a page's date stays true", () => {
    const draws = SAVED.get(LOTTO_649) ?? []
    assert.deepEqual(drawFacts(LOTTO_649, draws, 60), drawFacts(LOTTO_649, draws.slice(0, 62), 60))
  })

  it('finds runs of consecutive numbers', () => {
    assert.deepEqual(consecutiveRuns([1, 2, 3, 8, 20, 21]), [[1, 2, 3], [20, 21]])
    assert.deepEqual(consecutiveRuns([1, 3, 5]), [])
  })
})

describe('goldBallJackpot', () => {
  it('matches the prize every time the gold ball was drawn', () => {
    const won = (SAVED.get(LOTTO_649) ?? []).filter(draw => goldBall(draw)?.won)
    assert.ok(won.length > 5)
    for (const draw of won) assert.equal(goldBallJackpot(draw.standard_balls ?? 0), goldBall(draw)?.prize, draw.draw_date)
  })
})

for (const language of LANGUAGES) {
  describe(`draw pages in ${language}`, () => {
    before(() => setLanguage(language))

    for (const game of GAMES) {
      it(`gives every ${game.name} draw a page with its full results`, () => {
        for (const html of savedPages(language, game)) {
          assert.doesNotMatch(html, /undefined|NaN|\[object|\{\{|>null/)
          assert.doesNotMatch(html.replace(/(href|src)="[^"]*"/g, ''), /\.\./, 'no sentence should end with two periods')
          for (const id of ['top', 'jackpot', 'prizes', 'atlantic-winners', 'numbers', 'more']) {
            assert.ok(sectionText(html, id).trim().length > 80, `${id} should have content`)
          }
          if (game.selectionDraws.length) sectionText(html, 'extra-draws')
          assert.equal([...only(html, /<section id="prizes".*?<tbody>(.*?)<\/tbody>/).matchAll(/<tr/g)].length, game.tiers.length)
          assert.match(html, /class="tag-chip"/)
          assert.match(html, /"@type":"BreadcrumbList"/)
          assert.equal([...html.matchAll(/data-ad-spot=/g)].length, 1, 'one ad spot')
          assert.match(only(html, /<section id="prizes"(.*?)<\/section>/), /data-ad-spot="draw"[^>]* hidden>/)
          assert.match(html, /<script type="module" src="\.\.\/\.\.\/(\.\.\/)?js\/page-ads\.js"><\/script>/)
        }
      })
    }

    it('gives no two pages the same title, description or text', () => {
      const pages = GAMES.flatMap(game => savedPages(language, game))
      /** @type {Record<string, (html: string) => string>} */
      const parts = {
        title: html => only(html, /<title>(.*?)<\/title>/),
        description: html => only(html, /<meta name="description" content="(.*?)">/),
        heading: html => only(html, /<h1[^>]*>(.*?)<\/h1>/),
        jackpot: html => sectionText(html, 'jackpot'),
        prizes: html => sectionText(html, 'prizes'),
        numbers: html => sectionText(html, 'numbers')
      }
      for (const [name, part] of Object.entries(parts)) assert.equal(new Set(pages.map(part)).size, pages.length, `every ${name} should be different`)
    })

    it('keeps every title and description to the length search engines show', () => {
      const pages = GAMES.flatMap(game => {
        const localized = localizeGame(game, language)
        return [...savedPages(language, game), ...yearFacts(localized, SAVED.get(game) ?? []).map(facts =>
          yearPage(localized, facts, { template: TEMPLATE, language, image: 'x.png', years: [] }))]
      })
      for (const html of pages) {
        const description = only(html, /<meta name="description" content="(.*?)">/)
        assert.ok(description.length <= MAX_DESCRIPTION, `${description.length}: ${description}`)
        const title = only(html, /<title>(.*?)<\/title>/).replaceAll('&amp;', '&')
        assert.ok(title.length <= MAX_TITLE, `${title.length}: ${title}`)
      }
    })

    it("starts only the newest year's description with its latest numbers", () => {
      for (const game of GAMES) {
        const localized = localizeGame(game, language)
        const draws = SAVED.get(game) ?? []
        const numbers = toNumbers(draws[draws.length - 1].draw.winning_numbers).sort((a, b) => a - b).join(', ')
        yearFacts(localized, draws).forEach((facts, i) => {
          const html = yearPage(localized, facts, { template: TEMPLATE, language, image: 'x.png', years: [] })
          const description = only(html, /<meta name="description" content="(.*?)">/)
          assert.equal(description.includes(numbers), i === 0, description)
          assert.match(only(html, /<title>(.*?)<\/title>/), language === 'en' ? /results/ : /Résultats/)
        })
      }
    })

    it('lists every draw of a year, with a link to its page', () => {
      for (const game of GAMES) {
        const localized = localizeGame(game, language)
        const years = yearFacts(localized, SAVED.get(game) ?? [])
        for (const facts of years) {
          const html = yearPage(localized, facts, { template: TEMPLATE, language, image: 'x.png', years: years.map(({ year }) => year) })
          for (const draw of facts.draws) assert.ok(html.includes(`href="../${draw.draw_date.slice(0, 10)}/"`))
          assert.doesNotMatch(html, /undefined|NaN|\[object|\{\{|>null/)
        }
      }
    })

    it("links a game's page to its newest draw and its years", () => {
      const game = localizeGame(DAILY_GRAND, language)
      const { pastHtml, fullResultsHref } = pastResults(game, SAVED.get(DAILY_GRAND) ?? [], [2026, 2025], language)
      assert.ok(pastHtml.includes(`href="${fullResultsHref}"`))
      assert.match(pastHtml, /href="2026\/".*href="2025\/"/s)
    })
  })
}

describe('draw page text', () => {
  const text = (/** @type {Draw[]} */ draws, /** @type {number} */ index) => {
    setLanguage('en')
    return sectionText(drawPage(LOTTO_MAX, drawFacts(LOTTO_MAX, draws, index), { template: TEMPLATE, language: 'en', image: 'x.png', hasOwnImage: false, sameNight: [] }), 'jackpot')
  }

  it('says whether the jackpot was won, by how many tickets and where', () => {
    const won = maxDraw('2026-12-01', 2)
    won.draw.prize_payouts[0].region_breakdowns = [{ region: 'Ontario', number_of_prizes: 1 }, { region: 'Atlantic', number_of_prizes: 1 }]
    won.draw.prize_payouts[0].atlantic_breakdowns = [{ city: 'ST. JOHN`S', province: 'NL', online: false, number_of_prizes: 1 }]

    assert.match(text([won], 0), /2 tickets matched all 7 numbers and shared the \$20 million jackpot, for \$10,000,000 each\. They were sold in Ontario and in St\. John’s, NL\./)
    assert.match(text([won, maxDraw('2026-12-04', 0)], 1), /wasn’t won\. The jackpot had been won in the draw before, on Tuesday, December 1, 2026\./)
  })
})
