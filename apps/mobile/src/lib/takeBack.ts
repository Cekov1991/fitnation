type Row = Record<string, any>

const isPlain = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value)

/** What tells a row from its neighbours: an exercise can be in a workout twice, its place there only once. */
const idOf = (row: Row): unknown => row.session_exercise?.id ?? row.pivot?.id ?? row.id

const isRows = (value: unknown): value is Row[] => Array.isArray(value) && value.every((row) => isPlain(row) && idOf(row) !== undefined)

/**
 * Undoes one change and nothing else. `before` and `after` are the data around
 * that change, `now` is what it has become since: a set logged meanwhile, or
 * another exercise that was added, stays.
 */
export function takeBack<T>(now: T, before: T, after: T): T {
  if (now === after || now === before) return before
  if (before === after) return now
  if (isRows(now) && isRows(before) && isRows(after)) {
    const find = (rows: Row[], id: unknown) => rows.find((row) => idOf(row) === id)
    const rows = (now as Row[]).flatMap((row) => {
      const became = find(after, idOf(row))
      if (!became) return [row]
      const was = find(before, idOf(row))
      return was ? [takeBack(row, was, became)] : []
    })
    ;(before as Row[]).forEach((row, place) => {
      if (!find(after, idOf(row)) && !find(rows, idOf(row))) rows.splice(place, 0, row)
    })
    return rows as T
  }
  if (isPlain(now) && isPlain(before) && isPlain(after)) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)])
    const back: Row = { ...now }
    keys.forEach((key) => {
      back[key] = takeBack((now as Row)[key], (before as Row)[key], (after as Row)[key])
      if (back[key] === undefined) delete back[key]
    })
    return back as T
  }
  return now
}
