import assert from 'node:assert/strict'
import { afterEach, before, describe, it } from 'node:test'
import { tagResults, twistResults } from '../public/js/add-ons.js'
import { GAMES, localizeGame } from '../public/js/games.js'
import { setLanguage } from '../public/js/text.js'
import { renderLatest } from '../public/js/views/latest.js'
import { htmlOf, installStaticDocument, staticContainer } from '../scripts/static-dom.js'
import { DAILY_GRAND, drawFixture, LOTTO_MAX, payout } from './fixtures.js'

/** Lotto Max's draw of December 8, 2026, with its Tag, as the proxy returned it */
const LATEST = {
  ...drawFixture({ date: '2026-12-08', numbers: [2, 4, 13, 24, 25, 41, 42], bonus: 18 }),
  draw: {
    winning_numbers: ['02', '04', '13', '24', '25', '41', '42'],
    bonus_number: '18',
    prize_payouts: [],
    tag: '121665',
    // In the API's order, except that the $1,000 prize comes first, to show that the tiers' order is kept
    tag_prize_payouts: [
      payout('TAG_Last5', 4, 1000),
      payout('TAG_All6', 1, 100000),
      payout('TAG_Last4', 14, 100),
      payout('TAG_Last3', 202, 20),
      payout('TAG_Last2', 1818, 10),
      payout('TAG_Last1', 18179, 2)
    ]
  }
}

/** The Twist draw of the same night */
const TWIST = drawFixture({
  game: 'TWIST30',
  date: '2026-12-08',
  numbers: [2, 4, 13, 18, 24, 25, 41, 42],
  bonus: 0,
  payouts: [
    payout('LottoMaxTwist_7of8', 0, 100000),
    payout('LottoMaxTwist_6of8', 2, 1000),
    payout('LottoMaxTwist_5of8', 141, 100),
    payout('LottoMaxTwist_4of8', 2522, 10),
    payout('LottoMaxTwist_3of8', 20953, 3)
  ]
})

describe('Tag and Twist', () => {
  before(() => {
    installStaticDocument()
  })

  afterEach(() => {
    setLanguage('en')
  })

  it('gives Twist only to Lotto Max', () => {
    assert.deepEqual(GAMES.filter(game => game.twistApiName).map(game => game.id), ['lotto-max'])
    assert.equal(localizeGame(LOTTO_MAX, 'fr').twistApiName, 'TWIST30')
  })

  it('lists the Tag prizes from all 6 digits down to the last one', () => {
    const tag = tagResults(/** @type {any} */ (LATEST))

    assert.equal(tag?.number, '121665')
    assert.deepEqual(tag?.prizes.map(prize => prize.matches), [6, 5, 4, 3, 2, 1])
    assert.deepEqual(tag?.prizes[0], { matches: 6, prize: 100000, winners: 1 })
  })

  it('has no Tag for a draw without one', () => {
    assert.equal(tagResults(drawFixture({ date: '2026-12-08', numbers: [1, 2, 3, 4, 5, 6, 7], bonus: 8 })), null)
  })

  it('uses the Twist results only for the same draw', () => {
    assert.deepEqual(twistResults(/** @type {any} */ (LATEST), TWIST)?.map(prize => prize.winners), [0, 2, 141, 2522, 20953])
    // The Twist results of the draw before, as they would be if Lotto Max's are published first
    assert.equal(twistResults(/** @type {any} */ (LATEST), { ...TWIST, draw_date: '2026-12-04T23:29:59.000-04:00' }), null)
    assert.equal(twistResults(/** @type {any} */ (LATEST), null), null)
  })

  it('shows the Tag number, the Twist note and both prize tables with the latest draw', () => {
    const container = staticContainer()
    renderLatest(container, LOTTO_MAX, /** @type {any} */ (LATEST), { live: false, twist: TWIST })
    const html = htmlOf(container)

    assert.match(html, /<span class="tag-chip"><span class="tag-chip__label">Tag<\/span> <span class="tag-chip__number">121665<\/span><\/span>/)
    assert.match(html, /<details class="add-on-prizes"><summary>Tag and Twist prizes<\/summary><p>Twist: win up to \$100,000 if these numbers, Bonus included, match the Twist selections on your ticket.<\/p>/)
    assert.match(html, /<caption>Tag 121665<\/caption>/)
    assert.match(html, /<th scope="row">All 6 digits<\/th><td class="numeric">\$100,000<\/td><td class="numeric">1<\/td>/)
    assert.match(html, /<th scope="row">Last digit<\/th><td class="numeric">\$2<\/td><td class="numeric">18,179<\/td>/)
    assert.match(html, /<th scope="row">3 of 8<\/th><td class="numeric">\$3<\/td><td class="numeric">20,953<\/td>/)
    assert.match(html, /Tag and Twist are sold only in Atlantic Canada/)
  })

  it('shows only the Tag for games without Twist, and in French', () => {
    setLanguage('fr')
    const container = staticContainer()
    renderLatest(container, localizeGame(DAILY_GRAND, 'fr'), /** @type {any} */ ({ ...LATEST, game: 'DailyGrand' }), { live: false })
    const html = htmlOf(container)

    assert.match(html, /<summary>Lots du Tag<\/summary>/)
    assert.doesNotMatch(html, /Twist/)
    assert.match(html, /<th scope="row">Les 5 derniers chiffres<\/th><td class="numeric">1\s000\s\$<\/td>/)
    assert.match(html, /Le Tag n’est vendu qu’au Canada atlantique/)
  })
})
