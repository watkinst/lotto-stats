/** @import { Game } from '../games.js' */
/** @import { PlayerNumbers } from '../lotto.js' */
/** @import { NumberCount, NumberSource } from '../stats.js' */
/** @import { Draw } from '../types.js' */
import { ball, el, replaceContents } from '../dom.js'
import { formatCount, formatDecimal, formatMoney } from '../format.js'
import { bonusFrequency, hottestAndColdest, numberFrequency, prizeSummary } from '../stats.js'
import { t } from '../text.js'

/**
 * Shows a bar for each number's count, highlighting the player's numbers
 * @param {HTMLElement} container
 * @param {readonly number[]} counts From numberFrequency
 * @param {ReadonlySet<number>} picks
 */
const renderFrequencyChart = (container, counts, picks) => {
  const max = Math.max(1, ...counts)

  // Narrow screens show the chart in two rows, and phones in four
  container.style.setProperty('--columns', String(counts.length - 1))
  container.style.setProperty('--half-columns', String(Math.ceil((counts.length - 1) / 2)))
  container.style.setProperty('--quarter-columns', String(Math.ceil((counts.length - 1) / 4)))
  replaceContents(container, counts.slice(1).map((count, i) => {
    const number = i + 1

    return el('div', {
      class: `frequency-chart__column${picks.has(number) ? ' frequency-chart__column--picked' : ''}`,
      role: 'img',
      'aria-label': t.statistics.drawn(number, count),
      title: t.statistics.drawn(number, count)
    },
    el('span', { class: 'frequency-chart__count', 'aria-hidden': 'true' }, count),
    el('span', { class: 'frequency-chart__track', 'aria-hidden': 'true' },
      el('span', { class: 'frequency-chart__bar', style: `--height: ${(count / max) * 100}%` })
    ),
    el('span', { class: 'frequency-chart__number', 'aria-hidden': 'true' }, number))
  }))
}

/**
 * Lists numbers with how often they were drawn
 * @param {string} title
 * @param {NumberCount[]} numbers
 * @param {string} [bonusName] For a list of bonus numbers, what the game calls them
 * @returns {HTMLElement}
 */
const numberList = (title, numbers, bonusName) => el('div', { class: 'hot-cold__group' },
  el('h4', {}, title),
  el('ul', { class: 'hot-cold__list' }, numbers.map(({ number, count }) => el('li', {},
    ball(number, { small: true, bonus: bonusName }),
    el('span', { class: 'hot-cold__count' }, `${count}×`)
  )))
)

/**
 * Shows the frequency chart and the hottest and coldest numbers for a set of draws. For games where the player
 * picks a bonus number, also shows how often each bonus number was drawn.
 * @param {{ chart: HTMLElement, hotCold: HTMLElement }} containers
 * @param {Game} game
 * @param {readonly Draw[]} draws
 * @param {NumberSource} source
 * @param {PlayerNumbers} player
 */
export const renderFrequency = ({ chart, hotCold }, game, draws, source, player) => {
  const counts = numberFrequency(game, draws, source)
  const { hottest, coldest } = hottestAndColdest(counts, game.pickCount)

  // Bonus numbers only come from the main draw
  const bonusCounts = source === 'extra' ? [] : bonusFrequency(game, draws)

  renderFrequencyChart(chart, counts, player.numbers)
  replaceContents(hotCold,
    numberList(t.statistics.mostOften, hottest),
    numberList(t.statistics.leastOften, coldest),
    bonusCounts.length > 0 && numberList(game.bonusNamePlural, bonusCounts.slice(1).map((count, i) => ({ number: i + 1, count })), game.bonusName)
  )
}

/**
 * Shows the table of prizes won
 * @param {HTMLElement} rowsContainer The table's tbody
 * @param {HTMLElement} totalsContainer The table's tfoot
 * @param {Game} game
 * @param {readonly Draw[]} draws
 */
export const renderPrizes = (rowsContainer, totalsContainer, game, draws) => {
  const { rows, totalWinners, totalPaid } = prizeSummary(game, draws)

  // Averages of $1,000 or more are shown in whole dollars, since their cents mean nothing at that size
  /** @param {number} amount @returns {string} */
  const average = (amount) => formatMoney(amount >= 1000 ? Math.round(amount) : Math.round(amount * 100) / 100)

  // On narrow screens each row becomes a card: the prize and total paid on top, the other values labelled below
  replaceContents(rowsContainer, rows.map(row => el('tr', {},
    el('th', { scope: 'row', class: 'table__key' }, row.label),
    el('td', { class: 'numeric table__meta', 'data-label': t.statistics.winners }, formatCount(row.winners)),
    el('td', { class: 'numeric table__meta', 'data-label': t.statistics.perDraw }, formatDecimal(row.averageWinnersPerDraw)),
    el('td', { class: 'numeric table__meta', 'data-label': t.statistics.averagePrize }, row.averagePrize === null ? '—' : average(row.averagePrize)),
    el('td', { class: 'numeric table__lead' }, formatMoney(Math.round(row.totalPaid)))
  )))

  replaceContents(totalsContainer, el('tr', {},
    el('th', { scope: 'row', class: 'table__key' }, t.statistics.total),
    el('td', { class: 'numeric table__meta', 'data-label': t.statistics.winners }, formatCount(totalWinners)),
    el('td', { class: 'numeric table__meta', 'data-label': t.statistics.perDraw }, formatDecimal(draws.length ? totalWinners / draws.length : 0)),
    el('td', { class: 'table__meta' }),
    el('td', { class: 'numeric table__lead' }, formatMoney(Math.round(totalPaid)))
  ))
}
