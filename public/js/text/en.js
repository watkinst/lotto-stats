// The site's English text. fr.js has the same text in French, and must have every key this has.
/** @import { FaqItem, Game, PrizeDrawType } from '../games.js' */
/** @import { SimulationResults } from '../simulation.js' */

/**
 * @typedef {object} NextJackpot The next draw's jackpot, for a game whose jackpot grows from draw to draw
 * @property {string} amount e.g. '$65 million'
 * @property {string} date The next draw's date, e.g. 'Fri, Dec 11'
 * @property {boolean} goldBall Whether it's Lotto 6/49's Gold Ball jackpot
 */

/**
 * @typedef {object} LatestNumbers The latest draw's winning numbers
 * @property {string} date e.g. 'December 8, 2026'
 * @property {number[]} numbers
 * @property {number | null} bonus
 */
import { fitDescription, formatCount, formatOdds, formatYears, SITE_NAME, withSiteName } from '../format.js'
import { tierProbability } from '../lotto.js'

/**
 * Joins words into a list
 * @param {readonly string[]} words
 * @returns {string} e.g. 'A, B and C'
 */
const list = (words) => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`

/**
 * A draw's winning numbers, with the bonus number named
 * @param {Game} game
 * @param {readonly number[]} numbers
 * @param {number | null} bonus
 * @returns {string} e.g. '2, 4, 13, 24, 25, 41, 42 and Bonus 18'
 */
const drawNumbers = (game, numbers, bonus) =>
  bonus === null ? list(numbers.map(String)) : `${numbers.join(', ')} and ${game.bonusName} ${bonus}`

/**
 * Counts draws of one kind
 * @param {PrizeDrawType} kind
 * @param {number} count
 * @returns {string} e.g. '6 Maxmillions draws'
 */
const drawCount = (kind, count) => `${formatCount(count)} ${count === 1 ? kind.drawName : kind.drawNamePlural}`

/**
 * @param {Game} game
 * @returns {string} e.g. 'all 5 numbers and a Grand Number'
 */
const allNumbers = (game) => `all ${game.pickCount} numbers${game.bonus.kind === 'separate' ? ` and a ${game.bonusName}` : ''}`

/**
 * @param {Game} game
 * @returns {string} e.g. '1 in 13,983,816'
 */
const jackpotOdds = (game) => formatOdds(tierProbability(game, game.tiers[0]))

export const EN = {
  language: 'English',
  siteName: SITE_NAME,
  tagline: 'Unofficial results, statistics and odds for lotteries sold in Atlantic Canada',
  list,
  allNumbers,
  jackpotOdds,

  // Text shared by every page
  page: {
    skipLink: 'Skip to content',
    sectionsNav: 'Sections',
    languageNav: 'Language',
    notAffiliated: 'Not affiliated with or endorsed by Atlantic Lottery. Please play responsibly.',
    siteNav: 'Site',
    backToSite: 'Back to Lotto Stats',
    guides: 'Guides',
    moreGuides: 'More guides',
    updated: 'Updated',
    contact: 'Contact',
    sourceCode: 'Source code',
    proxy: 'Atlantic Lottery API Proxy',
    advertisement: 'Advertisement',
    ogLocale: 'en_CA'
  },

  // The pages written by hand in templates/prose/: each one's name for links and breadcrumbs, its file name, and the
  // text for its head
  prosePages: {
    privacy: {
      name: 'Privacy policy',
      path: 'privacy.html',
      title: withSiteName('Privacy policy'),
      description: 'How Lotto Stats handles your information, including the numbers saved in your browser and the cookies Google uses to show ads.'
    },
    about: {
      name: 'About',
      path: 'about.html',
      title: 'About Lotto Stats',
      description: 'Who makes Lotto Stats, where its lottery results come from, how it’s independent of Atlantic Lottery, and how to get in touch.'
    },
    odds: {
      name: 'What lottery odds really mean',
      path: 'lottery-odds.html',
      title: withSiteName('What lottery odds really mean'),
      description: 'Where lottery odds come from, how to read them, and the odds of winning Lotto Max, Lotto 6/49, Daily Grand and Atlantic 49, with everyday examples.'
    },
    jackpot: {
      name: 'How long would it take to win the jackpot?',
      path: 'how-long-to-win-the-jackpot.html',
      title: withSiteName('How long would it take to win the lottery jackpot?'),
      description: 'How many years it takes, on average, to win the Lotto Max, Lotto 6/49, Daily Grand or Atlantic 49 jackpot, and why it could be far sooner or later.'
    },
    hotCold: {
      name: 'Do hot and cold numbers predict anything?',
      path: 'hot-and-cold-numbers.html',
      title: withSiteName('Hot and cold lottery numbers: do they predict anything?'),
      description: 'What hot and cold lottery numbers are, why some numbers come up far more often than others over a hundred draws, and why that can’t predict the next draw.'
    },
    compare: {
      name: 'Lotto Max, Lotto 6/49, Daily Grand or Atlantic 49: which to play?',
      path: 'which-lottery-to-play.html',
      title: withSiteName('Lotto Max vs Lotto 6/49 vs Daily Grand vs Atlantic 49'),
      description: 'The four lotteries sold in Atlantic Canada side by side: price, draw days, top prizes, odds and add-ons, and which suits what you’re playing for.'
    },
    claim: {
      name: 'How to claim a lottery prize in Atlantic Canada',
      path: 'how-to-claim-a-lottery-prize.html',
      title: withSiteName('How to claim a lottery prize in Atlantic Canada'),
      description: 'Where to claim an Atlantic Lottery prize of any size, what ID to bring, claiming by mail or as a group, the one-year deadline, and unclaimed prizes.'
    },
    quickPick: {
      name: 'Quick Pick or your own numbers?',
      path: 'quick-pick-or-your-own-numbers.html',
      title: withSiteName('Quick Pick or your own lottery numbers?'),
      description: 'Why a Quick Pick and your own numbers have the same odds, why popular numbers mean sharing a jackpot more often, and which numbers people pick most.'
    },
    draws: {
      name: 'How are the lottery draws run?',
      path: 'how-lottery-draws-work.html',
      title: withSiteName('How are Lotto Max and Lotto 6/49 draws run?'),
      description: 'How the Lotto Max, Lotto 6/49, Daily Grand and Atlantic 49 draws are made with random number generators, who runs them, and how to check they’re fair.'
    },
    year: {
      name: 'A year of lottery draws in Atlantic Canada',
      path: 'a-year-of-lottery-draws.html',
      title: withSiteName('A year of lottery draws in Atlantic Canada'),
      description: 'How often each top prize was won in a year of draws, how Lotto Max’s jackpot grew, and how many prizes Atlantic Canada won, compared with the odds.'
    },
    taxes: {
      name: 'Are lottery winnings taxed in Canada?',
      path: 'lottery-winnings-and-taxes.html',
      title: withSiteName('Are lottery winnings taxed in Canada?'),
      description: 'Why lottery prizes aren’t taxed in Canada, what is taxed once you’ve won, and what to know about gifts, group wins and benefits.'
    }
  },

  // The page shown for an address with nothing at it. It has both languages on it, since it can't tell which one
  // the visitor reads
  notFound: {
    heading: 'Page not found',
    intro: 'There’s no page at this address. It may have been mistyped, or the page may have moved. Try one of these:',
    nav: 'Pages in English',
    home: 'Home'
  },

  home: {
    title: withSiteName('Atlantic Canada lottery results and statistics'),
    /** @param {readonly Game[]} games */
    description: (games) => `Unofficial winning numbers, odds and statistics for ${list(games.map(game => game.name))}, plus a ticket check and a draw simulator.`,
    imageAlt: 'Lotto Stats: lottery results, odds and statistics for Atlantic Canada',
    gamesNav: 'Games',
    featuresNav: 'What you can do',
    guidesNav: 'Guides',
    heading: 'Lottery results, odds and statistics for Atlantic Canada',
    intro: 'Unofficial results, statistics and odds for lotteries sold in Atlantic Canada. Check your numbers against past draws, see how often each number comes up, and find out how long a simulated player would wait for a jackpot.',
    chooseGame: 'Choose a game',
    drawn: 'Drawn',
    jackpotOdds: 'Jackpot odds',
    /** @param {string} date e.g. 'Fri, Dec 11' */
    nextDraw: (date) => `Next draw: ${date}`,
    seeResults: 'See results',
    features: [
      { name: 'See the latest winning numbers', description: 'The winning numbers and the next jackpot, including extra draws like Maxmillions, MaxPlus and the Lotto 6/49 Gold Ball draw.' },
      { name: 'Check your tickets', description: 'Check a ticket against any recent draw, or see what your numbers would have won in every draw Atlantic Lottery has results for.' },
      { name: 'Run the draw simulator', description: 'Play your numbers in millions of simulated draws until they win the jackpot, with the exact odds of every prize alongside. Then share how it went.' },
      { name: 'Explore the statistics', description: 'How often each number has been drawn, the hot and cold numbers, the prizes won, and where in Atlantic Canada the bigger ones were won.' }
    ],
    responsibly: 'Every draw is random, so the statistics describe the past rather than predict the future. Please play responsibly.'
  },

  /**
   * The text of a game's page that's written into it when it's generated
   * @param {Game} game
   * @param {NextJackpot | null} [jackpot] For a game whose jackpot grows, which the title and description then lead with
   * @param {LatestNumbers | null} [latest] The latest draw, which the description starts with
   */
  gamePage: (game, jackpot = null, latest = null) => {
    const jackpotName = jackpot && `${jackpot.amount} ${jackpot.goldBall ? 'Gold Ball jackpot' : 'jackpot'}`
    const ogTitle = jackpotName ? `${game.name} winning numbers and ${jackpotName}` : `${game.name} winning numbers, odds and statistics`

    return {
      title: withSiteName(ogTitle),
      description: fitDescription([
        [latest ? `Winning numbers for ${latest.date}: ${drawNumbers(game, latest.numbers, latest.bonus)}.` : `${game.name} winning numbers.`],
        [jackpot ? `Next draw ${jackpot.date}: ${jackpotName}.` : ''],
        [
          'Unofficial results, odds, number statistics, a ticket check and a draw simulator.',
          'Unofficial results, odds, statistics and a draw simulator.',
          'Unofficial odds and statistics.',
          'Unofficial.'
        ]
      ]),
      ogTitle,
      imageAlt: `${game.name}: winning numbers, odds, statistics and a draw simulator`,
      gamesNav: 'Games',
      yourNumbersNav: 'Your numbers',
      simulatorNav: 'Simulator',
      statisticsNav: 'Statistics',
      atlanticNav: 'Atlantic winners',
      faqNav: 'FAQ',
      heading: `${game.name} winning numbers`,
      intro: `The latest results, the odds and statistics for ${game.name}, drawn every ${game.drawDays}.`,
      yourNumbersHeading: `Check your ${game.name} numbers`,
      yourNumbersIntro: `${game.description} Pick your numbers or use Quick Pick. They’re used by the ticket check, the checker below and the simulator, and saved in this browser for your next visit.`,
      quickPick: 'Quick Pick',
      clear: 'Clear',
      numbersGroup: `Numbers 1 to ${game.maxNumber}`,
      ticketHeading: 'Check a ticket',
      ticketNote: 'Pick the numbers on your ticket above, then choose the draw date printed on it. If your ticket has more than one set of numbers, check each one in turn.',
      drawDate: 'Draw date',
      loadingDraws: 'Loading past draws…',
      disclaimer: 'Unofficial. Always check your ticket with Atlantic Lottery or a retailer.',
      pastDrawsHeading: 'How would they have done in past draws?',
      simulatorHeading: `${game.name} draw simulator`,
      simulatorIntro: `Plays your numbers in simulated ${game.name} draws, as fast as your device can, until you stop it or they win the jackpot. How long would you have to play to win?`,
      sharedNotice: 'These numbers came from a shared link.',
      useMyNumbers: 'Use my own numbers',
      start: 'Start',
      reset: 'Reset',
      share: 'Share',
      shareNumbers: 'Share the winning numbers',
      drawsPlayed: 'draws played',
      yearsPlayed: `years of playing every ${game.drawDays}`,
      oddsHeading: `Odds of winning each ${game.name} prize`,
      prize: 'Prize',
      timesWon: 'Times won',
      oddsPerDraw: 'Odds per draw',
      statisticsHeading: `${game.name} statistics`,
      frequencyHeading: `How often each ${game.name} number was drawn`,
      drawsToCount: 'Draws to count',
      mainDraw: 'Main draw',
      extraDraws: game.extraDrawsLabel || 'Extra draws',
      allDraws: 'All',
      yourNumbersLegend: 'Your numbers',
      prizesHeading: game.region === 'atlantic' ? `${game.name} prizes won` : `${game.name} prizes won across Canada`,
      winners: 'Winners',
      perDraw: 'Per draw',
      averagePrize: 'Average prize',
      totalPaid: 'Total paid',
      atlanticHeading: `${game.name} winners in Atlantic Canada`,
      atlanticIntro: `${game.name} prizes won in New Brunswick, Nova Scotia, Prince Edward Island and Newfoundland and Labrador.`,
      faqHeading: `${game.name} FAQ`
    }
  },

  /**
   * Explains which of a game's prizes the checkers can't check, if any
   * @param {Game} game
   * @returns {string | null}
   */
  checkerNote: (game) => {
    if (!game.selectionDraws.length) return null

    const draws = list(game.selectionDraws.map(kind => kind.drawNamePlural))
    return `${draws.charAt(0).toUpperCase()}${draws.slice(1)} are won by the selection number printed on a ticket, so they aren’t checked here.`
  },

  /**
   * Every question and answer on a game's page
   * @param {Game} game
   * @returns {FaqItem[]}
   */
  faq: (game) => {
    const { name, pickCount, maxNumber, bonus, bonusName } = game
    const bonusDraw = bonus.kind === 'separate'
      ? `a ${bonusName} from 1 to ${bonus.maxNumber}`
      : `a bonus number from the ${maxNumber - pickCount} that remain`
    const ways = `the number of different ways to choose ${pickCount} numbers from ${maxNumber}${bonus.kind === 'separate' ? `, times the ${bonus.maxNumber} possible ${game.bonusNamePlural}` : ''}`

    return [
      {
        question: 'Where do the results come from?',
        answer: 'From Atlantic Lottery’s public winning numbers API, through an open-source proxy that makes it usable from a web page. Atlantic Lottery only provides recent draws, so the statistics cover those draws rather than each game’s whole history.'
      },
      ...game.faq,
      {
        question: `How does the ${name} simulator work?`,
        answer: `For each simulated draw it picks ${pickCount} random numbers from 1 to ${maxNumber}, plus ${bonusDraw}, the same way the real draw works. It runs in a background thread (a Web Worker), so it can simulate millions of draws a second without slowing down the page. It then compares them with your numbers and counts the prizes you’d have won. The odds in its table are calculated exactly, so you can compare them with what the simulation actually produced.`
      },
      {
        question: `What are the odds of winning the ${name} jackpot?`,
        answer: `With one set of numbers, ${jackpotOdds(game)}: ${ways}. Run the simulator for a while to get a feel for how long that is.`
      },
      {
        question: 'Can the statistics help me pick winning numbers?',
        answer: 'No. Every draw is random and independent, so a number that came up often recently is no more or less likely to come up next time. “Hot” and “cold” numbers describe the past, not the future.'
      },
      {
        question: 'Is this an official Atlantic Lottery site?',
        answer: 'No. It’s an unofficial project and isn’t affiliated with or endorsed by Atlantic Lottery. Always check your tickets with Atlantic Lottery or a retailer.'
      }
    ]
  },

  errors: {
    unreachable: 'The lottery results server could not be reached. Please try again later.',
    /** @param {number} status */
    server: (status) => `The lottery results server returned an error (${status}).`,
    unknown: 'Something went wrong.'
  },

  /**
   * @param {Game} game
   * @param {number} count
   * @param {string} from The first draw's date
   * @param {string} to The last draw's date
   */
  statisticsIntro: (game, count, from, to) => `Based on the ${formatCount(count)} ${game.name} draws Atlantic Lottery has results for, from ${from} to ${to}.`,

  latest: {
    latestDraw: 'Latest draw',
    nextDraw: 'Next draw',
    /** @param {string} timeUntil e.g. '2 days, 5 hours' */
    countdown: (timeUntil) => `In ${timeUntil}`,
    drawClosed: 'Draw closed. The results will be here once they’re published.',
    /** @param {{ kind: PrizeDrawType, count: number, prizes: string }[]} prizeDraws prizes, e.g. '$100,000' */
    prizeDraws: (prizeDraws) => `Plus ${list(prizeDraws.map(({ kind, count, prizes }) => `${drawCount(kind, count)} of ${prizes}`))}`,
    /** @param {string} lowest @param {string} highest */
    prizeRange: (lowest, highest) => `${lowest} to ${highest}`,
    classicJackpot: 'Classic jackpot',
    goldBallJackpot: 'Gold Ball jackpot',
    /** @param {number} balls */
    goldBallOdds: (balls) => `1 gold ball among ${formatCount(balls)}`,
    topPrize: 'top prize',
    jackpot: 'jackpot',
    /** @param {string} number The six-digit Tag number */
    tag: (number) => `Tag ${number}`,
    tagLabel: 'Tag',
    /** @param {string} bonusName e.g. 'Bonus' @param {string} topPrize e.g. '$100,000' */
    twistNote: (bonusName, topPrize) => `Twist: win up to ${topPrize} if these numbers, ${bonusName} included, match the Twist selections on your ticket.`,
    /**
     * @param {boolean} twist Whether the game has a Twist
     * @returns {string}
     */
    addOnPrizes: (twist) => twist ? 'Tag and Twist prizes' : 'Tag prizes',
    twist: 'Twist',
    match: 'Match',
    prize: 'Prize',
    winners: 'Winners',
    /** @param {number} digits Digits matched, from the end */
    tagMatch: (digits) => digits === 6 ? 'All 6 digits' : digits === 1 ? 'Last digit' : `Last ${digits} digits`,
    /** @param {number} numbers @param {number} of */
    twistMatch: (numbers, of) => `${numbers} of ${of}`,
    /** @param {boolean} twist Whether the game has a Twist */
    addOnNote: (twist) => `One Tag number is drawn each night for every game, so these are all of that night’s Tag winners. ${twist ? 'Tag and Twist are' : 'Tag is'} sold only in Atlantic Canada.`,
    copiedMessage: 'Copied the winning numbers and a link to them. Paste them anywhere to share them.',
    /**
     * The message shared with the latest winning numbers
     * @param {Game} game
     * @param {string} date e.g. 'Tuesday, December 8, 2026'
     * @param {readonly number[]} numbers
     * @param {number | null} bonus
     * @returns {string} e.g. 'Lotto Max winning numbers for Tuesday, December 8, 2026: 2, 4, 13, 24, 25, 41, 42 and Bonus 18'
     */
    shareText: (game, date, numbers, bonus) => `${game.name} winning numbers for ${date}: ${drawNumbers(game, numbers, bonus)}`
  },

  /** For the Share buttons */
  sharing: {
    share: 'Share',
    copied: 'Copied',
    /** @param {string} text */
    copyThis: (text) => `Copy this to share it: ${text}`
  },

  picker: {
    /** @param {Game} game @param {number} numbers @param {boolean} bonus */
    remaining: (game, numbers, bonus) => {
      const parts = [
        numbers > 0 && `${numbers} more ${numbers === 1 ? 'number' : 'numbers'}`,
        bonus && `a ${game.bonusName}`
      ].filter(part => typeof part === 'string')

      return parts.length ? `Pick ${list(parts)}` : 'All picked'
    },
    keyboardHint: 'Use the arrow keys to move between the numbers, and Space or Enter to pick or unpick one.'
  },

  ticket: {
    /** @param {Game} game */
    pickNumbers: (game) => `Pick ${allNumbers(game)} from your ticket above to check it.`,
    matchedLabel: 'matched',
    wonBefore: 'This ticket won the ',
    wonAfter: ' prize: ',
    /** @param {Game} game @param {number} matches @param {boolean} bonus */
    noPrize: (game, matches, bonus) => {
      const numbers = matches ? `${formatCount(matches)} of your ${formatCount(game.pickCount)} numbers matched` : 'none of your numbers matched'
      const bonusMatch = game.bonus.kind === 'separate'
        ? (matches ? `, and so did your ${game.bonusName}` : `, but your ${game.bonusName} did`)
        : (matches ? ', and another matched the bonus number' : ', but one matched the bonus number')
      return `No prize in the main draw: ${numbers}${bonus ? bonusMatch : ''}.`
    },
    /** @param {readonly string[]} labels */
    alsoWon: (labels) => `It also won ${list(labels)}: `,
    /** @param {{ kind: PrizeDrawType, count: number }[]} extraDraws */
    noExtras: (extraDraws) => `It didn’t match any of the ${list(extraDraws.map(({ kind, count }) => drawCount(kind, count)))}.`
  },

  checker: {
    /** @param {number} count @param {string} from @param {string} to */
    period: (count, from, to) => `the last ${formatCount(count)} draws (${from} to ${to})`,
    /** @param {Game} game @param {string} period */
    pickNumbers: (game, period) => `Pick ${allNumbers(game)} to see what they would have won in ${period}.`,
    /** @param {string} period @param {number} best */
    noWins: (period, best) => `Playing these numbers in ${period} wouldn’t have won anything. The most that matched in one draw was ${best}.`,
    /** @param {string} period */
    wonIntro: (period) => `Playing these numbers in ${period} would have won `,
    /** @param {number} count @param {string} total */
    wonTotal: (count, total) => `${formatCount(count)} ${count === 1 ? 'prize' : 'prizes'} worth ${total}`,
    draw: 'Draw',
    prize: 'Prize',
    amount: 'Amount',
    /** @param {readonly string[]} labels */
    prizes: (labels) => labels.join(' and ')
  },

  simulator: {
    timesWon: 'Times won', // Labels the count when the odds table's rows are shown as cards, on narrow screens
    start: 'Start',
    stop: 'Stop',
    resume: 'Resume',
    copiedMessage: 'Copied your result and a link to it. Paste it anywhere to share it.',
    paused: 'Paused.',
    /** @param {Game} game */
    pickNumbers: (game) => `Pick ${allNumbers(game)} above to start.`,
    /** @param {Game} game @param {number} draws */
    jackpot: (game, draws) => `Jackpot! It took ${formatCount(draws)} draws: about ${formatCount(Math.round(draws / game.drawsPerYear))} years of playing every ${game.drawDays}. Reset to play again.`,
    unsupported: 'The simulator couldn’t run in this browser. Please try a current version of Chrome, Edge, Firefox or Safari.',
    /**
     * The message shared with a simulator result
     * @param {Game} game
     * @param {SimulationResults} results
     * @returns {string}
     */
    shareText: (game, results) => {
      const played = `${formatCount(results.draws)} simulated ${game.name} draws, about ${formatYears(results.draws / game.drawsPerYear)} years of playing every ${game.drawDays}`

      if (results.jackpot) return `My numbers won the ${game.name} jackpot after ${played}. How long would yours take?`

      const best = results.wins.findIndex(wins => wins > 0)
      if (best === -1) return `I played my numbers in ${played}, and didn’t win a single prize. How would yours do?`

      return `I played my numbers in ${played}. The best prize they won was ${game.tiers[best].label}. How would yours do?`
    }
  },

  statistics: {
    /** @param {number} number @param {number} count */
    drawn: (number, count) => `${number}: drawn ${formatCount(count)} ${count === 1 ? 'time' : 'times'}`,
    mostOften: 'Drawn most often',
    leastOften: 'Drawn least often',
    total: 'Total',
    // Labels for the prize table's values when its rows are shown as cards, on narrow screens
    winners: 'Winners',
    perDraw: 'Per draw',
    averagePrize: 'Average'
  },

  atlantic: {
    tableLabel: 'Table of winners',
    none: 'No large prizes have been won in Atlantic Canada in these draws.',
    draw: 'Draw',
    prize: 'Prize',
    amount: 'Amount',
    soldIn: 'Sold in',
    /** @param {string} label */
    jackpot: (label) => `Jackpot (${label})`,
    /** @param {number} count */
    winners: (count) => ` (${formatCount(count)} winners)`,
    /** @param {number} count */
    showAll: (count) => `Show all ${formatCount(count)} prizes`,
    showFewer: 'Show only the latest'
  },

  /** For the preview images shown with shared links */
  ogImage: {
    eyebrow: 'UNOFFICIAL · ATLANTIC CANADA',
    homeSubtitle: 'Lottery results, odds and statistics for Atlantic Canada',
    homeFact: 'Plus a draw simulator',
    gameSubtitle: 'Winning numbers, odds, statistics and a draw simulator',
    /** @param {string} odds */
    jackpotOdds: (odds) => `Jackpot odds: <strong>${odds}</strong>`,
    /** @param {string} date e.g. 'Tuesday, December 8, 2026' */
    drawSubtitle: (date) => `Winning numbers for ${date}`,
    /** @param {string} amount e.g. '$65 million' @param {boolean} goldBall Whether it's Lotto 6/49's Gold Ball jackpot */
    nextJackpot: (amount, goldBall) => `${goldBall ? 'Gold Ball jackpot' : 'Next jackpot'}: <strong>${amount}</strong>`
  }
}

/** @typedef {typeof EN} Text */
