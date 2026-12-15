import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import { MAX_DESCRIPTION } from '../public/js/format.js'
import { GAMES, localizeGame } from '../public/js/games.js'
import { EN } from '../public/js/text/en.js'
import { FR } from '../public/js/text/fr.js'
import { setLanguage } from '../public/js/text.js'
import { ATLANTIC_49, DAILY_GRAND, LOTTO_649, LOTTO_MAX } from './fixtures.js'

const NBSP = ' '

describe('descriptions', () => {
  for (const [language, text] of /** @type {const} */ ([['en', EN], ['fr', FR]])) {
    const games = GAMES.map(game => localizeGame(game, language))
    /** @param {string} description */
    const assertFits = (description) => assert.ok(description.length >= 25 && description.length <= MAX_DESCRIPTION, `${description.length}: ${description}`)

    it(`keeps the home page's and the written pages' to the length search engines show, in ${language}`, () => {
      assertFits(text.home.description(games))
      for (const page of Object.values(text.prosePages)) assertFits(page.description)
    })

    it(`keeps the game pages' to it with the longest numbers, dates and jackpots, in ${language}`, () => {
      const [date, next, amount] = language === 'en' ? ['September 30, 2026', 'Wed, Sept 30', '$104.5 million'] : ['30 septembre 2026', 'mer. 30 sept.', `104,5 millions${NBSP}$`]
      for (const game of games) {
        const latest = { date, numbers: Array.from({ length: game.pickCount }, (_, i) => 40 + i), bonus: 49 }
        const jackpot = game.growingJackpot ? { amount, date: next, goldBall: game.id === 'lotto-649' } : null
        assertFits(text.gamePage(game).description)
        assertFits(text.gamePage(game, jackpot, latest).description)
      }
    })
  }
})

describe('English text', () => {
  it('joins lists with a final "and"', () => {
    assert.equal(EN.list([]), '')
    assert.equal(EN.list(['A']), 'A')
    assert.equal(EN.list(['A', 'B', 'C']), 'A, B and C')
  })

  it('mentions a bonus number only when the player picks one', () => {
    assert.equal(EN.allNumbers(LOTTO_MAX), 'all 7 numbers')
    assert.equal(EN.allNumbers(DAILY_GRAND), 'all 5 numbers and a Grand Number')
  })

  it("leads each game page's title with the game's name", () => {
    assert.equal(EN.gamePage(LOTTO_649).title, 'Lotto 6/49 winning numbers, odds and statistics | Lotto Stats')
  })

  it('puts a growing jackpot in the title and description', () => {
    const page = EN.gamePage(LOTTO_MAX, { amount: '$65 million', date: 'Fri, Dec 11', goldBall: false })
    assert.equal(page.title, 'Lotto Max winning numbers and $65 million jackpot | Lotto Stats')
    assert.equal(page.ogTitle, 'Lotto Max winning numbers and $65 million jackpot')
    assert.match(page.description, /^Lotto Max winning numbers\. Next draw Fri, Dec 11: \$65 million jackpot\. Unofficial/)

    const goldBall = EN.gamePage(LOTTO_649, { amount: '$20 million', date: 'Sat, Dec 12', goldBall: true })
    // Too long to end with the site's name
    assert.equal(goldBall.title, 'Lotto 6/49 winning numbers and $20 million Gold Ball jackpot')
  })

  it('starts the description with the latest numbers', () => {
    const page = EN.gamePage(DAILY_GRAND, null, { date: 'December 7, 2026', numbers: [2, 10, 16, 44, 49], bonus: 1 })
    assert.match(page.description, /^Winning numbers for December 7, 2026: 2, 10, 16, 44, 49 and Grand Number 1\. Unofficial/)
  })

  it('gives the jackpot odds for one set of numbers', () => {
    assert.equal(EN.jackpotOdds(LOTTO_649), '1 in 13,983,816')
    // A $6 Lotto Max play has four sets, so its published odds are a quarter of this: 1 in 33,446,140
    assert.equal(EN.jackpotOdds(LOTTO_MAX), '1 in 133,784,560')
    assert.equal(EN.jackpotOdds(DAILY_GRAND), '1 in 13,348,188')
  })

  it("notes the draws the checkers can't check, capitalizing only the first word", () => {
    assert.equal(EN.checkerNote(LOTTO_MAX), null)
    assert.equal(EN.checkerNote(LOTTO_649), 'Gold Ball draws and extra guaranteed prizes are won by the selection number printed on a ticket, so they aren’t checked here.')
    assert.equal(EN.checkerNote(ATLANTIC_49), 'Guaranteed prizes are won by the selection number printed on a ticket, so they aren’t checked here.')
  })

  it("puts each game's own questions among the ones every game has", () => {
    for (const game of GAMES) {
      const questions = EN.faq(game).map(item => item.question)
      assert.deepEqual(questions, [
        'Where do the results come from?',
        ...game.faq.map(item => item.question),
        `How does the ${game.name} simulator work?`,
        `What are the odds of winning the ${game.name} jackpot?`,
        'Can the statistics help me pick winning numbers?',
        'Is this an official Atlantic Lottery site?'
      ])
    }
  })

  it('describes how the bonus number is drawn', () => {
    const faq = EN.faq(DAILY_GRAND)
    assert.match(faq[3].answer, /plus a Grand Number from 1 to 7,/)
    assert.match(faq[4].answer, /1 in 13,348,188: .* times the 7 possible Grand Numbers\./)
    assert.match(EN.faq(LOTTO_649)[3].answer, /plus a bonus number from the 43 that remain,/)
  })

  it('says how close a ticket came when it won nothing', () => {
    assert.equal(EN.ticket.noPrize(LOTTO_MAX, 0, true), 'No prize in the main draw: none of your numbers matched, but one matched the bonus number.')
    assert.equal(EN.ticket.noPrize(LOTTO_MAX, 2, true), 'No prize in the main draw: 2 of your 7 numbers matched, and another matched the bonus number.')
    assert.equal(EN.ticket.noPrize(DAILY_GRAND, 1, false), 'No prize in the main draw: 1 of your 5 numbers matched.')
    assert.equal(EN.ticket.noPrize(DAILY_GRAND, 1, true), 'No prize in the main draw: 1 of your 5 numbers matched, and so did your Grand Number.')
  })

  it("says what's left to pick", () => {
    assert.equal(EN.picker.remaining(DAILY_GRAND, 3, true), 'Pick 3 more numbers and a Grand Number')
    assert.equal(EN.picker.remaining(LOTTO_MAX, 1, false), 'Pick 1 more number')
    assert.equal(EN.picker.remaining(LOTTO_MAX, 0, false), 'All picked')
  })
})

describe('simulator share text', () => {
  /**
   * Lotto Max results, with wins at the given prize levels
   * @param {number} draws
   * @param {Record<number, number>} wins Wins by tier index
   * @param {boolean} [jackpot]
   */
  const results = (draws, wins, jackpot = false) => ({ draws, wins: LOTTO_MAX.tiers.map((_, i) => wins[i] ?? 0), jackpot })

  it('names the best prize won', () => {
    assert.equal(
      EN.simulator.shareText(LOTTO_MAX, results(52_000, { 3: 1, 6: 40, 8: 900 })),
      'I played my numbers in 52,000 simulated Lotto Max draws, about 500 years of playing every Tuesday and Friday. The best prize they won was 5/7 + Bonus. How would yours do?'
    )
  })

  it('says when nothing was won', () => {
    assert.equal(
      EN.simulator.shareText(LOTTO_MAX, results(26, {})),
      'I played my numbers in 26 simulated Lotto Max draws, about 0.3 years of playing every Tuesday and Friday, and didn’t win a single prize. How would yours do?'
    )
  })

  it('celebrates the jackpot', () => {
    assert.equal(
      EN.simulator.shareText(LOTTO_MAX, results(104_000_000, { 0: 1 }, true)),
      'My numbers won the Lotto Max jackpot after 104,000,000 simulated Lotto Max draws, about 1,000,000 years of playing every Tuesday and Friday. How long would yours take?'
    )
  })
})

describe('latest results share text', () => {
  it('lists the numbers and names the bonus number', () => {
    assert.equal(
      EN.latest.shareText(LOTTO_MAX, 'Tuesday, December 8, 2026', [2, 4, 13, 24, 25, 41, 42], 18),
      'Lotto Max winning numbers for Tuesday, December 8, 2026: 2, 4, 13, 24, 25, 41, 42 and Bonus 18'
    )
    assert.equal(
      EN.latest.shareText(DAILY_GRAND, 'Monday, December 7, 2026', [2, 10, 16, 44, 49], 1),
      'Daily Grand winning numbers for Monday, December 7, 2026: 2, 10, 16, 44, 49 and Grand Number 1'
    )
  })

  it('reads naturally in French', () => {
    assert.equal(
      FR.latest.shareText(localizeGame(LOTTO_649, 'fr'), 'mercredi 9 décembre 2026', [4, 12, 24, 37, 41, 44], 1),
      `Numéros gagnants du Lotto 6/49 du mercredi 9 décembre 2026${NBSP}: 4, 12, 24, 37, 41, 44 et numéro complémentaire 1`
    )
  })
})

describe('French text', () => {
  afterEach(() => setLanguage('en'))

  it('puts a growing jackpot in the title and description', () => {
    const lottoMax = FR.gamePage(localizeGame(LOTTO_MAX, 'fr'), { amount: `65 millions${NBSP}$`, date: 'ven. 11 déc.', goldBall: false })
    // Too long to end with the site's name
    assert.equal(lottoMax.title, `Numéros gagnants du Lotto Max et gros lot de 65 millions${NBSP}$`)
    assert.ok(lottoMax.description.startsWith(`Numéros gagnants du Lotto Max. Prochain tirage le ven. 11 déc.${NBSP}: gros lot de 65 millions${NBSP}$. `))

    const goldBall = FR.gamePage(localizeGame(LOTTO_649, 'fr'), { amount: `20 millions${NBSP}$`, date: 'sam. 12 déc.', goldBall: true })
    assert.equal(goldBall.title, `Numéros gagnants du Lotto 6/49 et Boule d’or de 20 millions${NBSP}$`)
  })

  it('has French text for every part of every game', () => {
    for (const game of GAMES) {
      const { french } = game
      assert.equal(french.tierLabels.length, game.tiers.length, `${game.id} tier labels`)
      assert.equal(french.extraDraws.length, game.extraDraws.length, `${game.id} extra draws`)
      assert.equal(french.selectionDraws.length, game.selectionDraws.length, `${game.id} selection draws`)
    }
  })

  it('puts the French text in place of the English, keeping the rules', () => {
    const grandeVie = localizeGame(DAILY_GRAND, 'fr')

    assert.equal(grandeVie.name, 'Grande Vie')
    assert.equal(grandeVie.tiers[0].label, '5/5 + Grand Numéro')
    assert.equal(grandeVie.tiers[0].type, DAILY_GRAND.tiers[0].type)
    assert.deepEqual(grandeVie.bonus, DAILY_GRAND.bonus)
    assert.equal(localizeGame(DAILY_GRAND, 'fr'), grandeVie, 'made once')
    assert.equal(localizeGame(DAILY_GRAND, 'en'), DAILY_GRAND)
  })

  it('formats numbers and odds the French Canadian way', () => {
    setLanguage('fr')
    assert.match(FR.jackpotOdds(LOTTO_649), /^1 sur 13\s983\s816$/)
  })

  it('uses French grammar and punctuation', () => {
    const lottoMax = localizeGame(LOTTO_MAX, 'fr')
    const grandeVie = localizeGame(DAILY_GRAND, 'fr')

    assert.equal(FR.list(['A', 'B', 'C']), 'A, B et C')
    assert.equal(FR.gamePage(lottoMax).heading, 'Numéros gagnants du Lotto Max')
    assert.equal(FR.gamePage(grandeVie).heading, 'Numéros gagnants de Grande Vie')
    assert.equal(FR.allNumbers(grandeVie), 'les 5 numéros et un Grand Numéro')
    assert.equal(FR.picker.remaining(grandeVie, 1, true), 'Choisissez 1 autre numéro et un Grand Numéro')
    assert.equal(FR.ticket.wonAfter, `${NBSP}: `)
    assert.equal(FR.ticket.noPrize(grandeVie, 0, true), `Aucun lot au tirage principal${NBSP}: aucun de vos numéros ne correspond, mais votre Grand Numéro, oui.`)
    assert.equal(FR.checkerNote(localizeGame(LOTTO_649, 'fr')), 'Les tirages Boule d’or et lots garantis supplémentaires se gagnent avec le numéro de sélection imprimé sur un billet, donc ils ne sont pas vérifiés ici.')
  })
})
