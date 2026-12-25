/**
 * The number the Weight box stands for: what was typed, else the suggestion it
 * shows as a placeholder, else none yet. The card and the page that logs it both
 * ask here, so what is on screen is what is saved, a typed 0 included.
 */
export function draftWeight(text: string, suggestion: number | null): number | null {
  const typed = parseFloat(text)
  return isNaN(typed) ? suggestion : typed
}
