/** @import { Game } from '../games.js' */
/** @import { Draw } from '../types.js' */
import { el, replaceContents } from '../dom.js'
import { formatLocation, formatMoney, formatShortDate } from '../format.js'
import { atlanticWinners } from '../stats.js'
import { t } from '../text.js'

/**
 * Lists the prizes won in Atlantic Canada
 * @param {HTMLElement} container
 * @param {Game} game
 * @param {readonly Draw[]} draws
 */
export const renderAtlanticWinners = (container, game, draws) => {
  const wins = atlanticWinners(game, draws)

  if (!wins.length) {
    replaceContents(container, el('p', { class: 'status' }, t.atlantic.none))
    return
  }

  // On narrow screens each row becomes a card: the prize and amount on top, the date and place below. The table can
  // still scroll sideways in between, so it can take the keyboard's focus, and screen readers name it.
  replaceContents(container, el('div', { class: 'table-wrapper', role: 'region', 'aria-label': t.atlantic.tableLabel, tabindex: 0 },
    el('table', { class: 'table table--stack' },
      el('thead', {}, el('tr', {},
        el('th', { scope: 'col' }, t.atlantic.draw),
        el('th', { scope: 'col' }, t.atlantic.prize),
        el('th', { scope: 'col', class: 'numeric' }, t.atlantic.amount),
        el('th', { scope: 'col' }, t.atlantic.soldIn)
      )),
      el('tbody', {}, wins.map(win => el('tr', { class: win.jackpot ? 'table__row--highlight' : null },
        el('td', { class: 'table__meta' }, formatShortDate(win.drawDate)),
        el('td', { class: 'table__key' }, win.jackpot ? t.atlantic.jackpot(win.prizeLabel) : win.prizeLabel),
        el('td', { class: 'numeric table__lead' }, win.paidOverTime ?? formatMoney(win.amount)),
        el('td', { class: 'table__meta' }, formatLocation(win.location) + (win.location.number_of_prizes > 1 ? t.atlantic.winners(win.location.number_of_prizes) : ''))
      )))
    )
  ))
}
