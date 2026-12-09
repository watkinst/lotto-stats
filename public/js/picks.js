/** @import { Game } from './games.js' */
/** @import { PlayerNumbers } from './lotto.js' */
import { isComplete } from './lotto.js'

/**
 * Where a game's numbers are saved
 * @param {Game} game
 * @returns {string} e.g. 'lotto-stats:picks:lotto-max'
 */
export const storageKey = (game) => `lotto-stats:picks:${game.id}`

/**
 * Checks a number is a whole number in a range
 * @param {unknown} value
 * @param {number} max
 * @returns {value is number}
 */
const isNumberUpTo = (value, max) => Number.isInteger(value) && Number(value) >= 1 && Number(value) <= max

/**
 * One game's numbers for the player, saved in the browser so they're still there on the next visit. Each game's
 * numbers are saved separately.
 */
export class Picks {
  #game
  /** @type {Set<number>} */
  #numbers = new Set()
  /** @type {number | null} */
  #bonus = null
  /** @type {Set<() => void>} */
  #listeners = new Set()
  #storage

  /**
   * @param {Game} game
   * @param {Storage | undefined} [storage] Where to save the numbers, if anywhere
   */
  constructor (game, storage) {
    this.#game = game
    this.#storage = storage

    try {
      const saved = JSON.parse(storage?.getItem(storageKey(game)) ?? 'null')
      if (Array.isArray(saved?.numbers)) this.#replace(saved.numbers, saved.bonus)
    } catch {
      // Ignore unreadable saved numbers and start with none
    }
  }

  /** @returns {ReadonlySet<number>} The main numbers */
  get numbers () {
    return this.#numbers
  }

  /** @returns {number | null} The separately picked bonus number, if the game has one and it's been picked */
  get bonus () {
    return this.#bonus
  }

  /** @returns {PlayerNumbers} A copy of the numbers, which later changes don't affect */
  get player () {
    return { numbers: new Set(this.#numbers), bonus: this.#bonus }
  }

  /** @returns {number[]} The main numbers, sorted */
  get sorted () {
    return [...this.#numbers].sort((a, b) => a - b)
  }

  /** @returns {boolean} Whether every main number has been picked */
  get hasAllNumbers () {
    return this.#numbers.size === this.#game.pickCount
  }

  /** @returns {boolean} Whether every number has been picked, including a separately picked bonus number */
  get isComplete () {
    return isComplete(this.#game, this) // Picks has the numbers and bonus that a PlayerNumbers has
  }

  /**
   * @param {number} number
   * @returns {boolean}
   */
  has (number) {
    return this.#numbers.has(number)
  }

  /**
   * Adds a main number, or removes it if it's already picked. Does nothing if all the main numbers are picked.
   * @param {number} number
   */
  toggle (number) {
    if (this.#numbers.has(number)) this.#numbers.delete(number)
    else if (!this.hasAllNumbers) this.#numbers.add(number)
    else return

    this.#changed()
  }

  /**
   * Picks a bonus number, or unpicks it if it's already picked. Does nothing if the game has no bonus to pick.
   * @param {number} number
   */
  toggleBonus (number) {
    if (this.#game.bonus.kind !== 'separate') return

    this.#bonus = this.#bonus === number ? null : number
    this.#changed()
  }

  /**
   * Replaces all of the numbers
   * @param {readonly number[]} numbers
   * @param {number | null} [bonus]
   */
  replace (numbers, bonus = null) {
    this.#replace(numbers, bonus)
    this.#changed()
  }

  /** Removes all of the numbers */
  clear () {
    this.replace([])
  }

  /**
   * Calls a function whenever the numbers change
   * @param {() => void} listener
   */
  subscribe (listener) {
    this.#listeners.add(listener)
  }

  /**
   * Replaces the numbers, keeping only valid ones, without notifying listeners
   * @param {readonly unknown[]} numbers
   * @param {unknown} bonus
   */
  #replace (numbers, bonus) {
    const { pickCount, maxNumber, bonus: bonusRule } = this.#game

    this.#numbers = new Set(numbers.filter(n => isNumberUpTo(n, maxNumber)).slice(0, pickCount))
    this.#bonus = bonusRule.kind === 'separate' && isNumberUpTo(bonus, bonusRule.maxNumber) ? bonus : null
  }

  /** Saves the numbers and notifies listeners */
  #changed () {
    try {
      this.#storage?.setItem(storageKey(this.#game), JSON.stringify({ numbers: this.sorted, bonus: this.#bonus }))
    } catch {
      // Storage can be unavailable, e.g. in some private browsing modes; the numbers just won't be saved
    }

    for (const listener of this.#listeners) listener()
  }
}
