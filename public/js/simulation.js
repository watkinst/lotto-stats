// The draw simulation itself, with no browser dependencies, so it can run in a Web Worker and in tests
/** @import { Game } from './games.js' */
/** @import { PlayerNumbers } from './lotto.js' */
import { tierTable } from './lotto.js'

const DRAWS_PER_BATCH = 100_000

/** How often a running simulation reports its results */
export const PROGRESS_INTERVAL_MS = 50

/**
 * @typedef {object} SimulationResults
 * @property {number} draws Draws simulated so far
 * @property {number[]} wins Wins at each prize level, in the order of the game's tiers
 * @property {boolean} jackpot Whether the jackpot has been won
 */

/**
 * Creates empty results
 * @param {Game} game
 * @returns {SimulationResults}
 */
export const createResults = (game) => ({ draws: 0, wins: new Array(game.tiers.length).fill(0), jackpot: false })

/**
 * Estimates the results part of the way from one set of results to a later one. Draws happen at a steady
 * rate, so this lets the page show smoothly changing counts between progress reports.
 * @param {SimulationResults} from
 * @param {SimulationResults} to Later results from the same simulation
 * @param {number} fraction How far from `from` to `to`, from 0 to 1
 * @returns {SimulationResults} Whole-number counts between the two, which never go past `to`
 */
export const interpolateResults = (from, to, fraction) => {
  /** @type {(a: number, b: number) => number} */
  const between = (a, b) => Math.floor(a + (b - a) * fraction)

  return {
    draws: between(from.draws, to.draws),
    wins: to.wins.map((wins, i) => between(from.wins[i], wins)),
    jackpot: fraction >= 1 && to.jackpot
  }
}

/** Draws random numbers for a game quickly, reusing the same arrays for every draw */
export class DrawMachine {
  #random
  #pickCount
  /** @type {number} The bonus number's range when it's drawn separately, otherwise 0 */
  #separateBonusMax
  /** @type {Uint8Array} Every number, in whatever order the last draw left them */
  #balls
  /** @type {Uint8Array} The latest draw */
  #drawn

  /**
   * @param {Game} game
   * @param {() => number} [random] Returns a number from 0 (inclusive) to 1 (exclusive)
   */
  constructor ({ pickCount, maxNumber, bonus }, random = Math.random) {
    this.#random = random
    this.#pickCount = pickCount
    this.#separateBonusMax = bonus.kind === 'separate' ? bonus.maxNumber : 0
    this.#balls = Uint8Array.from({ length: maxNumber }, (_, i) => i + 1)
    this.#drawn = new Uint8Array(pickCount + 1)
  }

  /**
   * Draws the main numbers and a bonus number. The returned array is reused by the next draw.
   * @returns {Uint8Array} The main numbers, followed by the bonus number
   */
  draw () {
    const balls = this.#balls
    const drawn = this.#drawn
    const separateBonusMax = this.#separateBonusMax

    // A bonus drawn from the remaining numbers is just one more ball from the same set
    const fromBalls = separateBonusMax ? this.#pickCount : this.#pickCount + 1

    // Partial Fisher-Yates shuffle: the first positions become a uniformly random draw, whatever order the
    // balls were left in by the previous draw
    for (let i = 0; i < fromBalls; i++) {
      const j = i + Math.floor(this.#random() * (balls.length - i))
      const ball = balls[j]
      balls[j] = balls[i]
      balls[i] = ball
      drawn[i] = ball
    }

    if (separateBonusMax) drawn[this.#pickCount] = 1 + Math.floor(this.#random() * separateBonusMax)

    return drawn
  }
}

/**
 * Simulates draws and records the player's wins, stopping early if the jackpot is won
 * @param {Game} game
 * @param {PlayerNumbers} player
 * @param {number} count How many draws to simulate
 * @param {SimulationResults} results Updated in place
 * @param {DrawMachine} machine
 * @returns {SimulationResults} The same results object
 */
export const simulateDraws = (game, player, count, results, machine) => {
  const { pickCount } = game
  const tiers = tierTable(game)
  const separateBonus = game.bonus.kind === 'separate'

  // A lookup table is much faster than Set.has() for the millions of checks a simulation makes
  const isPicked = new Uint8Array(game.maxNumber + 1)
  for (const number of player.numbers) isPicked[number] = 1

  for (let n = 0; n < count && !results.jackpot; n++) {
    const drawn = machine.draw()

    let matches = 0
    for (let i = 0; i < pickCount; i++) matches += isPicked[drawn[i]]

    const bonusBall = drawn[pickCount]
    const bonus = separateBonus ? (bonusBall === player.bonus ? 1 : 0) : isPicked[bonusBall]

    const tier = tiers[matches * 2 + bonus]
    if (tier !== -1) results.wins[tier]++
    if (tier === 0) results.jackpot = true

    results.draws++
  }

  return results
}

/**
 * Simulates draws until the jackpot is won, reporting progress at regular intervals. It never pauses,
 * so in a Web Worker the way to stop it is to terminate the worker.
 * @param {Game} game
 * @param {PlayerNumbers} player
 * @param {SimulationResults} results Where to start from; updated in place
 * @param {object} options
 * @param {(results: SimulationResults) => void} options.onProgress Called with the results so far, about every intervalMs, and once more at the jackpot
 * @param {number} options.intervalMs
 * @param {DrawMachine} [options.machine]
 * @param {() => number} [options.now] The current time in milliseconds
 * @returns {SimulationResults} The same results object, once the jackpot is won
 */
export const runUntilJackpot = (game, player, results, { onProgress, intervalMs, machine = new DrawMachine(game), now = () => performance.now() }) => {
  let nextProgress = now() + intervalMs

  while (!results.jackpot) {
    simulateDraws(game, player, DRAWS_PER_BATCH, results, machine)

    if (now() >= nextProgress) {
      onProgress(results)
      nextProgress = now() + intervalMs
    }
  }

  onProgress(results)
  return results
}
