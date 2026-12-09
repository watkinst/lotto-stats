// The text for the page's language. Everything that shows text imports t from here, and the page's entry point
// (or the page generator) calls setLanguage first.
/** @import { Language } from './languages.js' */
/** @import { Text } from './text/en.js' */
import { setFormatLanguage } from './format.js'
import { EN } from './text/en.js'
import { FR } from './text/fr.js'

/** @type {Record<Language, Text>} */
export const TEXTS = { en: EN, fr: FR }

/** The current language's text */
export let t = EN

/** @type {Language} The current language */
export let language = 'en'

/**
 * Switches the text and the formatting of numbers and dates to a language
 * @param {Language} newLanguage
 */
export const setLanguage = (newLanguage) => {
  language = newLanguage
  t = TEXTS[newLanguage]
  setFormatLanguage(newLanguage)
}
