import { describe, expect, it } from 'vitest';
import type { SessionExerciseDetail, SetLogResource } from '../types/api';
import {
  DEFAULT_MIN_REPS,
  DEFAULT_TARGET_SETS,
  allowsWeightLogging,
  buildSlots,
  countCompletedSlots,
  exerciseProgress,
  exerciseTargets,
  exerciseTotals,
  isExerciseComplete,
  isSessionComplete,
  nextIncompleteIndex,
  sessionTotals,
  slotCount,
  targetLabels,
} from './readModel';

function log(setNumber: number, weight = 60, reps = 10): SetLogResource {
  return {
    id: setNumber * 100,
    workout_session_id: 1,
    workout_session_exercise_id: 1,
    exercise_id: 1,
    set_number: setNumber,
    weight,
    reps,
    rest_seconds: null,
    created_at: '2026-08-27T10:00:00Z',
    updated_at: '2026-08-27T10:00:00Z',
  };
}

function detail(
  logged: SetLogResource[],
  target: number | null = 3,
  extra: Partial<SessionExerciseDetail['session_exercise']> = {},
  previous: SetLogResource[] = []
): SessionExerciseDetail {
  return {
    session_exercise: {
      id: 1, workout_session_id: 1, exercise_id: 1, exercise: null, order: 1,
      progression_mode: 'double_progression', target_sets: target, min_target_reps: 8, max_target_reps: 12,
      progression_status: 'working', target_weight: null, weight_step: null, target_weight_lowered: null,
      total_reps_previous: null, total_reps_target: null,
      rest_seconds: null, created_at: '', updated_at: '', ...extra,
    },
    logged_sets: logged,
    previous_sets: previous,
    best_set: null,
    is_completed: false,
  };
}

// --- ported from apps/mobile progress.test.ts, unchanged in meaning -----------
describe('countCompletedSlots', () => {
  it('counts nothing when no sets are logged', () => expect(countCompletedSlots([], 3)).toBe(0));
  it('counts nothing when the target is zero', () => expect(countCompletedSlots([log(1)], 0)).toBe(0));
  it('treats missing logged_sets as none logged', () => expect(countCompletedSlots(undefined, 3)).toBe(0));
  it('counts a fully logged exercise', () => expect(countCompletedSlots([log(1), log(2), log(3)], 3)).toBe(3));
  it('counts only the slots that have a matching set_number', () => expect(countCompletedSlots([log(1), log(3)], 3)).toBe(2));
  it('ignores logs whose set_number is above the target', () => expect(countCompletedSlots([log(1), log(4)], 3)).toBe(1));
  it('counts a duplicated set_number once', () => expect(countCompletedSlots([log(2), log(2)], 3)).toBe(1));
});

describe('isExerciseComplete', () => {
  it('is complete when every slot is filled', () => expect(isExerciseComplete(detail([log(1), log(2), log(3)]))).toBe(true));
  it('is incomplete when a slot is empty', () => expect(isExerciseComplete(detail([log(1), log(3)]))).toBe(false));
  it('is incomplete when a log sits above the target and a slot below is empty', () =>
    expect(isExerciseComplete(detail([log(1), log(2), log(4)]))).toBe(false));
  it('is incomplete when the target is zero', () => expect(isExerciseComplete(detail([log(1)], 0))).toBe(false));
  it('is incomplete when the target is null', () => expect(isExerciseComplete(detail([log(1)], null))).toBe(false));
});

// --- 0005: the target is a floor ---------------------------------------------------
describe('slots under the floor model', () => {
  it('renders the target when nothing is logged past it', () => {
    expect(slotCount(detail([log(1)]))).toBe(3);
    expect(buildSlots(detail([log(1)])).map(s => s.kind)).toEqual(['completed', 'pending', 'pending']);
  });

  it('renders past the target when a set was logged there — nothing is hidden', () => {
    const slots = buildSlots(detail([log(1), log(2), log(3), log(4)]));
    expect(slots).toHaveLength(4);
    expect(slots[3]).toMatchObject({ kind: 'completed', setNumber: 4, setLogId: 400, aboveTarget: true });
    expect(slots[2]).toMatchObject({ kind: 'completed', aboveTarget: false });
  });

  it('keeps an orphan visible when the target was lowered beneath it', () => {
    // Log 4, then target drops to 3: set 4 stays a normal completed row.
    const slots = buildSlots(detail([log(1), log(2), log(4)], 3));
    expect(slots.map(s => s.kind)).toEqual(['completed', 'completed', 'pending', 'completed']);
  });

  it('falls back to the default target when the row has none', () => {
    expect(exerciseTargets(detail([], null))).toEqual({ sets: DEFAULT_TARGET_SETS, minReps: 8, maxReps: 12 });
    expect(slotCount(detail([], null))).toBe(DEFAULT_TARGET_SETS);
  });
});

describe('pending-row prefill — identical on both platforms', () => {
  it("carries last time's weight for the hint, separately from the prefill", () => {
    const withTarget = buildSlots(detail([], 3, { target_weight: 62.5 }, [log(1, 60, 9)]))[0];
    const withNothing = buildSlots(detail([]))[0];
    expect(withTarget).toMatchObject({ kind: 'pending', previousWeight: 60, previousReps: 9 });
    expect(withNothing).toMatchObject({ kind: 'pending', previousWeight: null, previousReps: null });
  });

  it('prefers the suggested weight, then last time, then none', () => {
    const withTarget = buildSlots(detail([], 3, { target_weight: 62.5 }, [log(1, 60, 9)]))[0];
    const withPrevious = buildSlots(detail([], 3, {}, [log(1, 60, 9)]))[0];
    const withNothing = buildSlots(detail([]))[0];
    expect(withTarget).toMatchObject({ kind: 'pending', prefill: { weight: 62.5 }, previousReps: 9 });
    expect(withPrevious).toMatchObject({ kind: 'pending', prefill: { weight: 60, reps: 9 } });
    expect(withNothing).toMatchObject({ kind: 'pending', prefill: { weight: null, reps: DEFAULT_MIN_REPS }, previousReps: null });
  });

  const opensOn = (target_weight: number) =>
    buildSlots(detail([], 3, { progression_status: 'no_history', target_weight })).map(s => (s.kind === 'pending' ? s.prefill : null));

  it('opens a first-time exercise on the weight worked out for them', () => {
    expect(opensOn(55)).toEqual(Array(3).fill({ weight: 55, reps: DEFAULT_MIN_REPS }));
    // Their own first set is what the next ones open on.
    const afterOne = detail([log(1, 40, 10)], 3, { progression_status: 'no_history', target_weight: 55 });
    expect(buildSlots(afterOne)[1]).toMatchObject({ prefill: { weight: 40, reps: 10 } });
  });

  it('opens it without a weight when there was no body weight to go on', () =>
    expect(opensOn(0)).toEqual(Array(3).fill({ weight: null, reps: DEFAULT_MIN_REPS })));

  it('opens on their own last weight when only a deload week trained the exercise', () => {
    const slot = buildSlots(detail([], 3, { progression_status: 'no_history', target_weight: 55 }, [log(1, 30, 12)]))[0];
    expect(slot).toMatchObject({ kind: 'pending', prefill: { weight: 30, reps: 12 } });
  });

  it('keeps a 0 somebody logged: that is their number, not a missing one', () => {
    expect(buildSlots(detail([], 3, { target_weight: 0 }))[0]).toMatchObject({ prefill: { weight: 0 } });
  });

  it("starts at the bottom of the range when today's weight is not last time's — last reps were at another load", () => {
    const raised = buildSlots(detail([], 3, { target_weight: 62.5 }, [log(1, 60, 12)]))[0];
    const held = buildSlots(detail([], 3, { target_weight: 60 }, [log(1, 60, 11)]))[0];
    expect(raised).toMatchObject({ kind: 'pending', prefill: { weight: 62.5, reps: DEFAULT_MIN_REPS }, previousReps: 12 });
    expect(held).toMatchObject({ kind: 'pending', prefill: { weight: 60, reps: 11 } });
  });

  it("keeps last time's reps on a total-reps exercise, which carries no weight to differ", () => {
    const slot = buildSlots(
      detail([], 3, { progression_mode: 'total_reps', min_target_reps: null, target_weight: null }, [log(1, 0, 18)])
    )[0];
    expect(slot).toMatchObject({ kind: 'pending', prefill: { weight: 0, reps: 18 } });
  });

  it("carries today's logged set to the sets still to log, over the target and last time", () => {
    const slots = buildSlots(detail([log(1, 55, 10)], 3, { target_weight: 62.5 }, [log(2, 60, 9)]));
    expect(slots.map(s => (s.kind === 'pending' ? s.prefill : null))).toEqual([
      null,
      { weight: 55, reps: 10 },
      { weight: 55, reps: 10 },
    ]);
    // The "last time" hint still names last session's set in this slot.
    expect(slots[1]).toMatchObject({ previousWeight: 60, previousReps: 9 });
  });

  it('carries reps on a total-reps exercise too, so set 2 never opens at zero', () => {
    const slots = buildSlots(detail([log(1, 0, 20)], 3, { progression_mode: 'total_reps', min_target_reps: null }));
    expect(slots[1]).toMatchObject({ kind: 'pending', prefill: { weight: 0, reps: 20 } });
  });

  it('carries from the nearest set below, so a set logged out of order does not leak backwards', () => {
    const slots = buildSlots(detail([log(1, 50, 10), log(3, 57.5, 8)], 4, { target_weight: 62.5 }));
    expect(slots.map(s => (s.kind === 'pending' ? s.prefill.weight : null))).toEqual([null, 50, null, 57.5]);
  });

  it('looks up last time per slot, not once for the active one', () => {
    const slots = buildSlots(detail([], 3, {}, [log(1, 50, 12), log(3, 40, 15)]));
    expect(slots.map(s => (s.kind === 'pending' ? s.previousReps : null))).toEqual([12, null, 15]);
  });

  it('opens a first-time total-reps exercise at the bottom of the range it shows, so the set can be logged', () => {
    const slots = buildSlots(detail([], 3, { progression_mode: 'total_reps', min_target_reps: null }));
    expect(slots.map(s => (s.kind === 'pending' ? s.prefill.reps : null))).toEqual([DEFAULT_MIN_REPS, DEFAULT_MIN_REPS, DEFAULT_MIN_REPS]);
  });

  it('shares a total over the sets where last time says nothing about one', () => {
    // Two sets of 15 last time, three today: the third has no "last time".
    const slots = buildSlots(
      detail([], 3, { progression_mode: 'total_reps', min_target_reps: null, total_reps_target: 31 }, [log(1, 0, 15), log(2, 0, 15)])
    );
    expect(slots.map(s => (s.kind === 'pending' ? s.prefill.reps : null))).toEqual([15, 15, 11]);
  });
});

describe('targetLabels — a generated workout preview row', () => {
  const bodyweight = { progression_mode: 'total_reps' as const, min_target_reps: null, max_target_reps: null };

  it('shows the rep range of each set', () =>
    expect(targetLabels(detail([], 4))).toEqual({ sets: '4 sets', reps: '8-12 reps', perSet: true }));
  it('says 1 set, not 1 sets', () => expect(targetLabels(detail([], 1)).sets).toBe('1 set'));
  it('shows a total-reps exercise its total instead of 0 reps', () =>
    expect(targetLabels(detail([], 4, { ...bodyweight, total_reps_target: 30 }))).toEqual({
      sets: '4 sets',
      reps: '30 total reps',
      perSet: false,
    }));
  it('falls back to the default range before a total-reps exercise has a total', () =>
    expect(targetLabels(detail([], 4, bodyweight))).toEqual({ sets: '4 sets', reps: '8-12 reps', perSet: true }));
});

describe('progress and session completion', () => {
  it('reports completed slots against the target', () => {
    expect(exerciseProgress(detail([log(1), log(4)]))).toEqual({ completed: 1, target: 3, ratio: 1 / 3 });
    expect(exerciseProgress(detail([], 0))).toEqual({ completed: 0, target: 0, ratio: 0 });
  });

  it('finds the next exercise to do, and knows when there is none', () => {
    const done = detail([log(1), log(2), log(3)]);
    const open = detail([log(1)]);
    expect(nextIncompleteIndex([done, open, done])).toBe(1);
    expect(nextIncompleteIndex([done, done])).toBeNull();
    expect(isSessionComplete([done, done])).toBe(true);
    expect(isSessionComplete([done, open])).toBe(false);
    expect(isSessionComplete([])).toBe(false);
  });
});

describe('totals — one base, logs are the truth', () => {
  const weighted = detail([log(1, 60, 10), log(2, 60, 10), log(3, 60, 10), log(4, 60, 10)]); // one set above target
  const bodyweight = detail([log(1, 0, 15), log(2, 0, 12)], 2, { progression_mode: 'total_reps' });

  it('counts a set logged above the target in the exercise totals', () => {
    expect(exerciseTotals(weighted)).toEqual({ sets: 4, volume: 2400, reps: 40, bestSet: { weight: 60, reps: 10 } });
  });

  it('gives the summary and the detail screen the same numbers', () => {
    expect(sessionTotals({ exercises: [weighted, bodyweight] })).toEqual({
      exercisesCount: 2,
      totalSets: 6,
      weightedVolume: 2400,
      bodyweightReps: 27,
      hasWeighted: true,
      hasBodyweight: true,
    });
    expect(sessionTotals(undefined).totalSets).toBe(0);
  });

  it('leaves out an exercise nothing was logged for', () => {
    const push = detail([], 3, { progression_mode: 'total_reps' });
    expect(sessionTotals({ exercises: [weighted, detail([]), push] })).toMatchObject({
      exercisesCount: 1,
      totalSets: 4,
      hasWeighted: true,
      hasBodyweight: false,
    });
    expect(sessionTotals({ exercises: [detail([]), bodyweight] })).toMatchObject({
      exercisesCount: 1,
      hasWeighted: false,
      hasBodyweight: true,
    });
  });

  it('knows volume from reps before the first set', () => {
    const push = detail([], 3, { progression_mode: 'total_reps' });
    expect(sessionTotals({ exercises: [detail([]), push] })).toMatchObject({
      exercisesCount: 0,
      hasWeighted: true,
      hasBodyweight: false,
    });
    expect(sessionTotals({ exercises: [push] }).hasWeighted).toBe(false);
  });

  it('picks the best set by volume', () => {
    expect(exerciseTotals(detail([log(1, 100, 3), log(2, 60, 10)])).bestSet).toEqual({ weight: 60, reps: 10 });
    expect(exerciseTotals(detail([])).bestSet).toBeNull();
  });
});

describe('allowsWeightLogging — the server decides (0015)', () => {
  const withEquipment = (code: string, supports_added_weight: boolean) =>
    ({ equipment_type: { id: 1, code, name: code, display_order: 1, supports_added_weight } });

  it('follows the equipment flag, TRX included', () => {
    expect(allowsWeightLogging(withEquipment('TRX', false))).toBe(false);
    expect(allowsWeightLogging(withEquipment('BODYWEIGHT', false))).toBe(false);
    expect(allowsWeightLogging(withEquipment('BAND', false))).toBe(false);
    expect(allowsWeightLogging(withEquipment('BARBELL', true))).toBe(true);
  });

  it('allows a weight when the equipment is unknown', () => {
    expect(allowsWeightLogging({ equipment_type: null })).toBe(true);
    expect(allowsWeightLogging(null)).toBe(true);
    expect(allowsWeightLogging(undefined)).toBe(true);
  });
});
