import { describe, expect, it } from 'vitest';
import { estimateWorkoutDuration } from './workoutHelpers';

const exercises = (count: number, sets: number | null, rest: number | null, defaultRest = 90) =>
  Array.from({ length: count }, () => ({ pivot: { target_sets: sets, rest_seconds: rest }, default_rest_sec: defaultRest }));

describe('estimateWorkoutDuration', () => {
  // The generator's workout for each answer to "Session length" (3, 5 and 6
  // exercises), with the rest it prescribes: 90 s, or 2 min on heavy lifts.
  it('lands near the length the person asked for', () => {
    expect(estimateWorkoutDuration(exercises(3, 3, 90))).toBe(25); // 20-30 min
    expect(estimateWorkoutDuration(exercises(5, 3, 90))).toBe(40); // 45-60 min
    expect(estimateWorkoutDuration(exercises(5, 3, 120))).toBe(45);
    expect(estimateWorkoutDuration(exercises(6, 3, 90))).toBe(50);
    expect(estimateWorkoutDuration([...exercises(2, 4, 120), ...exercises(4, 3, 90)])).toBe(55); // 60-90 min
  });

  it('takes the row\'s own rest, then the exercise\'s, then a minute', () => {
    expect(estimateWorkoutDuration(exercises(5, 3, null, 120))).toBe(estimateWorkoutDuration(exercises(5, 3, 120)));
    expect(estimateWorkoutDuration(exercises(5, 3, null, 0))).toBe(estimateWorkoutDuration(exercises(5, 3, 60)));
  });

  it('counts a row without sets as three', () => {
    expect(estimateWorkoutDuration(exercises(5, null, 90))).toBe(estimateWorkoutDuration(exercises(5, 3, 90)));
    expect(estimateWorkoutDuration([{}])).toBeGreaterThan(0);
  });

  it('is 0 for an empty workout, so screens say nothing', () => {
    expect(estimateWorkoutDuration([])).toBe(0);
  });
});
