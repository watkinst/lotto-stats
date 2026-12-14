// Makes the PNG icons used when the site is saved to a phone's home screen or installed as an app, from the logo in
// public/favicon.svg, a gold ball with a bar chart on it:
// - public/apple-touch-icon.png for iPhones and iPads, which fill a transparent background with black, so it has the
//   site's dark blue behind the ball
// - public/images/icons/icon-192.png and icon-512.png, the ball alone, for the manifest (see manifest.js)
// - public/images/icons/icon-maskable-512.png, the ball on dark blue with room around it, for Android, which crops
//   icons to its own shape
//
// The icons are committed, so this only needs to run when the logo changes: `npm run icons`. It needs Google Chrome:
// see screenshot.js.
import { mkdir, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { screenshot } from './screenshot.js'

const ROOT = join(import.meta.dirname, '..')
const PUBLIC = join(ROOT, 'public')
const ICONS = join(PUBLIC, 'images', 'icons')

/** The site's background, as on the preview images */
const BACKGROUND = 'linear-gradient(160deg, #0b1526 0%, #0f1f38 100%)'

/**
 * @typedef {object} Icon
 * @property {string} output Where to write it
 * @property {number} size Its width and height, in pixels
 * @property {number} ballSize How much of the icon's width the ball covers, from 0 to 1. The logo has a small margin
 *   of its own, so 1 leaves a little room.
 * @property {boolean} background Whether the ball has the site's background behind it, or nothing
 */

/** @type {Icon[]} */
const ICON_LIST = [
  { output: join(PUBLIC, 'apple-touch-icon.png'), size: 180, ballSize: 0.78, background: true },
  { output: join(ICONS, 'icon-192.png'), size: 192, ballSize: 1, background: false },
  { output: join(ICONS, 'icon-512.png'), size: 512, ballSize: 1, background: false },
  // Android may crop a maskable icon to a circle 80% of its width, so the ball stays well inside that
  { output: join(ICONS, 'icon-maskable-512.png'), size: 512, ballSize: 0.68, background: true }
]

/**
 * The HTML for one icon
 * @param {Icon} icon
 * @param {string} logo The logo, as SVG
 * @returns {string}
 */
const iconHtml = ({ size, ballSize, background }, logo) => `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { margin: 0; }
  html, body { width: ${size}px; height: ${size}px; overflow: hidden; }
  body { display: grid; place-items: center; background: ${background ? BACKGROUND : 'transparent'}; }
  svg { display: block; width: ${Math.round(size * ballSize)}px; height: ${Math.round(size * ballSize)}px; }
</style>
</head>
<body>
${logo}
</body>
</html>`

const logo = await readFile(join(PUBLIC, 'favicon.svg'), 'utf8')
await mkdir(ICONS, { recursive: true })

await screenshot(
  ICON_LIST.map(icon => ({ html: iconHtml(icon, logo), output: icon.output, width: icon.size, height: icon.size })),
  ({ output }) => console.log(`Wrote ${relative(ROOT, output)}`)
)
