/** @import { Game } from '../public/js/games.js' */
/** @import { Draw } from '../public/js/types.js' */
/** @import { Province } from '../scripts/province-wins.js' */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, beforeEach, describe, it } from 'node:test'
import { MAX_DESCRIPTION, MAX_TITLE } from '../public/js/format.js'
import { GAMES, localizeGame } from '../public/js/games.js'
import { LANGUAGES } from '../public/js/languages.js'
import { setLanguage } from '../public/js/text.js'
import { readSavedDraws } from '../scripts/draw-history.js'
import { homeProvinces, PROVINCE_TEXTS, provincePage } from '../scripts/province-pages.js'
import { MIN_PRIZE, provinceFacts, PROVINCES, provinceWins, resultsSince } from '../scripts/province-wins.js'
import { installStaticDocument } from '../scripts/static-dom.js'
import { ATLANTIC_49, drawFixture, LOTTO_649, LOTTO_MAX, payout } from './fixtures.js'

const ROOT = join(import.meta.dirname, '..')
const TEMPLATE = await readFile(join(ROOT, 'templates', 'draw.html'), 'utf8')
/** @param {string} folder */
const saved = async (folder) => (await readSavedDraws(join(ROOT, 'data', folder))).sort((a, b) => a.draw_date.localeCompare(b.draw_date))
const SAVED = new Map(await Promise.all(GAMES.map(async game => /** @type {[Game, Draw[]]} */ ([game, await saved(game.id)]))))
const TWIST = await saved('twist')

/**
 * A place where one winning ticket was sold
 * @param {Province} province
 * @param {string | null} city
 * @param {number} [count]
 */
const place = (province, city, count = 1) => ({ city, province, online: false, number_of_prizes: count })

/**
 * Builds every province's page from the saved draws, in the current language
 * @param {typeof LANGUAGES[number]} language
 * @returns {string[]}
 */
const savedPages = (language) => {
  const wins = provinceWins(SAVED, TWIST)
  return PROVINCES.map(province => provincePage(provinceFacts(province, wins), {
    template: TEMPLATE,
    image: 'x.png',
    games: GAMES.map(game => localizeGame(game, language)),
    since: resultsSince(SAVED)
  }))
}

/**
 * Finds the first match of a pattern in a page
 * @param {string} html
 * @param {RegExp} pattern With one group
 * @returns {string}
 */
const first = (html, pattern) => {
  const match = pattern.exec(html)
  assert.ok(match, `${pattern} should match`)
  return match[1]
}

before(installStaticDocument)
beforeEach(() => setLanguage('en'))
after(() => setLanguage('en'))

describe('provinceWins', () => {
  it('lists the wins of $10,000 or more, largest first and then newest first', () => {
    /** @param {string} date @param {number} value */
    const draw = (date, value) => drawFixture({ date, numbers: [1, 2, 3, 4, 5, 6, 7], bonus: 8, payouts: [payout('LottoMax_6of7Bonus', 1, value, [place('NS', 'TRURO')])] })
    const wins = provinceWins(new Map([[LOTTO_MAX, [draw('2026-12-01', 20000), draw('2026-12-04', MIN_PRIZE - 1), draw('2026-12-08', 20000), draw('2026-12-11', 90000)]]]), [])
    assert.deepEqual(wins.map(({ date }) => date), ['2026-12-11', '2026-12-08', '2026-12-01'])
  })

  it("counts a night's Tag winner once, though each game drawn that night has it", () => {
    /** @param {Draw} draw @returns {Draw} */
    const withTag = (draw) => ({ ...draw, draw: { ...draw.draw, tag: '143389', tag_prize_payouts: [payout('TAG_All6', 1, 100000, [place('PE', 'SUMMERSIDE')])] } })
    const draw = withTag(drawFixture({ date: '2026-12-12', numbers: [1, 2, 3, 4, 5, 6], bonus: 7 }))
    const wins = provinceWins(new Map([[LOTTO_649, [draw]], [ATLANTIC_49, [draw]]]), [])
    assert.equal(wins.length, 1)
    assert.equal(wins[0].game, 'Tag')
    assert.equal(wins[0].drawnWith?.id, 'lotto-649')
  })

  it("links a Twist win to Lotto Max's draw, if it has a page", () => {
    /** @param {string} date */
    const twist = (date) => drawFixture({ game: 'TWIST30', date, numbers: [1, 2, 3, 4, 5, 6, 7, 8], bonus: 0, payouts: [payout('LottoMaxTwist_7of8', 1, 100000, [place('NL', 'DEER LAKE')])] })
    const wins = provinceWins(new Map([[LOTTO_MAX, [drawFixture({ date: '2026-12-08', numbers: [1, 2, 3, 4, 5, 6, 7], bonus: 8 })]]]), [twist('2026-12-08'), twist('2026-12-11')])
    assert.deepEqual(wins.map(({ date, drawnWith }) => [date, drawnWith?.id ?? null]), [['2026-12-11', null], ['2026-12-08', 'lotto-max']])
  })
})

describe('provinceFacts', () => {
  it('counts tickets rather than places, and leaves online sales out of the towns', () => {
    const draw = drawFixture({
      date: '2026-12-08',
      numbers: [1, 2, 3, 4, 5, 6, 7],
      bonus: 8,
      payouts: [payout('LottoMax_6of7Bonus', 6, 100000, [place('NS', 'TRURO', 2), place('NS', 'www.alc.ca'), place('NS', null), place('NB', 'MONCTON')])]
    })
    const facts = provinceFacts('NS', provinceWins(new Map([[LOTTO_MAX, [draw]]]), []))
    assert.equal(facts.count, 4)
    assert.equal(facts.hundredThousands, 4)
    assert.equal(facts.millions, 0)
    assert.equal(facts.online, 1)
    assert.deepEqual(facts.places.map(({ location, count }) => [location.city, count]), [['TRURO', 2]])
  })
})

describe('place names', () => {
  it('spells out counties in each language', () => {
    assert.equal(PROVINCE_TEXTS.en.placeName('DIGBY Co.'), 'Digby County')
    assert.equal(PROVINCE_TEXTS.fr.placeName('DIGBY Co.'), 'Comté de Digby')
    assert.equal(PROVINCE_TEXTS.fr.placeName('ALBERT Co.'), 'Comté d’Albert')
    assert.equal(PROVINCE_TEXTS.fr.placeName('ST. JOHN`S'), 'St. John’s')
  })
})

for (const language of LANGUAGES) {
  describe(`province pages in ${language}`, () => {
    beforeEach(() => setLanguage(language))

    it('gives each province a page with its wins, linked to their draws', () => {
      for (const html of savedPages(language)) {
        assert.doesNotMatch(html, /undefined|NaN|\[object|\{\{|>null/)
        assert.doesNotMatch(html.replace(/(href|src)="[^"]*"/g, ''), /\.\./, 'no sentence should end with two periods')
        for (const id of ['top', 'biggest-wins', 'places', 'about', 'more']) assert.match(html, new RegExp(`<section id="${id}"`))
        const rows = first(html, /<section id="biggest-wins".*?<tbody>(.*?)<\/tbody>/s)
        assert.equal([...rows.matchAll(/<tr/g)].length, [...rows.matchAll(/href="\.\.\/[a-z0-9-]+\/\d{4}-\d\d-\d\d\/"/g)].length)
      }
    })

    it('gives no two pages the same title, description or heading, and keeps titles and descriptions short enough', () => {
      const pages = savedPages(language)
      for (const pattern of [/<title>(.*?)<\/title>/, /<meta name="description" content="(.*?)">/, /<h1[^>]*>(.*?)<\/h1>/]) {
        assert.equal(new Set(pages.map(html => first(html, pattern))).size, pages.length)
      }
      for (const html of pages) {
        assert.ok(first(html, /<meta name="description" content="(.*?)">/).length <= MAX_DESCRIPTION)
        assert.ok(first(html, /<title>(.*?)<\/title>/).replaceAll('&amp;', '&').length <= MAX_TITLE)
      }
    })

    it("links to the province's page in the other language", () => {
      const other = language === 'en' ? 'fr' : 'en'
      for (const [i, html] of savedPages(language).entries()) {
        const path = PROVINCE_TEXTS[other].paths[PROVINCES[i]]
        assert.ok(html.includes(`<a href="${language === 'en' ? '../fr/' : '../../'}${path}"`))
      }
    })

    it('links the home page to every province', () => {
      const wins = provinceWins(SAVED, TWIST)
      const html = homeProvinces(PROVINCES.map(province => provinceFacts(province, wins)))
      for (const province of PROVINCES) assert.ok(html.includes(`href="${PROVINCE_TEXTS[language].paths[province]}"`))
    })
  })
}
