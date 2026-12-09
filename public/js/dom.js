/** @typedef {Node | string | number | null | undefined | false} Child Falsy children other than 0 are skipped */

/**
 * Creates an element. Text is always added as text, never parsed as HTML, so data from the API can't inject markup.
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag e.g. 'div'
 * @param {Record<string, string | number | boolean | EventListener | null | undefined>} [attributes] Attributes,
 *   or event listeners for keys starting with 'on' (e.g. onclick). `true` adds an empty attribute; false and null skip it.
 * @param {...(Child | Child[])} children
 * @returns {HTMLElementTagNameMap[K]}
 */
export const el = (tag, attributes = {}, ...children) => {
  const element = document.createElement(tag)

  for (const [name, value] of Object.entries(attributes)) {
    if (value === false || value === null || value === undefined) continue

    if (typeof value === 'function') element.addEventListener(name.slice(2), value)
    else element.setAttribute(name, value === true ? '' : String(value))
  }

  for (const child of children.flat()) {
    if (child === 0 || child) element.append(typeof child === 'number' ? String(child) : child)
  }

  return element
}

/**
 * Creates a lottery ball
 * @param {number | string} number
 * @param {{ bonus?: string, small?: boolean }} [options] bonus: for a bonus number, what the game calls it, e.g. 'Grand Number'
 * @returns {HTMLSpanElement}
 */
export const ball = (number, { bonus, small = false } = {}) => el('span', {
  class: ['ball', bonus && 'ball--bonus', small && 'ball--small'].filter(Boolean).join(' '),
  'aria-label': bonus ? `${bonus} ${Number(number)}` : String(Number(number))
}, String(Number(number)))

/**
 * Whether the player has asked their device to reduce motion, in which case animations are skipped
 * @returns {boolean}
 */
export const prefersReducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/**
 * Replaces an element's contents
 * @param {Element} element
 * @param {...(Child | Child[])} children
 */
export const replaceContents = (element, ...children) => {
  element.replaceChildren(...children.flat().filter(child => child === 0 || child).map(child => typeof child === 'number' ? String(child) : /** @type {Node | string} */ (child)))
}

/**
 * Finds an element that the page is known to contain
 * @template {Element} [T=HTMLElement]
 * @param {string} selector
 * @returns {T}
 */
export const find = (selector) => {
  const element = document.querySelector(selector)
  if (!element) throw new Error(`Missing element: ${selector}`)
  return /** @type {T} */ (/** @type {unknown} */ (element))
}
