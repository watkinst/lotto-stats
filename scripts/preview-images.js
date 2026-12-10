// Draws each game page's preview image, the picture shown when a link to it is shared, with the latest winning
// numbers. The build calls it for every game in each language, so a link shared on draw night shows that night's
// numbers.
//
// The images are drawn as SVG and turned into PNG by resvg, so the build needs no browser. They follow the design of
// the fixed preview images made by build-og-images.js with Chrome, which stay as the fallback if drawing fails. The
// fonts are in fonts/, since the build machine may have none.
/** @import { Game } from '../public/js/games.js' */
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { SITE_URL } from '../public/js/config.js'
import { t } from '../public/js/text.js'

const FONTS = join(import.meta.dirname, '..', 'fonts')
const WIDTH = 1200
const HEIGHT = 630
const PADDING_X = 72
const SITE_HOST = new URL(SITE_URL).host

const BALL_SIZE = 84
const BALL_GAP = 16
const BALL_CENTRE_Y = 405
const PLUS_WIDTH = 26

const COLOURS = {
  text: '#f4f7fb',
  muted: '#a9b7cc',
  accent: '#5eead4',
  gold: '#fbbf24',
  ballText: '#0f1f38',
  bonusText: '#3a2400'
}

/**
 * @typedef {object} PreviewContent What one game's image shows, in the current language
 * @property {Game} game Localized
 * @property {string} subtitle e.g. 'Winning numbers for Tuesday, December 8, 2026'
 * @property {number[]} numbers
 * @property {number | null} bonus
 * @property {string} fact The text at the bottom right, with the part to highlight in <strong>, e.g.
 *   'Next jackpot: <strong>$65 million</strong>'
 */

/**
 * Escapes text for use in SVG
 * @param {string} text
 * @returns {string}
 */
const escapeXml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

/**
 * Splits text with one highlighted part into SVG tspans
 * @param {string} html e.g. 'Next jackpot: <strong>$65 million</strong>'
 * @returns {string}
 */
const factSpans = (html) => {
  const [before = '', strong = '', after = ''] = html.split(/<\/?strong>/)
  return [
    before && `<tspan fill="${COLOURS.muted}">${escapeXml(before)}</tspan>`,
    strong && `<tspan fill="${COLOURS.gold}" font-weight="700">${escapeXml(strong)}</tspan>`,
    after && `<tspan fill="${COLOURS.muted}">${escapeXml(after)}</tspan>`
  ].filter(Boolean).join('')
}

/**
 * A lottery ball, as on the site
 * @param {number} number
 * @param {number} x Its left edge
 * @param {boolean} bonus Whether it's the gold bonus ball
 * @returns {string}
 */
const ballSvg = (number, x, bonus) => {
  const centreX = x + BALL_SIZE / 2
  return `<circle cx="${centreX}" cy="${BALL_CENTRE_Y}" r="${BALL_SIZE / 2}" fill="url(#${bonus ? 'bonus-ball' : 'ball'})" filter="url(#shadow)"/>
  <text x="${centreX}" y="${BALL_CENTRE_Y + 12}" text-anchor="middle" font-size="34" font-weight="800" fill="${bonus ? COLOURS.bonusText : COLOURS.ballText}">${number}</text>`
}

/**
 * The image as SVG
 * @param {PreviewContent} content
 * @returns {string}
 */
export const previewSvg = ({ game, subtitle, numbers, bonus, fact }) => {
  const balls = numbers.map((number, i) => ballSvg(number, PADDING_X + i * (BALL_SIZE + BALL_GAP), false))
  const plusX = PADDING_X + numbers.length * (BALL_SIZE + BALL_GAP)
  const bonusBall = bonus === null
    ? []
    : [
        `<text x="${plusX + PLUS_WIDTH / 2}" y="${BALL_CENTRE_Y + 15}" text-anchor="middle" font-size="44" fill="${COLOURS.muted}">+</text>`,
        ballSvg(bonus, plusX + PLUS_WIDTH + BALL_GAP, true)
      ]

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" font-family="Inter">
  <defs>
    <linearGradient id="background" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="#0b1526"/>
      <stop offset="1" stop-color="#0f1f38"/>
    </linearGradient>
    <radialGradient id="glow-teal">
      <stop offset="0" stop-color="rgb(45,212,191)" stop-opacity="0.22"/>
      <stop offset="0.6" stop-color="rgb(45,212,191)" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow-blue">
      <stop offset="0" stop-color="rgb(56,132,255)" stop-opacity="0.24"/>
      <stop offset="0.6" stop-color="rgb(56,132,255)" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="ball" cx="0.32" cy="0.28" fx="0.32" fy="0.28" r="0.99">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="0.38" stop-color="#eef2f7"/>
      <stop offset="1" stop-color="#b8c3d3"/>
    </radialGradient>
    <radialGradient id="bonus-ball" cx="0.32" cy="0.28" fx="0.32" fy="0.28" r="0.99">
      <stop offset="0" stop-color="#fff6d6"/>
      <stop offset="0.45" stop-color="#fbbf24"/>
      <stop offset="1" stop-color="#c98a06"/>
    </radialGradient>
    <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#000000" flood-opacity="0.4"/>
    </filter>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#background)"/>
  <ellipse cx="${WIDTH * 0.92}" cy="0" rx="700" ry="420" fill="url(#glow-teal)"/>
  <ellipse cx="0" cy="${HEIGHT}" rx="650" ry="420" fill="url(#glow-blue)"/>
  <text x="${PADDING_X}" y="84" font-family="JetBrains Mono" font-size="22" font-weight="600" letter-spacing="3.1" fill="${COLOURS.accent}">${escapeXml(t.ogImage.eyebrow)}</text>
  <text x="${PADDING_X}" y="195" font-size="92" font-weight="800" letter-spacing="-1.8" fill="${COLOURS.text}">${escapeXml(game.name)}</text>
  <text x="${PADDING_X}" y="258" font-size="34" fill="${COLOURS.muted}">${escapeXml(subtitle)}</text>
  ${[...balls, ...bonusBall].join('\n  ')}
  <text x="${PADDING_X}" y="568" font-size="26"><tspan font-weight="800" fill="${COLOURS.text}">Lotto </tspan><tspan font-weight="800" fill="${COLOURS.accent}">Stats</tspan><tspan fill="${COLOURS.muted}"> · ${escapeXml(SITE_HOST)}</tspan></text>
  <text x="${WIDTH - PADDING_X}" y="568" font-size="26" text-anchor="end">${factSpans(fact)}</text>
</svg>`
}

/** @type {Promise<string[]> | undefined} */
let fontFiles

/**
 * Turns an image's SVG into PNG
 * @param {string} svg
 * @returns {Promise<Buffer>}
 */
export const renderPng = async (svg) => {
  // Loaded only when an image is drawn, so a problem with it can't stop the rest of the build
  const { Resvg } = await import('@resvg/resvg-js')
  fontFiles ??= readdir(FONTS).then(names => names.filter(name => name.endsWith('.ttf')).map(name => join(FONTS, name)))

  const resvg = new Resvg(svg, {
    font: { fontFiles: await fontFiles, loadSystemFonts: false, defaultFontFamily: 'Inter' }
  })
  return resvg.render().asPng()
}
