/** @import { Game } from '../public/js/games.js' */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatOdds } from '../public/js/format.js'
import { GAMES } from '../public/js/games.js'
import { choose, countMatches, isComplete, matchesBonus, quickPick, tierIndex, tierProbability } from '../public/js/lotto.js'
import { ATLANTIC_49, DAILY_GRAND, LOTTO_649, LOTTO_MAX, seededRandom } from './fixtures.js'

/**
 * The label of the prize for a result
 * @param {Game} game
 * @param {number} matches
 * @param {boolean} bonus
 * @returns {string | undefined} undefined for no prize
 */
const prize = (game, matches, bonus) => game.tiers[tierIndex(game, matches, bonus)]?.label

/**
 * Finds a prize level by its label
 * @param {Game} game
 * @param {string} label e.g. '6/7 + Bonus'
 */
const tier = (game, label) => {
  const found = game.tiers.find(t => t.label === label)
  assert.ok(found, `No tier ${label}`)
  return found
}

describe('games', () => {
  it('have unique ids and API names', () => {
    assert.equal(new Set(GAMES.map(g => g.id)).size, GAMES.length)
    assert.equal(new Set(GAMES.map(g => g.apiName)).size, GAMES.length)
  })
})

describe('tierIndex', () => {
  it("matches each game's results to its prize levels", () => {
    for (const game of GAMES) {
      for (const [i, { matches, bonus }] of game.tiers.entries()) {
        for (const withBonus of bonus === null ? [false, true] : [bonus]) {
          assert.equal(tierIndex(game, matches, withBonus), i, `${game.name} ${game.tiers[i].label}`)
        }
      }
    }
  })

  it('treats all main numbers matched as the Lotto Max jackpot whatever the bonus', () => {
    assert.equal(prize(LOTTO_MAX, 7, true), '7/7')
  })

  it('gives no Lotto Max prize for fewer than 3 matches, even with the bonus', () => {
    for (const matches of [0, 1, 2]) {
      assert.equal(prize(LOTTO_MAX, matches, false), undefined)
      assert.equal(prize(LOTTO_MAX, matches, true), undefined)
    }
  })

  it("ignores the bonus for Lotto 6/49 prizes that don't use it", () => {
    assert.equal(prize(LOTTO_649, 4, true), '4/6')
    assert.equal(prize(LOTTO_649, 3, true), '3/6')
    assert.equal(prize(LOTTO_649, 2, false), '2/6 (Free Play)')
  })

  it('gives no Atlantic 49 prize for 2 matches without the bonus', () => {
    assert.equal(prize(ATLANTIC_49, 2, true), '2/6 + Bonus')
    assert.equal(prize(ATLANTIC_49, 2, false), undefined)
  })

  it('needs the Grand Number for the lower Daily Grand prizes', () => {
    assert.equal(prize(DAILY_GRAND, 5, false), '5/5')
    assert.equal(prize(DAILY_GRAND, 0, true), 'Grand Number')
    assert.equal(prize(DAILY_GRAND, 2, false), undefined)
    assert.equal(prize(DAILY_GRAND, 0, false), undefined)
  })
})

describe('countMatches', () => {
  it('counts numbers in both sets, whatever their positions', () => {
    // The original app compared numbers position by position, so this would have counted 0
    assert.equal(countMatches(new Set([1, 2, 3, 4, 5, 6, 7]), [2, 3, 4, 5, 6, 7, 8]), 6)
  })
})

describe('matchesBonus', () => {
  it("checks a drawn bonus number against all of the player's numbers", () => {
    const player = { numbers: new Set([1, 2, 3, 4, 5, 6, 7]), bonus: null }

    assert.equal(matchesBonus(LOTTO_MAX, player, 4), true)
    assert.equal(matchesBonus(LOTTO_MAX, player, 40), false)
    assert.equal(matchesBonus(LOTTO_MAX, player, null), false)
  })

  it('checks a separate bonus number against the one the player picked for it', () => {
    const player = { numbers: new Set([1, 2, 3, 4, 5]), bonus: 6 }

    assert.equal(matchesBonus(DAILY_GRAND, player, 6), true)
    assert.equal(matchesBonus(DAILY_GRAND, player, 3), false) // 3 is one of the main numbers, which doesn't count
  })
})

describe('isComplete', () => {
  it('needs every main number, and a separately picked bonus number for games that have one', () => {
    assert.equal(isComplete(LOTTO_649, { numbers: new Set([1, 2, 3, 4, 5, 6]), bonus: null }), true)
    assert.equal(isComplete(LOTTO_649, { numbers: new Set([1, 2, 3, 4, 5]), bonus: null }), false)
    assert.equal(isComplete(DAILY_GRAND, { numbers: new Set([1, 2, 3, 4, 5]), bonus: null }), false)
    assert.equal(isComplete(DAILY_GRAND, { numbers: new Set([1, 2, 3, 4, 5]), bonus: 7 }), true)
  })
})

describe('tierProbability', () => {
  it('gives the jackpot odds as 1 in the number of possible draws', () => {
    assert.equal(choose(52, 7), 133_784_560)
    assert.equal(formatOdds(tierProbability(LOTTO_MAX, tier(LOTTO_MAX, '7/7'))), '1 in 133,784,560')
    assert.equal(formatOdds(tierProbability(LOTTO_649, tier(LOTTO_649, '6/6'))), '1 in 13,983,816')
    assert.equal(formatOdds(tierProbability(ATLANTIC_49, tier(ATLANTIC_49, '6/6'))), '1 in 13,983,816')
    // 5 numbers from 49, times 7 Grand Numbers
    assert.equal(formatOdds(tierProbability(DAILY_GRAND, tier(DAILY_GRAND, '5/5 + Grand Number'))), '1 in 13,348,188')
  })

  it('counts the winning combinations for 6 Lotto Max matches', () => {
    // 6/7 + Bonus: the drawn numbers are 6 of the player's 7, plus the bonus is their 7th (7 ways)
    assert.equal(tierProbability(LOTTO_MAX, tier(LOTTO_MAX, '6/7 + Bonus')), 7 / 133_784_560)
    // 6/7: 6 of the player's 7, plus one of the 45 other numbers (7 × 45 ways), and the bonus isn't their 7th (44 in 45)
    assert.ok(Math.abs(tierProbability(LOTTO_MAX, tier(LOTTO_MAX, '6/7')) - (7 * 44) / 133_784_560) < 1e-18)
  })

  it("matches Lotto 6/49's and Daily Grand's published odds", () => {
    // From the odds Lotto 6/49 and Daily Grand publish, which are rounded
    assert.equal(formatOdds(tierProbability(LOTTO_649, tier(LOTTO_649, '2/6 + Bonus'))), '1 in 81')
    assert.equal(formatOdds(tierProbability(LOTTO_649, tier(LOTTO_649, '3/6'))), '1 in 57')
    assert.equal(formatOdds(tierProbability(DAILY_GRAND, tier(DAILY_GRAND, '5/5'))), '1 in 2,224,698')
    assert.equal(formatOdds(tierProbability(DAILY_GRAND, tier(DAILY_GRAND, '4/5 + Grand Number'))), '1 in 60,674')
    assert.equal(formatOdds(tierProbability(DAILY_GRAND, tier(DAILY_GRAND, 'Grand Number'))), '1 in 12')
  })

  it('covers every possible result exactly once for every game', () => {
    for (const game of GAMES) {
      // Every possible result: each number of matches, with and without the bonus
      let total = 0
      for (let matches = 0; matches <= game.pickCount; matches++) {
        for (const bonus of [false, true]) total += tierProbability(game, { type: '', label: '', matches, bonus })
      }

      assert.ok(Math.abs(total - 1) < 1e-12, `${game.name}: ${total}`)
    }
  })

  it('gives the overall chance of a Lotto 6/49 prize as about 1 in 6.6', () => {
    const prizes = LOTTO_649.tiers.reduce((sum, t) => sum + tierProbability(LOTTO_649, t), 0)
    assert.equal((1 / prizes).toFixed(1), '6.6')
  })
})

describe('quickPick', () => {
  it("picks each game's numbers: all different, in range and sorted", () => {
    const random = seededRandom(1)

    for (const game of GAMES) {
      for (let i = 0; i < 1000; i++) {
        const { numbers, bonus } = quickPick(game, random)

        assert.equal(numbers.length, game.pickCount)
        assert.equal(new Set(numbers).size, game.pickCount)
        assert.ok(numbers.every(n => Number.isInteger(n) && n >= 1 && n <= game.maxNumber))
        assert.deepEqual(numbers, numbers.toSorted((a, b) => a - b))

        if (game.bonus.kind === 'separate') assert.ok(bonus !== null && bonus >= 1 && bonus <= game.bonus.maxNumber)
        else assert.equal(bonus, null)
      }
    }
  })

  it('can pick the highest and lowest numbers', () => {
    assert.deepEqual(quickPick(LOTTO_MAX, () => 0).numbers, [1, 2, 3, 4, 5, 6, 7])
    assert.ok(quickPick(LOTTO_MAX, () => 0.999999).numbers.includes(52))
    assert.equal(quickPick(DAILY_GRAND, () => 0.999999).bonus, 7)
  })
})
