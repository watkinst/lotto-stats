/** @import { Game } from '../games.js' */
/** @import { PrizeDrawCount } from '../stats.js' */
/** @import { Draw, NextDraw } from '../types.js' */
import { ball, el, replaceContents } from '../dom.js'
import { formatLongDate, formatMoney, formatTimeUntil } from '../format.js'
import { countPrizeDraws } from '../stats.js'
import { language, t } from '../text.js'

/**
 * Describes the extra and selection-number draws held alongside a draw
 * @param {PrizeDrawCount[]} prizeDraws
 * @returns {string} e.g. 'Plus 6 Maxmillions draws of $1,000,000 and 60 MaxPlus draws of $100,000'
 */
const describePrizeDraws = (prizeDraws) => t.latest.prizeDraws(prizeDraws.map(({ kind, count, lowestPrize, highestPrize }) => ({
  kind,
  count,
  prizes: lowestPrize === highestPrize ? formatMoney(lowestPrize) : t.latest.prizeRange(formatMoney(lowestPrize), formatMoney(highestPrize))
})))

/**
 * A prize to show for the next draw
 * @param {string} label e.g. 'Gold Ball jackpot'
 * @param {string} value e.g. '$18,000,000'
 * @param {string | false} [note] e.g. '1 gold ball among 26'
 * @returns {HTMLElement}
 */
const nextPrize = (label, value, note) => el('div', { class: 'next-draw__prize' },
  el('span', { class: 'next-draw__jackpot' }, value),
  el('span', { class: 'next-draw__label' }, label),
  note && el('span', { class: 'next-draw__note' }, note)
)

/**
 * The prizes to show for the next draw. Lotto 6/49 has two jackpots, and Daily Grand's is paid over time.
 * @param {NextDraw} next
 * @returns {HTMLElement[]}
 */
const nextPrizes = (next) => {
  if (next.classic_jackpot) {
    const balls = (next.standard_balls ?? 0) + (next.jackpot_balls ?? 0)

    return [
      nextPrize(t.latest.classicJackpot, formatMoney(next.classic_jackpot)),
      nextPrize(t.latest.goldBallJackpot, formatMoney(next.jackpot), balls > 0 && next.jackpot_balls === 1 && t.latest.goldBallOdds(balls))
    ]
  }

  const topPrize = language === 'fr' ? next.guaranteed_prize_french : next.guaranteed_prize_english
  if (topPrize) return [nextPrize(t.latest.topPrize, topPrize)]

  return [nextPrize(t.latest.jackpot, formatMoney(next.jackpot))]
}

const COUNTDOWN_INTERVAL_MS = 15 * 1000

/**
 * Shows how long until the next draw, kept up to date until the element is removed from the page
 * @param {string} drawDate ISO 8601
 * @returns {HTMLElement}
 */
const countdown = (drawDate) => {
  const element = el('span', { class: 'next-draw__countdown' })
  const drawTime = Date.parse(drawDate)

  const update = () => {
    const timeUntil = formatTimeUntil(drawTime - Date.now())
    element.textContent = timeUntil ? t.latest.countdown(timeUntil) : t.latest.drawClosed
    return timeUntil !== null
  }

  if (update()) {
    const timer = setInterval(() => {
      if (!element.isConnected || !update()) clearInterval(timer)
    }, COUNTDOWN_INTERVAL_MS)
  }

  return element
}

/**
 * Shows the latest draw's numbers and the next draw's jackpot
 * @param {HTMLElement} container
 * @param {Game} game
 * @param {Draw} latest
 * @param {{ live?: boolean }} [options] live: false when building the page, which leaves out the countdown to the next
 *   draw, since it would be out of date by the time anyone reads it. The page's script adds it.
 */
export const renderLatest = (container, game, latest, { live = true } = {}) => {
  const { draw, draw_date: drawDate, next_draw: next } = latest
  const prizeDraws = countPrizeDraws(game, latest)

  replaceContents(container,
    el('p', { class: 'eyebrow' }, t.latest.latestDraw(formatLongDate(drawDate))),
    el('div', { class: 'balls balls--large' },
      draw.winning_numbers.map(number => ball(number)),
      draw.bonus_number && [el('span', { class: 'balls__plus', 'aria-hidden': 'true' }, '+'), ball(draw.bonus_number, { bonus: game.bonusName })]
    ),
    prizeDraws.length > 0 && el('p', { class: 'hero__note' }, describePrizeDraws(prizeDraws)),
    next && el('div', { class: 'next-draw' },
      el('span', { class: 'next-draw__label' }, t.latest.nextDraw(formatLongDate(next.draw_date))),
      live && countdown(next.draw_date),
      el('div', { class: 'next-draw__prizes' }, nextPrizes(next))
    )
  )
}
