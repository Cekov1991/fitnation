/** The code from the mail that gives a new password. */
export const CODE_LENGTH = 6

/**
 * The digits of a code in whatever was typed or pasted: "481 902", the mail's
 * whole title, or a code pasted after a digit that stood there already.
 */
export function codeFrom(text: string): string {
  const alone = text.match(/(?:^|\D)(\d{6})(?!\d)/)?.[1]
  return alone ?? text.replace(/\D/g, '').slice(-CODE_LENGTH)
}
