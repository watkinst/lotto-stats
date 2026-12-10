import assert from 'node:assert/strict'
import { access, mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { importedModules } from '../scripts/module-graph.js'

const SCRIPTS = join(import.meta.dirname, '..', 'public', 'js')

describe('importedModules', () => {
  it('follows imports through several levels and folders, over several lines, without repeats', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'module-graph-'))
    await mkdir(join(folder, 'views'))
    await writeFile(join(folder, 'main.js'), "import { a } from './a.js'\nimport {\n  view\n} from './views/view.js'\n")
    await writeFile(join(folder, 'a.js'), "import './b.js'\nexport { c } from './c.js'\nexport const a = 1\n")
    await writeFile(join(folder, 'b.js'), "import { a } from './a.js'\n")
    await writeFile(join(folder, 'c.js'), '/** @import { X } from \'./not-loaded.js\' */\nexport const c = 1\n')
    await writeFile(join(folder, 'views', 'view.js'), "import { c } from '../c.js'\nexport const view = 1\n")

    assert.deepEqual(await importedModules(folder, 'main.js'), ['a.js', 'b.js', 'c.js', 'views/view.js'])
  })

  it('finds files that exist for the game pages, including the text a few levels down', async () => {
    const modules = await importedModules(SCRIPTS, 'main.js')

    assert.ok(modules.includes('text/en.js'))
    assert.ok(modules.includes('views/latest.js'))
    assert.ok(!modules.includes('main.js'))
    await Promise.all(modules.map(path => access(join(SCRIPTS, path))))
  })
})
