import { describe, expect, it } from 'vitest'
import type { MuscleGroupResource } from '@fit-nation/shared'
import { closestFirst, swapCandidates, type SwapCandidate } from './swapCandidates'

const CHEST = 1, TRICEPS = 2, SHOULDERS = 3, QUADS = 4
const PRESS = 10, FLY = 11, PUSHUP = 12, SQUAT = 13
const FLAT = 20, INCLINE = 21, VERTICAL = 22
const PUSH = 30, LEGS = 31
const BARBELL = 40, DUMBBELL = 41, CABLE = 42, BODYWEIGHT = 43

const tag = (id: number | null) => (id == null ? null : ({ id, code: '', name: '', display_order: 0 }))
const muscle = (id: number, is_primary: boolean) => ({ id, is_primary }) as MuscleGroupResource

let nextId = 0
function exercise(name: string, primary: number[], helpers: number[], movement: number, angle: number | null, region: number, equipment: number) {
  return {
    id: ++nextId,
    name,
    muscle_groups: [...primary.map((m) => muscle(m, true)), ...helpers.map((m) => muscle(m, false))],
    movement_pattern: tag(movement),
    angle: tag(angle),
    target_region: tag(region),
    equipment_type: { ...tag(equipment)!, supports_added_weight: true },
  } satisfies SwapCandidate & { name: string }
}

const benchPress = exercise('Barbell Bench Press', [CHEST], [TRICEPS, SHOULDERS], PRESS, FLAT, PUSH, BARBELL)
const closeGrip = exercise('Close-Grip Bench Press', [CHEST], [TRICEPS], PRESS, FLAT, PUSH, BARBELL)
const dumbbellPress = exercise('Dumbbell Bench Press', [CHEST], [TRICEPS, SHOULDERS], PRESS, FLAT, PUSH, DUMBBELL)
const inclinePress = exercise('Incline Dumbbell Press', [CHEST], [TRICEPS, SHOULDERS], PRESS, INCLINE, PUSH, DUMBBELL)
const cableFly = exercise('Cable Fly', [CHEST], [], FLY, null, PUSH, CABLE)
const pushUp = exercise('Push-Up', [CHEST], [TRICEPS, SHOULDERS], PUSHUP, null, PUSH, BODYWEIGHT)
const shoulderPress = exercise('Shoulder Press', [SHOULDERS], [TRICEPS], PRESS, VERTICAL, PUSH, DUMBBELL)
const legPress = exercise('Leg Press', [QUADS], [], SQUAT, null, LEGS, CABLE)
const catalog = [legPress, shoulderPress, cableFly, pushUp, inclinePress, closeGrip, dumbbellPress, benchPress]

const names = (list: { name: string }[]) => list.map((e) => e.name)

describe('closestFirst', () => {
  it('puts the same lift on other equipment first, then the same muscle, then the rest', () => {
    expect(names(closestFirst(catalog.filter((e) => e !== benchPress), benchPress))).toEqual([
      'Dumbbell Bench Press', // the same press; the bar may be the thing that is taken
      'Close-Grip Bench Press',
      'Incline Dumbbell Press',
      'Push-Up', // shares the triceps and the shoulders, which a fly does not
      'Cable Fly',
      'Shoulder Press',
      'Leg Press',
    ])
  })

  it('leaves the order alone when the outgoing exercise is not in the catalog', () => {
    expect(names(closestFirst(catalog, null))).toEqual(names(catalog))
  })

  it('copes with exercises that carry no labels', () => {
    const bare = { id: 99, name: 'Bare', muscle_groups: null, movement_pattern: null, angle: null, target_region: null, equipment_type: null }
    expect(names(closestFirst([bare, dumbbellPress], benchPress))).toEqual(['Dumbbell Bench Press', 'Bare'])
    expect(names(closestFirst([dumbbellPress, legPress], bare))).toEqual(['Dumbbell Bench Press', 'Leg Press'])
  })
})

describe('swapCandidates', () => {
  const inWorkout = [benchPress.id, inclinePress.id, legPress.id]

  it('never offers what the workout already has', () => {
    const offered = names(swapCandidates({ exercises: catalog, outgoing: benchPress, inWorkout, searching: false }))
    expect(offered).toEqual(['Dumbbell Bench Press', 'Close-Grip Bench Press', 'Push-Up', 'Cable Fly', 'Shoulder Press'])
  })

  it('keeps the order of a search, which already has the best match on top', () => {
    const found = [shoulderPress, inclinePress, dumbbellPress]
    expect(names(swapCandidates({ exercises: found, outgoing: benchPress, inWorkout, searching: true }))).toEqual([
      'Shoulder Press',
      'Dumbbell Bench Press',
    ])
  })
})
