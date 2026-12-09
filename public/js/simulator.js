/** @import { Game } from './games.js' */
/** @import { PlayerNumbers } from './lotto.js' */
/** @import { SimulationResults } from './simulation.js' */
/** @import { StartMessage } from './simulator-worker.js' */
import { PROGRESS_INTERVAL_MS, createResults, interpolateResults } from './simulation.js'

// The page shows the results as they were this long ago, so there are always two progress reports to
// interpolate between. A little more than the reporting interval absorbs uneven message timing.
const DISPLAY_DELAY_MS = PROGRESS_INTERVAL_MS * 1.5

/** @typedef {{ time: number, results: SimulationResults }} Snapshot Results, and when the page received them */

/**
 * Runs the draw simulator in a Web Worker and reports its progress. Stopping terminates the worker,
 * keeping the latest results it sent, and resuming starts a new worker from those results.
 *
 * The worker reports its results 20 times a second. To keep the counts moving smoothly, the page is updated
 * on every animation frame with values interpolated between the last two reports.
 */
export class Simulator {
  #game
  #onUpdate
  #onError
  /** @type {Worker | null} */
  #worker = null
  /** @type {Snapshot[]} Recent progress reports, oldest first */
  #snapshots = []
  #frame = 0
  /** @type {SimulationResults} The latest results the worker reported */
  results

  /**
   * @param {Game} game
   * @param {object} callbacks
   * @param {(results: SimulationResults, running: boolean) => void} callbacks.onUpdate Called on every animation
   *   frame while running, and on start, stop and reset
   * @param {() => void} callbacks.onError Called if the simulator can't run, e.g. in a browser without module workers
   */
  constructor (game, { onUpdate, onError }) {
    this.#game = game
    this.results = createResults(game)
    this.#onUpdate = onUpdate
    this.#onError = onError
  }

  get running () {
    return this.#worker !== null
  }

  /**
   * Starts or resumes simulating draws
   * @param {PlayerNumbers} player
   */
  start (player) {
    if (this.running || this.results.jackpot) return

    let worker

    try {
      worker = new Worker(new URL('./simulator-worker.js', import.meta.url), { type: 'module' })
    } catch {
      this.#onError()
      return
    }

    /** @param {MessageEvent<SimulationResults>} event */
    worker.onmessage = ({ data }) => {
      // Ignore any message sent just before this worker was stopped
      if (worker !== this.#worker) return

      this.results = data
      this.#snapshots = [...this.#snapshots.slice(-3), { time: performance.now(), results: data }]

      if (data.jackpot) this.#finish()
    }

    worker.onerror = () => {
      if (worker !== this.#worker) return

      this.#finish()
      this.#onError()
    }

    this.#worker = worker
    this.#snapshots = [{ time: performance.now(), results: this.results }]
    /** @type {StartMessage} */
    const message = { gameId: this.#game.id, numbers: [...player.numbers], bonus: player.bonus, results: this.results }
    worker.postMessage(message)

    this.#onUpdate(this.results, true)
    this.#frame = requestAnimationFrame(this.#render)
  }

  /** Stops the simulation, keeping the results the worker last reported */
  stop () {
    this.#finish()
  }

  /** Stops the simulation and clears its results */
  reset () {
    this.#terminate()
    this.results = createResults(this.#game)
    this.#onUpdate(this.results, false)
  }

  /**
   * Shows the results as they were DISPLAY_DELAY_MS ago, interpolated between the reports either side of
   * that moment, then schedules the next frame
   * @param {number} now The frame's time, from requestAnimationFrame
   */
  #render = (now) => {
    const shownTime = now - DISPLAY_DELAY_MS
    const snapshots = this.#snapshots
    const nextIndex = snapshots.findIndex(snapshot => snapshot.time > shownTime)

    let shown
    if (nextIndex === -1) {
      shown = snapshots[snapshots.length - 1].results // No report since then yet, so hold the latest
    } else if (nextIndex === 0) {
      shown = snapshots[0].results
    } else {
      const from = snapshots[nextIndex - 1]
      const to = snapshots[nextIndex]
      shown = interpolateResults(from.results, to.results, (shownTime - from.time) / (to.time - from.time))
    }

    this.#onUpdate(shown, true)
    this.#frame = requestAnimationFrame(this.#render)
  }

  /** Stops the simulation and shows the final results the worker reported */
  #finish () {
    this.#terminate()
    this.#onUpdate(this.results, false)
  }

  /** Stops the worker immediately, mid-calculation if need be, and the display loop */
  #terminate () {
    this.#worker?.terminate()
    this.#worker = null
    cancelAnimationFrame(this.#frame)
    this.#frame = 0
    this.#snapshots = []
  }
}
