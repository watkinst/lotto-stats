import assert from 'node:assert/strict'
import { afterEach, before, describe, it } from 'node:test'
import { el } from '../public/js/dom.js'
import { setLanguage } from '../public/js/text.js'
import { renderLatest } from '../public/js/views/latest.js'
import { htmlOf, installStaticDocument, staticContainer, StaticElement, styleOf } from '../scripts/static-dom.js'
import { drawFixture, LOTTO_MAX } from './fixtures.js'

describe('the static document', () => {
  before(() => {
    installStaticDocument()
  })

  afterEach(() => {
    setLanguage('en')
  })

  it('writes elements built by the views out as HTML', () => {
    const element = /** @type {StaticElement} */ (/** @type {unknown} */ (el('p', { class: 'status', hidden: true, title: null }, 'Draw ', el('strong', {}, 7))))
    assert.equal(element.outerHTML, '<p class="status" hidden>Draw <strong>7</strong></p>')
  })

  it('escapes text and attribute values', () => {
    const element = /** @type {StaticElement} */ (/** @type {unknown} */ (el('span', { title: 'A "quoted" <b>' }, '<script>&')))
    assert.equal(element.outerHTML, '<span title="A &quot;quoted&quot; &lt;b&gt;">&lt;script&gt;&amp;</span>')
  })

  it('keeps custom properties set on an element as its style attribute', () => {
    const container = staticContainer()
    container.style.setProperty('--columns', '52')
    container.style.setProperty('--half-columns', '26')
    container.style.setProperty('--columns', '49')
    assert.equal(styleOf(container), '--half-columns: 26; --columns: 49')
  })

  it('renders the latest draw without the countdown, which would be out of date', () => {
    const container = staticContainer()
    const latest = {
      ...drawFixture({ date: '2026-12-08', numbers: [2, 4, 13, 24, 25, 41, 42], bonus: 18 }),
      next_draw: { draw_date: '2026-12-11T22:30:00.000-04:00', jackpot: 65_000_000 }
    }

    renderLatest(container, LOTTO_MAX, /** @type {any} */ (latest), { live: false })
    const html = htmlOf(container)

    assert.match(html, /Tuesday, December 8, 2026/)
    assert.match(html, /<span class="ball ball--bonus" aria-label="Bonus 18">18<\/span>/)
    assert.match(html, /\$65,000,000/)
    assert.doesNotMatch(html, /next-draw__countdown/)
  })
})
