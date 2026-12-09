/** @import { Game } from '../games.js' */
/** @import { PlayerNumbers } from '../lotto.js' */
/** @import { Draw } from '../types.js' */
import { ball, el, replaceContents } from '../dom.js'
import { formatLongDate, formatMoney } from '../format.js'
import { isComplete, matchesBonus } from '../lotto.js'
import { checkNumbers, countPrizeDraws, toNumbers } from '../stats.js'
import { t } from '../text.js'

/**
 * A draw's winning numbers, with the player's numbers highlighted and the rest dimmed
 * @param {Game} game
 * @param {PlayerNumbers} player
 * @param {Draw} draw
 * @returns {HTMLElement}
 */
const drawnBalls = (game, player, draw) => {
  /**
   * @param {HTMLElement} element
   * @param {boolean} matched
   */
  const mark = (element, matched) => {
    element.classList.add(matched ? 'ball--matched' : 'ball--unmatched')
    if (matched) element.setAttribute('aria-label', `${element.getAttribute('aria-label')}, ${t.ticket.matchedLabel}`)
    return element
  }

  const { winning_numbers: numbers, bonus_number: bonus } = draw.draw

  return el('div', { class: 'balls' },
    toNumbers(numbers).map(number => mark(ball(number), player.numbers.has(number))),
    bonus && [
      el('span', { class: 'balls__plus', 'aria-hidden': 'true' }, '+'),
      mark(ball(bonus, { bonus: game.bonusName }), matchesBonus(game, player, Number(bonus)))
    ]
  )
}

/**
 * Describes what a ticket won in one draw
 * @param {Game} game
 * @param {PlayerNumbers} player
 * @param {Draw} draw
 * @returns {HTMLElement[]}
 */
const ticketResult = (game, player, draw) => {
  const [result] = checkNumbers(game, player, [draw]).results
  const extraDraws = countPrizeDraws(game, draw).filter(({ kind }) => game.extraDraws.includes(kind))

  const main = result.prizeLabel
    ? el('p', { class: 'ticket__prize' },
      t.ticket.wonBefore, el('strong', {}, result.prizeLabel), t.ticket.wonAfter,
      el('strong', {}, result.paidOverTime ?? formatMoney(result.prize)), '.'
    )
    : el('p', { class: 'ticket__prize' }, t.ticket.noPrize(game, result.matches, result.bonus))

  const extras = result.extraWins.length
    ? el('p', {}, t.ticket.alsoWon(result.extraWins), el('strong', {}, formatMoney(result.extraPrize)), '.')
    : extraDraws.length > 0 && el('p', { class: 'ticket__note' }, t.ticket.noExtras(extraDraws))

  return [drawnBalls(game, player, draw), main, extras || null].filter(element => element !== null)
}

/**
 * Wires up the ticket check: the player picks a draw date and sees what their numbers won in that draw
 * @param {Game} game
 * @param {{ select: HTMLSelectElement, result: HTMLElement }} elements
 * @returns {{ update: (player: PlayerNumbers, draws: readonly Draw[]) => void }} Call update when the numbers or the
 *   draws change
 */
export const createTicketChecker = (game, { select, result }) => {
  /** @type {PlayerNumbers | null} */
  let player = null
  /** @type {readonly Draw[]} */
  let draws = []

  const render = () => {
    const draw = draws.find(d => d.draw_date.startsWith(select.value))
    if (!player || !draw) return

    if (!isComplete(game, player)) {
      replaceContents(result, el('p', { class: 'status' }, t.ticket.pickNumbers(game)))
      return
    }

    replaceContents(result, ticketResult(game, player, draw))
  }

  select.addEventListener('change', render)

  return {
    update (newPlayer, newDraws) {
      player = newPlayer

      if (newDraws !== draws) {
        draws = newDraws
        const selected = select.value
        replaceContents(select, draws.map(draw => el('option', { value: draw.draw_date.slice(0, 10) }, formatLongDate(draw.draw_date))))
        if (draws.some(draw => draw.draw_date.startsWith(selected))) select.value = selected
        select.disabled = false
      }

      render()
    }
  }
}
