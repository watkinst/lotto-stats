/** @import { Game } from '../public/js/games.js' */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { GAMES } from '../public/js/games.js'
import { tierProbability } from '../public/js/lotto.js'
import { DrawMachine, createResults, interpolateResults, runUntilJackpot, simulateDraws } from '../public/js/simulation.js'
import { DAILY_GRAND, LOTTO_649, LOTTO_MAX, seededRandom } from './fixtures.js'

/**
 * A draw machine that returns the given draws in turn
 * @param {number[][]} draws Each is the main numbers followed by the bonus number
 * @returns {DrawMachine}
 */
const fixedMachine = (draws) => {
  let i = 0
  return /** @type {DrawMachine} */ (/** @type {unknown} */ ({ draw: () => Uint8Array.from(draws[i++ % draws.length]) }))
}

/**
 * Labels a game's simulated wins
 * @param {Game} game
 * @param {number[]} wins
 * @returns {Record<string, number>} Wins by prize label, leaving out prizes that weren't won
 */
const winsByLabel = (game, wins) => Object.fromEntries(game.tiers.map((tier, i) => [tier.label, wins[i]]).filter(([, count]) => count))

const MAX_PICKS = { numbers: new Set([1, 2, 3, 4, 5, 6, 7]), bonus: null }
const GRAND_PICKS = { numbers: new Set([1, 2, 3, 4, 5]), bonus: 3 }

describe('DrawMachine', () => {
  it('draws different main numbers and a different bonus number, in range, for games with a drawn bonus', () => {
    for (const game of GAMES.filter(g => g.bonus.kind === 'drawn')) {
      const machine = new DrawMachine(game, seededRandom(42))

      for (let i = 0; i < 1000; i++) {
        const drawn = [...machine.draw()]

        assert.equal(drawn.length, game.pickCount + 1)
        assert.equal(new Set(drawn).size, game.pickCount + 1, game.name)
        assert.ok(drawn.every(n => n >= 1 && n <= game.maxNumber), game.name)
      }
    }
  })

  it('draws a separate bonus number from its own range', () => {
    const machine = new DrawMachine(DAILY_GRAND, seededRandom(42))
    const bonuses = new Set()

    for (let i = 0; i < 1000; i++) {
      const drawn = [...machine.draw()]
      const main = drawn.slice(0, 5)

      assert.equal(new Set(main).size, 5)
      assert.ok(main.every(n => n >= 1 && n <= 49))
      bonuses.add(drawn[5])
    }

    assert.deepEqual([...bonuses].sort(), [1, 2, 3, 4, 5, 6, 7])
  })
})

describe('simulateDraws', () => {
  it('records the prize level of each draw', () => {
    const machine = fixedMachine([
      [7, 6, 5, 40, 41, 42, 43, 44], // 3/7, in a different order from the picks
      [1, 2, 3, 40, 41, 42, 43, 4], // 3/7 + Bonus
      [1, 2, 3, 4, 5, 6, 40, 41], // 6/7
      [10, 11, 12, 13, 14, 15, 16, 1] // No prize
    ])

    const { draws, wins, jackpot } = simulateDraws(LOTTO_MAX, MAX_PICKS, 4, createResults(LOTTO_MAX), machine)

    assert.equal(draws, 4)
    assert.equal(jackpot, false)
    assert.deepEqual(winsByLabel(LOTTO_MAX, wins), { '6/7': 1, '3/7 + Bonus': 1, '3/7': 1 })
  })

  it('matches a separate bonus number only against the one the player picked for it', () => {
    const machine = fixedMachine([
      [1, 2, 40, 41, 42, 3], // 2/5 + Grand Number
      [40, 41, 42, 43, 44, 3], // Grand Number only
      [1, 2, 40, 41, 42, 4], // No prize: the Grand Number is 4, which is one of the main numbers but not the player's Grand Number
      [1, 2, 3, 4, 5, 6] // 5/5
    ])

    const { wins } = simulateDraws(DAILY_GRAND, GRAND_PICKS, 4, createResults(DAILY_GRAND), machine)

    assert.deepEqual(winsByLabel(DAILY_GRAND, wins), { '5/5': 1, '2/5 + Grand Number': 1, 'Grand Number': 1 })
  })

  it('stops at the jackpot', () => {
    const machine = fixedMachine([[10, 11, 12, 13, 14, 15, 16, 17], [7, 1, 6, 2, 5, 3, 4, 8]])

    const results = simulateDraws(LOTTO_MAX, MAX_PICKS, 100, createResults(LOTTO_MAX), machine)

    assert.equal(results.draws, 2)
    assert.equal(results.jackpot, true)
    assert.equal(results.wins[0], 1)
  })

  it("stops at Daily Grand's jackpot, which needs the Grand Number too", () => {
    const machine = fixedMachine([[1, 2, 3, 4, 5, 6], [5, 4, 3, 2, 1, 3]])

    const results = simulateDraws(DAILY_GRAND, GRAND_PICKS, 100, createResults(DAILY_GRAND), machine)

    assert.equal(results.draws, 2)
    assert.equal(results.jackpot, true)
    assert.deepEqual(winsByLabel(DAILY_GRAND, results.wins), { '5/5 + Grand Number': 1, '5/5': 1 })
  })

  it('wins each common prize about as often as the odds say, in every game', () => {
    const draws = 300_000

    for (const [game, player] of /** @type {const} */ ([
      [LOTTO_MAX, MAX_PICKS],
      [LOTTO_649, { numbers: new Set([1, 2, 3, 4, 5, 6]), bonus: null }],
      [DAILY_GRAND, GRAND_PICKS]
    ])) {
      const { wins } = simulateDraws(game, player, draws, createResults(game), new DrawMachine(game, seededRandom(7)))

      // Prizes expected at least 300 times have enough wins to compare
      game.tiers.forEach((tier, i) => {
        const expected = tierProbability(game, tier) * draws
        if (expected < 300) return

        const tolerance = 5 * Math.sqrt(expected) // 5 standard deviations
        assert.ok(Math.abs(wins[i] - expected) < tolerance, `${game.name} ${tier.label}: ${wins[i]} wins, expected about ${Math.round(expected)}`)
      })
    }
  })
})

describe('runUntilJackpot', () => {
  it('reports progress at each interval and once more at the jackpot', () => {
    // 250,000 draws without a prize, then the jackpot: three batches of 100,000 draws
    let draws = 0
    const machine = /** @type {DrawMachine} */ (/** @type {unknown} */ ({
      draw: () => Uint8Array.from(++draws > 250_000 ? [1, 2, 3, 4, 5, 6, 7, 8] : [10, 11, 12, 13, 14, 15, 16, 17])
    }))

    // A clock that moves on 30 ms each time it's read, so every other batch is past the 50 ms interval
    let time = 0
    /** @type {{ draws: number, jackpot: boolean }[]} */
    const progress = []

    const results = runUntilJackpot(LOTTO_MAX, MAX_PICKS, createResults(LOTTO_MAX), {
      onProgress: ({ draws, jackpot }) => progress.push({ draws, jackpot }),
      intervalMs: 50,
      machine,
      now: () => (time += 30)
    })

    assert.equal(results.draws, 250_001)
    assert.equal(results.jackpot, true)
    assert.deepEqual(progress, [{ draws: 200_000, jackpot: false }, { draws: 250_001, jackpot: true }])
  })

  it('continues from earlier results', () => {
    const earlier = createResults(LOTTO_MAX)
    earlier.draws = 1_000
    earlier.wins[8] = 25

    const machine = fixedMachine([[1, 2, 3, 4, 5, 6, 7, 8]])
    const results = runUntilJackpot(LOTTO_MAX, MAX_PICKS, earlier, { onProgress: () => {}, intervalMs: 50, machine, now: () => 0 })

    assert.equal(results.draws, 1_001)
    assert.equal(results.wins[8], 25)
    assert.equal(results.wins[0], 1)
  })
})

describe('interpolateResults', () => {
  const from = { draws: 1_000, wins: [0, 0, 0, 0, 0, 0, 0, 10, 100], jackpot: false }
  const to = { draws: 2_000, wins: [1, 0, 0, 0, 0, 0, 1, 20, 140], jackpot: true }

  it('estimates whole-number counts part of the way between two results', () => {
    assert.deepEqual(interpolateResults(from, to, 0.25), { draws: 1_250, wins: [0, 0, 0, 0, 0, 0, 0, 12, 110], jackpot: false })
  })

  it('matches the earlier results at 0 and the later results at 1', () => {
    assert.deepEqual(interpolateResults(from, to, 0), { ...from })
    assert.deepEqual(interpolateResults(from, to, 1), to)
  })

  it('only shows the jackpot once the later results are reached', () => {
    assert.equal(interpolateResults(from, to, 0.99).jackpot, false)
    assert.equal(interpolateResults(from, to, 0.99).wins[0], 0)
  })
})
