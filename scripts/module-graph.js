// Finds every script file a page's script imports, directly or through other files, so the page can list them all
// with <link rel="modulepreload">. Without the list a browser only finds each file once it has downloaded the one that
// imports it, which on a slow phone connection costs a round trip for each level of imports.
import { readFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'

/** Static imports and re-exports of the site's own files, e.g. `import { t } from '../text.js'`, over several lines too */
const IMPORT_PATTERN = /^\s*(?:import|export)\b[^'"`;]*?\bfrom\s*['"](\.{1,2}\/[^'"]+)['"]|^\s*import\s*['"](\.{1,2}\/[^'"]+)['"]/gm

/**
 * The files an entry script imports, directly or indirectly, not counting the entry itself
 * @param {string} folder The folder the paths are given from, e.g. public/js
 * @param {string} entry The entry script, from that folder, e.g. 'main.js'
 * @returns {Promise<string[]>} Their paths from the folder, with forward slashes, in alphabetical order
 */
export const importedModules = async (folder, entry) => {
  /** @type {Set<string>} Absolute paths found so far */
  const found = new Set()

  /**
   * Adds the files one file imports, and theirs
   * @param {string} file Its absolute path
   * @returns {Promise<void>}
   */
  const visit = async (file) => {
    const source = await readFile(file, 'utf8')
    const imports = [...source.matchAll(IMPORT_PATTERN)].map(match => join(dirname(file), match[1] ?? match[2]))
    const unseen = imports.filter(path => !found.has(path))

    unseen.forEach(path => found.add(path))
    await Promise.all(unseen.map(visit))
  }

  const start = join(folder, entry)
  await visit(start)
  found.delete(start)

  return [...found].map(path => relative(folder, path).split('\\').join('/')).sort()
}
