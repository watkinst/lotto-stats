// The English text of the draw pages and the year pages. It's only used when the site is built, so it isn't in
// public/js/text/, which every visitor's browser downloads. fr.js has the same text in French.
/** @import { Game, PrizeDrawType } from '../../public/js/games.js' */
/** @import { AtlanticBreakdown, Draw } from '../../public/js/types.js' */
/** @import { DrawFacts, GoldBall, TopPrize, YearFacts } from '../draw-facts.js' */
import { fitDescription, formatCount, formatDate, formatLocation, formatLongDate, formatMillions, formatMoney } from '../../public/js/format.js'
import { EN } from '../../public/js/text/en.js'
import { goldBall, topPrize } from '../draw-facts.js'

const { list } = EN

/** @type {Record<string, string>} Each part of Canada in the results, after "sold" or "won" */
const IN_REGION = {
  BritishColumbia: 'in British Columbia',
  West: 'in the Prairies or the territories',
  Ontario: 'in Ontario',
  Quebec: 'in Quebec',
  Atlantic: 'in Atlantic Canada'
}

/** @type {Record<string, string>} */
const IN_PROVINCE = {
  NB: 'in New Brunswick',
  NS: 'in Nova Scotia',
  PE: 'in Prince Edward Island',
  NL: 'in Newfoundland and Labrador'
}

/**
 * Where in Atlantic Canada a ticket was sold
 * @param {AtlanticBreakdown} location
 * @returns {string} e.g. 'in Whitbourne, NL' or 'online in Nova Scotia'
 */
const inPlace = (location) => {
  const province = IN_PROVINCE[location.province] ?? `in ${location.province}`
  if (location.online || location.city === 'www.alc.ca') return `online ${province}`
  return location.city ? `in ${formatLocation(location)}` : province
}

/**
 * Where a prize was won, as precisely as the results say
 * @param {{ regions: { region: string, count: number }[], atlantic: AtlanticBreakdown[] }} prize
 * @returns {string} e.g. 'in Ontario (2) and in Whitbourne, NL', or '' if the results don't say
 */
const where = ({ regions, atlantic }) => {
  const atlanticPlaces = atlantic.map(location => ({ place: inPlace(location), count: location.number_of_prizes }))
  const places = regions.length
    ? regions.flatMap(({ region, count }) => region === 'Atlantic' && atlanticPlaces.length ? atlanticPlaces : [{ place: IN_REGION[region] ?? `in ${region}`, count }])
    : atlanticPlaces
  return list(places.map(({ place, count }) => places.length > 1 && count > 1 ? `${place} (${formatCount(count)})` : place))
}

/**
 * @param {Game} game
 * @returns {string} What wins the top prize, e.g. 'all 5 numbers and the Grand Number'
 */
const allNumbers = (game) => `all ${game.pickCount} numbers${game.bonus.kind === 'separate' ? ` and the ${game.bonusName}` : ''}`

/**
 * Who won a prize in Atlantic Canada
 * @param {AtlanticBreakdown} location
 * @returns {string} e.g. 'by a ticket sold in Whitbourne, NL' or 'by 2 tickets sold online in Nova Scotia'
 */
const byTickets = (location) =>
  `by ${location.number_of_prizes > 1 ? `${formatCount(location.number_of_prizes)} tickets` : 'a ticket'} sold ${inPlace(location)}`

/**
 * What to call a game's top prize
 * @param {Game} game
 * @param {TopPrize} top
 * @returns {string} e.g. '$65 million jackpot' or 'top prize of $1,000 a day for life'
 */
const topPrizeName = (game, { jackpot, paidOverTime }) => {
  if (paidOverTime) return `top prize of ${paidOverTime}`
  if (game.id === 'lotto-649') return `${formatMillions(jackpot)} Classic jackpot`
  return `${formatMillions(jackpot)} ${game.id === 'daily-grand' ? 'top prize' : 'jackpot'}`
}

/**
 * @param {Game} game
 * @returns {string} What to call the top prize once it's been described
 */
const shortTopPrize = (game) => game.id === 'lotto-649' ? 'Classic jackpot' : game.id === 'daily-grand' ? 'top prize' : 'jackpot'

/**
 * @param {GoldBall} gold
 * @returns {string} e.g. '$14 million Gold Ball jackpot'
 */
const goldName = ({ jackpot }) => `${formatMillions(jackpot)} Gold Ball jackpot`

/**
 * @param {number} count
 * @returns {string} e.g. '1 draw' or '9 draws'
 */
const draws = (count) => `${formatCount(count)} ${count === 1 ? 'draw' : 'draws'}`

/**
 * Says whether a prize was won and where, briefly
 * @param {string} name
 * @param {boolean} won
 * @param {{ regions: { region: string, count: number }[], atlantic: AtlanticBreakdown[] }} prize
 * @returns {string} e.g. 'The $65 million jackpot was won in Ontario.'
 */
const brief = (name, won, prize) => won ? `The ${`${name} was won ${where(prize)}`.trim()}.` : `The ${name} wasn’t won.`

/**
 * The same, with a shorter version that leaves out where, for when there's no room
 * @param {string} name
 * @param {boolean} won
 * @param {{ regions: { region: string, count: number }[], atlantic: AtlanticBreakdown[] }} prize
 * @returns {string[]}
 */
const briefVersions = (name, won, prize) => [brief(name, won, prize), ...won ? [`The ${name} was won.`] : []]

/**
 * Says whether the top prize was won, by how many tickets and where
 * @param {Game} game
 * @param {TopPrize} top
 * @returns {string}
 */
const topPrizeSentence = (game, top) => {
  const name = topPrizeName(game, top)
  const sold = where(top)
  if (!top.winners) return `Nobody matched ${allNumbers(game)}, so the ${name} wasn’t won.`
  if (top.winners === 1) return `One ticket${sold && `, sold ${sold},`} matched ${allNumbers(game)} and won the ${name}.`
  if (top.paidOverTime) return `${formatCount(top.winners)} tickets matched ${allNumbers(game)}, and each won the ${name}.${sold && ` They were sold ${sold}.`}`
  return `${formatCount(top.winners)} tickets matched ${allNumbers(game)} and shared the ${name}, for ${formatMoney(top.each)} each.${sold && ` They were sold ${sold}.`}`
}

/**
 * Says how long the top prize had gone without being won
 * @param {Game} game
 * @param {DrawFacts} facts
 * @returns {string | null} null if there are too few earlier draws to say
 */
const waitSentence = (game, { top, lastWon, before, average }) => {
  const name = shortTopPrize(game)
  if (lastWon?.drawsAgo === 1) return `The ${name} had ${top?.winners ? 'also ' : ''}been won in the draw before, on ${formatLongDate(lastWon.date)}.`
  if (lastWon) return `The ${name} had last been won on ${formatLongDate(lastWon.date)}, ${draws(lastWon.drawsAgo)} earlier.`
  return average ? `The ${name} hadn’t been won in any of the ${draws(before)} before this one that we have results for.` : null
}

/**
 * Says what happened in the Gold Ball draw
 * @param {GoldBall} gold
 * @returns {string}
 */
const goldSentence = (gold) => {
  const white = `${formatCount(gold.whiteBalls)} white ${gold.whiteBalls === 1 ? 'ball' : 'balls'}`
  const sold = where(gold)
  const ticket = `the ticket with selection number ${gold.selection}${sold && `, sold ${sold},`}`
  return gold.won
    ? `In the Gold Ball draw, the gold ball was drawn from a set that also had ${white}, so ${ticket} won the ${goldName(gold)}.`
    : `In the Gold Ball draw, a white ball was drawn from a set of ${white} and the gold ball, so ${ticket} won ${formatMoney(gold.prize)} and the ${goldName(gold)} wasn’t won.`
}

/**
 * Says what the jackpot was, or is, in the following draw
 * @param {NonNullable<DrawFacts['nextJackpot']>} next
 * @returns {string}
 */
const nextJackpotSentence = ({ date, amount, goldBall, held }) =>
  `The ${goldBall ? 'Gold Ball jackpot' : 'jackpot'} for the next draw, on ${formatLongDate(date)}, ${held ? 'was' : 'is'} ${formatMillions(amount)}.`

/**
 * Says how many prizes were won, compared with the draws before
 * @param {DrawFacts} facts
 * @returns {string}
 */
const prizesSentence = ({ prizes, paid, average }) => {
  const total = `In all, the draw had ${formatCount(prizes)} winning prizes, worth ${formatMoney(Math.round(paid))}.`
  if (!average) return total

  const percent = Math.round((prizes / average.prizes - 1) * 100)
  const compared = percent === 0 ? 'about the same number as' : `${formatCount(Math.abs(percent))}% ${percent > 0 ? 'more' : 'fewer'} than`
  return `${total} That’s ${compared} the average of the ${draws(average.draws)} before it.`
}

/**
 * Says which numbers were also in the draw before
 * @param {DrawFacts} facts
 * @returns {string | null} null if the draw before isn't known
 */
const repeatedSentence = ({ before, previous, repeated }) => {
  if (!before || !previous) return null
  const draw = `the draw before, on ${formatLongDate(previous.draw_date)}`
  if (!repeated.length) return `None of these numbers were in ${draw}.`
  return repeated.length === 1 ? `${repeated[0]} was also in ${draw}.` : `${list(repeated.map(String))} were also in ${draw}.`
}

/**
 * Describes the numbers as a set
 * @param {DrawFacts} facts
 * @returns {string}
 */
const mixSentence = ({ numbers, consecutive }) => {
  const odd = numbers.filter(number => number % 2).length
  const even = numbers.length - odd
  const mix = odd === 0 ? 'All of the numbers are even' : even === 0 ? 'All of the numbers are odd' : `${odd} of the numbers ${odd === 1 ? 'is' : 'are'} odd and ${even} ${even === 1 ? 'is' : 'are'} even`
  return `${mix}, and they add up to ${formatCount(numbers.reduce((sum, number) => sum + number, 0))}.${consecutive.map(run => ` ${list(run.map(String))} come one after the other.`).join('')}`
}

/**
 * Says which number had gone undrawn the longest
 * @param {DrawFacts} facts
 * @returns {string | null} null if there are too few earlier draws to say
 */
const longestWaitSentence = ({ numberFacts, before, average }) => {
  if (!average) return null

  const undrawn = numberFacts.filter(({ last }) => !last).map(({ number }) => String(number))
  if (undrawn.length) return `${list(undrawn)} hadn’t been drawn in any of the ${draws(before)} before this one that we have results for.`

  const longest = numberFacts.reduce((a, b) => (b.last?.drawsAgo ?? 0) > (a.last?.drawsAgo ?? 0) ? b : a)
  return longest.last && `${longest.number} had gone the longest without being drawn: it last came up on ${formatLongDate(longest.last.date)}, ${draws(longest.last.drawsAgo)} earlier.`
}

/**
 * A draw's numbers with the bonus number named
 * @param {Game} game
 * @param {Pick<DrawFacts, 'numbers' | 'bonus'>} draw
 * @returns {string} e.g. '2, 4, 13, 24, 25, 41, 42 and Bonus 18'
 */
const drawNumbers = (game, { numbers, bonus }) => bonus === null ? list(numbers.map(String)) : `${numbers.join(', ')} and ${game.bonusName} ${bonus}`

/**
 * @param {number} count
 * @returns {string} e.g. 'once' or '14 times'
 */
const times = (count) => count === 1 ? 'once' : count === 2 ? 'twice' : `${formatCount(count)} times`

export const DRAW_EN = {
  breadcrumbs: 'Breadcrumb',
  home: 'Home',

  /** @param {Game} game @param {DrawFacts} facts */
  title: (game, { date }) => `${game.name} winning numbers for ${formatLongDate(date)}`,
  /** For the page's title in search results, where a longer one would be cut off @param {Game} game @param {DrawFacts} facts */
  shortTitle: (game, { date }) => `${game.name} winning numbers for ${formatDate(date)}`,
  /** @param {Game} game @param {DrawFacts} facts */
  description: (game, facts) => fitDescription([
    [`${drawNumbers(game, facts)}.`],
    facts.top ? briefVersions(topPrizeName(game, facts.top), facts.top.winners > 0, facts.top) : [''],
    facts.gold ? briefVersions(goldName(facts.gold), facts.gold.won, facts.gold) : [''],
    [
      `${formatCount(facts.prizes)} prizes won in all: see how many at each level, and the winners in Atlantic Canada.`,
      `${formatCount(facts.prizes)} prizes won in all: see the winners in Atlantic Canada.`,
      `${formatCount(facts.prizes)} prizes won in all.`,
      ''
    ]
  ]),

  previousDraw: 'Previous draw',
  nextDraw: 'Next draw',
  drawNav: 'Other draws',

  /** @param {Game} game @param {DrawFacts} facts */
  jackpotHeading: (game, { top, gold }) => {
    const names = [top && `the ${topPrizeName(game, top)}`, gold && `the ${goldName(gold)}`].filter(name => name !== null)
    return `Did anyone win ${names.join(' or ')}?`
  },
  /** @param {Game} game @param {DrawFacts} facts @returns {string[]} Paragraphs */
  jackpotText: (game, facts) => [
    [facts.top && topPrizeSentence(game, facts.top), waitSentence(game, facts)],
    [facts.gold && goldSentence(facts.gold)],
    [facts.nextJackpot && nextJackpotSentence(facts.nextJackpot)],
    [prizesSentence(facts)]
  ].map(sentences => sentences.filter(Boolean).join(' ')).filter(Boolean),

  /** @param {Game} game */
  prizesHeading: (game) => `${game.name} prizes and winners`,
  /** @param {Game} game @returns {string} */
  prizesIntro: (game) => game.region === 'atlantic'
    ? 'How many tickets won each prize, across Atlantic Canada.'
    : 'How many tickets won each prize, and in which part of Canada they were sold. The Prairies include the territories.',
  prizesTable: 'Table of prizes',
  prize: 'Prize',
  amount: 'Amount',
  winners: 'Winners',
  total: 'Total',
  regions: /** @type {[string, string][]} */ ([
    ['BritishColumbia', 'B.C.'],
    ['West', 'Prairies'],
    ['Ontario', 'Ontario'],
    ['Quebec', 'Quebec'],
    ['Atlantic', 'Atlantic']
  ]),

  /** @param {Game} game */
  extrasHeading: (game) => game.selectionDraws.length
    ? (game.id === 'lotto-649' ? 'Gold Ball and guaranteed prizes' : 'Guaranteed prize')
    : `${game.extraDrawsLabel} numbers`,
  /** @param {Game} game @returns {string} */
  extrasIntro: (game) => game.selectionDraws.length
    ? 'Won by the selection number printed on a ticket, rather than by the numbers played.'
    : `Extra draws held with the main one. Matching all ${game.pickCount} numbers of one wins its prize.`,
  /** @param {PrizeDrawType} kind @param {number} count @param {number} won */
  extraDraws: (kind, count, won) => {
    const wins = count === 1 ? (won ? 'won' : 'not won') : won === 0 ? 'none won' : won === count ? 'all won' : `${formatCount(won)} won`
    return `${formatCount(count)} ${count === 1 ? kind.drawName : kind.drawNamePlural}, ${wins}`
  },
  selectionTable: 'Table of selection numbers',
  winningNumbers: 'Winning numbers',
  selectionNumber: 'Selection number',
  result: 'Result',
  notWon: 'Not won',
  /** @param {{ winners: number, regions: { region: string, count: number }[], atlantic: AtlanticBreakdown[] }} prize */
  wonIn: (prize) => `Won ${prize.winners > 1 ? `by ${formatCount(prize.winners)} tickets ` : ''}${where(prize)}`.trim(),

  atlanticHeading: 'Winners in Atlantic Canada',
  /** @param {Game} game @param {DrawFacts} facts */
  atlanticText: (game, { atlanticPrizes, mainPrizes, atlanticWins: [biggest] }) => [
    game.region === 'national' && mainPrizes > 0 &&
      `Tickets sold in Atlantic Canada won ${formatCount(atlanticPrizes)} of the main draw’s ${formatCount(mainPrizes)} prizes.`,
    biggest
      ? `The biggest prize here was ${biggest.paidOverTime ?? formatMoney(biggest.amount)}, won ${byTickets(biggest.location)}.`
      : 'None of the bigger prizes, the ones the results give a place for, were won here.'
  ].filter(Boolean).join(' '),
  soldIn: 'Sold in',
  atlanticTable: 'Table of Atlantic Canada winners',

  numbersHeading: 'About these numbers',
  /** @param {DrawFacts} facts */
  numbersText: (facts) => [repeatedSentence(facts), mixSentence(facts), longestWaitSentence(facts)].filter(Boolean).join(' '),
  number: 'Number',
  lastDrawn: 'Last drawn before',
  earlier: 'Draws earlier',
  /** @param {number} count */
  timesDrawn: (count) => `Times in the ${draws(count)} before`,
  notDrawn: 'Not in our results',
  numbersTable: 'Table of the winning numbers',
  random: 'Every draw is random, so none of this says what will come up next.',

  moreHeading: 'More results',
  /** @param {Game} game */
  checkTicket: (game) => `Check your ${game.name} numbers`,
  /** @param {Game} game @param {string} date */
  sameNight: (game, date) => `${game.name} numbers for ${formatLongDate(date)}`,
  /** @param {Game} game @param {number} year */
  yearLink: (game, year) => `All ${game.name} numbers for ${year}`,
  /** @param {Game} game */
  latestLink: (game) => `Latest ${game.name} numbers`,
  disclaimer: 'Unofficial. Always check your ticket with Atlantic Lottery or a retailer.',

  // The year pages
  /** @param {Game} game @param {YearFacts} facts */
  yearTitle: (game, { year }) => `${game.name} results and winning numbers for ${year}`,
  /** @param {Game} game @param {YearFacts} facts */
  yearDescription: (game, { draws: inYear, from, to, latest, topPrizeWins, goldBallWins }) => {
    const wins = topPrizeWins.length ? `The ${shortTopPrize(game)} was won ${times(topPrizeWins.length)}${game.id === 'lotto-649' && goldBallWins.length ? ` and the Gold Ball jackpot ${times(goldBallWins.length)}` : ''}.` : ''
    const held = `${formatCount(inYear.length)} ${game.name} ${inYear.length === 1 ? 'draw' : 'draws'}`
    return fitDescription(latest
      ? [[`Latest winning numbers (${formatDate(latest.date)}): ${drawNumbers(game, latest)}.`], [`See ${held} since ${formatDate(from)}.`], [wins, '']]
      : [[`The results and winning numbers for ${held} from ${formatDate(from)} to ${formatDate(to)}.`], [wins, '']])
  },
  /** @param {Game} game @param {YearFacts} facts @returns {string[]} Paragraphs */
  yearText: (game, { year, draws: inYear, from, to, startsLate, topPrizeWins, goldBallWins, prizes, paid, atlanticWins: [biggest] }) => {
    const won = (/** @type {Draw[]} */ wins, /** @type {string} */ name) =>
      `The ${name} was won in ${formatCount(wins.length)} of them${wins.length ? `, most recently on ${formatLongDate(wins[0].draw_date)}` : ''}.`

    return [
      `${formatCount(inYear.length)} ${game.name} ${inYear.length === 1 ? 'draw' : 'draws'} held in ${year}, from ${formatLongDate(from)} to ${formatLongDate(to)}. ${won(topPrizeWins, shortTopPrize(game))}${game.id === 'lotto-649' ? ` ${won(goldBallWins, 'Gold Ball jackpot')}` : ''}${startsLate ? ` Draws before ${formatLongDate(from)} aren’t in our results.` : ''}`,
      `Together they had ${formatCount(prizes)} winning prizes, worth ${formatMoney(Math.round(paid))}.${biggest ? ` The biggest won in Atlantic Canada was ${biggest.paidOverTime ?? formatMoney(biggest.amount)}, on ${formatLongDate(biggest.drawDate)}, ${byTickets(biggest.location)}.` : ''}`
    ]
  },
  yearNav: 'Years',
  draw: 'Draw',
  /** @param {Game} game @returns {string} */
  topPrizes: (game) => game.id === 'daily-grand' ? 'Top prize' : 'Jackpot',
  /** @param {string} month e.g. 'December 2026' */
  monthTable: (month) => `Table of draws in ${month}`,
  /**
   * A draw's top prizes and whether they were won, for a table
   * @param {Game} game
   * @param {Draw} draw
   * @returns {{ name: string, result: string, won: boolean }[]}
   */
  topResults: (game, draw) => {
    const top = topPrize(game, draw)
    const gold = goldBall(draw)
    return [
      ...top ? [{ name: top.paidOverTime ?? `${gold ? 'Classic ' : ''}${formatMillions(top.jackpot)}`, result: top.winners ? 'won' : 'not won', won: top.winners > 0 }] : [],
      ...gold ? [{ name: `Gold Ball ${formatMillions(gold.jackpot)}`, result: gold.won ? 'won' : 'not won', won: gold.won }] : []
    ]
  },

  // The past results on a game's page
  pastNav: 'Past results',
  pastTable: 'Table of recent draws',
  /** @param {Game} game */
  pastHeading: (game) => `Past ${game.name} winning numbers`,
  /** @param {Game} game */
  pastIntro: (game) => `Each ${game.name} draw has its own page with its full results: how many won each prize, the winners in Atlantic Canada and more.`,
  /** @param {string} date */
  fullResults: (date) => `Full results for ${formatLongDate(date)}`,

  /** For the preview images shown with shared links @param {Game} game @param {DrawFacts} facts */
  imageFact: (game, { top, gold }) => gold
    ? `Gold Ball jackpot: <strong>${formatMillions(gold.jackpot)}</strong>`
    : top && `${game.id === 'daily-grand' ? 'Top prize' : 'Jackpot'}: <strong>${top.paidOverTime ?? formatMillions(top.jackpot)}</strong>`
}

/** @typedef {typeof DRAW_EN} DrawText */
