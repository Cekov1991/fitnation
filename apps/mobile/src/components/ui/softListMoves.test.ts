import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { leavingOf, movesOf, restsOf, withLeaving, type Spot } from './softListMoves'

/** "done open waiting + add next" as the workout screen builds it. */
const list = (faces: string, next: string | null = 'outline'): Spot[] => [
  ...faces.split(' ').filter(Boolean).map((face, i) => ({ place: `set-${i + 1}`, face })),
  ...(next ? [{ place: 'add', face: 'add' }, { place: 'next', face: next }] : []),
]
const moves = (before: Spot[], after: Spot[]) => movesOf(before, after, 'open')
const places = (spots: Spot[]) => spots.map((spot) => spot.place)

describe('how a list of sets moves', () => {
  it('stands still when nothing changed', () => {
    expect(moves(list('done open waiting'), list('done open waiting'))).toEqual(['still', 'still', 'still', 'still', 'still'])
  })

  it('a logged set: the card steps down and the row it leaves is simply there', () => {
    expect(moves(list('open waiting waiting'), list('done open waiting'))).toEqual(['still', 'step', 'still', 'still', 'still'])
    expect(moves(list('done open waiting'), list('done done open'))).toEqual(['still', 'still', 'step', 'still', 'still'])
  })

  it('the last set: the card turns into the row and the button fills', () => {
    expect(moves(list('done done open'), list('done done done', 'filled'))).toEqual(['still', 'still', 'turn', 'still', 'turn'])
  })

  it('a set that could not be saved: both turn back where they stand', () => {
    expect(moves(list('done open waiting'), list('open waiting waiting'))).toEqual(['turn', 'turn', 'still', 'still', 'still'])
  })

  it('the open card never travels over a set that was already done', () => {
    expect(moves(list('open done waiting'), list('done done open'))).toEqual(['turn', 'still', 'turn', 'still', 'still'])
  })

  it('an added set unfolds, as a row or as the open card', () => {
    expect(moves(list('done open'), list('done open waiting'))).toEqual(['still', 'still', 'unfold', 'still', 'still'])
    expect(moves(list('done done', 'filled'), list('done done open'))).toEqual(['still', 'still', 'unfold', 'still', 'turn'])
  })

  it('editing a set: its row turns into the card and the open one closes', () => {
    expect(moves(list('done open waiting'), list('edit waiting waiting', null))).toEqual(['turn', 'turn', 'still'])
  })
})

describe('what leaves the list', () => {
  it('folds away where it stood', () => {
    const before = list('done done open')
    const after = list('done open')
    const leaving = leavingOf(before, after)
    expect(leaving).toEqual([{ place: 'set-3', face: 'open', under: 'set-2' }])
    expect(places(withLeaving(after, leaving))).toEqual(['set-1', 'set-2', 'set-3', 'add', 'next'])
  })

  it('keeps the order when several go at once, also at the top', () => {
    const before = list('done open')
    const after = list('edit waiting', null)
    expect(places(withLeaving(after, leavingOf(before, after)))).toEqual(['set-1', 'set-2', 'add', 'next'])
    const rest = before.slice(1)
    expect(places(withLeaving(rest, leavingOf(before, rest)))).toEqual(places(before))
  })
})

describe('where things come to rest', () => {
  const height: Record<string, number> = { done: 74, open: 268, waiting: 74, add: 63, outline: 63 }

  it('adds up the measured heights', () => {
    const rests = restsOf(list('done open'), (spot) => height[spot.face])
    expect(rests?.['set-2']).toEqual({ top: 74, bottom: 342 })
    expect(rests?.next).toEqual({ top: 405, bottom: 468 })
  })

  it('has no answer until the last one is measured', () => {
    expect(restsOf(list('done open'), (spot) => (spot.face === 'open' ? undefined : height[spot.face]))).toBeNull()
  })
})

describe('an item that is unfolding', () => {
  it("is cut off without being squeezed: a phone says that what is in a closed 'hidden' box is 0 high", () => {
    const list = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'SoftList.tsx'), 'utf8')
    expect(list).toMatch(/cut: \{ overflow: 'scroll' \}/)
  })
})
