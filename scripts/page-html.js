// The parts every page has in common: its head's tags for search engines and shared links, the language switch and the
// footer, along with what the build uses to fill in the templates.
/** @import { Language } from '../public/js/languages.js' */
import { SITE_URL } from '../public/js/config.js'
import { LANGUAGES, LOCALES } from '../public/js/languages.js'
import { t, TEXTS } from '../public/js/text.js'
import { breadcrumbData, jsonLdHtml } from './structured-data.js'

const OG_IMAGE_WIDTH = 1200
const OG_IMAGE_HEIGHT = 630
/** @type {Record<Language, string>} Where each language's pages are, from the site's root */
export const PREFIXES = { en: '', fr: 'fr/' }

/** Who the footer's copyright notice names, and the year the site was first published */
const COPYRIGHT_OWNER = 'Trevor Watkinson'
const COPYRIGHT_START = 2026

/**
 * A page's path in each language, within that language's folder
 * @param {string} path The same in both languages, e.g. 'lotto-649/'
 * @returns {Record<Language, string>}
 */
export const samePath = (path) => ({ en: path, fr: path })

/**
 * A page's full address
 * @param {Language} language
 * @param {string} path The page's path within that language's folder, e.g. 'lotto-649/'
 * @returns {string}
 */
export const pageUrl = (language, path) => `${SITE_URL}/${PREFIXES[language]}${path}`

/**
 * The breadcrumbs from the home page to a page, in the current language
 * @param {Language} language
 * @param {{ name: string, path: string }[]} pages The pages after the home page, ending with the page itself, each with
 *   its path within that language's folder
 * @returns {Record<string, unknown>}
 */
export const breadcrumbsTo = (language, pages) => breadcrumbData([
  { name: t.siteName, url: pageUrl(language, '') },
  ...pages.map(({ name, path }) => ({ name, url: pageUrl(language, path) }))
])

/**
 * Escapes text for use in HTML, including in attribute values
 * @param {string | number} text
 * @returns {string}
 */
export const escapeHtml = (text) => String(text)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')

/**
 * Fills in a template's placeholders: {{name}} with escaped text, and {{{name}}} with HTML as is. A name can be a
 * path into an object, e.g. {{t.heading}}.
 * @param {string} template
 * @param {Record<string, unknown>} values
 * @returns {string}
 * @throws {Error} If the template uses a placeholder that has no text
 */
export const fill = (template, values) => template.replace(/\{\{(\{?)([\w.]+)\}?\}\}/g, (_match, raw, name) => {
  /** @type {unknown} */
  const value = name.split('.').reduce((/** @type {any} */ object, /** @type {string} */ key) => object?.[key], values)
  if (typeof value !== 'string' && typeof value !== 'number') throw new Error(`No text for the template placeholder ${name}`)
  return raw ? String(value) : escapeHtml(value)
})

/**
 * Indents each line of some HTML
 * @param {string} html
 * @param {number} spaces
 * @returns {string}
 */
export const indent = (html, spaces) => html.split('\n').map(line => line ? ' '.repeat(spaces) + line : line).join('\n')

/**
 * The other language
 * @param {Language} language
 * @returns {Language}
 */
const otherLanguage = (language) => language === 'en' ? 'fr' : 'en'

/**
 * The tags that tell search engines a page's one true address and its other languages, and describe it for
 * shared links
 * @param {object} page
 * @param {Language} page.language
 * @param {Record<Language, string>} page.paths The page's path in each language, within that language's folder
 * @param {string} page.title
 * @param {string} page.description
 * @param {string} page.image The preview image's path from the site's root
 * @param {string} page.imageAlt
 * @param {Record<string, unknown>[]} [page.structuredData] What the page is, for search engines: see structured-data.js
 * @returns {string}
 */
export const headHtml = ({ language, paths, title, description, image, imageAlt, structuredData = [] }) => {
  /** @param {Language} lang */
  const url = (lang) => pageUrl(lang, paths[lang])

  return indent([
    `<link rel="canonical" href="${escapeHtml(url(language))}">`,
    ...LANGUAGES.map(lang => `<link rel="alternate" hreflang="${LOCALES[lang]}" href="${escapeHtml(url(lang))}">`),
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(url('en'))}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${escapeHtml(t.siteName)}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(url(language))}">`,
    `<meta property="og:image" content="${escapeHtml(`${SITE_URL}/${image}`)}">`,
    `<meta property="og:image:width" content="${OG_IMAGE_WIDTH}">`,
    `<meta property="og:image:height" content="${OG_IMAGE_HEIGHT}">`,
    `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}">`,
    `<meta property="og:locale" content="${TEXTS[language].page.ogLocale}">`,
    `<meta property="og:locale:alternate" content="${TEXTS[otherLanguage(language)].page.ogLocale}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    ...structuredData.map(jsonLdHtml)
  ].join('\n'), 2)
}

/**
 * A link to the same page in the other language
 * @param {Language} language The page's language
 * @param {string} root The path from the page to the site's root, e.g. '../'
 * @param {Record<Language, string>} paths The page's path in each language, within that language's folder
 * @returns {string}
 */
export const languageSwitchHtml = (language, root, paths) => {
  const other = otherLanguage(language)

  return indent(`<nav class="language-switch" aria-label="${escapeHtml(t.page.languageNav)}">
  <a href="${root}${PREFIXES[other]}${paths[other]}" lang="${LOCALES[other]}" hreflang="${LOCALES[other]}">${escapeHtml(TEXTS[other].language)}</a>
</nav>`, 6)
}

/**
 * The years for the copyright notice, from when the site was first published to the year it's built
 * @param {number} [year] The current year
 * @returns {string} e.g. '2026' or '2026–2028'
 */
const copyrightYears = (year = new Date().getFullYear()) => year > COPYRIGHT_START ? `${COPYRIGHT_START}–${year}` : String(COPYRIGHT_START)

/**
 * The page footer
 * @param {Language} language
 * @param {string} root The path from the page to the site's root, e.g. '../'
 * @returns {string}
 */
export const footerHtml = (language, root) => {
  // The home page in the page's language. From a page at the site's root, that's './', not ''.
  const home = `${root}${PREFIXES[language]}` || './'

  return indent(`<footer class="site-footer">
  <div class="container">
    <p>${escapeHtml(t.tagline)}. ${escapeHtml(t.page.notAffiliated)}</p>
    <p>
      <a href="${home}#guides">${escapeHtml(t.page.guides)}</a> ·
      <a href="${root}${PREFIXES[language]}${t.prosePages.about.path}">${escapeHtml(t.prosePages.about.name)}</a> ·
      <a href="${root}${PREFIXES[language]}${t.prosePages.about.path}#contact">${escapeHtml(t.page.contact)}</a> ·
      <a href="${root}${PREFIXES[language]}${t.prosePages.privacy.path}">${escapeHtml(t.prosePages.privacy.name)}</a> ·
      <a href="https://github.com/watkinst/lotto-stats">${escapeHtml(t.page.sourceCode)}</a> ·
      <a href="https://github.com/watkinst/atlantic-lottery-node-proxy-server">${escapeHtml(t.page.proxy)}</a>
    </p>
    <p>© ${copyrightYears()} ${COPYRIGHT_OWNER}</p>
  </div>
</footer>`, 2)
}
