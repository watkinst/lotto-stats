// Draws HTML to PNG files with headless Chrome. The preview images (build-og-images.js) and the home screen icons
// (build-icons.js) are both made this way, then committed, since the host's build has no Chrome.
// It needs Google Chrome. Set CHROME_PATH if it isn't in the usual place for macOS.
import { execFile } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const CHROME_PATH = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

/**
 * @typedef {object} Screenshot
 * @property {string} html A whole page, sized to fill the image exactly
 * @property {string} output Where to write the PNG
 * @property {number} width In pixels
 * @property {number} height In pixels
 */

/**
 * Writes each page as a PNG, one at a time. Anything the page leaves transparent stays transparent.
 * @param {Screenshot[]} screenshots
 * @param {(screenshot: Screenshot) => void} [onWritten] Called after each image is written
 * @returns {Promise<void>}
 */
export const screenshot = async (screenshots, onWritten = () => {}) => {
  const run = promisify(execFile)
  const work = await mkdtemp(join(tmpdir(), 'screenshots-'))

  try {
    for (const [index, shot] of screenshots.entries()) {
      const page = join(work, `${index}.html`)
      await writeFile(page, shot.html)

      await run(CHROME_PATH, [
        '--headless=new',
        `--user-data-dir=${join(work, 'profile')}`,
        '--no-first-run',
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        '--default-background-color=00000000',
        `--window-size=${shot.width},${shot.height}`,
        `--screenshot=${shot.output}`,
        pathToFileURL(page).href
      ])

      onWritten(shot)
    }
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}
