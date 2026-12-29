import { describe, expect, it } from 'vitest';
import type { SessionDetailResponse } from '@fit-nation/shared';
import { mapSessionToExercises } from './utils';

type Data = SessionDetailResponse['data'];

const session = (row: object, logged: object[] = []) =>
  ({
    exercises: [
      {
        session_exercise: {
          id: 1,
          exercise_id: 7,
          progression_mode: 'double_progression',
          target_sets: 2,
          min_target_reps: 8,
          max_target_reps: 12,
          exercise: { name: 'Bench Press', equipment_type: { supports_added_weight: true } },
          ...row,
        },
        logged_sets: logged,
        previous_sets: [],
      },
    ],
  }) as unknown as Data;

describe('the weight a set opens on', () => {
  const first = { progression_status: 'no_history', target_weight: 55 };

  it('is the one worked out for them the first time', () => {
    const [exercise] = mapSessionToExercises(session(first));
    expect(exercise.suggestedWeight).toBe(55);
    expect(exercise.sets.map(s => s.weight)).toEqual([55, 55]);
  });

  it('is none when there was no body weight to go on', () => {
    const [exercise] = mapSessionToExercises(session({ ...first, target_weight: 0 }));
    expect(exercise.suggestedWeight).toBeNull();
    expect(exercise.sets.map(s => s.weight)).toEqual([null, null]);
  });

  it('is their own once they logged a set', () => {
    const [exercise] = mapSessionToExercises(session(first, [{ id: 1, set_number: 1, weight: 30, reps: 10 }]));
    expect(exercise.sets.map(s => s.weight)).toEqual([30, 30]);
  });

  it('is the suggestion from the next workout on', () => {
    const [exercise] = mapSessionToExercises(session({ progression_status: 'ready', target_weight: 32.5 }));
    expect(exercise.suggestedWeight).toBe(32.5);
    expect(exercise.sets.map(s => s.weight)).toEqual([32.5, 32.5]);
  });
});
