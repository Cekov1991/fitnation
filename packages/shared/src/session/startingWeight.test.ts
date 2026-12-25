import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { firstWeightHelp, planRowWeight, suggestedWeight } from './startingWeight';

describe('suggestedWeight', () => {
  it('suggests nothing for an exercise they have never trained', () =>
    expect(suggestedWeight({ progression_status: 'no_history', target_weight: 55 })).toBeNull());

  it('suggests what the server worked out from their last workout', () => {
    expect(suggestedWeight({ progression_status: 'ready', target_weight: 42.5 })).toBe(42.5);
    expect(suggestedWeight({ progression_status: 'working', target_weight: 40 })).toBe(40);
    expect(suggestedWeight({ progression_status: 'below_min', target_weight: 40 })).toBe(40);
  });

  it('keeps the target of a row that came without a status', () =>
    expect(suggestedWeight({ target_weight: 40 } as Parameters<typeof suggestedWeight>[0])).toBe(40));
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
});

/**
 * The guess comes back the moment a screen prints the number it was sent, so
 * the pages that list a plan or a workout ask planRowWeight or suggestedWeight.
 * The pages of a plan a gym or a person wrote are not in the list: nothing
 * there is a guess.
 */
describe('no page shows the guess', () => {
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
