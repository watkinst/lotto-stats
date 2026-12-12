import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'
import { atlanticWinners, bonusFrequency, checkNumbers, countPrizeDraws, hottestAndColdest, numberFrequency, paidOverTime, prizeSummary } from '../public/js/stats.js'
import { setLanguage } from '../public/js/text.js'
import { ATLANTIC_49, DAILY_GRAND, LOTTO_649, LOTTO_MAX, drawFixture, payout } from './fixtures.js'

/**
 * A Maxmillions or MaxPlus draw. Its prize is shared if there's more than one winner.
 * @param {number[]} numbers
 * @param {'MaxMillions' | 'MaxPlus'} kind
 * @param {number} [winners]
 * @param {import('../public/js/types.js').AtlanticBreakdown[]} [atlantic]
 */
const maxExtra = (numbers, kind, winners = 0, atlantic) => ({
  numbers,
  payout: payout(`LottoMax_${kind}`, winners, (kind === 'MaxMillions' ? 1_000_000 : 100_000) / Math.max(1, winners), atlantic)
})

const NEWER = drawFixture({
  date: '2026-12-04',
  numbers: [1, 2, 3, 4, 5, 6, 7],
  bonus: 8,
  payouts: [
    payout('LottoMax_7of7', 0, 55_000_000),
    payout('LottoMax_4of7Bonus', 10, 50),
    payout('LottoMax_3of7', 1000, 6, [{ city: 'HALIFAX', province: 'NS', online: false, number_of_prizes: 3 }]),
    payout('LottoMaxTwist_3of8', 5000, 3) // A prize type this app doesn't show
  ],
  extras: [
    maxExtra([10, 11, 12, 13, 14, 15, 16], 'MaxMillions'),
    maxExtra([1, 2, 3, 4, 40, 41, 42], 'MaxMillions', 1, [{ city: 'www.alc.ca', province: 'NL', online: true, number_of_prizes: 1 }]),
    maxExtra([20, 21, 22, 23, 24, 25, 26], 'MaxPlus', 2, [{ city: 'MONCTON', province: 'NB', online: false, number_of_prizes: 1 }])
  ]
})

const OLDER = drawFixture({
  date: '2026-12-01',
  numbers: [1, 2, 3, 20, 21, 22, 23],
  bonus: 50,
  payouts: [
    payout('LottoMax_7of7', 1, 50_000_000, [{ city: 'RESTIGOUCHE Co.', province: 'NB', online: false, number_of_prizes: 1 }]),
    payout('LottoMax_4of7Bonus', 30, 60),
    payout('LottoMax_3of7', 3000, 6)
  ]
})

const DRAWS = [NEWER, OLDER]

const GRAND = drawFixture({
  game: 'DailyGrand',
  date: '2026-12-07',
  numbers: [2, 10, 16, 44, 49],
  bonus: 1,
  payouts: [
    { ...payout('DailyGrand_5of5', 1, 500_000, [{ city: 'SYDNEY', province: 'NS', online: false, number_of_prizes: 1 }]), guaranteed_prize_type: 'DailyGrand_Annuity', guaranteed_prize_english: '$25,000 a year for life' },
    payout('DailyGrand_2of5GrandNumber', 100, 10),
    payout('DailyGrand_GrandNumber', 1000, 3)
  ],
  extras: [{ numbers: [3, 4, 5, 6, 7], payout: payout('DailyGrand_BonusDraw', 0, 31_000) }]
})

const GOLD_BALL = drawFixture({
  game: 'Lotto649',
  date: '2026-11-21',
  numbers: [1, 2, 3, 4, 5, 6],
  bonus: 7,
  payouts: [payout('Lotto649_6of6', 0, 5_000_000), payout('Lotto649_2of6', 400_000, 3)],
  selections: [
    payout('HERO', 1, 14_000_000, [{ city: 'GANDER', province: 'NL', online: false, number_of_prizes: 1 }]),
    payout('Lotto649_Guaranteed', 1, 10_000),
    payout('Lotto649_Guaranteed', 1, 100_000)
  ]
})

describe('numberFrequency', () => {
  it('counts the main draw numbers', () => {
    const counts = numberFrequency(LOTTO_MAX, DRAWS, 'main')

    assert.equal(counts.length, 53)
    assert.equal(counts[1], 2)
    assert.equal(counts[7], 1)
    assert.equal(counts[10], 0)
    assert.equal(counts.reduce((a, b) => a + b, 0), 14)
  })

  it('counts the Maxmillions and MaxPlus numbers', () => {
    const counts = numberFrequency(LOTTO_MAX, DRAWS, 'extra')

    assert.equal(counts[1], 1)
    assert.equal(counts[10], 1)
    assert.equal(counts[26], 1)
    assert.equal(counts.reduce((a, b) => a + b, 0), 21)
  })

  it('counts both', () => {
    assert.equal(numberFrequency(LOTTO_MAX, DRAWS, 'all')[1], 3)
  })

  it("sizes the counts to the game's numbers", () => {
    assert.equal(numberFrequency(LOTTO_649, [GOLD_BALL], 'main').length, 50)
  })
})

describe('bonusFrequency', () => {
  it('counts the Grand Numbers', () => {
    assert.deepEqual(bonusFrequency(DAILY_GRAND, [GRAND, GRAND]), [0, 2, 0, 0, 0, 0, 0, 0])
  })

  it('is empty for games where the bonus is drawn from the main numbers', () => {
    assert.deepEqual(bonusFrequency(LOTTO_MAX, DRAWS), [])
  })
})

describe('hottestAndColdest', () => {
  it('orders by count, breaking ties with the lower number', () => {
    const { hottest, coldest } = hottestAndColdest(numberFrequency(LOTTO_MAX, DRAWS, 'main'), 4)

    assert.deepEqual(hottest, [{ number: 1, count: 2 }, { number: 2, count: 2 }, { number: 3, count: 2 }, { number: 4, count: 1 }])
    assert.deepEqual(coldest.map(n => n.number), [8, 9, 10, 11])
  })
})

describe('prizeSummary', () => {
  it('adds up winners and amounts paid for each prize level and kind of extra draw', () => {
    const { rows, totalWinners, totalPaid } = prizeSummary(LOTTO_MAX, DRAWS)
    const row = (/** @type {string} */ label) => rows.find(r => r.label === label)

    assert.deepEqual(row('4/7 + Bonus'), { label: '4/7 + Bonus', winners: 40, averageWinnersPerDraw: 20, averagePrize: 57.5, totalPaid: 2300 })
    assert.equal(row('7/7')?.averagePrize, 50_000_000)
    assert.equal(row('Maxmillions')?.winners, 1)
    assert.equal(row('MaxPlus')?.totalPaid, 100_000)
    assert.equal(row('MaxPlus')?.averagePrize, 50_000) // Shared by 2 winners
    assert.equal(totalWinners, 1 + 40 + 4000 + 1 + 2)
    assert.equal(totalPaid, 50_000_000 + 2300 + 24_000 + 1_000_000 + 100_000)
  })

  it('has no average prize for a level nobody won', () => {
    assert.equal(prizeSummary(LOTTO_MAX, [NEWER]).rows.find(r => r.label === '7/7')?.averagePrize, null)
  })

  it('includes selection-number draws, such as the Gold Ball draw', () => {
    const { rows } = prizeSummary(LOTTO_649, [GOLD_BALL])

    assert.deepEqual(rows.map(r => r.label).slice(-2), ['Gold Ball draw', 'Extra guaranteed prizes'])
    assert.equal(rows.find(r => r.label === 'Gold Ball draw')?.totalPaid, 14_000_000)
    assert.equal(rows.find(r => r.label === 'Extra guaranteed prizes')?.winners, 2)
  })
})

describe('checkNumbers', () => {
  it("finds each draw's prize, using the prize amounts from that draw", () => {
    // 1, 2, 3, 4 and the bonus (8) match the newer draw; 1, 2, 3 match the older one
    const { winningDraws, totalWon, bestMatches } = checkNumbers(LOTTO_MAX, { numbers: new Set([1, 2, 3, 4, 8, 30, 31]), bonus: null }, DRAWS)

    assert.deepEqual(winningDraws.map(r => [r.prizeLabel, r.prize]), [['4/7 + Bonus', 50], ['3/7', 6]])
    assert.equal(totalWon, 56)
    assert.equal(bestMatches, 4)
  })

  it('counts an extra draw win only when all 7 numbers match', () => {
    const { winningDraws, totalWon } = checkNumbers(LOTTO_MAX, { numbers: new Set([1, 2, 3, 4, 40, 41, 42]), bonus: null }, [NEWER])

    assert.deepEqual(winningDraws[0].extraWins, ['Maxmillions'])
    assert.equal(winningDraws[0].prizeLabel, '4/7')
    assert.equal(totalWon, 1_000_000) // The fixture has no 4/7 payout, so the main draw prize is 0
  })

  it("counts MaxPlus wins, at the draw's winners' share of the prize", () => {
    const { winningDraws, totalWon } = checkNumbers(LOTTO_MAX, { numbers: new Set([20, 21, 22, 23, 24, 25, 26]), bonus: null }, [NEWER])

    assert.deepEqual(winningDraws[0].extraWins, ['MaxPlus'])
    assert.equal(totalWon, 50_000)
  })

  it('never counts extra draw wins for an incomplete set of numbers', () => {
    assert.equal(checkNumbers(LOTTO_MAX, { numbers: new Set([1, 2]), bonus: null }, [NEWER]).winningDraws.length, 0)
  })

  it("checks Daily Grand's Grand Number separately from the main numbers", () => {
    // 2 and 10 match; the Grand Number (1) is one of the main numbers, which doesn't count
    const mainOnly = checkNumbers(DAILY_GRAND, { numbers: new Set([1, 2, 10, 20, 30]), bonus: 5 }, [GRAND])
    assert.equal(mainOnly.winningDraws.length, 0)

    const withGrandNumber = checkNumbers(DAILY_GRAND, { numbers: new Set([1, 2, 10, 20, 30]), bonus: 1 }, [GRAND])
    assert.deepEqual(withGrandNumber.winningDraws.map(r => [r.prizeLabel, r.prize]), [['2/5 + Grand Number', 10]])
  })

  it('describes prizes paid over time, and counts Daily Grand Bonus Draw wins', () => {
    const { winningDraws } = checkNumbers(DAILY_GRAND, { numbers: new Set([2, 10, 16, 44, 49]), bonus: 7 }, [GRAND])
    assert.equal(winningDraws[0].prizeLabel, '5/5')
    assert.equal(winningDraws[0].paidOverTime, '$25,000 a year for life')

    const bonusDraw = checkNumbers(DAILY_GRAND, { numbers: new Set([3, 4, 5, 6, 7]), bonus: 2 }, [GRAND])
    assert.deepEqual(bonusDraw.winningDraws[0].extraWins, ['Bonus Draw'])
    assert.equal(bonusDraw.totalWon, 31_000)
  })
})

describe('atlanticWinners', () => {
  it('lists Atlantic prizes, newest first and largest first within a draw', () => {
    const wins = atlanticWinners(LOTTO_MAX, DRAWS)

    assert.deepEqual(wins.map(w => [w.drawDate.slice(0, 10), w.prizeLabel, w.amount, w.jackpot]), [
      ['2026-12-04', 'Maxmillions', 1_000_000, false],
      ['2026-12-04', 'MaxPlus', 50_000, false],
      ['2026-12-04', '3/7', 6, false],
      ['2026-12-01', '7/7', 50_000_000, true]
    ])
  })

  it('includes selection-number draws and describes prizes paid over time', () => {
    assert.deepEqual(atlanticWinners(LOTTO_649, [GOLD_BALL]).map(w => [w.prizeLabel, w.amount]), [['Gold Ball draw', 14_000_000]])
    assert.equal(atlanticWinners(DAILY_GRAND, [GRAND])[0].paidOverTime, '$25,000 a year for life')
  })
})

describe('countPrizeDraws', () => {
  it('counts each kind of extra draw, with its prizes', () => {
    assert.deepEqual(countPrizeDraws(LOTTO_MAX, NEWER).map(({ kind, count, lowestPrize, highestPrize }) => [kind.label, count, lowestPrize, highestPrize]), [
      ['Maxmillions', 2, 1_000_000, 1_000_000],
      ['MaxPlus', 1, 100_000, 100_000]
    ])
  })

  it('gives the whole prize of a draw whose prize was shared', () => {
    const shared = drawFixture({
      date: '2026-10-20',
      numbers: [1, 2, 3, 4, 5, 6, 7],
      bonus: 8,
      extras: [
        { numbers: [10, 11, 12, 13, 14, 15, 16], payout: payout('LottoMax_MaxMillions', 3, 333_333.4) },
        { numbers: [20, 21, 22, 23, 24, 25, 26], payout: payout('LottoMax_MaxPlus', 2, 50_000) }
      ]
    })

    assert.deepEqual(countPrizeDraws(LOTTO_MAX, shared).map(({ lowestPrize, highestPrize }) => [lowestPrize, highestPrize]), [
      [1_000_000, 1_000_000],
      [100_000, 100_000]
    ])
  })

  it('counts selection-number draws, whose prizes can differ', () => {
    assert.deepEqual(countPrizeDraws(LOTTO_649, GOLD_BALL).map(({ kind, count, lowestPrize, highestPrize }) => [kind.label, count, lowestPrize, highestPrize]), [
      ['Gold Ball draw', 1, 14_000_000, 14_000_000],
      ['Extra guaranteed prizes', 2, 10_000, 100_000]
    ])
  })

  it('leaves out kinds a draw does not have', () => {
    assert.deepEqual(countPrizeDraws(LOTTO_MAX, OLDER), [])
    assert.deepEqual(countPrizeDraws(ATLANTIC_49, drawFixture({ game: 'Atlantic49', date: '2026-12-05', numbers: [1, 2, 3, 4, 5, 6], bonus: 7 })), [])
  })
})

describe('paidOverTime', () => {
  after(() => setLanguage('en'))

  it("corrects the API's wording for a prize paid for a month", () => {
    const prize = {
      ...payout('DailyGrand_BonusDraw', 0, 31000),
      guaranteed_prize_type: 'DailyGrand_Annuity',
      guaranteed_prize_english: '$1,000 a day for month',
      guaranteed_prize_french: '1 000 $ par jour month'
    }
    assert.equal(paidOverTime(prize), '$1,000 a day for a month')
    setLanguage('fr')
    assert.equal(paidOverTime(prize), '1 000 $ par jour pendant un mois')
    assert.equal(paidOverTime({ ...prize, guaranteed_prize_french: '1 000 $ par jour à vie' }), '1 000 $ par jour à vie')
  })
})
