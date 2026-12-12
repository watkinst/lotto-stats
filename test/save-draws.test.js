/** @import { Draw } from '../public/js/types.js' */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { missingResults, planSaves, SOURCES } from '../scripts/save-draws.js'
import { drawFixture, payout } from './fixtures.js'

const NOW = Date.parse('2026-12-12T12:00:00-04:00')

/**
 * Finds a game or add-on whose draws are saved
 * @param {string} folder e.g. 'lotto-max'
 */
const source = (folder) => {
  const found = SOURCES.find(source => source.folder === folder)
  if (!found) throw new Error(`No source ${folder}`)
  return found
}

const LOTTO_MAX = source('lotto-max')
const TWIST = source('twist')

/**
 * Builds a Lotto Max draw with all its results
 * @param {string} date YYYY-MM-DD
 * @param {number} [winners] How many won the jackpot
 * @returns {Draw}
 */
const completeDraw = (date, winners = 0) => {
  const draw = drawFixture({ date, numbers: [1, 2, 3, 4, 5, 6, 7], bonus: 8, payouts: [payout('LottoMax_7of7', winners, 65000000)] })
  return { ...draw, draw: { ...draw.draw, tag: '143389', tag_prize_payouts: [payout('Tag_6of6', 0, 100000)] } }
}

/**
 * Saves draws the way the script would
 * @param {Draw[]} draws
 * @returns {Map<string, string>}
 */
const savedFrom = (draws) => planSaves(LOTTO_MAX, draws, new Map(), NOW).added

describe('SOURCES', () => {
  it('has every game, and Twist once, each with its own folder', () => {
    assert.deepEqual(SOURCES.map(({ folder }) => folder), ['lotto-max', 'twist', 'lotto-649', 'daily-grand', 'atlantic-49'])
  })
})

describe('missingResults', () => {
  it('finds nothing missing from a draw with all its results', () => {
    assert.deepEqual(missingResults(LOTTO_MAX, completeDraw('2026-12-01')), [])
  })

  it('names each result a draw is missing', () => {
    const { draw, ...rest } = completeDraw('2026-12-01')
    const empty = { ...draw, winning_numbers: [], bonus_number: null, prize_payouts: [], tag: null, tag_prize_payouts: null }
    assert.deepEqual(missingResults(LOTTO_MAX, { ...rest, draw: empty }), ['winning numbers', 'prizes', 'bonus number', 'Tag number', 'Tag prizes'])
  })

  it("doesn't expect a bonus number or a Tag from Twist", () => {
    const { draw, ...rest } = drawFixture({ date: '2026-12-01', numbers: [1, 2, 3, 4, 5, 6, 7, 8], bonus: 0, payouts: [payout('LottoMaxTwist_7of8', 0, 100000)] })
    assert.deepEqual(missingResults(TWIST, { ...rest, draw: { ...draw, bonus_number: null } }), [])
  })
})

describe('planSaves', () => {
  it('adds draws that are at least a week old, and leaves newer ones for later', () => {
    const { added, recent } = planSaves(LOTTO_MAX, [completeDraw('2026-12-11'), completeDraw('2026-12-08'), completeDraw('2026-12-04')], new Map(), NOW)
    assert.deepEqual([...added.keys()], ['2026-12-04'])
    assert.deepEqual(recent, ['2026-12-11', '2026-12-08'])
  })

  it('saves the whole draw as JSON', () => {
    const draw = completeDraw('2026-12-01')
    assert.deepEqual(JSON.parse(savedFrom([draw]).get('2026-12-01') ?? ''), draw)
  })

  it("leaves out the next draw, which the API gives every past draw and changes after each one", () => {
    /** @param {string} date */
    const withNext = (date) => ({ ...completeDraw('2026-12-01'), next_draw: { draw_date: `${date}T22:30:00.000-04:00`, jackpot: 65000000 } })
    const saved = savedFrom([withNext('2026-12-11')])

    assert.equal(JSON.parse(saved.get('2026-12-01') ?? '').next_draw, null)
    assert.equal(planSaves(LOTTO_MAX, [withNext('2026-12-15')], saved, NOW).updated.size, 0)
  })

  it("changes nothing when the draws are already saved", () => {
    const draws = [completeDraw('2026-12-01'), completeDraw('2026-11-27')]
    const { added, updated, gap } = planSaves(LOTTO_MAX, draws, savedFrom(draws), NOW)
    assert.equal(added.size, 0)
    assert.equal(updated.size, 0)
    assert.equal(gap, false)
  })

  it('updates a saved draw that has been corrected', () => {
    const { added, updated } = planSaves(LOTTO_MAX, [completeDraw('2026-12-01', 1)], savedFrom([completeDraw('2026-12-01')]), NOW)
    assert.equal(added.size, 0)
    assert.deepEqual([...updated.keys()], ['2026-12-01'])
  })

  it('leaves out a draw with results missing, rather than replacing a saved one with it', () => {
    const draw = completeDraw('2026-12-01')
    const incomplete = { ...draw, draw: { ...draw.draw, prize_payouts: [] } }
    const plan = planSaves(LOTTO_MAX, [incomplete], savedFrom([draw]), NOW)
    assert.equal(plan.updated.size, 0)
    assert.deepEqual(plan.incomplete, [{ date: '2026-12-01', missing: ['prizes'] }])
  })

  it('reports a gap when the API has none of the saved draws left', () => {
    assert.equal(planSaves(LOTTO_MAX, [completeDraw('2026-12-01')], savedFrom([completeDraw('2025-06-03')]), NOW).gap, true)
  })

  it("throws for a date that couldn't name a file", () => {
    assert.throws(() => planSaves(LOTTO_MAX, [{ ...completeDraw('2026-12-01'), draw_date: '../../x' }], new Map(), NOW), /unexpected date/)
  })
})
