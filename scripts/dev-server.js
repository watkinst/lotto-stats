// Serves the public folder for local development. In production, any static host can serve it as is.
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'

const PORT = Number(process.env.PORT) || 8080
const ROOT = join(import.meta.dirname, '..', 'public')
const NOT_FOUND_PAGE = join(ROOT, '404.html')

/** @type {Record<string, string>} */
const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
}

/**
 * Finds the file for a request path, or undefined if there is none
 * @param {string} urlPath e.g. '/js/main.js'
 * @returns {Promise<string | undefined>} The file's path on disk
 */
const resolveFile = async (urlPath) => {
  let path

  try {
    path = normalize(join(ROOT, decodeURIComponent(urlPath)))
  } catch {
    return undefined // Malformed percent-encoding
  }

  // Refuse paths that escape the public folder, e.g. /../package.json
  if (path !== ROOT && !path.startsWith(ROOT + sep)) return undefined

  const info = await stat(path).catch(() => undefined)
  if (info?.isDirectory()) return resolveFile(join(urlPath, 'index.html'))
  return info?.isFile() ? path : undefined
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost')
  const file = await resolveFile(pathname)

  if (!file) {
    // Like the host, show the site's own page for addresses with nothing at them
    res.writeHead(404, { 'Content-Type': CONTENT_TYPES['.html'], 'Cache-Control': 'no-store' })
    createReadStream(NOT_FOUND_PAGE).pipe(res)
    return
  }

  res.writeHead(200, {
    'Content-Type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': 'no-store' // Always serve the latest version while developing
  })
  createReadStream(file).pipe(res)
}).listen(PORT, () => console.log(`http://localhost:${PORT}`))
