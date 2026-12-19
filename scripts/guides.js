// The guides, written by hand in templates/prose/, and the date each was last changed, which each guide shows under
// its heading and the sitemap gives search engines. A test checks the dates against the files' git history.

/** The guides, in the order the home page lists them */
export const GUIDES = /** @type {const} */ (['compare', 'claim', 'odds', 'jackpot', 'hotCold', 'quickPick', 'draws', 'year', 'taxes'])

/** @typedef {typeof GUIDES[number]} Guide */

/**
 * When each guide last changed, in either language, as YYYY-MM-DD. Change a guide's date in the same commit as the
 * guide.
 * @type {Readonly<Record<Guide, string>>}
 */
export const GUIDE_UPDATED = {
  compare: '2026-12-19',
  claim: '2026-12-19',
  odds: '2026-12-10',
  jackpot: '2026-12-10',
  hotCold: '2026-12-10',
  quickPick: '2026-12-19',
  draws: '2026-12-19',
  year: '2026-12-19',
  taxes: '2026-12-19'
}
