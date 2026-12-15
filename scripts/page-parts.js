// The parts that the pages made from the results have in common: the ones about past draws (see draw-pages.js) and the
// ones about each province's biggest wins (see province-pages.js). They share templates/draw.html too.
/** @import { Language } from '../public/js/languages.js' */
import { el } from '../public/js/dom.js'
import { withSiteName } from '../public/js/format.js'
import { LOCALES } from '../public/js/languages.js'
import { t } from '../public/js/text.js'
import { MANIFEST_FILE } from './manifest.js'
import { breadcrumbsTo, fill, footerHtml, headHtml, indent, languageSwitchHtml, PREFIXES } from './page-html.js'
import { htmlOf, staticContainer } from './static-dom.js'

/**
 * A table that can scroll sideways, and so can take the keyboard's focus. On narrow screens each row becomes a card.
 * @param {string} label For screen readers
 * @param {{ text: string, numeric?: boolean }[]} columns
 * @param {(HTMLElement | false)[]} rows
 * @param {HTMLElement} [footer]
 * @returns {HTMLElement}
 */
export const table = (label, columns, rows, footer) => el('div', { class: 'table-wrapper', role: 'region', 'aria-label': label, tabindex: 0 },
  el('table', { class: 'table table--stack' },
    el('thead', {}, el('tr', {}, columns.map(({ text, numeric }) => el('th', { scope: 'col', class: numeric ? 'numeric' : null }, text)))),
    el('tbody', {}, rows),
    footer && el('tfoot', {}, footer)
  )
)

/**
 * A section of the page, with its heading and introduction
 * @param {string} id
 * @param {string} heading
 * @param {(string | false | null)[]} paragraphs
 * @param {...(Node | string | null | false)} contents
 * @returns {HTMLElement}
 */
export const section = (id, heading, paragraphs, ...contents) => el('section', { id, class: 'section section--draw', 'aria-labelledby': `${id}-heading` },
  el('div', { class: 'container' },
    el('h2', { id: `${id}-heading` }, heading),
    paragraphs.filter(Boolean).map(paragraph => el('p', { class: 'section__intro' }, paragraph)),
    contents
  )
)

/**
 * The way to the page from the home page
 * @param {string} label For screen readers
 * @param {{ name: string, href: string }[]} links
 * @param {string} current The page's own name
 * @returns {HTMLElement}
 */
export const breadcrumbs = (label, links, current) => el('nav', { class: 'breadcrumbs', 'aria-label': label }, el('ol', {},
  links.map(({ name, href }) => el('li', {}, el('a', { href }, name))),
  el('li', { 'aria-current': 'page' }, current)
))

/**
 * @typedef {object} PageDetails What the build knows about a page that goes into it
 * @property {string} template templates/draw.html
 * @property {Language} language The current one
 * @property {string} image The preview image's path from the site's root
 */

/**
 * Fills in the template for a page that the build writes from the results
 * @param {PageDetails & { title: string, headTitle?: string, description: string, imageAlt: string, paths: Record<Language, string>, crumbs: { name: string, path: string }[], main: HTMLElement[] }} page
 *   headTitle: a shorter title for search results, if there is one. paths: the page's path in each language, within that language's folder.
 *   crumbs: the pages after the home page, ending with this one.
 * @returns {string}
 */
export const pageHtml = ({ template, language, image, title, headTitle = title, description, imageAlt, paths, crumbs, main }) => {
  // Up to the language's home page, then to the site's root
  const homeHref = '../'.repeat(paths[language].split('/').length - 1)
  const root = language === 'en' ? homeHref : `${homeHref}../`
  const container = staticContainer()
  for (const element of main) container.append(element, '\n')

  return fill(template, {
    p: t.page,
    lang: LOCALES[language],
    root,
    homeHref,
    manifestPath: `${PREFIXES[language]}${MANIFEST_FILE}`,
    siteName: t.siteName,
    title: withSiteName(headTitle),
    description,
    socialHtml: headHtml({
      language,
      paths,
      title,
      description,
      image,
      imageAlt,
      structuredData: [breadcrumbsTo(language, crumbs)]
    }),
    languageSwitchHtml: languageSwitchHtml(language, root, paths),
    mainHtml: indent(htmlOf(container).trimEnd(), 4),
    footerHtml: footerHtml(language, root)
  })
}
