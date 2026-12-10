// Sharing a message with a link, for the Share buttons. On phones and tablets it opens the device's share sheet.
// Elsewhere it copies the message and link instead, since a desktop share sheet is an odd pop-up there, and some of
// its targets keep only the link and drop the message.

/** How long a Share button says it copied, before it goes back to its usual label */
export const COPIED_MESSAGE_MS = 4000

/**
 * Shares a message and a link with the share sheet on a touch screen, or copies them
 * @param {{ text: string, url: string }} message
 * @returns {Promise<'shared' | 'cancelled' | 'copied' | 'failed'>} failed: neither worked, so the page should show
 *   the message for the visitor to copy themselves
 */
export const shareOrCopy = async ({ text, url }) => {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ text, url })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled' // They closed the share sheet
      // Otherwise copy it instead
    }
  }

  try {
    await navigator.clipboard.writeText(`${text} ${url}`)
    return 'copied'
  } catch {
    return 'failed'
  }
}
