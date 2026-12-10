import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { previewSvg, renderPng } from '../scripts/preview-images.js'
import { LOTTO_MAX } from './fixtures.js'

const CONTENT = {
  game: LOTTO_MAX,
  subtitle: 'Winning numbers for Tuesday, December 8, 2026',
  numbers: [2, 4, 13, 24, 25, 41, 42],
  bonus: 18,
  fact: 'Next jackpot: <strong>$65 million</strong>'
}

describe('preview images', () => {
  it('draws each winning number, the bonus and the highlighted fact', () => {
    const svg = previewSvg(CONTENT)
    for (const number of [...CONTENT.numbers, CONTENT.bonus]) assert.match(svg, new RegExp(`>${number}</text>`))
    assert.match(svg, /url\(#bonus-ball\)/)
    assert.match(svg, /<tspan fill="#fbbf24" font-weight="700">\$65 million<\/tspan>/)
  })

  it('escapes text', () => {
    assert.match(previewSvg({ ...CONTENT, subtitle: 'A & B <c>' }), /A &amp; B &lt;c&gt;/)
  })

  it('renders a 1200 × 630 PNG', async () => {
    const png = await renderPng(previewSvg(CONTENT))
    assert.equal(png.subarray(1, 4).toString(), 'PNG')
    // The image's size is in its first chunk, IHDR, after the 8-byte signature and the chunk's length and type
    assert.equal(png.readUInt32BE(16), 1200)
    assert.equal(png.readUInt32BE(20), 630)
  })
})
