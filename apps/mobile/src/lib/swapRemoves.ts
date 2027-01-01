/** What a swap during a workout costs, in words: the sets logged on the exercise that leaves go with it. */
export function swapRemoves(loggedSets: number): string | null {
  if (loggedSets <= 0) return null
  return `Also removes the ${loggedSets === 1 ? 'set' : `${loggedSets} sets`} you logged`
}
