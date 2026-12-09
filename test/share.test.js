import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { shareUrl, sharedNumbers } from '../public/js/share.js'
import { DAILY_GRAND, LOTTO_MAX } from './fixtures.js'

const PAGE = 'https://lottery.tdub.ca/lotto-max/'

/**
 * Reads the numbers from a link's query
 * @param {import('../public/js/games.js').Game} game
 * @param {string} query e.g. 'numbers=1-2-3'
 */
const read = (game, query) => sharedNumbers(game, new URLSearchParams(query))

describe('shareUrl', () => {
  it('lists the numbers in order and opens the simulator', () => {
    const url = shareUrl(LOTTO_MAX, { numbers: new Set([38, 3, 12, 17, 24, 34, 36]), bonus: null }, PAGE)
    assert.equal(url, `${PAGE}?numbers=3-12-17-24-34-36-38#simulator`)
  })

  it('includes a separately picked bonus number', () => {
    const url = shareUrl(DAILY_GRAND, { numbers: new Set([3, 13, 18, 20, 43]), bonus: 1 }, 'https://lottery.tdub.ca/daily-grand/')
    assert.equal(url, 'https://lottery.tdub.ca/daily-grand/?numbers=3-13-18-20-43&bonus=1#simulator')
  })

  it('makes links that sharedNumbers reads back', () => {
    const player = { numbers: new Set([3, 13, 18, 20, 43]), bonus: 7 }
    const url = new URL(shareUrl(DAILY_GRAND, player, 'https://lottery.tdub.ca/daily-grand/'))
    assert.deepEqual(sharedNumbers(DAILY_GRAND, url.searchParams), { numbers: [3, 13, 18, 20, 43], bonus: 7 })
  })
})

describe('sharedNumbers', () => {
  it('reads a complete set of numbers', () => {
    assert.deepEqual(read(LOTTO_MAX, 'numbers=1-2-3-4-5-6-52'), { numbers: [1, 2, 3, 4, 5, 6, 52], bonus: null })
  })

  it('ignores a bonus number for games where it is drawn, not picked', () => {
    assert.deepEqual(read(LOTTO_MAX, 'numbers=1-2-3-4-5-6-7&bonus=8'), { numbers: [1, 2, 3, 4, 5, 6, 7], bonus: null })
  })

  it('returns null when there are no numbers', () => {
    assert.equal(read(LOTTO_MAX, ''), null)
    assert.equal(read(LOTTO_MAX, 'numbers='), null)
  })

  it('returns null for numbers that are not a complete, valid set', () => {
    assert.equal(read(LOTTO_MAX, 'numbers=1-2-3-4-5-6'), null, 'too few')
    assert.equal(read(LOTTO_MAX, 'numbers=1-2-3-4-5-6-7-8'), null, 'too many')
    assert.equal(read(LOTTO_MAX, 'numbers=1-2-3-4-5-6-6'), null, 'a repeated number')
    assert.equal(read(LOTTO_MAX, 'numbers=1-2-3-4-5-6-53'), null, 'out of range')
    assert.equal(read(LOTTO_MAX, 'numbers=0-2-3-4-5-6-7'), null, 'zero')
    assert.equal(read(LOTTO_MAX, 'numbers=1.5-2-3-4-5-6-7'), null, 'not a whole number')
    assert.equal(read(LOTTO_MAX, 'numbers=a-b-c-d-e-f-g'), null, 'not numbers')
  })

  it('needs a valid Grand Number for Daily Grand', () => {
    assert.equal(read(DAILY_GRAND, 'numbers=1-2-3-4-5'), null, 'missing')
    assert.equal(read(DAILY_GRAND, 'numbers=1-2-3-4-5&bonus=8'), null, 'out of range')
    assert.deepEqual(read(DAILY_GRAND, 'numbers=1-2-3-4-5&bonus=7'), { numbers: [1, 2, 3, 4, 5], bonus: 7 })
  })
})
