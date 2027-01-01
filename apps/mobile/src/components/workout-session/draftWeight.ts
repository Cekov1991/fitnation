/**
 * The number the Weight box stands for: what was typed, else the suggestion
 * that stands in it, else none yet. The card and the page that logs it both
 * ask here, so what is on screen is what is saved, a typed 0 included.
 */
export function draftWeight(text: string, suggestion: number | null): number | null {
  const typed = parseFloat(text)
  return isNaN(typed) ? suggestion : typed
}

/**
 * What stands in a box. The suggestion is a number like any other, to change or
 * delete. Only while someone types may the box be empty: a deleted number would
 * otherwise be back at once. Left empty, it gets the suggestion back.
 */
export function boxText(draft: string, suggestion: string | undefined, isTyping: boolean): string {
  return draft === '' && !isTyping ? (suggestion ?? '') : draft
}
