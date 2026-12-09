// A stand-in for the browser's document, with just enough of it for the site's views to build their elements in
// Node. The page build uses it to run the same rendering code as the browser and write the result into the pages.
// Elements here never join a page, so event listeners are ignored and isConnected is always false.

/** Elements that have no closing tag */
const VOID_ELEMENTS = new Set(['br', 'hr', 'img', 'input', 'meta', 'link'])

/**
 * Escapes text for use between tags
 * @param {string} text
 * @returns {string}
 */
const escapeText = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

/**
 * Escapes text for use in a double-quoted attribute value
 * @param {string} text
 * @returns {string}
 */
const escapeAttribute = (text) => escapeText(text).replaceAll('"', '&quot;')

/** An element that can be written out as HTML */
export class StaticElement {
  /** @type {Map<string, string>} */
  #attributes = new Map()

  /** @type {(StaticElement | string)[]} */
  #children = []

  /** Never part of a page, so a view's timers stop on their first tick */
  isConnected = false

  /** @param {string} tagName */
  constructor (tagName) {
    this.tagName = tagName.toLowerCase()
    const element = this

    /** Custom properties set with style.setProperty, written out as the style attribute */
    this.style = {
      /**
       * @param {string} name e.g. '--columns'
       * @param {string} value
       */
      setProperty (name, value) {
        const declarations = (element.getAttribute('style') ?? '').split(';').map(part => part.trim()).filter(part => part && !part.startsWith(`${name}:`))
        element.setAttribute('style', [...declarations, `${name}: ${value}`].join('; '))
      }
    }
  }

  /**
   * @param {string} name
   * @param {string} value
   */
  setAttribute (name, value) {
    this.#attributes.set(name, String(value))
  }

  /**
   * @param {string} name
   * @returns {string | null}
   */
  getAttribute (name) {
    return this.#attributes.get(name) ?? null
  }

  /** Ignored: nothing here is ever clicked */
  addEventListener () {}

  /** @param {...(StaticElement | string)} children */
  append (...children) {
    this.#children.push(...children)
  }

  /** @param {...(StaticElement | string)} children */
  replaceChildren (...children) {
    this.#children = [...children]
  }

  /** @param {string} text */
  set textContent (text) {
    this.#children = [String(text)]
  }

  /** @returns {string} */
  get textContent () {
    return this.#children.map(child => typeof child === 'string' ? child : child.textContent).join('')
  }

  /** @returns {string} The element's contents as HTML */
  get innerHTML () {
    return this.#children.map(child => typeof child === 'string' ? escapeText(child) : child.outerHTML).join('')
  }

  /** @returns {string} The element and its contents as HTML */
  get outerHTML () {
    const attributes = [...this.#attributes].map(([name, value]) => value === '' ? ` ${name}` : ` ${name}="${escapeAttribute(value)}"`).join('')
    const open = `<${this.tagName}${attributes}>`
    return VOID_ELEMENTS.has(this.tagName) ? open : `${open}${this.innerHTML}</${this.tagName}>`
  }
}

/**
 * Lets the site's views run in Node by providing the one part of document they use. Call it before rendering.
 */
export const installStaticDocument = () => {
  /** @type {any} */ (globalThis).document = {
    /** @param {string} tagName */
    createElement: (tagName) => new StaticElement(tagName)
  }
}

/**
 * Creates an element for a view to render into, standing in for one of the page's own elements
 * @param {string} [tagName]
 * @returns {HTMLElement} A StaticElement, typed as what the views expect
 */
export const staticContainer = (tagName = 'div') => /** @type {HTMLElement} */ (/** @type {unknown} */ (new StaticElement(tagName)))

/**
 * The HTML a view rendered into a container
 * @param {HTMLElement} container From staticContainer
 * @returns {string}
 */
export const htmlOf = (container) => /** @type {StaticElement} */ (/** @type {unknown} */ (container)).innerHTML

/**
 * The style attribute a view set on a container, e.g. for the frequency chart's column counts
 * @param {HTMLElement} container From staticContainer
 * @returns {string}
 */
export const styleOf = (container) => /** @type {StaticElement} */ (/** @type {unknown} */ (container)).getAttribute('style') ?? ''
