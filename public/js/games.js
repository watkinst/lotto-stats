/** @import { Language } from './languages.js' */
// The games this app supports, and each one's rules. Everything game-specific is here, so supporting another
// "pick some numbers" game means adding a definition, not changing the code that uses it.

/**
 * @typedef {object} Tier A prize level
 * @property {string} type The Atlantic Lottery API's prize type, e.g. 'LottoMax_6of7Bonus'
 * @property {string} label e.g. '6/7 + Bonus'
 * @property {number} matches Main numbers matched
 * @property {boolean | null} bonus Whether the bonus must be matched (true) or must not be (false), or null if it doesn't matter
 */

/**
 * @typedef {object} PrizeDrawType A kind of draw held alongside the main draw
 * @property {string} type The Atlantic Lottery API's prize type, e.g. 'LottoMax_MaxPlus'
 * @property {string} label For tables, e.g. 'MaxPlus'
 * @property {string} drawName One draw of this kind, in a sentence, e.g. 'MaxPlus draw'
 * @property {string} drawNamePlural More than one, e.g. 'MaxPlus draws'
 */

/**
 * @typedef {{ kind: 'drawn' } | { kind: 'separate', maxNumber: number }} BonusRule How the bonus number is drawn:
 *   'drawn' from the numbers left after the main draw, so any of the player's numbers can match it, or from a
 *   'separate' set of numbers, so the player picks it separately
 */

/**
 * @typedef {object} FaqItem
 * @property {string} question
 * @property {string} answer
 */

/**
 * @typedef {object} FrenchText A game's text in French, which localizeGame puts in place of the English
 * @property {string} name
 * @property {string} of The name after "de", with its article, e.g. 'du Lotto Max' or 'de Grande Vie'
 * @property {string} bonusName
 * @property {string} bonusNamePlural
 * @property {string[]} tierLabels In the order of the game's tiers
 * @property {{ label: string, drawName: string, drawNamePlural: string }[]} extraDraws In the order of the game's
 * @property {string} extraDrawsLabel
 * @property {{ label: string, drawName: string, drawNamePlural: string }[]} selectionDraws In the order of the game's
 * @property {string} drawDays
 * @property {string} description
 * @property {FaqItem[]} faq
 */

/**
 * @typedef {object} Game
 * @property {string} id Used in the page's address, e.g. 'lotto-max' in '/lotto-max/'
 * @property {string} apiName The Atlantic Lottery API's name for the game, e.g. 'LottoMax30'
 * @property {string | null} twistApiName The API's name for the game's Twist add-on, whose results come separately,
 *   or null if it has none. Only Lotto Max has one.
 * @property {string} name e.g. 'Lotto Max'
 * @property {number} pickCount How many numbers a player picks
 * @property {number} maxNumber Numbers go from 1 to this
 * @property {BonusRule} bonus
 * @property {string} bonusName e.g. 'Bonus' or 'Grand Number'
 * @property {string} bonusNamePlural e.g. 'Bonus numbers' or 'Grand Numbers'
 * @property {Tier[]} tiers Prize levels from the jackpot down. The simulator stops when the first one is won.
 * @property {PrizeDrawType[]} extraDraws Draws with their own winning numbers, which players win by matching all
 *   of them. The API lists them as promotional draws.
 * @property {string} extraDrawsLabel What to call all of the extra draws together, e.g. 'Maxmillions & MaxPlus'
 * @property {PrizeDrawType[]} selectionDraws Draws won by the selection number printed on a ticket, not by the
 *   player's numbers, so they can't be checked or simulated. The API lists them as guaranteed draws.
 * @property {'national' | 'atlantic'} region Where the game is sold: across Canada, or in Atlantic Canada only
 * @property {boolean} growingJackpot Whether the jackpot grows from draw to draw until it's won, so the page's title
 *   shows the next one. Lotto 6/49's is the Gold Ball jackpot.
 * @property {string} drawDays e.g. 'Tuesday and Friday'
 * @property {number} drawsPerYear
 * @property {string} description One sentence for the page's introduction
 * @property {FaqItem[]} faq Questions and answers about this game in particular
 * @property {FrenchText} french
 */

/** @type {readonly Game[]} */
export const GAMES = [
  {
    id: 'lotto-max',
    // The API's name changed from 'LottoMax' to 'LottoMax30' when the numbers went up to 52 on April 14, 2026
    apiName: 'LottoMax30',
    twistApiName: 'TWIST30',
    name: 'Lotto Max',
    pickCount: 7,
    maxNumber: 52,
    bonus: { kind: 'drawn' },
    bonusName: 'Bonus',
    bonusNamePlural: 'Bonus numbers',
    tiers: [
      { type: 'LottoMax_7of7', label: '7/7', matches: 7, bonus: null },
      { type: 'LottoMax_6of7Bonus', label: '6/7 + Bonus', matches: 6, bonus: true },
      { type: 'LottoMax_6of7', label: '6/7', matches: 6, bonus: false },
      { type: 'LottoMax_5of7Bonus', label: '5/7 + Bonus', matches: 5, bonus: true },
      { type: 'LottoMax_5of7', label: '5/7', matches: 5, bonus: false },
      { type: 'LottoMax_4of7Bonus', label: '4/7 + Bonus', matches: 4, bonus: true },
      { type: 'LottoMax_4of7', label: '4/7', matches: 4, bonus: false },
      { type: 'LottoMax_3of7Bonus', label: '3/7 + Bonus', matches: 3, bonus: true },
      { type: 'LottoMax_3of7', label: '3/7', matches: 3, bonus: false }
    ],
    extraDraws: [
      { type: 'LottoMax_MaxMillions', label: 'Maxmillions', drawName: 'Maxmillions draw', drawNamePlural: 'Maxmillions draws' },
      { type: 'LottoMax_MaxPlus', label: 'MaxPlus', drawName: 'MaxPlus draw', drawNamePlural: 'MaxPlus draws' }
    ],
    extraDrawsLabel: 'Maxmillions & MaxPlus',
    selectionDraws: [],
    region: 'national',
    growingJackpot: true,
    drawDays: 'Tuesday and Friday',
    drawsPerYear: 104,
    description: 'Pick 7 numbers from 1 to 52. A bonus number is drawn from the rest and counts toward the lower prizes.',
    faq: [
      {
        question: 'What are Maxmillions and MaxPlus?',
        answer: 'Extra draws, each with its own 7 winning numbers. MaxPlus draws are held with every main draw, and Maxmillions draws with some of them. Matching all 7 numbers of one wins its prize: $1,000,000 for Maxmillions and $100,000 for MaxPlus. Your numbers are checked against these too.'
      },
      {
        question: 'A Lotto Max play has four sets of numbers. Why can I only pick one?',
        answer: 'The odds, the checker and the simulator are all for one set of numbers. Four sets improve the chances of the play as a whole about four times, which is still a long way from likely.'
      }
    ],
    french: {
      name: 'Lotto Max',
      of: 'du Lotto Max',
      bonusName: 'numéro complémentaire',
      bonusNamePlural: 'numéros complémentaires',
      tierLabels: ['7/7', '6/7 + complémentaire', '6/7', '5/7 + complémentaire', '5/7', '4/7 + complémentaire', '4/7', '3/7 + complémentaire', '3/7'],
      extraDraws: [
        { label: 'Maxmillions', drawName: 'tirage Maxmillions', drawNamePlural: 'tirages Maxmillions' },
        { label: 'MaxPlus', drawName: 'tirage MaxPlus', drawNamePlural: 'tirages MaxPlus' }
      ],
      extraDrawsLabel: 'Maxmillions et MaxPlus',
      selectionDraws: [],
      drawDays: 'mardi et vendredi',
      description: 'Choisissez 7 numéros de 1 à 52. Un numéro complémentaire est tiré parmi les autres et compte pour les lots inférieurs.',
      faq: [
        {
          question: 'Que sont les Maxmillions et les MaxPlus?',
          answer: 'Des tirages supplémentaires, chacun avec ses propres 7 numéros gagnants. Des tirages MaxPlus ont lieu à chaque tirage principal, et des tirages Maxmillions à certains d’entre eux. Il faut avoir les 7 numéros de l’un d’eux pour gagner son lot\u00a0: 1\u00a0000\u00a0000\u00a0$ pour un Maxmillions et 100\u00a0000\u00a0$ pour un MaxPlus. Vos numéros sont aussi comparés à ceux de ces tirages.'
        },
        {
          question: 'Une participation au Lotto Max comprend quatre sélections de numéros. Pourquoi ne puis-je en choisir qu’une?',
          answer: 'Les probabilités, la vérification et le simulateur portent tous sur une seule sélection de numéros. Quatre sélections rendent la participation environ quatre fois plus susceptible de gagner, ce qui reste très loin d’être probable.'
        }
      ]
    }
  },
  {
    id: 'lotto-649',
    apiName: 'Lotto649',
    twistApiName: null,
    name: 'Lotto 6/49',
    pickCount: 6,
    maxNumber: 49,
    bonus: { kind: 'drawn' },
    bonusName: 'Bonus',
    bonusNamePlural: 'Bonus numbers',
    tiers: [
      { type: 'Lotto649_6of6', label: '6/6', matches: 6, bonus: null },
      { type: 'Lotto649_5of6Bonus', label: '5/6 + Bonus', matches: 5, bonus: true },
      { type: 'Lotto649_5of6', label: '5/6', matches: 5, bonus: false },
      { type: 'Lotto649_4of6', label: '4/6', matches: 4, bonus: null },
      { type: 'Lotto649_3of6', label: '3/6', matches: 3, bonus: null },
      { type: 'Lotto649_2of6Bonus', label: '2/6 + Bonus', matches: 2, bonus: true },
      { type: 'Lotto649_2of6', label: '2/6 (Free Play)', matches: 2, bonus: false }
    ],
    extraDraws: [],
    extraDrawsLabel: '',
    selectionDraws: [
      { type: 'HERO', label: 'Gold Ball draw', drawName: 'Gold Ball draw', drawNamePlural: 'Gold Ball draws' },
      { type: 'Lotto649_Guaranteed', label: 'Extra guaranteed prizes', drawName: 'extra guaranteed prize', drawNamePlural: 'extra guaranteed prizes' }
    ],
    region: 'national',
    growingJackpot: true,
    drawDays: 'Wednesday and Saturday',
    drawsPerYear: 104,
    description: 'Pick 6 numbers from 1 to 49 for the Classic draw. A bonus number is drawn from the rest and counts toward some of the lower prizes.',
    faq: [
      {
        question: 'What is the Gold Ball draw?',
        answer: "Every Lotto 6/49 ticket also gets a selection number for the Gold Ball draw, which wins either $1,000,000 (a white ball) or the Gold Ball jackpot (the gold ball). Each white ball drawn is left out of the next draw, so the gold ball's chances improve until it's drawn. Because it's won by the selection number, not by your numbers, the checker and the simulator leave it out, but it's included in the prize statistics and the Atlantic winners."
      },
      {
        question: 'What are the extra guaranteed prizes?',
        answer: "Prizes of $10,000 to $100,000 that are sometimes added to a draw, also won by a ticket's selection number."
      }
    ],
    french: {
      name: 'Lotto 6/49',
      of: 'du Lotto 6/49',
      bonusName: 'numéro complémentaire',
      bonusNamePlural: 'numéros complémentaires',
      tierLabels: ['6/6', '5/6 + complémentaire', '5/6', '4/6', '3/6', '2/6 + complémentaire', '2/6 (participation gratuite)'],
      extraDraws: [],
      extraDrawsLabel: '',
      selectionDraws: [
        { label: 'Tirage Boule d’or', drawName: 'tirage Boule d’or', drawNamePlural: 'tirages Boule d’or' },
        { label: 'Lots garantis supplémentaires', drawName: 'lot garanti supplémentaire', drawNamePlural: 'lots garantis supplémentaires' }
      ],
      drawDays: 'mercredi et samedi',
      description: 'Choisissez 6 numéros de 1 à 49 pour le tirage classique. Un numéro complémentaire est tiré parmi les autres et compte pour certains lots inférieurs.',
      faq: [
        {
          question: 'Qu’est-ce que le tirage Boule d’or?',
          answer: 'Chaque billet de Lotto 6/49 reçoit aussi un numéro de sélection pour le tirage Boule d’or, qui fait gagner soit 1\u00a0000\u00a0000\u00a0$ (une boule blanche), soit le gros lot de la Boule d’or (la boule d’or). Chaque boule blanche tirée est retirée du tirage suivant, si bien que les chances de la boule d’or augmentent jusqu’à ce qu’elle soit tirée. Comme ce tirage se gagne avec le numéro de sélection et non avec vos numéros, la vérification et le simulateur n’en tiennent pas compte, mais il est inclus dans les statistiques des lots et les gagnants de l’Atlantique.'
        },
        {
          question: 'Que sont les lots garantis supplémentaires?',
          answer: 'Des lots de 10\u00a0000\u00a0$ à 100\u00a0000\u00a0$ parfois ajoutés à un tirage, qui se gagnent aussi avec le numéro de sélection d’un billet.'
        }
      ]
    }
  },
  {
    id: 'daily-grand',
    apiName: 'DailyGrand',
    twistApiName: null,
    name: 'Daily Grand',
    pickCount: 5,
    maxNumber: 49,
    bonus: { kind: 'separate', maxNumber: 7 },
    bonusName: 'Grand Number',
    bonusNamePlural: 'Grand Numbers',
    tiers: [
      { type: 'DailyGrand_5of5GrandNumber', label: '5/5 + Grand Number', matches: 5, bonus: true },
      { type: 'DailyGrand_5of5', label: '5/5', matches: 5, bonus: false },
      { type: 'DailyGrand_4of5GrandNumber', label: '4/5 + Grand Number', matches: 4, bonus: true },
      { type: 'DailyGrand_4of5', label: '4/5', matches: 4, bonus: false },
      { type: 'DailyGrand_3of5GrandNumber', label: '3/5 + Grand Number', matches: 3, bonus: true },
      { type: 'DailyGrand_3of5', label: '3/5', matches: 3, bonus: false },
      { type: 'DailyGrand_2of5GrandNumber', label: '2/5 + Grand Number', matches: 2, bonus: true },
      { type: 'DailyGrand_1of5GrandNumber', label: '1/5 + Grand Number', matches: 1, bonus: true },
      { type: 'DailyGrand_GrandNumber', label: 'Grand Number', matches: 0, bonus: true }
    ],
    extraDraws: [
      { type: 'DailyGrand_BonusDraw', label: 'Bonus Draw', drawName: 'Bonus Draw', drawNamePlural: 'Bonus Draws' }
    ],
    extraDrawsLabel: 'Bonus Draws',
    selectionDraws: [],
    region: 'national',
    growingJackpot: false,
    drawDays: 'Monday and Thursday',
    drawsPerYear: 104,
    description: 'Pick 5 numbers from 1 to 49, and a Grand Number from 1 to 7. The top prize is $1,000 a day for life.',
    faq: [
      {
        question: 'How do the Daily Grand prizes work?',
        answer: "The top prize is $1,000 a day for life, and the second prize is $25,000 a year for life. Atlantic Lottery's results give each of them a cash value, which the statistics use: $7,000,000 for the top prize, and $500,000 for the second, or less when more than one ticket wins it. Winners can choose a lump sum instead."
      },
      {
        question: 'What are Bonus Draws?',
        answer: 'Extra draws held alongside some main draws, each with its own 5 winning numbers. Matching all 5 numbers of one wins its prize. Your numbers are checked against these too.'
      }
    ],
    french: {
      name: 'Grande Vie',
      of: 'de Grande Vie',
      bonusName: 'Grand Numéro',
      bonusNamePlural: 'Grands Numéros',
      tierLabels: ['5/5 + Grand Numéro', '5/5', '4/5 + Grand Numéro', '4/5', '3/5 + Grand Numéro', '3/5', '2/5 + Grand Numéro', '1/5 + Grand Numéro', 'Grand Numéro'],
      extraDraws: [
        { label: 'Tirage bonus', drawName: 'tirage bonus', drawNamePlural: 'tirages bonus' }
      ],
      extraDrawsLabel: 'Tirages bonus',
      selectionDraws: [],
      drawDays: 'lundi et jeudi',
      description: 'Choisissez 5 numéros de 1 à 49 et un Grand Numéro de 1 à 7. Le lot principal est de 1\u00a0000\u00a0$ par jour à vie.',
      faq: [
        {
          question: 'Comment fonctionnent les lots de Grande Vie?',
          answer: 'Le lot principal est de 1\u00a0000\u00a0$ par jour à vie, et le deuxième lot, de 25\u00a0000\u00a0$ par année à vie. Les résultats de la Société des loteries de l’Atlantique donnent à chacun une valeur en argent, qu’utilisent les statistiques\u00a0: 7\u00a0000\u00a0000\u00a0$ pour le lot principal, et 500\u00a0000\u00a0$ pour le deuxième, ou moins quand plus d’un billet le gagne. Les gagnants peuvent plutôt choisir un montant forfaitaire.'
        },
        {
          question: 'Que sont les tirages bonus?',
          answer: 'Des tirages supplémentaires qui ont lieu en même temps que certains tirages principaux, chacun avec ses propres 5 numéros gagnants. Il faut avoir les 5 numéros de l’un d’eux pour gagner son lot. Vos numéros sont aussi comparés à ceux de ces tirages.'
        }
      ]
    }
  },
  {
    id: 'atlantic-49',
    apiName: 'Atlantic49',
    twistApiName: null,
    name: 'Atlantic 49',
    pickCount: 6,
    maxNumber: 49,
    bonus: { kind: 'drawn' },
    bonusName: 'Bonus',
    bonusNamePlural: 'Bonus numbers',
    tiers: [
      { type: 'Atlantic49_6of6', label: '6/6', matches: 6, bonus: null },
      { type: 'Atlantic49_5of6Bonus', label: '5/6 + Bonus', matches: 5, bonus: true },
      { type: 'Atlantic49_5of6', label: '5/6', matches: 5, bonus: false },
      { type: 'Atlantic49_4of6', label: '4/6', matches: 4, bonus: null },
      { type: 'Atlantic49_3of6', label: '3/6', matches: 3, bonus: null },
      { type: 'Atlantic49_2of6Bonus', label: '2/6 + Bonus', matches: 2, bonus: true }
    ],
    extraDraws: [],
    extraDrawsLabel: '',
    selectionDraws: [
      { type: 'Atlantic49_Guaranteed', label: 'Guaranteed prize', drawName: 'guaranteed prize', drawNamePlural: 'guaranteed prizes' }
    ],
    region: 'atlantic',
    growingJackpot: false,
    drawDays: 'Wednesday and Saturday',
    drawsPerYear: 104,
    description: 'Pick 6 numbers from 1 to 49. A bonus number is drawn from the rest and counts toward some of the lower prizes. Sold only in Atlantic Canada.',
    faq: [
      {
        question: 'What is the guaranteed prize?',
        answer: "Every Atlantic 49 draw has a guaranteed prize, won by the selection number printed on a ticket rather than by its numbers. The checker and the simulator leave it out, but it's included in the prize statistics and the Atlantic winners."
      }
    ],
    french: {
      name: 'Atlantic 49',
      of: 'de l’Atlantic 49',
      bonusName: 'numéro complémentaire',
      bonusNamePlural: 'numéros complémentaires',
      tierLabels: ['6/6', '5/6 + complémentaire', '5/6', '4/6', '3/6', '2/6 + complémentaire'],
      extraDraws: [],
      extraDrawsLabel: '',
      selectionDraws: [
        { label: 'Lot garanti', drawName: 'lot garanti', drawNamePlural: 'lots garantis' }
      ],
      drawDays: 'mercredi et samedi',
      description: 'Choisissez 6 numéros de 1 à 49. Un numéro complémentaire est tiré parmi les autres et compte pour certains lots inférieurs. Vendu seulement au Canada atlantique.',
      faq: [
        {
          question: 'Qu’est-ce que le lot garanti?',
          answer: 'Chaque tirage de l’Atlantic 49 comporte un lot garanti, gagné par le numéro de sélection imprimé sur un billet plutôt que par ses numéros. La vérification et le simulateur n’en tiennent pas compte, mais il est inclus dans les statistiques des lots et les gagnants de l’Atlantique.'
        }
      ]
    }
  }
]

/**
 * Finds a game by its id
 * @param {string | null | undefined} id e.g. 'lotto-649'
 * @returns {Game | undefined}
 */
export const findGame = (id) => GAMES.find(game => game.id === id)

/** @type {Map<Game, Game>} French versions, made once each so they can be compared and cached like the originals */
const FRENCH_GAMES = new Map()

/**
 * A game with its text in a language: the game itself for English, or a copy with its French text in place
 * @param {Game} game
 * @param {Language} language
 * @returns {Game}
 */
export const localizeGame = (game, language) => {
  if (language === 'en') return game

  let french = FRENCH_GAMES.get(game)
  if (!french) {
    const text = game.french
    french = {
      ...game,
      name: text.name,
      bonusName: text.bonusName,
      bonusNamePlural: text.bonusNamePlural,
      tiers: game.tiers.map((tier, i) => ({ ...tier, label: text.tierLabels[i] })),
      extraDraws: game.extraDraws.map((kind, i) => ({ ...kind, ...text.extraDraws[i] })),
      extraDrawsLabel: text.extraDrawsLabel,
      selectionDraws: game.selectionDraws.map((kind, i) => ({ ...kind, ...text.selectionDraws[i] })),
      drawDays: text.drawDays,
      description: text.description,
      faq: text.faq
    }
    FRENCH_GAMES.set(game, french)
  }

  return french
}
