// Formats numbers, money, dates, odds and places in the page's language. English is the default; text.js's
// setLanguage switches everything, including this, to French.
/** @import { AtlanticBreakdown } from './types.js' */
/** @import { Language } from './languages.js' */
import { LOCALES } from './languages.js'

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

/**
 * @typedef {object} Words The few words formatting needs in each language
 * @property {string} oddsIn Between the 1 and the number in odds, e.g. 'in' as in '1 in 100'
 * @property {string} firstOfMonth The 1 in a date, e.g. '1er' as in '1er décembre'
 * @property {[string, string]} day The singular and plural
 * @property {[string, string]} hour
 * @property {[string, string]} minute
 * @property {string} lessThanAMinute
 * @property {string} online Where an online ticket was sold
 * @property {Record<string, string>} provinces Abbreviations to use in place of the API's province codes, if different
 * @property {(millions: string, plural: boolean) => string} millionsOfDollars e.g. '$65 million'
 */

/** @type {Record<Language, Words>} */
const WORDS = {
  en: {
    oddsIn: 'in',
    firstOfMonth: '1',
    day: ['day', 'days'],
    hour: ['hour', 'hours'],
    minute: ['minute', 'minutes'],
    lessThanAMinute: 'less than a minute',
    online: 'Online',
    provinces: {},
    millionsOfDollars: (millions) => `$${millions} million`
  },
  fr: {
    oddsIn: 'sur',
    firstOfMonth: '1er',
    day: ['jour', 'jours'],
    hour: ['heure', 'heures'],
    minute: ['minute', 'minutes'],
    lessThanAMinute: 'moins d’une minute',
    online: 'En ligne',
    provinces: { NB: 'N.-B.', NS: 'N.-É.', PE: 'Î.-P.-É.', NL: 'T.-N.-L.' },
    millionsOfDollars: (millions, plural) => `${millions} ${plural ? 'millions' : 'million'}\u00a0$`
  }
}

/**
 * Creates the formatters for a language
 * @param {Language} language
 */
const formatters = (language) => {
  const locale = LOCALES[language]

  return {
    words: WORDS[language],
    wholeDollars: new Intl.NumberFormat(locale, { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }),
    dollarsAndCents: new Intl.NumberFormat(locale, { style: 'currency', currency: 'CAD' }),
    count: new Intl.NumberFormat(locale),
    oneDecimal: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }),
    date: new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
    longDate: new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
    dayDate: new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }),
    shortDate: new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  }
}

let current = formatters('en')

/**
 * Switches formatting to a language. Use text.js's setLanguage, which calls this, to switch the whole page.
 * @param {Language} language
 */
export const setFormatLanguage = (language) => {
  current = formatters(language)
}

/**
 * Formats dollars, showing cents only when there are some
 * @param {number} amount e.g. 109.5
 * @returns {string} e.g. '$109.50', or '109,50 $' in French
 */
export const formatMoney = (amount) => (Number.isInteger(amount) ? current.wholeDollars : current.dollarsAndCents).format(amount)

/**
 * Formats a large amount in millions, the way jackpots are usually written
 * @param {number} amount e.g. 65000000
 * @returns {string} e.g. '$65 million', or '65 millions $' in French. Amounts under a million, or that aren't a
 *   whole number of hundred thousands, are written in full.
 */
export const formatMillions = (amount) => {
  if (amount < 1_000_000 || amount % 100_000 !== 0) return formatMoney(amount)
  return current.words.millionsOfDollars(current.oneDecimal.format(amount / 1_000_000), amount >= 2_000_000)
}

/**
 * Formats a count with thousands separators
 * @param {number} count e.g. 706796
 * @returns {string} e.g. '706,796', or '706 796' in French
 */
export const formatCount = (count) => current.count.format(count)

/**
 * Formats a number to at most one decimal place
 * @param {number} value e.g. 2.3456
 * @returns {string} e.g. '2.3', or '2,3' in French
 */
export const formatDecimal = (value) => current.oneDecimal.format(value)

/**
 * Formats a number of years: to one decimal place when it's small, otherwise in whole years
 * @param {number} years e.g. 0.25 or 79807.7
 * @returns {string} e.g. '0.3' or '79,808'
 */
export const formatYears = (years) => years < 10 ? formatDecimal(years) : formatCount(Math.round(years))

/**
 * Reads the calendar date of an ISO 8601 date-time as UTC midnight, so formatting never shifts it to another day
 * @param {string} isoDate e.g. '2026-12-04T23:29:59.000-04:00'
 * @returns {Date} The date part, e.g. 2026-12-04T00:00:00Z
 */
const calendarDate = (isoDate) => new Date(`${isoDate.slice(0, 10)}T00:00:00Z`)

/**
 * Formats a date, writing the first of the month as the language does. Browsers leave it as 1 in French.
 * @param {Intl.DateTimeFormat} formatter
 * @param {string} isoDate
 * @returns {string} e.g. 'December 1, 2026', or '1er décembre 2026' in French
 */
const formatCalendarDate = (formatter, isoDate) => formatter.formatToParts(calendarDate(isoDate))
  .map(({ type, value }) => type === 'day' && value === '1' ? current.words.firstOfMonth : value)
  .join('')

/**
 * Formats a draw date in full
 * @param {string} isoDate e.g. '2026-12-04T23:29:59.000-04:00'
 * @returns {string} e.g. 'Friday, December 4, 2026', or 'vendredi 4 décembre 2026' in French
 */
export const formatLongDate = (isoDate) => formatCalendarDate(current.longDate, isoDate)

/**
 * Formats a draw date without its day of the week, for titles and descriptions, which have little room
 * @param {string} isoDate e.g. '2026-12-04T23:29:59.000-04:00'
 * @returns {string} e.g. 'December 4, 2026', or '4 décembre 2026' in French
 */
export const formatDate = (isoDate) => formatCalendarDate(current.date, isoDate)

/**
 * Formats a coming draw's date briefly, by its day and without the year
 * @param {string} isoDate e.g. '2026-12-11T22:30:00.000-04:00'
 * @returns {string} e.g. 'Fri, Dec 11', or 'ven. 11 déc.' in French
 */
export const formatDayDate = (isoDate) => formatCalendarDate(current.dayDate, isoDate)

/**
 * Formats a draw date briefly
 * @param {string} isoDate e.g. '2026-12-04T23:29:59.000-04:00'
 * @returns {string} e.g. 'Dec 4, 2026', or '4 déc. 2026' in French
 */
export const formatShortDate = (isoDate) => formatCalendarDate(current.shortDate, isoDate)

/**
 * Formats a probability as odds
 * @param {number} probability e.g. 0.01
 * @returns {string} e.g. '1 in 100', or '1 sur 100' in French
 */
export const formatOdds = (probability) => `1 ${current.words.oddsIn} ${formatCount(Math.round(1 / probability))}`

/** The site's name, which ends a page's title when there's room for it */
export const SITE_NAME = 'Lotto Stats'

/** The longest title search engines show in full. Bing reports longer ones as too long. */
export const MAX_TITLE = 70

/**
 * A page's title, ending with the site's name if that keeps it to MAX_TITLE. Search engines show the site's name
 * beside each result anyway, so a long title is better left without it than cut short.
 * @param {string} title e.g. 'Privacy policy'
 * @returns {string} e.g. 'Privacy policy | Lotto Stats'
 */
export const withSiteName = (title) => {
  const full = `${title} | ${SITE_NAME}`
  return full.length <= MAX_TITLE ? full : title
}

/** The longest description search engines show in full. Bing reports longer ones as errors. */
export const MAX_DESCRIPTION = 160

/**
 * Puts a page's description together from its sentences, keeping it to MAX_DESCRIPTION. Each sentence can have shorter
 * versions to use when there's no room, and the earlier sentences get the room first.
 * @param {readonly (readonly string[])[]} sentences Each one's versions, longest first. End with '' if it can be left out.
 * @returns {string}
 */
export const fitDescription = (sentences) => {
  /** @param {readonly string[]} parts */
  const join = (parts) => parts.filter(Boolean).join(' ')
  const shortest = sentences.map(versions => versions.at(-1) ?? '')

  return join(sentences.reduce((/** @type {string[]} */ chosen, versions, i) => {
    const fits = (/** @type {string} */ version) => join([...chosen, version, ...shortest.slice(i + 1)]).length <= MAX_DESCRIPTION
    return [...chosen, versions.find(fits) ?? shortest[i]]
  }, []))
}

/**
 * Formats a count of something
 * @param {number} count
 * @param {[string, string]} unit The singular and plural
 * @returns {string} e.g. '1 day' or '3 days'
 */
const countOf = (count, [singular, plural]) => `${formatCount(count)} ${count === 1 ? singular : plural}`

/**
 * Describes how long until something happens, to the minute, with no more than two units
 * @param {number} ms Milliseconds from now
 * @returns {string | null} e.g. '2 days, 5 hours', '12 minutes' or 'less than a minute', or null if the time has passed
 */
export const formatTimeUntil = (ms) => {
  if (ms <= 0) return null

  const { words } = current
  if (ms < MINUTE_MS) return words.lessThanAMinute

  const days = Math.floor(ms / DAY_MS)
  const hours = Math.floor((ms % DAY_MS) / HOUR_MS)
  const minutes = Math.floor((ms % HOUR_MS) / MINUTE_MS)

  if (days) return `${countOf(days, words.day)}${hours ? `, ${countOf(hours, words.hour)}` : ''}`
  if (hours) return `${countOf(hours, words.hour)}${minutes ? `, ${countOf(minutes, words.minute)}` : ''}`
  return countOf(minutes, words.minute)
}

/**
 * Capitalizes each word of an upper-case place name
 * @param {string} name e.g. 'RESTIGOUCHE Co.'
 * @returns {string} e.g. 'Restigouche Co.', or 'St. John’s' for 'ST. JOHN`S'
 */
export const toTitleCase = (name) => name.toLowerCase().replace(/[`']/g, '’').replace(/(^|[\s-])(\p{L})/gu, (_match, separator, letter) => separator + letter.toUpperCase())

/**
 * Whether a ticket was sold online, which some results give as a place, 'www.alc.ca'
 * @param {AtlanticBreakdown} breakdown
 * @returns {boolean}
 */
export const isOnline = ({ city, online }) => online || city === 'www.alc.ca'

/**
 * Describes where a prize was won
 * @param {AtlanticBreakdown} breakdown
 * @returns {string} e.g. 'Corner Brook, NL' or 'Online, NS', or 'Corner Brook, T.-N.-L.' in French
 */
export const formatLocation = (breakdown) => {
  const { city, province } = breakdown
  const { words } = current
  const provinceName = words.provinces[province] ?? province

  if (isOnline(breakdown)) return `${words.online}, ${provinceName}`
  return city ? `${toTitleCase(city)}, ${provinceName}` : provinceName
}
