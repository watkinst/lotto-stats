/** @import { Game } from '../games.js' */
/** @import { Draw } from '../types.js' */
import { formatLongDate } from '../format.js'
import { COPIED_MESSAGE_MS, shareOrCopy } from '../sharing.js'
import { t } from '../text.js'

/**
 * Wires up the button that shares the latest winning numbers, with a link to the game's page. The button stays hidden
 * until there's a draw to share, so it's only shown when the page's script is running.
 * @param {Game} game
 * @param {{ button: HTMLButtonElement, status: HTMLElement }} elements status shows what happened, e.g. that it copied
 * @returns {{ update: (draw: Draw) => void }} update sets the draw to share
 */
export const createLatestShare = (game, { button, status }) => {
  /** @type {Draw | null} */
  let latest = null
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let resetTimer
  const label = button.textContent

  button.addEventListener('click', async () => {
    if (!latest) return

    const { winning_numbers: numbers, bonus_number: bonus } = latest.draw
    // The results have the numbers as text, e.g. '07'
    const text = t.latest.shareText(game, formatLongDate(latest.draw_date), numbers.map(Number), bonus ? Number(bonus) : null)
    const result = await shareOrCopy({ text, url: `${location.origin}${location.pathname}` })
    clearTimeout(resetTimer)

    if (result === 'copied') {
      button.textContent = t.sharing.copied
      status.textContent = t.latest.copiedMessage
      resetTimer = setTimeout(() => {
        button.textContent = label
        status.textContent = ''
      }, COPIED_MESSAGE_MS)
    } else if (result === 'failed') {
      status.textContent = t.sharing.copyThis(`${text} ${location.origin}${location.pathname}`)
    }
  })

  return {
    update: (draw) => {
      latest = draw
      button.hidden = false
    }
  }
}
