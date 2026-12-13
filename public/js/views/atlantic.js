/** @import { Game } from '../games.js' */
/** @import { Draw } from '../types.js' */
import { el, replaceContents } from '../dom.js'
import { formatLocation, formatMoney, formatShortDate } from '../format.js'
import { atlanticWinners } from '../stats.js'
import { t } from '../text.js'

const SHOWN_WINNERS = 10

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

  // Only the latest SHOWN_WINNERS show until the button is pressed, which stays pressed when the page's script shows
  // the winners again after loading them. Every row is in the page, for search engines.
  const toggle = container.querySelector?.('.atlantic__toggle')
  const expanded = toggle?.getAttribute('aria-expanded') === 'true'
  const collapsible = wins.length > SHOWN_WINNERS

  /**
   * Shows every winner, or only the latest
   * @param {Event} event
   */
  const onToggle = (event) => {
    const button = /** @type {HTMLButtonElement} */ (event.currentTarget)
    const show = button.getAttribute('aria-expanded') !== 'true'
    container.querySelector('.table')?.classList.toggle('table--collapsed', !show)
    button.setAttribute('aria-expanded', String(show))
    button.textContent = show ? t.atlantic.showFewer : t.atlantic.showAll(wins.length)
    // Hiding the rows moves the button up the page: keep it in view
    if (!show) button.scrollIntoView({ block: 'nearest' })
  }

  // On narrow screens each row becomes a card: the prize and amount on top, the date and place below. The table can
  // still scroll sideways in between, so it can take the keyboard's focus, and screen readers name it.
  replaceContents(container, el('div', { class: 'table-wrapper', role: 'region', 'aria-label': t.atlantic.tableLabel, tabindex: 0 },
    el('table', { id: 'atlantic-table', class: `table table--stack table--fit${collapsible && !expanded ? ' table--collapsed' : ''}` },
      el('thead', {}, el('tr', {},
        el('th', { scope: 'col' }, t.atlantic.draw),
        el('th', { scope: 'col' }, t.atlantic.prize),
        el('th', { scope: 'col', class: 'numeric' }, t.atlantic.amount),
        el('th', { scope: 'col' }, t.atlantic.soldIn)
      )),
      el('tbody', {}, wins.map((win, i) => el('tr', { class: [win.jackpot && 'table__row--highlight', i >= SHOWN_WINNERS && 'table__row--more'].filter(Boolean).join(' ') || null },
        el('td', { class: 'table__meta' }, formatShortDate(win.drawDate)),
        el('td', { class: 'table__key' }, win.jackpot ? t.atlantic.jackpot(win.prizeLabel) : win.prizeLabel),
        el('td', { class: 'numeric table__lead' }, win.paidOverTime ?? formatMoney(win.amount)),
        el('td', { class: 'table__meta' }, formatLocation(win.location) + (win.location.number_of_prizes > 1 ? t.atlantic.winners(win.location.number_of_prizes) : ''))
      )))
    )
  ),
  collapsible && el('button', { type: 'button', class: 'button atlantic__toggle', 'aria-controls': 'atlantic-table', 'aria-expanded': String(expanded), onclick: onToggle },
    expanded ? t.atlantic.showFewer : t.atlantic.showAll(wins.length)
  ))
}
