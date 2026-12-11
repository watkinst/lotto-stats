/** @import { Game } from '../games.js' */
/** @import { Picks } from '../picks.js' */
/** @import { SimulationResults } from '../simulation.js' */
import { ball, el, find, prefersReducedMotion, replaceContents } from '../dom.js'
import { formatCount, formatDecimal, formatOdds } from '../format.js'
import { tierProbability } from '../lotto.js'
import { shareUrl } from '../share.js'
import { COPIED_MESSAGE_MS, shareOrCopy } from '../sharing.js'
import { Simulator } from '../simulator.js'
import { t } from '../text.js'

const POP_IN_DURATION_MS = 260
const POP_IN_STAGGER_MS = 50 // Between one ball and the next, so they arrive one at a time like a draw

/**
 * Animates balls popping into place one after another. If the player prefers reduced motion, just shows them.
 * @param {readonly HTMLElement[]} balls
 */
const popIn = (balls) => {
  for (const ball of balls) ball.style.opacity = '' // In case it was hidden while waiting to pop in
  if (prefersReducedMotion()) return

  balls.forEach((ball, i) => ball.animate([
    { transform: 'scale(0.4)', opacity: 0 },
    { transform: 'scale(1.08)', opacity: 1, offset: 0.7 },
    { transform: 'scale(1)', opacity: 1 }
  ], {
    duration: POP_IN_DURATION_MS,
    delay: i * POP_IN_STAGGER_MS,
    easing: 'ease-out',
    fill: 'backwards' // Keeps each ball hidden until its turn
  }))
}

/**
 * Wires up the draw simulator
 * @param {Game} game
 * @param {Picks} picks
 * @param {(running: boolean) => void} onRunningChange Called when the simulator starts or stops
 */
export const createSimulatorView = (game, picks, onRunningChange) => {
  const toggleButton = find('#sim-toggle')
  const resetButton = /** @type {HTMLButtonElement} */ (find('#sim-reset'))
  const shareButton = /** @type {HTMLButtonElement} */ (find('#sim-share'))
  const drawsValue = find('#sim-draws')
  const yearsValue = find('#sim-years')
  const message = find('#sim-message')
  const picksDisplay = find('#sim-picks')
  let wasRunning = false
  let wasJackpot = false

  // The rows are built once; each frame only updates the counts in them. On narrow screens each row becomes a card:
  // the prize and its odds on top, the count labelled below.
  const counts = game.tiers.map(() => el('td', { class: 'numeric table__meta', 'data-label': t.simulator.timesWon }, '0'))
  replaceContents(find('#sim-results'), game.tiers.map((tier, i) => el('tr', {},
    el('th', { scope: 'row', class: 'table__key' }, tier.label),
    counts[i],
    el('td', { class: 'numeric table__lead' }, formatOdds(tierProbability(game, tier)))
  )))

  /**
   * Shows the latest results
   * @param {SimulationResults} results
   * @param {boolean} running
   */
  const update = (results, running) => {
    drawsValue.textContent = formatCount(results.draws)
    yearsValue.textContent = formatDecimal(results.draws / game.drawsPerYear)
    results.wins.forEach((wins, i) => { counts[i].textContent = formatCount(wins) })

    // Read before the button is disabled below, which takes the focus away from it
    const focusOnButton = document.activeElement === toggleButton || document.activeElement === document.body

    toggleButton.textContent = running ? t.simulator.stop : results.draws && !results.jackpot ? t.simulator.resume : t.simulator.start
    toggleButton.toggleAttribute('disabled', !picks.isComplete || results.jackpot)
    resetButton.disabled = running || !results.draws
    shareButton.hidden = running || !results.draws

    // Until the numbers are picked, the line above the buttons says what to do, so there's no message
    message.classList.toggle('simulator__message--jackpot', results.jackpot)
    if (results.jackpot) {
      message.textContent = t.simulator.jackpot(game, results.draws)
    } else if (!running && results.draws) {
      message.textContent = t.simulator.paused
    } else {
      message.textContent = ''
    }

    // The Stop button is disabled at the jackpot, and a screen reader would then move to the nearest heading and
    // read that over the message. Unless the player has moved on to something else, the focus goes to the message,
    // so the jackpot is what they hear.
    if (results.jackpot && !wasJackpot && focusOnButton) message.focus({ preventScroll: true })
    wasJackpot = results.jackpot

    if (running !== wasRunning) {
      wasRunning = running
      onRunningChange(running)
    }
  }

  const simulator = new Simulator(game, {
    onUpdate: update,
    onError: () => {
      message.textContent = t.simulator.unsupported
    }
  })

  toggleButton.addEventListener('click', () => {
    if (simulator.running) simulator.stop()
    else simulator.start(picks.player)
  })

  resetButton.addEventListener('click', () => simulator.reset())

  // Shares the result with the share sheet on phones and tablets, and copies it elsewhere (see sharing.js)
  shareButton.addEventListener('click', async () => {
    const text = t.simulator.shareText(game, simulator.results)
    const url = shareUrl(game, picks.player, `${location.origin}${location.pathname}`)
    const result = await shareOrCopy({ text, url })

    if (result === 'failed') {
      message.textContent = t.sharing.copyThis(`${text} ${url}`)
      return
    }
    if (result !== 'copied') return

    // Confirms the copy, then puts back the message it replaced, unless something else has changed it since
    const previousMessage = message.textContent
    shareButton.textContent = t.sharing.copied
    message.textContent = t.simulator.copiedMessage
    setTimeout(() => {
      shareButton.textContent = t.sharing.share
      if (message.textContent === t.simulator.copiedMessage) message.textContent = previousMessage
    }, COPIED_MESSAGE_MS)
  })

  /** @type {Set<string> | null} The balls shown, as keys like 'n12' and 'b3', or null before they're first shown */
  let shownKeys = null

  // The numbers are usually picked well above the simulator, so new balls wait, hidden, until the row is
  // fully on screen, and pop in then. Otherwise the animation would finish before anyone scrolled down to it.
  let inView = false
  /** @type {HTMLElement[]} */
  let waiting = []

  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    if (inView && waiting.length) {
      popIn(waiting)
      waiting = []
    }
  }, { threshold: 1 }).observe(picksDisplay)

  /**
   * Pops in new balls now if the row is on screen, otherwise when it scrolls into view
   * @param {HTMLElement[]} newBalls
   */
  const showNewBalls = (newBalls) => {
    if (inView || prefersReducedMotion()) {
      popIn(newBalls)
      waiting = []
      return
    }

    for (const ball of newBalls) ball.style.opacity = '0'
    waiting = newBalls // Replaces any balls still waiting, which are no longer on the page
  }

  /**
   * Shows the player's numbers, and clears results for numbers that are no longer picked. Balls that weren't
   * already shown pop in (see showNewBalls), except when the page first loads.
   */
  const showPicks = () => {
    /** @type {{ key: string, element: HTMLElement }[]} */
    const balls = picks.isComplete
      ? [
          ...picks.sorted.map(number => ({ key: `n${number}`, element: ball(number, { small: true }) })),
          ...(picks.bonus === null ? [] : [{ key: `b${picks.bonus}`, element: ball(picks.bonus, { small: true, bonus: game.bonusName }) }])
        ]
      : []

    replaceContents(picksDisplay, balls.length
      ? balls.map(({ element }) => element)
      : el('span', { class: 'status' }, t.simulator.pickNumbers(game)))

    const previous = shownKeys
    if (previous) showNewBalls(balls.filter(({ key }) => !previous.has(key)).map(({ element }) => element))
    shownKeys = new Set(balls.map(({ key }) => key))

    simulator.reset()
  }

  picks.subscribe(showPicks)
  showPicks()
}
