import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import { fitDescription, formatDate, formatDayDate, formatLocation, formatLongDate, formatMillions, formatMoney, formatOdds, formatShortDate, formatTimeUntil, formatYears, MAX_TITLE, setFormatLanguage, withSiteName } from '../public/js/format.js'

describe('formatMoney', () => {
  it('shows cents only when there are some', () => {
    assert.equal(formatMoney(60_000_000), '$60,000,000')
    assert.equal(formatMoney(109.5), '$109.50')
  })
})

describe('formatMillions', () => {
  it('writes jackpots in millions', () => {
    assert.equal(formatMillions(65_000_000), '$65 million')
    assert.equal(formatMillions(1_000_000), '$1 million')
    assert.equal(formatMillions(12_500_000), '$12.5 million')
  })

  it('writes other amounts in full', () => {
    assert.equal(formatMillions(500_000), '$500,000')
    assert.equal(formatMillions(12_345_678), '$12,345,678')
  })
})

describe('draw dates', () => {
  it("keeps the draw's own date, even late in the evening Atlantic time", () => {
    // 23:29:59 Atlantic time is already the next day in UTC
    assert.equal(formatLongDate('2026-12-04T23:29:59.000-04:00'), 'Friday, December 4, 2026')
    assert.equal(formatShortDate('2026-12-04T23:29:59.000-04:00'), 'Dec 4, 2026')
    assert.equal(formatLongDate('2026-12-01'), 'Tuesday, December 1, 2026')
  })
})

describe('formatOdds', () => {
  it('rounds to a whole number', () => {
    assert.equal(formatOdds(1 / 3315.4), '1 in 3,315')
  })
})

describe('formatLocation', () => {
  it('capitalizes place names', () => {
    assert.equal(formatLocation({ city: 'RESTIGOUCHE Co.', province: 'NB', online: false, number_of_prizes: 1 }), 'Restigouche Co., NB')
    assert.equal(formatLocation({ city: 'LABRADOR CITY', province: 'NL', online: false, number_of_prizes: 1 }), 'Labrador City, NL')
  })

  it('describes online tickets', () => {
    assert.equal(formatLocation({ city: 'www.alc.ca', province: 'NS', online: true, number_of_prizes: 1 }), 'Online, NS')
  })

  it('shows only the province when there is no city', () => {
    assert.equal(formatLocation({ city: null, province: 'NL', online: false, number_of_prizes: 1 }), 'NL')
  })
})

describe('formatTimeUntil', () => {
  const MINUTE = 60 * 1000
  const HOUR = 60 * MINUTE
  const DAY = 24 * HOUR

  it('uses the two largest units, leaving out a zero second unit', () => {
    assert.equal(formatTimeUntil(2 * DAY + 5 * HOUR + 30 * MINUTE), '2 days, 5 hours')
    assert.equal(formatTimeUntil(DAY + 30 * MINUTE), '1 day')
    assert.equal(formatTimeUntil(HOUR + MINUTE), '1 hour, 1 minute')
    assert.equal(formatTimeUntil(3 * HOUR), '3 hours')
    assert.equal(formatTimeUntil(12 * MINUTE + 59 * 1000), '12 minutes')
  })

  it('says when less than a minute is left, and returns null once the time has passed', () => {
    assert.equal(formatTimeUntil(59 * 1000), 'less than a minute')
    assert.equal(formatTimeUntil(0), null)
    assert.equal(formatTimeUntil(-MINUTE), null)
  })
})

describe('French formatting', () => {
  afterEach(() => setFormatLanguage('en'))

  it('formats money, dates, odds and places in French', () => {
    setFormatLanguage('fr')

    assert.match(formatMoney(60_000_000), /^60\s000\s000\s\$$/)
    assert.match(formatMoney(109.5), /^109,50\s\$$/)
    assert.equal(formatMillions(65_000_000), '65 millions\u00a0$')
    assert.equal(formatMillions(1_000_000), '1 million\u00a0$')
    assert.equal(formatMillions(12_500_000), '12,5 millions\u00a0$')
    assert.equal(formatLongDate('2026-12-04T23:29:59.000-04:00'), 'vendredi 4 décembre 2026')
    assert.equal(formatLongDate('2026-12-01'), 'mardi 1er décembre 2026')
    assert.equal(formatDate('2026-12-01'), '1er décembre 2026')
    assert.equal(formatDate('2026-12-11'), '11 décembre 2026')
    assert.equal(formatShortDate('2026-12-01'), '1er déc. 2026')
    assert.match(formatDayDate('2026-12-01'), /^mar\.,? 1er déc\.$/)
    assert.match(formatOdds(0.01), /^1 sur 100$/)
    assert.equal(formatTimeUntil(26 * 60 * 60 * 1000), '1 jour, 2 heures')
    assert.equal(formatLocation({ city: 'CORNER BROOK', province: 'NL', online: false, number_of_prizes: 1 }), 'Corner Brook, T.-N.-L.')
    assert.equal(formatLocation({ city: 'www.alc.ca', province: 'NS', online: true, number_of_prizes: 1 }), 'En ligne, N.-É.')
  })
})

describe('formatYears', () => {
  it('shows a decimal place only for small numbers of years', () => {
    assert.equal(formatYears(0.25), '0.3')
    assert.equal(formatYears(9.94), '9.9')
    assert.equal(formatYears(79807.7), '79,808')
  })
})

describe('withSiteName', () => {
  it('ends a title with the site name when it fits', () => {
    assert.equal(withSiteName('Privacy policy'), 'Privacy policy | Lotto Stats')
  })

  it('leaves the site name off a title it would make too long', () => {
    const fits = 'a'.repeat(MAX_TITLE - ' | Lotto Stats'.length)
    assert.equal(withSiteName(fits), `${fits} | Lotto Stats`)
    assert.equal(withSiteName(`${fits}a`), `${fits}a`)
  })
})

describe('fitDescription', () => {
  const long = 'a'.repeat(100)

  it('uses the longest versions when they fit, and leaves out empty ones', () => {
    assert.equal(fitDescription([['One.'], [''], ['Two, at length.', 'Two.']]), 'One. Two, at length.')
  })

  it('shortens the last sentences first', () => {
    assert.equal(fitDescription([[long, 'One.'], ['b'.repeat(70), 'Two.']]), `${long} Two.`)
  })

  it('shortens an earlier sentence to keep room for a later one that can’t be left out', () => {
    assert.equal(fitDescription([[long, 'One.'], ['b'.repeat(70)]]), `One. ${'b'.repeat(70)}`)
  })
})
