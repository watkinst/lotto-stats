// Structured data (JSON-LD) for the pages, which tells search engines what a page is: the site's name, where a page
// sits in the site, and a game page's questions and answers. Google can then show the site name and breadcrumbs in
// its results. See https://developers.google.com/search/docs/appearance/structured-data

/**
 * @typedef {object} Crumb A step on the way from the home page to a page
 * @property {string} name
 * @property {string} url The full address
 */

/**
 * A script tag holding structured data, for the page's head. Escapes < so the data can't close the tag early.
 * @param {Record<string, unknown>} data
 * @returns {string}
 */
export const jsonLdHtml = (data) =>
  `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...data }).replaceAll('<', '\\u003c')}</script>`

/**
 * Describes the site, for the home page, so search engines can show its name
 * @param {object} site
 * @param {string} site.name
 * @param {string} site.url The home page's full address in the page's language
 * @param {string} site.locale The page's language, e.g. 'fr-CA'
 * @returns {Record<string, unknown>}
 */
export const websiteData = ({ name, url, locale }) => ({ '@type': 'WebSite', name, url, inLanguage: locale })

/**
 * Where a page sits in the site, from the home page to the page itself
 * @param {Crumb[]} crumbs
 * @returns {Record<string, unknown>}
 */
export const breadcrumbData = (crumbs) => ({
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map(({ name, url }, index) => ({ '@type': 'ListItem', position: index + 1, name, item: url }))
})

/**
 * A page's questions and their answers, as plain text
 * @param {{ question: string, answer: string }[]} faq
 * @returns {Record<string, unknown>}
 */
export const faqData = (faq) => ({
  '@type': 'FAQPage',
  mainEntity: faq.map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer }
  }))
})
