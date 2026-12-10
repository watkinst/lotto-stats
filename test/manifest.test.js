import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { LANGUAGES } from '../public/js/languages.js'
import { manifest } from '../scripts/manifest.js'

const PUBLIC = join(import.meta.dirname, '..', 'public')

describe('manifest', () => {
  it('opens each language at its own home page, as its own app', () => {
    assert.equal(manifest('en').start_url, '/')
    assert.equal(manifest('fr').start_url, '/fr/')
    assert.notEqual(manifest('en').id, manifest('fr').id)
    assert.equal(manifest('fr').lang, 'fr-CA')
  })

  it('lists icons that exist', async () => {
    for (const language of LANGUAGES) {
      const icons = /** @type {{ src: string }[]} */ (manifest(language).icons)
      assert.ok(icons.some(icon => 'purpose' in icon && icon.purpose === 'maskable'))
      for (const { src } of icons) await access(join(PUBLIC, src))
    }
  })
})
