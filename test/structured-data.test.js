import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { breadcrumbData, faqData, jsonLdHtml, websiteData } from '../scripts/structured-data.js'

describe('jsonLdHtml', () => {
  it('wraps the data in a script tag with the schema.org context', () => {
    const html = jsonLdHtml(websiteData({ name: 'Lotto Stats', url: 'https://example.com/fr/', locale: 'fr-CA' }))
    const json = /^<script type="application\/ld\+json">(.*)<\/script>$/.exec(html)?.[1] ?? ''

    assert.deepEqual(JSON.parse(json), {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Lotto Stats',
      url: 'https://example.com/fr/',
      inLanguage: 'fr-CA'
    })
  })

  it('escapes < so the data cannot close the script tag', () => {
    const html = jsonLdHtml(faqData([{ question: 'Is 1 < 2?', answer: '</script><b>Yes</b>' }]))

    assert.equal(html.match(/<\/script>/g)?.length, 1)
    assert.equal(JSON.parse(html.slice(html.indexOf('>') + 1, -'</script>'.length)).mainEntity[0].acceptedAnswer.text, '</script><b>Yes</b>')
  })
})

describe('breadcrumbData', () => {
  it('numbers the crumbs from 1, home first', () => {
    assert.deepEqual(breadcrumbData([
      { name: 'Lotto Stats', url: 'https://example.com/' },
      { name: 'Lotto Max', url: 'https://example.com/lotto-max/' }
    ]).itemListElement, [
      { '@type': 'ListItem', position: 1, name: 'Lotto Stats', item: 'https://example.com/' },
      { '@type': 'ListItem', position: 2, name: 'Lotto Max', item: 'https://example.com/lotto-max/' }
    ])
  })
})

describe('faqData', () => {
  it('makes each question a Question with its accepted answer', () => {
    assert.deepEqual(faqData([{ question: 'When is the draw?', answer: 'Tuesdays and Fridays.' }]), {
      '@type': 'FAQPage',
      mainEntity: [{ '@type': 'Question', name: 'When is the draw?', acceptedAnswer: { '@type': 'Answer', text: 'Tuesdays and Fridays.' } }]
    })
  })
})
