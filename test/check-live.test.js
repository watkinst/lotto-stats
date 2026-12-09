import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { builtDrawDate } from '../scripts/check-live.js'

describe('builtDrawDate', () => {
  it('reads the draw a game page was built with', () => {
    assert.equal(builtDrawDate('<!DOCTYPE html>\n<html lang="en-CA" data-game="lotto-max" data-latest-draw="2026-12-08">'), '2026-12-08')
  })

  it('returns null for a page built before pages held results', () => {
    assert.equal(builtDrawDate('<!DOCTYPE html>\n<html lang="en-CA" data-game="lotto-max">'), null)
  })
})
