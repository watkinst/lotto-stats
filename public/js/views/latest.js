/** @import { AddOnPrize } from '../add-ons.js' */
/** @import { Game } from '../games.js' */
/** @import { PrizeDrawCount } from '../stats.js' */
/** @import { Draw, NextDraw } from '../types.js' */
import { tagResults, twistResults, TWIST_NUMBERS } from '../add-ons.js'
import { ball, el, replaceContents } from '../dom.js'
import { formatCount, formatLongDate, formatMoney, formatTimeUntil } from '../format.js'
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

/**
 * A table of an add-on's prizes in one draw
 * @param {string} caption e.g. 'Tag 121665'
 * @param {AddOnPrize[]} prizes
 * @param {(matches: number) => string} matchLabel e.g. 'Last 5 digits'
 * @returns {HTMLTableElement}
 */
const addOnTable = (caption, prizes, matchLabel) => el('table', { class: 'table add-on-prizes__table' },
  el('caption', {}, caption),
  el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, t.latest.match),
    el('th', { scope: 'col', class: 'numeric' }, t.latest.prize),
    el('th', { scope: 'col', class: 'numeric' }, t.latest.winners)
  )),
  el('tbody', {}, prizes.map(({ matches, prize, winners }) => el('tr', {},
    el('th', { scope: 'row' }, matchLabel(matches)),
    el('td', { class: 'numeric' }, formatMoney(prize)),
    el('td', { class: 'numeric' }, formatCount(winners))
  )))
)

/**
 * The draw's Tag number, as a chip beside the winning numbers
 * @param {string} number e.g. '121665'
 * @returns {HTMLElement}
 */
const tagChip = (number) => el('span', { class: 'tag-chip' },
  el('span', { class: 'tag-chip__label' }, t.latest.tagLabel), ' ', el('span', { class: 'tag-chip__number' }, number)
)

/**
 * The Tag and, for Lotto Max, Twist prizes, in a section that opens when asked, so they don't crowd the winning
 * numbers. Twist's explanation sits there too, as Atlantic Lottery's app puts it behind "What's this?".
 * @param {Game} game
 * @param {ReturnType<typeof tagResults>} tag
 * @param {AddOnPrize[] | null} twistPrizes
 * @param {boolean} open Whether the prizes are shown open, as the reader left them before the results were updated
 * @returns {HTMLElement | false}
 */
const addOnPrizes = (game, tag, twistPrizes, open) => (tag !== null || twistPrizes !== null) && el('details', { class: 'add-on-prizes', open },
  el('summary', {}, t.latest.addOnPrizes(twistPrizes !== null)),
  twistPrizes && el('p', {}, t.latest.twistNote(game.bonusName, formatMoney(Math.max(...twistPrizes.map(({ prize }) => prize))))),
  el('div', { class: 'add-on-prizes__tables' },
    tag && tag.prizes.length > 0 && addOnTable(t.latest.tag(tag.number), tag.prizes, t.latest.tagMatch),
    twistPrizes && addOnTable(t.latest.twist, twistPrizes, matches => t.latest.twistMatch(matches, TWIST_NUMBERS))
  ),
  el('p', {}, t.latest.addOnNote(twistPrizes !== null))
)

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
 * A draw's numbers with its Tag and Twist, on a card
 * @param {Game} game
 * @param {Draw} result
 * @param {object} [options]
 * @param {Draw | null} [options.twist] The Twist draw, for Lotto Max, shown if it's for the same draw
 * @param {HTMLElement | null} [options.when] What goes above the numbers, such as the draw's date
 * @param {boolean} [options.prizesOpen] Whether the Tag and Twist prizes are shown open
 * @returns {HTMLElement}
 */
export const drawCard = (game, result, { twist = null, when = null, prizesOpen = false } = {}) => {
  const { draw } = result
  const prizeDraws = countPrizeDraws(game, result)
  const tag = tagResults(result)
  const twistPrizes = twistResults(result, twist)
  const balls = draw.winning_numbers.length + (draw.bonus_number ? 1 : 0)

  return el('div', { class: 'latest-card' },
    when,
    // --count sizes the balls so they fit on one line, even on a phone
    el('div', { class: 'balls balls--large', style: `--count: ${balls}` },
      draw.winning_numbers.map(number => ball(number)),
      draw.bonus_number && [el('span', { class: 'balls__plus', 'aria-hidden': 'true' }, '+'), ball(draw.bonus_number, { bonus: game.bonusName })]
    ),
    (prizeDraws.length > 0 || tag) && el('div', { class: 'latest-card__extras' },
      prizeDraws.length > 0 && el('p', { class: 'hero__note' }, describePrizeDraws(prizeDraws)),
      tag && tagChip(tag.number)
    ),
    addOnPrizes(game, tag, twistPrizes, prizesOpen)
  )
}

/**
 * Shows the latest draw's numbers and the next draw's jackpot
 * @param {HTMLElement} container
 * @param {Game} game
 * @param {Draw} latest
 * @param {{ live?: boolean, twist?: Draw | null }} [options] live: false when building the page, which leaves out the
 *   countdown to the next draw, since it would be out of date by the time anyone reads it. The page's script adds it.
 *   twist: the latest Twist draw, for Lotto Max, shown if it's for the same draw.
 */
export const renderLatest = (container, game, latest, { live = true, twist = null } = {}) => {
  const { draw_date: drawDate, next_draw: next } = latest
  // The page's script shows the results again once it has loaded them, which would close the prizes if they're open
  const prizesOpen = container.querySelector?.('.add-on-prizes')?.hasAttribute('open') ?? false

  // Two cards of the same width: the latest draw with its add-ons, then the next draw
  replaceContents(container,
    drawCard(game, latest, {
      twist,
      prizesOpen,
      when: el('p', { class: 'latest-card__when' },
        el('span', { class: 'eyebrow' }, t.latest.latestDraw), ' ', el('span', { class: 'latest-card__date' }, formatLongDate(drawDate))
      )
    }),
    next && el('div', { class: 'next-draw' },
      el('p', { class: 'next-draw__when' },
        el('span', { class: 'eyebrow' }, t.latest.nextDraw), ' ', el('span', { class: 'next-draw__date' }, formatLongDate(next.draw_date)),
        live && [' ', countdown(next.draw_date)]
      ),
      el('div', { class: 'next-draw__prizes' }, nextPrizes(next))
    )
  )
}
