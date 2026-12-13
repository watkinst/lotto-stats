// The French text of the draw pages and the year pages, with the same keys as en.js
/** @import { Game } from '../../public/js/games.js' */
/** @import { AtlanticBreakdown, Draw } from '../../public/js/types.js' */
/** @import { DrawFacts, GoldBall, TopPrize } from '../draw-facts.js' */
/** @import { DrawText } from './en.js' */
import { fitDescription, formatCount, formatDate, formatLocation, formatLongDate, formatMillions, formatMoney } from '../../public/js/format.js'
import { FR } from '../../public/js/text/fr.js'
import { goldBall, topPrize } from '../draw-facts.js'

const { list } = FR

/** French puts a non-breaking space before a colon and a percent sign */
const NBSP = ' '

/** @type {Record<string, string>} Each part of Canada in the results, after "vendu" or "gagné" */
const IN_REGION = {
  BritishColumbia: 'en Colombie-Britannique',
  West: 'dans les Prairies ou les territoires',
  Ontario: 'en Ontario',
  Quebec: 'au Québec',
  Atlantic: 'au Canada atlantique'
}

/** @type {Record<string, string>} */
const IN_PROVINCE = {
  NB: 'au Nouveau-Brunswick',
  NS: 'en Nouvelle-Écosse',
  PE: 'à l’Île-du-Prince-Édouard',
  NL: 'à Terre-Neuve-et-Labrador'
}

/**
 * The game's name after "de"
 * @param {Game} game
 * @returns {string} e.g. 'du Lotto Max'
 */
const of = (game) => game.french.of

/**
 * Ends a sentence, unless an abbreviation's period already does
 * @param {string} sentence e.g. 'Un billet vendu à Whitbourne, T.-N.-L.'
 * @returns {string}
 */
const end = (sentence) => sentence.endsWith('.') ? sentence : `${sentence}.`

/**
 * Where in Atlantic Canada a ticket was sold
 * @param {AtlanticBreakdown} location
 * @returns {string} e.g. 'à Whitbourne, T.-N.-L.' or 'en ligne en Nouvelle-Écosse'
 */
const inPlace = (location) => {
  const province = IN_PROVINCE[location.province] ?? `à ${location.province}`
  if (location.online || location.city === 'www.alc.ca') return `en ligne ${province}`
  return location.city ? `à ${formatLocation(location)}` : province
}

/**
 * Where a prize was won, as precisely as the results say
 * @param {{ regions: { region: string, count: number }[], atlantic: AtlanticBreakdown[] }} prize
 * @returns {string} e.g. 'en Ontario (2) et à Whitbourne, T.-N.-L.', or '' if the results don't say
 */
const where = ({ regions, atlantic }) => {
  const atlanticPlaces = atlantic.map(location => ({ place: inPlace(location), count: location.number_of_prizes }))
  const places = regions.length
    ? regions.flatMap(({ region, count }) => region === 'Atlantic' && atlanticPlaces.length ? atlanticPlaces : [{ place: IN_REGION[region] ?? `à ${region}`, count }])
    : atlanticPlaces
  return list(places.map(({ place, count }) => places.length > 1 && count > 1 ? `${place} (${formatCount(count)})` : place))
}

/**
 * @param {Game} game
 * @returns {string} What wins the top prize, e.g. 'les 5 numéros et le Grand Numéro'
 */
const allNumbers = (game) => `les ${game.pickCount} numéros${game.bonus.kind === 'separate' ? ` et le ${game.bonusName}` : ''}`

/**
 * Who won a prize in Atlantic Canada
 * @param {AtlanticBreakdown} location
 * @returns {string} e.g. 'avec un billet vendu à Whitbourne, T.-N.-L.' or 'avec 2 billets vendus en ligne en Nouvelle-Écosse'
 */
const withTickets = (location) =>
  `avec ${location.number_of_prizes > 1 ? `${formatCount(location.number_of_prizes)} billets vendus` : 'un billet vendu'} ${inPlace(location)}`

/**
 * What to call a game's top prize
 * @param {Game} game
 * @param {TopPrize} top
 * @returns {string} e.g. 'gros lot de 65 millions $' or 'lot principal de 1 000 $ par jour à vie'
 */
const topPrizeName = (game, { jackpot, paidOverTime }) => {
  if (paidOverTime) return `lot principal de ${paidOverTime}`
  return `${shortTopPrize(game)} de ${formatMillions(jackpot)}`
}

/**
 * @param {Game} game
 * @returns {string} What to call the top prize once it's been described
 */
const shortTopPrize = (game) => game.id === 'lotto-649' ? 'gros lot du tirage classique' : game.id === 'daily-grand' ? 'lot principal' : 'gros lot'

/**
 * @param {GoldBall} gold
 * @returns {string} e.g. 'gros lot de la Boule d’or de 14 millions $'
 */
const goldName = ({ jackpot }) => `gros lot de la Boule d’or de ${formatMillions(jackpot)}`

/**
 * @param {number} count
 * @returns {string} e.g. '1 tirage' or '9 tirages'
 */
const draws = (count) => `${formatCount(count)} ${count < 2 ? 'tirage' : 'tirages'}`

/**
 * The draws before, with their article
 * @param {number} count
 * @returns {string} e.g. 'le tirage précédent' or 'les 50 tirages précédents'
 */
const drawsBefore = (count) => count === 1 ? 'le tirage précédent' : `les ${formatCount(count)} tirages précédents`

/**
 * Says whether a prize was won and where, briefly
 * @param {string} name
 * @param {boolean} won
 * @param {{ regions: { region: string, count: number }[], atlantic: AtlanticBreakdown[] }} prize
 * @returns {string} e.g. 'Le gros lot de 65 millions $ a été gagné en Ontario.'
 */
const brief = (name, won, prize) => won ? end(`Le ${name} a été gagné ${where(prize)}`.trim()) : `Le ${name} n’a pas été gagné.`

/**
 * The same, with a shorter version that leaves out where, for when there's no room
 * @param {string} name
 * @param {boolean} won
 * @param {{ regions: { region: string, count: number }[], atlantic: AtlanticBreakdown[] }} prize
 * @returns {string[]}
 */
const briefVersions = (name, won, prize) => [brief(name, won, prize), ...won ? [`Le ${name} a été gagné.`] : []]

/**
 * Says whether the top prize was won, by how many tickets and where
 * @param {Game} game
 * @param {TopPrize} top
 * @returns {string}
 */
const topPrizeSentence = (game, top) => {
  const name = topPrizeName(game, top)
  const sold = where(top)
  if (!top.winners) return `Personne n’avait ${allNumbers(game)}, donc le ${name} n’a pas été gagné.`
  if (top.winners === 1) return `Un billet${sold && `, vendu ${sold},`} avait ${allNumbers(game)} et a gagné le ${name}.`
  if (top.paidOverTime) return `${formatCount(top.winners)} billets avaient ${allNumbers(game)}, et chacun a gagné le ${name}.${sold && end(` Ils ont été vendus ${sold}`)}`
  return `${formatCount(top.winners)} billets avaient ${allNumbers(game)} et se sont partagé le ${name}, soit ${formatMoney(top.each)} chacun.${sold && end(` Ils ont été vendus ${sold}`)}`
}

/**
 * Says how long the top prize had gone without being won
 * @param {Game} game
 * @param {DrawFacts} facts
 * @returns {string | null} null if there are too few earlier draws to say
 */
const waitSentence = (game, { top, lastWon, before, average }) => {
  const name = shortTopPrize(game)
  if (lastWon?.drawsAgo === 1) return `Le ${name} avait ${top?.winners ? 'aussi ' : ''}été gagné au tirage précédent, le ${formatLongDate(lastWon.date)}.`
  if (lastWon) return `Le ${name} avait été gagné pour la dernière fois le ${formatLongDate(lastWon.date)}, ${draws(lastWon.drawsAgo)} plus tôt.`
  return average ? `Le ${name} n’avait été gagné à aucun des ${formatCount(before)} tirages précédents dont nous avons les résultats.` : null
}

/**
 * Says what happened in the Gold Ball draw
 * @param {GoldBall} gold
 * @returns {string}
 */
const goldSentence = (gold) => {
  const balls = `${formatCount(gold.whiteBalls)} ${gold.whiteBalls === 1 ? 'boule blanche' : 'boules blanches'} et la boule d’or`
  const sold = where(gold)
  const ticket = `le billet portant le numéro de sélection ${gold.selection}${sold && `, vendu ${sold},`}`
  return gold.won
    ? `Au tirage Boule d’or, la boule d’or a été tirée d’un bassin comprenant aussi ${formatCount(gold.whiteBalls)} ${gold.whiteBalls === 1 ? 'boule blanche' : 'boules blanches'}, donc ${ticket} a gagné le ${goldName(gold)}.`
    : `Au tirage Boule d’or, une boule blanche a été tirée d’un bassin comprenant ${balls}, donc ${ticket} a gagné ${formatMoney(gold.prize)}, et le ${goldName(gold)} n’a pas été gagné.`
}

/**
 * Says what the jackpot was, or is, in the following draw
 * @param {NonNullable<DrawFacts['nextJackpot']>} next
 * @returns {string}
 */
const nextJackpotSentence = ({ date, amount, goldBall, held }) =>
  `Au tirage suivant, le ${formatLongDate(date)}, le ${goldBall ? 'gros lot de la Boule d’or' : 'gros lot'} ${held ? 'était' : 'est'} de ${formatMillions(amount)}.`

/**
 * Says how many prizes were won, compared with the draws before
 * @param {DrawFacts} facts
 * @returns {string}
 */
const prizesSentence = ({ prizes, paid, average }) => {
  const total = `En tout, le tirage a fait gagner ${formatCount(prizes)} lots, d’une valeur de ${formatMoney(Math.round(paid))}.`
  if (!average) return total

  const percent = Math.round((prizes / average.prizes - 1) * 100)
  const compared = percent === 0 ? 'à peu près autant que' : `${formatCount(Math.abs(percent))}${NBSP}% de ${percent > 0 ? 'plus' : 'moins'} que`
  return `${total} C’est ${compared} la moyenne des ${draws(average.draws)} précédents.`
}

/**
 * Says which numbers were also in the draw before
 * @param {DrawFacts} facts
 * @returns {string | null} null if the draw before isn't known
 */
const repeatedSentence = ({ before, previous, repeated }) => {
  if (!before || !previous) return null
  const draw = `au tirage précédent, le ${formatLongDate(previous.draw_date)}`
  if (!repeated.length) return `Aucun de ces numéros n’était sorti ${draw}.`
  return repeated.length === 1 ? `Le ${repeated[0]} était aussi sorti ${draw}.` : `Les numéros ${list(repeated.map(String))} étaient aussi sortis ${draw}.`
}

/**
 * Describes the numbers as a set
 * @param {DrawFacts} facts
 * @returns {string}
 */
const mixSentence = ({ numbers, consecutive }) => {
  const odd = numbers.filter(number => number % 2).length
  const even = numbers.length - odd
  const mix = odd === 0
    ? 'Tous les numéros sont pairs'
    : even === 0 ? 'Tous les numéros sont impairs' : `${odd} des numéros ${odd === 1 ? 'est impair' : 'sont impairs'} et ${even} ${even === 1 ? 'est pair' : 'sont pairs'}`
  const follow = consecutive.map(run => ` Les numéros ${list(run.map(String))} se suivent.`).join('')
  return `${mix}, et leur somme est de ${formatCount(numbers.reduce((sum, number) => sum + number, 0))}.${follow}`
}

/**
 * Says which number had gone undrawn the longest
 * @param {DrawFacts} facts
 * @returns {string | null} null if there are too few earlier draws to say
 */
const longestWaitSentence = ({ numberFacts, before, average }) => {
  if (!average) return null

  const undrawn = numberFacts.filter(({ last }) => !last).map(({ number }) => String(number))
  const past = `à aucun des ${formatCount(before)} tirages précédents dont nous avons les résultats`
  if (undrawn.length === 1) return `Le ${undrawn[0]} n’était sorti ${past}.`
  if (undrawn.length) return `Les numéros ${list(undrawn)} n’étaient sortis ${past}.`

  const longest = numberFacts.reduce((a, b) => (b.last?.drawsAgo ?? 0) > (a.last?.drawsAgo ?? 0) ? b : a)
  return longest.last && `Le ${longest.number} était celui qui n’était pas sorti depuis le plus longtemps${NBSP}: sa dernière sortie remontait au ${formatLongDate(longest.last.date)}, ${draws(longest.last.drawsAgo)} plus tôt.`
}

/**
 * A draw's numbers with the bonus number named
 * @param {Game} game
 * @param {Pick<DrawFacts, 'numbers' | 'bonus'>} draw
 * @returns {string} e.g. '2, 4, 13, 24, 25, 41, 42 et numéro complémentaire 18'
 */
const drawNumbers = (game, { numbers, bonus }) => bonus === null ? list(numbers.map(String)) : `${numbers.join(', ')} et ${game.bonusName} ${bonus}`

/**
 * @param {number} count
 * @returns {string} e.g. '1 fois'
 */
const times = (count) => `${formatCount(count)} fois`

/** @type {DrawText} */
export const DRAW_FR = {
  breadcrumbs: 'Fil d’Ariane',
  home: 'Accueil',

  title: (game, { date }) => `Numéros gagnants ${of(game)} du ${formatLongDate(date)}`,
  shortTitle: (game, { date }) => `Numéros gagnants ${of(game)} du ${formatDate(date)}`,
  description: (game, facts) => fitDescription([
    [`${drawNumbers(game, facts)}.`],
    facts.top
      ? [
        ...briefVersions(topPrizeName(game, facts.top), facts.top.winners > 0, facts.top),
        // Lotto 6/49 has two jackpots to fit
        ...facts.gold ? [`Gros lot classique${NBSP}: ${facts.top.winners ? 'gagné' : 'non gagné'}.`] : []
      ]
      : [''],
    facts.gold
      ? [
        ...briefVersions(goldName(facts.gold), facts.gold.won, facts.gold),
        `Boule d’or de ${formatMillions(facts.gold.jackpot)}${NBSP}: ${facts.gold.won ? 'gagnée' : 'non gagnée'}.`
      ]
      : [''],
    [
      `${formatCount(facts.prizes)} lots gagnés en tout${NBSP}: voyez combien à chaque niveau, et les gagnants du Canada atlantique.`,
      `${formatCount(facts.prizes)} lots gagnés en tout${NBSP}: voyez ceux du Canada atlantique.`,
      `${formatCount(facts.prizes)} lots gagnés en tout.`,
      ''
    ]
  ]),

  previousDraw: 'Tirage précédent',
  nextDraw: 'Tirage suivant',
  drawNav: 'Autres tirages',

  jackpotHeading: (game, { top, gold }) => {
    const names = [top && `le ${topPrizeName(game, top)}`, gold && `le ${goldName(gold)}`].filter(name => name !== null)
    return `Est-ce que quelqu’un a gagné ${names.join(' ou ')}?`
  },
  jackpotText: (game, facts) => [
    [facts.top && topPrizeSentence(game, facts.top), waitSentence(game, facts)],
    [facts.gold && goldSentence(facts.gold)],
    [facts.nextJackpot && nextJackpotSentence(facts.nextJackpot)],
    [prizesSentence(facts)]
  ].map(sentences => sentences.filter(Boolean).join(' ')).filter(Boolean),

  prizesHeading: (game) => `Lots et gagnants ${of(game)}`,
  prizesIntro: (game) => game.region === 'atlantic'
    ? 'Combien de billets ont gagné chaque lot, dans tout le Canada atlantique.'
    : 'Combien de billets ont gagné chaque lot, et dans quelle partie du Canada ils ont été vendus. Les Prairies comprennent les territoires.',
  prizesTable: 'Tableau des lots',
  prize: 'Lot',
  amount: 'Montant',
  winners: 'Gagnants',
  total: 'Total',
  regions: [
    ['BritishColumbia', 'C.-B.'],
    ['West', 'Prairies'],
    ['Ontario', 'Ontario'],
    ['Quebec', 'Québec'],
    ['Atlantic', 'Atlantique']
  ],

  extrasHeading: (game) => game.selectionDraws.length
    ? (game.id === 'lotto-649' ? 'Boule d’or et lots garantis' : 'Lot garanti')
    : `Numéros des ${game.extraDrawsLabel}`.replace('des Tirages', 'des tirages'),
  extrasIntro: (game) => game.selectionDraws.length
    ? `${game.id === 'lotto-649' ? 'Ces lots se gagnent' : 'Ce lot se gagne'} avec le numéro de sélection imprimé sur un billet, plutôt qu’avec les numéros joués.`
    : `Des tirages supplémentaires qui accompagnent le tirage principal. Il faut avoir les ${game.pickCount} numéros de l’un d’eux pour gagner son lot.`,
  extraDraws: (kind, count, won) => {
    const wins = count === 1 ? (won ? 'gagné' : 'non gagné') : won === 0 ? 'aucun gagné' : won === count ? 'tous gagnés' : `${formatCount(won)} ${won === 1 ? 'gagné' : 'gagnés'}`
    return `${formatCount(count)} ${count === 1 ? kind.drawName : kind.drawNamePlural}, ${wins}`
  },
  selectionTable: 'Tableau des numéros de sélection',
  winningNumbers: 'Numéros gagnants',
  selectionNumber: 'Numéro de sélection',
  result: 'Résultat',
  notWon: 'Non gagné',
  wonIn: (prize) => `Gagné ${prize.winners > 1 ? `par ${formatCount(prize.winners)} billets ` : ''}${where(prize)}`.trim(),

  atlanticHeading: 'Gagnants au Canada atlantique',
  atlanticText: (game, { atlanticPrizes, mainPrizes, atlanticWins: [biggest] }) => [
    game.region === 'national' && mainPrizes > 0 &&
      `Les billets vendus au Canada atlantique ont gagné ${formatCount(atlanticPrizes)} des ${formatCount(mainPrizes)} lots du tirage principal.`,
    biggest
      ? end(`Le plus gros lot gagné ici est de ${biggest.paidOverTime ?? formatMoney(biggest.amount)}, ${withTickets(biggest.location)}`)
      : 'Aucun des plus gros lots, ceux dont les résultats donnent l’endroit, n’a été gagné ici.'
  ].filter(Boolean).join(' '),
  soldIn: 'Vendu à',
  atlanticTable: 'Tableau des gagnants du Canada atlantique',

  numbersHeading: 'À propos de ces numéros',
  numbersText: (facts) => [repeatedSentence(facts), mixSentence(facts), longestWaitSentence(facts)].filter(Boolean).join(' '),
  number: 'Numéro',
  lastDrawn: 'Sortie précédente',
  earlier: 'Tirages plus tôt',
  timesDrawn: (count) => `Sorties dans ${drawsBefore(count)}`,
  notDrawn: 'Absent de nos résultats',
  numbersTable: 'Tableau des numéros gagnants',
  random: 'Chaque tirage est aléatoire, donc rien de tout cela n’indique ce qui sortira la prochaine fois.',

  moreHeading: 'Autres résultats',
  checkTicket: (game) => `Vérifiez vos numéros ${of(game)}`,
  sameNight: (game, date) => `Numéros ${of(game)} du ${formatLongDate(date)}`,
  yearLink: (game, year) => `Tous les numéros ${of(game)} de ${year}`,
  latestLink: (game) => `Derniers numéros ${of(game)}`,
  disclaimer: 'Non officiel. Vérifiez toujours votre billet auprès de la Société des loteries de l’Atlantique ou d’un détaillant.',

  yearTitle: (game, { year }) => `Résultats et numéros gagnants ${of(game)} de ${year}`,
  yearDescription: (game, { draws: inYear, from, to, latest, topPrizeWins, goldBallWins }) => {
    const held = `${draws(inYear.length)} ${of(game)}`
    const gold = game.id === 'lotto-649' && goldBallWins.length > 0
    const wins = topPrizeWins.length
      ? [
        `Le ${shortTopPrize(game)} a été gagné ${times(topPrizeWins.length)}${gold ? `, et celui de la Boule d’or, ${times(goldBallWins.length)}` : ''}.`,
        ...gold ? [`Gros lot classique gagné ${times(topPrizeWins.length)}, Boule d’or ${times(goldBallWins.length)}.`] : [],
        ''
      ]
      : ['']
    return fitDescription(latest
      ? [[`Derniers numéros gagnants (${formatDate(latest.date)})${NBSP}: ${drawNumbers(game, latest)}.`], [`Voyez ${held} depuis le ${formatDate(from)}.`], wins]
      : [[`Les résultats et numéros gagnants de ${held}, du ${formatDate(from)} au ${formatDate(to)}.`], wins])
  },
  yearText: (game, { year, draws: inYear, from, to, startsLate, topPrizeWins, goldBallWins, prizes, paid, atlanticWins: [biggest] }) => {
    const won = (/** @type {Draw[]} */ wins, /** @type {string} */ name) => wins.length
      ? `Le ${name} a été gagné ${times(wins.length)}, la dernière fois le ${formatLongDate(wins[0].draw_date)}.`
      : `Le ${name} n’a pas été gagné.`

    return [
      `${draws(inYear.length)} ${of(game)} en ${year}, du ${formatLongDate(from)} au ${formatLongDate(to)}. ${won(topPrizeWins, shortTopPrize(game))}${game.id === 'lotto-649' ? ` ${won(goldBallWins, 'gros lot de la Boule d’or')}` : ''}${startsLate ? ` Les tirages d’avant le ${formatLongDate(from)} ne sont pas dans nos résultats.` : ''}`,
      `Ensemble, ils ont fait gagner ${formatCount(prizes)} lots, d’une valeur de ${formatMoney(Math.round(paid))}.${biggest ? end(` Le plus gros lot gagné au Canada atlantique est de ${biggest.paidOverTime ?? formatMoney(biggest.amount)}, le ${formatLongDate(biggest.drawDate)}, ${withTickets(biggest.location)}`) : ''}`
    ]
  },
  yearNav: 'Années',
  draw: 'Tirage',
  topPrizes: (game) => game.id === 'daily-grand' ? 'Lot principal' : 'Gros lot',
  monthTable: (month) => `Tableau des tirages de ${month}`.replace(/de (?=[ao])/, 'd’'),
  topResults: (game, draw) => {
    const top = topPrize(game, draw)
    const gold = goldBall(draw)
    return [
      ...top ? [{ name: top.paidOverTime ?? `${gold ? 'Classique ' : ''}${formatMillions(top.jackpot)}`, result: top.winners ? 'gagné' : 'non gagné', won: top.winners > 0 }] : [],
      ...gold ? [{ name: `Boule d’or ${formatMillions(gold.jackpot)}`, result: gold.won ? 'gagné' : 'non gagné', won: gold.won }] : []
    ]
  },

  pastNav: 'Résultats passés',
  pastTable: 'Tableau des tirages récents',
  pastHeading: (game) => `Numéros gagnants ${of(game)} des tirages passés`,
  pastIntro: (game) => `Chaque tirage ${of(game)} a sa propre page avec ses résultats complets${NBSP}: combien de billets ont gagné chaque lot, les gagnants du Canada atlantique et plus encore.`,
  fullResults: (date) => `Résultats complets du ${formatLongDate(date)}`,

  imageFact: (game, { top, gold }) => gold
    ? `Gros lot de la Boule d’or${NBSP}: <strong>${formatMillions(gold.jackpot)}</strong>`
    : top && `${game.id === 'daily-grand' ? 'Lot principal' : 'Gros lot'}${NBSP}: <strong>${top.paidOverTime ?? formatMillions(top.jackpot)}</strong>`
}
