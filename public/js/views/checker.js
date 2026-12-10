/** @import { Game } from '../games.js' */
/** @import { PlayerNumbers } from '../lotto.js' */
/** @import { Draw } from '../types.js' */
import { el, replaceContents } from '../dom.js'
import { formatMoney, formatShortDate } from '../format.js'
import { isComplete } from '../lotto.js'
import { checkNumbers } from '../stats.js'
import { t } from '../text.js'

/**
 * Shows the prizes the player's numbers would have won in past draws
 * @param {HTMLElement} container
 * @param {Game} game
 * @param {PlayerNumbers} player
 * @param {readonly Draw[]} draws Newest first
 */
export const renderChecker = (container, game, player, draws) => {
  const period = t.checker.period(draws.length, formatShortDate(draws.at(-1)?.draw_date ?? ''), formatShortDate(draws[0]?.draw_date ?? ''))

  if (!isComplete(game, player)) {
    replaceContents(container, el('p', { class: 'status' }, t.checker.pickNumbers(game, period)))
    return
  }

  const { winningDraws, totalWon, bestMatches } = checkNumbers(game, player, draws)

  if (!winningDraws.length) {
    replaceContents(container, el('p', { class: 'checker__summary' }, t.checker.noWins(period, bestMatches)))
    return
  }

  replaceContents(container,
    el('p', { class: 'checker__summary' },
      t.checker.wonIntro(period),
      el('strong', {}, t.checker.wonTotal(winningDraws.length, formatMoney(totalWon))),
      '.'
    ),
    // The table can scroll sideways on a phone, so it can take the keyboard's focus, and screen readers name it
    el('div', { class: 'table-wrapper', role: 'region', 'aria-labelledby': 'past-draws-heading', tabindex: 0 },
      el('table', { class: 'table' },
        el('thead', {}, el('tr', {},
          el('th', { scope: 'col' }, t.checker.draw),
          el('th', { scope: 'col' }, t.checker.prize),
          el('th', { scope: 'col', class: 'numeric' }, t.checker.amount)
        )),
        el('tbody', {}, winningDraws.map(result => el('tr', {},
          el('td', {}, formatShortDate(result.drawDate)),
          el('td', {}, t.checker.prizes([result.prizeLabel, ...result.extraWins].filter(label => label !== null))),
          el('td', { class: 'numeric' }, result.paidOverTime ?? formatMoney(result.prize + result.extraPrize))
        )))
      )
    )
  )
}
