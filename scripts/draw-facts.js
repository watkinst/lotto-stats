// Works out what was particular to a draw, for its page: whether its jackpot was won and how long it had waited, how its
// numbers compare with the draws before it, and how many prizes were won in Atlantic Canada.
//
// A draw's facts come only from that draw, the ones before it, and the one right after it. They don't change as more
// draws are held, so a past draw's page stays the same and its date in the sitemap stays true.
/** @import { Game } from '../public/js/games.js' */
/** @import { AtlanticWin } from '../public/js/stats.js' */
/** @import { AtlanticBreakdown, Draw, PrizePayout } from '../public/js/types.js' */
import { atlanticWinners, bonusNumber, paidOverTime, prizeSummary, toNumbers } from '../public/js/stats.js'

const DAY_MS = 24 * 60 * 60 * 1000
/** Every game is drawn twice a week, 3 or 4 days apart, so a longer gap means draws are missing */
const MAX_DAYS_BETWEEN_DRAWS = 4
/** How many earlier draws a draw's numbers and prizes are compared with, about half a year */
const COMPARED_DRAWS = 50
/** With fewer earlier draws than this, an average or a wait says little */
const MIN_COMPARED_DRAWS = 10

const GOLD_BALL_TYPE = 'HERO'
/** The Gold Ball jackpot starts at $10 million, with 29 white balls, and grows by $2 million with each one drawn */
const GOLD_BALL_START = { jackpot: 10_000_000, whiteBalls: 29, increase: 2_000_000 }

/**
 * Lotto 6/49's Gold Ball jackpot in a draw. The results only give it when it's won.
 * @param {number} whiteBalls How many white balls were in the draw
 * @returns {number} In dollars
 */
export const goldBallJackpot = (whiteBalls) => GOLD_BALL_START.jackpot + (GOLD_BALL_START.whiteBalls - whiteBalls) * GOLD_BALL_START.increase

/**
 * @typedef {object} TopPrize The main draw's top prize
 * @property {number} winners
 * @property {number} jackpot The whole prize, in dollars
 * @property {number} each What each winner received, or the whole prize if nobody won
 * @property {string | null} paidOverTime How it's paid, if it's paid over time, in the current language
 * @property {{ region: string, count: number }[]} regions Where it was won, most first. Empty for Atlantic games.
 * @property {AtlanticBreakdown[]} atlantic Where in Atlantic Canada it was won
 */

/**
 * The parts of Canada a prize was won in
 * @param {PrizePayout} payout
 * @returns {{ region: string, count: number }[]} Most first
 */
export const regionsOf = (payout) => (payout.region_breakdowns ?? [])
  .map(({ region, number_of_prizes: count }) => ({ region, count }))
  .sort((a, b) => b.count - a.count)

/**
 * A draw's top prize
 * @param {Game} game
 * @param {Draw} draw
 * @returns {TopPrize | null} null if the results don't have it
 */
export const topPrize = (game, draw) => {
  const payout = draw.draw.prize_payouts.find(({ type }) => type === game.tiers[0].type)
  if (!payout) return null

  const { number_of_prizes: winners, prize_value: each } = payout
  return {
    winners,
    // A jackpot won by more than one ticket is shared, and the results give each one's share
    jackpot: Math.round(each * Math.max(1, winners)),
    each,
    paidOverTime: paidOverTime(payout),
    regions: regionsOf(payout),
    atlantic: payout.atlantic_breakdowns ?? []
  }
}

/**
 * @typedef {object} GoldBall Lotto 6/49's Gold Ball draw
 * @property {boolean} won Whether the gold ball was drawn, rather than a white ball
 * @property {number} prize What the winner received
 * @property {number} jackpot
 * @property {number} whiteBalls How many were in the draw, along with the gold ball
 * @property {string} selection The winning selection number
 * @property {{ region: string, count: number }[]} regions
 * @property {AtlanticBreakdown[]} atlantic
 */

/**
 * A draw's Gold Ball draw
 * @param {Draw} draw
 * @returns {GoldBall | null} null if it had none
 */
export const goldBall = (draw) => {
  const selection = draw.guaranteed_draws?.find(({ prize_payouts: payouts }) => payouts.some(({ type }) => type === GOLD_BALL_TYPE))
  const payout = selection?.prize_payouts.find(({ type }) => type === GOLD_BALL_TYPE)
  if (!selection || !payout || !draw.standard_balls) return null

  const won = Boolean(draw.jackpot_ball_drawn)
  return {
    won,
    prize: payout.prize_value,
    jackpot: won ? payout.prize_value : goldBallJackpot(draw.standard_balls),
    whiteBalls: draw.standard_balls,
    selection: selection.winning_number,
    regions: regionsOf(payout),
    atlantic: payout.atlantic_breakdowns ?? []
  }
}

/**
 * The draws before one, newest first, back to where draws are missing. Counts of draws, such as how long a jackpot had
 * waited, would be wrong past that.
 * @param {readonly Draw[]} draws Oldest first
 * @param {number} index
 * @returns {Draw[]}
 */
const drawsBefore = (draws, index) => {
  /** @param {Draw} draw */
  const day = (draw) => Date.parse(draw.draw_date.slice(0, 10)) / DAY_MS

  let first = index
  while (first > 0 && day(draws[first]) - day(draws[first - 1]) <= MAX_DAYS_BETWEEN_DRAWS) first--
  return draws.slice(first, index).reverse()
}

/**
 * @typedef {object} NumberFact What's known about one of a draw's numbers
 * @property {number} number
 * @property {{ date: string, drawsAgo: number } | null} last The draw it was last drawn in before this one, or null if
 *   it isn't in the earlier draws
 * @property {number} count How many of the compared draws it was drawn in
 */

/**
 * The numbers that are next to each other, such as 41 and 42
 * @param {readonly number[]} numbers In order
 * @returns {number[][]} Each run of 2 or more
 */
export const consecutiveRuns = (numbers) => {
  /** @type {number[][]} */
  const runs = []
  for (const number of numbers) {
    const run = runs.at(-1)
    if (run?.at(-1) === number - 1) run.push(number)
    else runs.push([number])
  }
  return runs.filter(run => run.length > 1)
}

/**
 * @typedef {object} DrawFacts
 * @property {Draw} draw
 * @property {string} date e.g. '2026-12-08'
 * @property {number[]} numbers In order
 * @property {number | null} bonus
 * @property {Draw | null} previous The draw before it that has a page
 * @property {Draw | null} next The draw after it that has a page
 * @property {TopPrize | null} top
 * @property {{ date: string, drawsAgo: number } | null} lastWon When the top prize was last won before this draw, or
 *   null if it wasn't in the earlier draws
 * @property {number} before How many earlier draws there are without a gap
 * @property {GoldBall | null} gold
 * @property {{ date: string, amount: number, goldBall: boolean, held: boolean } | null} nextJackpot The following
 *   draw's jackpot, for a game whose jackpot grows. held: whether that draw has a page, rather than still to come.
 * @property {number} prizes How many prizes were won
 * @property {number} paid What they were worth in all
 * @property {{ draws: number, prizes: number } | null} average The average number of prizes in the draws before it
 * @property {number} atlanticPrizes How many main draw prizes were won in Atlantic Canada, for a national game
 * @property {number} mainPrizes How many main draw prizes were won in all
 * @property {AtlanticWin[]} atlanticWins The bigger prizes won in Atlantic Canada, with where, largest first
 * @property {number} compared How many earlier draws the numbers are compared with
 * @property {NumberFact[]} numberFacts
 * @property {number[]} repeated The numbers that were also in the draw before, if there's no gap
 * @property {number[][]} consecutive
 */

/**
 * The jackpot of the draw that followed, or the next one to come
 * @param {Game} game
 * @param {Draw} draw
 * @param {Draw | null} next
 * @returns {DrawFacts['nextJackpot']}
 */
const followingJackpot = (game, draw, next) => {
  if (!game.growingJackpot) return null

  if (next) {
    const date = next.draw_date.slice(0, 10)
    const gold = goldBall(next)
    const top = topPrize(game, next)
    if (gold) return { date, amount: gold.jackpot, goldBall: true, held: true }
    return top && { date, amount: top.jackpot, goldBall: false, held: true }
  }

  // Only the newest draw's next_draw is the one that follows it, and only if it's later
  const coming = draw.next_draw
  if (!coming?.jackpot || coming.draw_date <= draw.draw_date) return null
  return { date: coming.draw_date.slice(0, 10), amount: coming.jackpot, goldBall: Boolean(coming.classic_jackpot), held: false }
}

/**
 * Works out the facts for one draw
 * @param {Game} game Localized
 * @param {readonly Draw[]} draws The game's history, oldest first
 * @param {number} index Which draw
 * @returns {DrawFacts}
 */
export const drawFacts = (game, draws, index) => {
  const draw = draws[index]
  const earlier = drawsBefore(draws, index)
  const compared = earlier.slice(0, COMPARED_DRAWS)
  const earlierNumbers = earlier.map(({ draw }) => toNumbers(draw.winning_numbers))
  const numbers = toNumbers(draw.draw.winning_numbers).sort((a, b) => a - b)
  const next = draws[index + 1] ?? null
  const wonIndex = earlier.findIndex(past => (topPrize(game, past)?.winners ?? 0) > 0)
  const { totalWinners, totalPaid } = prizeSummary(game, [draw])
  const main = draw.draw.prize_payouts.filter(({ type }) => game.tiers.some(tier => tier.type === type))

  return {
    draw,
    date: draw.draw_date.slice(0, 10),
    numbers,
    bonus: bonusNumber(draw),
    previous: draws[index - 1] ?? null,
    next,
    top: topPrize(game, draw),
    lastWon: wonIndex === -1 ? null : { date: earlier[wonIndex].draw_date.slice(0, 10), drawsAgo: wonIndex + 1 },
    before: earlier.length,
    gold: goldBall(draw),
    nextJackpot: followingJackpot(game, draw, next),
    prizes: totalWinners,
    paid: totalPaid,
    average: compared.length < MIN_COMPARED_DRAWS
      ? null
      : { draws: compared.length, prizes: prizeSummary(game, compared).totalWinners / compared.length },
    atlanticPrizes: main.flatMap(regionsOf).filter(({ region }) => region === 'Atlantic').reduce((sum, { count }) => sum + count, 0),
    mainPrizes: main.reduce((sum, payout) => sum + payout.number_of_prizes, 0),
    atlanticWins: atlanticWinners(game, [draw]),
    compared: compared.length,
    numberFacts: numbers.map(number => {
      const last = earlierNumbers.findIndex(past => past.includes(number))
      return {
        number,
        last: last === -1 ? null : { date: earlier[last].draw_date.slice(0, 10), drawsAgo: last + 1 },
        count: earlierNumbers.slice(0, COMPARED_DRAWS).filter(past => past.includes(number)).length
      }
    }),
    repeated: numbers.filter(number => earlierNumbers[0]?.includes(number)),
    consecutive: consecutiveRuns(numbers)
  }
}

/**
 * @typedef {object} YearFacts What happened in a game's draws in one year
 * @property {number} year
 * @property {Draw[]} draws Newest first
 * @property {string} from The first draw's date
 * @property {string} to The last draw's date
 * @property {{ date: string, numbers: number[], bonus: number | null } | null} latest The last draw's numbers, or null if a later year has draws
 * @property {boolean} startsLate Whether draws earlier in the year are missing
 * @property {Draw[]} topPrizeWins The draws whose top prize was won, newest first
 * @property {Draw[]} goldBallWins The draws whose gold ball was drawn, newest first
 * @property {number} prizes How many prizes were won
 * @property {number} paid What they were worth in all
 * @property {AtlanticWin[]} atlanticWins The bigger prizes won in Atlantic Canada, largest first
 */

/**
 * Works out the facts for each year a game has draws for
 * @param {Game} game Localized
 * @param {readonly Draw[]} draws The game's history, oldest first
 * @returns {YearFacts[]} Newest first
 */
export const yearFacts = (game, draws) => {
  const years = [...new Set(draws.map(draw => Number(draw.draw_date.slice(0, 4))))].sort((a, b) => b - a)

  return years.map(year => {
    const inYear = draws.filter(draw => Number(draw.draw_date.slice(0, 4)) === year).reverse()
    const { totalWinners, totalPaid } = prizeSummary(game, inYear)
    const first = /** @type {Draw} */ (inYear.at(-1))

    return {
      year,
      draws: inYear,
      from: first.draw_date.slice(0, 10),
      to: inYear[0].draw_date.slice(0, 10),
      latest: year === years[0]
        ? { date: inYear[0].draw_date.slice(0, 10), numbers: toNumbers(inYear[0].draw.winning_numbers).sort((a, b) => a - b), bonus: bonusNumber(inYear[0]) }
        : null,
      startsLate: first.draw_date.slice(5, 7) !== '01' || Number(first.draw_date.slice(8, 10)) > MAX_DAYS_BETWEEN_DRAWS,
      topPrizeWins: inYear.filter(draw => (topPrize(game, draw)?.winners ?? 0) > 0),
      goldBallWins: inYear.filter(draw => goldBall(draw)?.won),
      prizes: totalWinners,
      paid: totalPaid,
      atlanticWins: atlanticWinners(game, inYear).sort((a, b) => b.amount - a.amount)
    }
  })
}
