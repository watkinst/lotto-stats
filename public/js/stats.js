/** @import { Game, PrizeDrawType } from './games.js' */
/** @import { PlayerNumbers } from './lotto.js' */
/** @import { AtlanticBreakdown, Draw, PrizePayout } from './types.js' */
import { countMatches, isComplete, matchesBonus, tierIndex } from './lotto.js'
import { language } from './text.js'

/** @typedef {'main' | 'extra' | 'all'} NumberSource Which draws' numbers to count: the main draw, the extra draws, or both */

/**
 * Converts the Atlantic Lottery API's numbers, which are zero-padded strings, to numbers
 * @param {readonly string[]} numbers e.g. ['01', '11']
 * @returns {number[]} e.g. [1, 11]
 */
export const toNumbers = (numbers) => numbers.map(Number)

/**
 * A draw's bonus number
 * @param {Draw} draw
 * @returns {number | null}
 */
export const bonusNumber = (draw) => draw.draw.bonus_number === null ? null : Number(draw.draw.bonus_number)

/**
 * The payouts of a draw's extra draws, e.g. its Maxmillions and MaxPlus draws
 * @param {Draw} draw
 * @returns {PrizePayout[]}
 */
const extraPayouts = (draw) => (draw.promotional_draws ?? []).flatMap(extra => extra.prize_payouts)

/**
 * The payouts of a draw's selection-number draws, e.g. its Gold Ball draw
 * @param {Draw} draw
 * @returns {PrizePayout[]}
 */
const selectionPayouts = (draw) => (draw.guaranteed_draws ?? []).flatMap(selection => selection.prize_payouts)

/**
 * How a main draw prize is paid, if it's paid over time
 * @param {PrizePayout | undefined} payout
 * @returns {string | null} e.g. '$1,000 a day for life', in the page's language
 */
export const paidOverTime = (payout) => {
  if (!payout?.guaranteed_prize_type?.endsWith('_Annuity')) return null
  // The API words Daily Grand's $31,000 bonus prizes as '$1,000 a day for month' and '1 000 $ par jour month'
  const text = language === 'fr'
    ? payout.guaranteed_prize_french?.replace(/ month$/, ' pendant un mois')
    : payout.guaranteed_prize_english?.replace(/ for month$/, ' for a month')
  return text ?? null
}

/**
 * @typedef {object} PrizeDrawCount How many draws of one kind were held alongside a main draw
 * @property {PrizeDrawType} kind
 * @property {number} count
 * @property {number} lowestPrize
 * @property {number} highestPrize
 */

/**
 * Counts each kind of extra draw and selection-number draw held alongside a main draw
 * @param {Game} game
 * @param {Draw} draw
 * @returns {PrizeDrawCount[]} One entry for each kind the draw has
 */
export const countPrizeDraws = (game, draw) => {
  /**
   * @param {readonly PrizeDrawType[]} kinds
   * @param {readonly PrizePayout[]} payouts
   * @returns {PrizeDrawCount[]}
   */
  const count = (kinds, payouts) => kinds.map(kind => {
    // A prize won by more than one ticket is shared, so prize_value is each winner's share of it
    const prizes = payouts
      .filter(payout => payout.type === kind.type)
      .map(payout => Math.round(payout.prize_value * Math.max(1, payout.number_of_prizes)))
    return { kind, count: prizes.length, lowestPrize: Math.min(...prizes), highestPrize: Math.max(...prizes) }
  })

  return [...count(game.extraDraws, extraPayouts(draw)), ...count(game.selectionDraws, selectionPayouts(draw))]
    .filter(({ count }) => count > 0)
}

/**
 * Counts how often each number was drawn
 * @param {Game} game
 * @param {readonly Draw[]} draws
 * @param {NumberSource} source
 * @returns {number[]} Counts indexed by number, so index 0 is unused
 */
export const numberFrequency = (game, draws, source) => {
  const counts = new Array(game.maxNumber + 1).fill(0)

  for (const draw of draws) {
    const sets = []
    if (source !== 'extra') sets.push(toNumbers(draw.draw.winning_numbers))
    if (source !== 'main') sets.push(...(draw.promotional_draws ?? []).map(extra => toNumbers(extra.winning_numbers)))

    for (const number of sets.flat()) counts[number]++
  }

  return counts
}

/**
 * Counts how often each bonus number was drawn, for games where the player picks it separately
 * @param {Game} game
 * @param {readonly Draw[]} draws
 * @returns {number[]} Counts indexed by number, so index 0 is unused; empty for other games
 */
export const bonusFrequency = (game, draws) => {
  if (game.bonus.kind !== 'separate') return []

  const counts = new Array(game.bonus.maxNumber + 1).fill(0)
  for (const draw of draws) {
    const number = bonusNumber(draw)
    if (number !== null) counts[number]++
  }

  return counts
}

/** @typedef {{ number: number, count: number }} NumberCount */

/**
 * Finds the most and least often drawn numbers. Ties go to the lower number.
 * @param {readonly number[]} counts From numberFrequency
 * @param {number} size How many numbers to return in each list
 * @returns {{ hottest: NumberCount[], coldest: NumberCount[] }}
 */
export const hottestAndColdest = (counts, size) => {
  const numbers = counts.slice(1).map((count, i) => ({ number: i + 1, count }))

  return {
    hottest: numbers.toSorted((a, b) => b.count - a.count || a.number - b.number).slice(0, size),
    coldest: numbers.toSorted((a, b) => a.count - b.count || a.number - b.number).slice(0, size)
  }
}

/**
 * @typedef {object} PrizeRow
 * @property {string} label
 * @property {number} winners Across all draws
 * @property {number} averageWinnersPerDraw
 * @property {number | null} averagePrize Average amount paid to each winner, or null if nobody won
 * @property {number} totalPaid
 */

/**
 * Adds up the winners and amounts paid for one prize type
 * @param {string} label
 * @param {readonly PrizePayout[]} payouts
 * @param {number} drawCount
 * @returns {PrizeRow}
 */
const prizeRow = (label, payouts, drawCount) => {
  const winners = payouts.reduce((sum, payout) => sum + payout.number_of_prizes, 0)
  const totalPaid = payouts.reduce((sum, payout) => sum + payout.number_of_prizes * payout.prize_value, 0)

  return {
    label,
    winners,
    averageWinnersPerDraw: drawCount ? winners / drawCount : 0,
    averagePrize: winners ? totalPaid / winners : null,
    totalPaid
  }
}

/**
 * Summarizes the prizes won in a set of draws
 * @param {Game} game
 * @param {readonly Draw[]} draws
 * @returns {{ rows: PrizeRow[], totalWinners: number, totalPaid: number }} One row per prize level, then one per kind
 *   of extra draw and selection-number draw
 */
export const prizeSummary = (game, draws) => {
  const payouts = draws.flatMap(draw => draw.draw.prize_payouts)
  const extras = draws.flatMap(extraPayouts)
  const selections = draws.flatMap(selectionPayouts)

  /**
   * @param {{ type: string, label: string }} kind
   * @param {readonly PrizePayout[]} from
   */
  const row = ({ type, label }, from) => prizeRow(label, from.filter(payout => payout.type === type), draws.length)

  const rows = [
    ...game.tiers.map(tier => row(tier, payouts)),
    ...game.extraDraws.map(kind => row(kind, extras)),
    ...game.selectionDraws.map(kind => row(kind, selections))
  ]

  return {
    rows,
    totalWinners: rows.reduce((sum, row) => sum + row.winners, 0),
    totalPaid: rows.reduce((sum, row) => sum + row.totalPaid, 0)
  }
}

/**
 * @typedef {object} CheckedDraw How a player's numbers did in one draw
 * @property {string} drawDate
 * @property {number} matches Main numbers matched
 * @property {boolean} bonus Whether the bonus number was matched
 * @property {string | null} prizeLabel The main draw prize, if any
 * @property {number} prize Main draw winnings
 * @property {string | null} paidOverTime How the main draw prize is paid, if it's paid over time
 * @property {string[]} extraWins Labels of the extra draws matched exactly, e.g. ['MaxPlus']
 * @property {number} extraPrize Extra draw winnings
 */

/**
 * Checks a player's numbers against past draws. Selection-number draws aren't checked: they don't depend on the
 * player's numbers.
 * @param {Game} game
 * @param {PlayerNumbers} player
 * @param {readonly Draw[]} draws
 * @returns {{ results: CheckedDraw[], winningDraws: CheckedDraw[], totalWon: number, bestMatches: number }}
 */
export const checkNumbers = (game, player, draws) => {
  // An extra draw is won by matching all of its numbers, so an incomplete set of picks can't win one
  const canWinExtras = isComplete(game, player)

  const results = draws.map(draw => {
    const matches = countMatches(player.numbers, toNumbers(draw.draw.winning_numbers))
    const bonus = matchesBonus(game, player, bonusNumber(draw))
    const tier = game.tiers[tierIndex(game, matches, bonus)]
    const payout = tier && draw.draw.prize_payouts.find(p => p.type === tier.type)

    const extraPayoutsWon = canWinExtras
      ? (draw.promotional_draws ?? [])
        .filter(extra => countMatches(player.numbers, toNumbers(extra.winning_numbers)) === game.pickCount)
        .flatMap(extra => extra.prize_payouts)
        .flatMap(p => game.extraDraws.filter(kind => kind.type === p.type).map(kind => ({ label: kind.label, prize: p.prize_value })))
      : []

    return {
      drawDate: draw.draw_date,
      matches,
      bonus,
      prizeLabel: tier?.label ?? null,
      prize: payout?.prize_value ?? 0,
      paidOverTime: paidOverTime(payout),
      extraWins: extraPayoutsWon.map(win => win.label),
      extraPrize: extraPayoutsWon.reduce((sum, win) => sum + win.prize, 0)
    }
  })

  const winningDraws = results.filter(result => result.prizeLabel || result.extraWins.length)

  return {
    results,
    winningDraws,
    totalWon: winningDraws.reduce((sum, result) => sum + result.prize + result.extraPrize, 0),
    bestMatches: Math.max(0, ...results.map(result => result.matches))
  }
}

/**
 * @typedef {object} AtlanticWin A prize won in Atlantic Canada
 * @property {string} drawDate
 * @property {string} prizeLabel
 * @property {boolean} jackpot Whether it's the main draw's top prize
 * @property {number} amount Paid to each winner
 * @property {string | null} paidOverTime How the prize is paid, if it's paid over time
 * @property {AtlanticBreakdown} location
 */

/**
 * Lists the prizes won in Atlantic Canada, from the main draw, the extra draws and the selection-number draws,
 * newest and largest first
 * @param {Game} game
 * @param {readonly Draw[]} draws
 * @returns {AtlanticWin[]}
 */
export const atlanticWinners = (game, draws) => {
  /** @type {AtlanticWin[]} */
  const wins = []

  /**
   * Adds a win for each Atlantic location of a payout
   * @param {Draw} draw
   * @param {PrizePayout} payout
   * @param {string} prizeLabel
   * @param {boolean} [jackpot]
   */
  const addWins = (draw, payout, prizeLabel, jackpot = false) => {
    for (const location of payout.atlantic_breakdowns ?? []) {
      wins.push({ drawDate: draw.draw_date, prizeLabel, jackpot, amount: payout.prize_value, paidOverTime: paidOverTime(payout), location })
    }
  }

  /**
   * Adds the wins for each payout of a kind of extra or selection-number draw
   * @param {Draw} draw
   * @param {readonly PrizeDrawType[]} kinds
   * @param {readonly PrizePayout[]} payouts
   */
  const addPrizeDrawWins = (draw, kinds, payouts) => {
    for (const payout of payouts) {
      const kind = kinds.find(k => k.type === payout.type)
      if (kind) addWins(draw, payout, kind.label)
    }
  }

  for (const draw of draws) {
    game.tiers.forEach((tier, i) => {
      const payout = draw.draw.prize_payouts.find(p => p.type === tier.type)
      if (payout) addWins(draw, payout, tier.label, i === 0)
    })

    addPrizeDrawWins(draw, game.extraDraws, extraPayouts(draw))
    addPrizeDrawWins(draw, game.selectionDraws, selectionPayouts(draw))
  }

  return wins.sort((a, b) => b.drawDate.localeCompare(a.drawDate) || b.amount - a.amount)
}
