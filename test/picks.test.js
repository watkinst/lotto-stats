import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { Picks, storageKey } from '../public/js/picks.js'
import { DAILY_GRAND, LOTTO_649, LOTTO_MAX } from './fixtures.js'

/** A minimal in-memory stand-in for the browser's localStorage */
const memoryStorage = () => {
  /** @type {Map<string, string>} */
  const items = new Map()
  return /** @type {Storage} */ (/** @type {unknown} */ ({
    getItem: (/** @type {string} */ key) => items.get(key) ?? null,
    setItem: (/** @type {string} */ key, /** @type {string} */ value) => { items.set(key, value) }
  }))
}

describe('Picks', () => {
  it("allows at most the game's number of picks", () => {
    const picks = new Picks(LOTTO_MAX)
    for (let n = 1; n <= 8; n++) picks.toggle(n)

    assert.deepEqual(picks.sorted, [1, 2, 3, 4, 5, 6, 7])
    assert.equal(picks.isComplete, true)

    const six = new Picks(LOTTO_649)
    for (let n = 1; n <= 7; n++) six.toggle(n)
    assert.deepEqual(six.sorted, [1, 2, 3, 4, 5, 6])
  })

  it('removes a number when it is toggled again', () => {
    const picks = new Picks(LOTTO_MAX)
    picks.toggle(5)
    picks.toggle(5)

    assert.deepEqual(picks.sorted, [])
  })

  it('needs a Grand Number to be complete for Daily Grand', () => {
    const picks = new Picks(DAILY_GRAND)
    picks.replace([1, 2, 3, 4, 5])
    assert.equal(picks.hasAllNumbers, true)
    assert.equal(picks.isComplete, false)

    picks.toggleBonus(7)
    assert.equal(picks.isComplete, true)
    assert.deepEqual(picks.player, { numbers: new Set([1, 2, 3, 4, 5]), bonus: 7 })

    picks.toggleBonus(7)
    assert.equal(picks.bonus, null)
  })

  it('ignores a bonus number for games where it is drawn, not picked', () => {
    const picks = new Picks(LOTTO_MAX)
    picks.toggleBonus(3)
    picks.replace([1, 2], 3)

    assert.equal(picks.bonus, null)
  })

  it('saves each game\'s numbers separately and loads them again', () => {
    const storage = memoryStorage()
    new Picks(LOTTO_MAX, storage).replace([30, 4, 12])
    new Picks(DAILY_GRAND, storage).replace([9, 8], 2)

    assert.deepEqual(new Picks(LOTTO_MAX, storage).sorted, [4, 12, 30])
    assert.deepEqual(new Picks(DAILY_GRAND, storage).player, { numbers: new Set([8, 9]), bonus: 2 })
    assert.deepEqual(new Picks(LOTTO_649, storage).sorted, [])
  })

  it('ignores invalid saved numbers', () => {
    const storage = memoryStorage()
    storage.setItem(storageKey(LOTTO_649), JSON.stringify({ numbers: [0, 50, 'x', 2.5, 7], bonus: 3 }))
    storage.setItem(storageKey(DAILY_GRAND), JSON.stringify({ numbers: [1], bonus: 8 }))

    assert.deepEqual(new Picks(LOTTO_649, storage).player, { numbers: new Set([7]), bonus: null })
    assert.equal(new Picks(DAILY_GRAND, storage).bonus, null)
  })

  it('ignores saved data that is not JSON, or not the expected shape', () => {
    const storage = memoryStorage()
    storage.setItem(storageKey(LOTTO_MAX), '{oops')
    storage.setItem(storageKey(LOTTO_649), '[1, 2, 3]')

    assert.deepEqual(new Picks(LOTTO_MAX, storage).sorted, [])
    assert.deepEqual(new Picks(LOTTO_649, storage).sorted, [])
  })

  it('notifies subscribers of changes', () => {
    const picks = new Picks(DAILY_GRAND)
    let calls = 0
    picks.subscribe(() => calls++)

    picks.toggle(1)
    picks.toggleBonus(1)
    picks.clear()

    assert.equal(calls, 3)
  })
})
