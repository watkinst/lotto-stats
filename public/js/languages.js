// The languages the site is in. English pages are at the site's root, and French ones under /fr/.

/** @typedef {'en' | 'fr'} Language */

/** @type {readonly Language[]} */
export const LANGUAGES = ['en', 'fr']

/** @type {Record<Language, string>} Locales for formatting, and for the pages' lang attribute */
export const LOCALES = { en: 'en-CA', fr: 'fr-CA' }

/**
 * Reads a language from a lang attribute
 * @param {string | null | undefined} lang e.g. 'fr-CA'
 * @returns {Language} English unless it's French
 */
export const languageOf = (lang) => lang?.toLowerCase().startsWith('fr') ? 'fr' : 'en'
