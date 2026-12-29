import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { firstWeightHelp, planRowWeight, suggestedWeight } from './startingWeight';

describe('suggestedWeight', () => {
  type Detail = Parameters<typeof suggestedWeight>[0];
  const of = (row: object, previous_sets: object[] = []) => suggestedWeight({ session_exercise: row, previous_sets } as unknown as Detail);

  it('suggests the weight the server worked out for an exercise they have never trained', () =>
    expect(of({ progression_status: 'no_history', target_weight: 55 })).toBe(55));

  it('suggests nothing when the server had no body weight to go on', () => {
    expect(of({ progression_status: 'no_history', target_weight: 0 })).toBeNull();
    expect(of({ progression_status: 'no_history', target_weight: null })).toBeNull();
  });

  it('leaves the first time to their own last weight, when a deload week left one', () =>
    expect(of({ progression_status: 'no_history', target_weight: 55 }, [{ set_number: 1, weight: 30 }])).toBeNull());

  it('suggests what comes from their last workout, a 0 they logged included', () => {
    expect(of({ progression_status: 'ready', target_weight: 42.5 })).toBe(42.5);
    expect(of({ progression_status: 'working', target_weight: 40 })).toBe(40);
    expect(of({ progression_status: 'below_min', target_weight: 40 })).toBe(40);
    expect(of({ progression_status: 'working', target_weight: 0 })).toBe(0);
  });

  it('keeps the target of a row that came without a status', () => expect(of({ target_weight: 40 })).toBe(40));

  it('reads a workout stored before the server sent the last sets', () =>
    expect(suggestedWeight({ session_exercise: { progression_status: 'no_history', target_weight: 55 } } as unknown as Detail)).toBe(55));
});

describe('planRowWeight', () => {
  const made = { is_auto_generated: true };
  const written = { is_auto_generated: false };

  it('leaves out the guess a plan the app made was stored with', () => expect(planRowWeight({ target_weight: 55 }, made)).toBeNull());
  it('shows what somebody typed into their own plan', () => expect(planRowWeight({ target_weight: 60 }, written)).toBe(60));
  it('shows no weight rather than 0', () => {
    expect(planRowWeight({ target_weight: 0 }, written)).toBeNull();
    expect(planRowWeight({ target_weight: null }, written)).toBeNull();
    expect(planRowWeight(undefined, written)).toBeNull();
  });
});

describe('firstWeightHelp', () => {
  it("names the exercise's own reps", () => {
    expect(firstWeightHelp(8, 12)).toBe('Pick a weight you can lift 8–12 times.\nNot sure? Start light.');
    expect(firstWeightHelp(5, 5)).toBe('Pick a weight you can lift 5 times.\nNot sure? Start light.');
  });
  it('says after the first set that the weight can be changed, in as many lines', () => {
    expect(firstWeightHelp(8, 12, true)).toBe('Go for a weight you can lift 8–12 times.\nToo light or too heavy? Change it.');
    expect(firstWeightHelp(8, 12, true).split('\n')).toHaveLength(firstWeightHelp(8, 12).split('\n').length);
  });
});

/**
 * A page that prints the number it was sent shows a 0 nobody chose, or an old
 * guess, so the pages that list a plan or a workout ask planRowWeight or
 * suggestedWeight. The pages of a plan a gym or a person wrote may print it:
 * nothing there is a guess.
 */
describe('no page prints the raw number', () => {
  const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
  const RAW = /\b(pivot\??|session_exercise|sessionExercise|se)\.target_weight\b(?!_)/;
  const WRITTEN_PLANS = [
    'apps/mobile/src/screens/placeholders/RoutineWorkoutDetailScreen.tsx',
    'apps/web/src/components/plans/RoutineWorkoutDetailPage.tsx',
    'apps/web/src/components/plans/LibraryProgramDetailView.tsx',
  ];
  const sources = (dir: string): string[] =>
    readdirSync(dir).flatMap(entry => {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) return entry === 'node_modules' ? [] : sources(full);
      return /\.tsx?$/.test(full) && !/\.test\.tsx?$/.test(full) ? [full] : [];
    });

  it('reads the number only through the two functions', () => {
    const files = ['apps/mobile/src', 'apps/web/src'].flatMap(root => sources(join(REPO_ROOT, root)));
    expect(files.length).toBeGreaterThan(50);
    const offenders = files.filter(f => RAW.test(readFileSync(f, 'utf8'))).map(f => relative(REPO_ROOT, f));
    expect(offenders.filter(f => !WRITTEN_PLANS.includes(f))).toEqual([]);
  });
});
