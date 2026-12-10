/** @import { Game } from '../games.js' */
/** @import { Picks } from '../picks.js' */
import { ball, el, prefersReducedMotion, replaceContents } from '../dom.js'
import { t } from '../text.js'

const PICK_DURATION_MS = 280
const UNPICK_DURATION_MS = 180
// The ring around a newly picked number starts part transparent and fades out as it grows
const RING = { start: 'rgb(94 234 212 / 0.55)', end: 'rgb(94 234 212 / 0)' } // --accent
const BONUS_RING = { start: 'rgb(251 191 36 / 0.6)', end: 'rgb(251 191 36 / 0)' } // --gold

/**
 * Creates a button for each number from 1 to max
 * @param {number} max
 * @param {string} className
 * @param {(number: number) => void} onPick
 * @returns {HTMLButtonElement[]}
 */
const numberButtons = (max, className, onPick) => Array.from({ length: max }, (_, i) => el('button', {
  type: 'button',
  class: className,
  'aria-pressed': 'false',
  onclick: () => onPick(i + 1)
}, i + 1))

/**
 * Briefly animates a number button whose state has changed: a small pop with a fading ring when it's picked,
 * and a quick shrink when it's unpicked. Does nothing if the player prefers reduced motion.
 * @param {HTMLButtonElement} button
 * @param {boolean} picked
 */
const animatePick = (button, picked) => {
  if (prefersReducedMotion()) return

  if (picked) {
    const ring = button.classList.contains('picker__number--bonus') ? BONUS_RING : RING
    button.animate([
      { transform: 'scale(0.82)', boxShadow: `0 0 0 0 ${ring.start}` },
      { transform: 'scale(1.1)', offset: 0.5 },
      { transform: 'scale(1)', boxShadow: `0 0 0 10px ${ring.end}` }
    ], { duration: PICK_DURATION_MS, easing: 'ease-out' })
  } else {
    button.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(0.88)', offset: 0.4 },
      { transform: 'scale(1)' }
    ], { duration: UNPICK_DURATION_MS, easing: 'ease-in-out' })
  }
}

/**
 * Marks a button as picked or not, animating it if that's a change
 * @param {HTMLButtonElement} button
 * @param {boolean} picked
 * @param {boolean} animate Whether to animate a change; false when the buttons are first shown
 */
const setPicked = (button, picked, animate) => {
  if (animate && button.getAttribute('aria-pressed') !== String(picked)) animatePick(button, picked)
  button.setAttribute('aria-pressed', String(picked))
}

/**
 * Lets the keyboard move through a grid of number buttons with the arrow keys, Home and End, so the grid is a single
 * stop when tabbing through the page instead of one for each number. Up and down move a row, however many columns
 * the screen shows. Disabled buttons are skipped.
 * @param {HTMLElement} grid
 * @param {HTMLButtonElement[]} buttons The grid's buttons, in order
 * @returns {() => void} Call after any button is enabled or disabled, to keep the grid reachable with Tab
 */
const arrowKeyFocus = (grid, buttons) => {
  let current = 0

  /** @param {number} index */
  const isEnabled = (index) => index >= 0 && index < buttons.length && !buttons[index].disabled

  /** @param {number} index The button that Tab goes to */
  const setCurrent = (index) => {
    current = index
    buttons.forEach((button, i) => { button.tabIndex = i === index ? 0 : -1 })
  }

  /**
   * The nearest enabled button in a direction, if there is one
   * @param {number} from
   * @param {number} step
   * @returns {number | undefined}
   */
  const next = (from, step) => {
    for (let i = from + step; i >= 0 && i < buttons.length; i += step) if (isEnabled(i)) return i
    return undefined
  }

  grid.addEventListener('keydown', (event) => {
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length
    /** @type {Record<string, () => number | undefined>} */
    const moves = {
      ArrowRight: () => next(current, 1),
      ArrowLeft: () => next(current, -1),
      ArrowDown: () => next(current, columns),
      ArrowUp: () => next(current, -columns),
      Home: () => next(-1, 1),
      End: () => next(buttons.length, -1)
    }
    const move = moves[event.key]
    if (!move) return

    event.preventDefault()
    const target = move()
    if (target === undefined) return
    setCurrent(target)
    buttons[target].focus()
  })

  // A click also moves Tab's stop, so it returns to the last number used
  grid.addEventListener('focusin', (event) => {
    const index = buttons.indexOf(/** @type {HTMLButtonElement} */ (event.target))
    if (index !== -1) setCurrent(index)
  })

  return () => {
    if (isEnabled(current)) setCurrent(current)
    else setCurrent(next(-1, 1) ?? current)
  }
}

/**
 * Describes what's left to pick
 * @param {Game} game
 * @param {Picks} picks
 * @returns {string} e.g. 'Pick 3 more numbers and a Grand Number'
 */
const remainingText = (game, picks) => t.picker.remaining(
  game,
  game.pickCount - picks.numbers.size,
  game.bonus.kind === 'separate' && picks.bonus === null
)

/**
 * Builds the grids of number buttons, and keeps them and the summary of picked numbers up to date
 * @param {Game} game
 * @param {{ grid: HTMLElement, bonusSection: HTMLElement, bonusGrid: HTMLElement, summary: HTMLElement }} elements
 *   bonusSection holds bonusGrid, and is only shown for games where the player picks a bonus number
 * @param {Picks} picks
 * @returns {{ setLocked: (locked: boolean) => void }} setLocked stops the numbers being changed, e.g. while the simulator runs
 */
export const createPicker = (game, { grid, bonusSection, bonusGrid, summary }, picks) => {
  let locked = false
  let shown = false // Whether the buttons have been shown yet, so changes from now on are animated

  const buttons = numberButtons(game.maxNumber, 'picker__number', (number) => picks.toggle(number))
  grid.append(...buttons)

  const bonusButtons = game.bonus.kind === 'separate'
    ? numberButtons(game.bonus.maxNumber, 'picker__number picker__number--bonus', (number) => picks.toggleBonus(number))
    : []
  bonusGrid.append(...bonusButtons)
  bonusSection.hidden = bonusButtons.length === 0

  // Screen readers read this when the keyboard reaches a grid
  const hint = el('p', { id: 'picker-hint', class: 'visually-hidden' }, t.picker.keyboardHint)
  grid.before(hint)
  grid.setAttribute('aria-describedby', hint.id)
  bonusGrid.setAttribute('aria-describedby', hint.id)

  const updateFocus = arrowKeyFocus(grid, buttons)
  const updateBonusFocus = arrowKeyFocus(bonusGrid, bonusButtons)

  /** Updates the buttons and the summary to match the picks */
  const update = () => {
    buttons.forEach((button, i) => {
      const picked = picks.has(i + 1)
      setPicked(button, picked, shown)
      button.disabled = locked || (picks.hasAllNumbers && !picked)
    })

    bonusButtons.forEach((button, i) => {
      setPicked(button, picks.bonus === i + 1, shown)
      button.disabled = locked
    })

    updateFocus()
    updateBonusFocus()
    shown = true

    replaceContents(summary,
      picks.numbers.size || picks.bonus !== null
        ? el('div', { class: 'balls' },
          picks.sorted.map(number => ball(number, { small: true })),
          picks.bonus !== null && ball(picks.bonus, { small: true, bonus: game.bonusName })
        )
        : null,
      el('span', { class: 'pick-summary__text' }, remainingText(game, picks))
    )
  }

  picks.subscribe(update)
  update()

  return {
    setLocked: (value) => {
      locked = value
      update()
    }
  }
}
