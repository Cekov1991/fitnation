import type { ExerciseResource, SessionExerciseDetail, SetLogResource } from '../types/api';
import { formatRepRange } from '../utils/repRange';
import { suggestedWeight } from './startingWeight';

/**
 * The Workout Session read model (spec 0023).
 *
 * "What is the user looking at?" used to be answered twice — a `useMemo` inside
 * a 562-line React Native component and a loop inside a 96-line web mapper —
 * with everything downstream duplicated behind it: seven spellings of
 * completion in three rules, four volume totals that disagreed on their base,
 * four owners of the bodyweight rule that disagreed about TRX, and a pending-
 * row prefill that had already diverged. Both apps now render this model.
 *
 * Two decisions are baked in here, on purpose and in one place:
 *
 * - `target_sets` is a **floor** (docs/specs/0005). The slot list runs to
 *   `max(target, highest logged set_number)`, so a set logged above the target
 *   is shown as a normal completed set — nothing the user did is hidden — and
 *   the session screen agrees with the summary.
 * - Whether an exercise takes a logged weight is **the server's** to say
 *   (docs/specs/0015): `equipment_type.supports_added_weight`. No client rule.
 *
 * Nothing here is a component. Design parity between the apps is a rendering
 * concern; this is derivation only.
 */

/** Anything that carries the session's exercises — the cached detail, or a test fixture. */
export interface SessionLike {
  exercises: SessionExerciseDetail[];
}

// The defaults a Session Exercise falls back to when the server row has null
// targets; 0007's background patch persists these same values, so display and
// storage converge.
export const DEFAULT_TARGET_SETS = 3;
export const DEFAULT_MIN_REPS = 8;
export const DEFAULT_MAX_REPS = 12;

export interface ExerciseTargets {
  sets: number;
  minReps: number;
  maxReps: number;
}

export function exerciseTargets(detail: SessionExerciseDetail): ExerciseTargets {
  const row = detail.session_exercise;
  return {
    sets: row.target_sets || DEFAULT_TARGET_SETS,
    minReps: row.min_target_reps || DEFAULT_MIN_REPS,
    maxReps: row.max_target_reps || DEFAULT_MAX_REPS,
  };
}

export interface TargetLabels {
  /** "4 sets", "1 set". */
  sets: string;
  /** "8-12 reps" in each set, or "30 total reps" across them. */
  reps: string;
  /** False when `reps` is a total, which is not "× reps" per set. */
  perSet: boolean;
}

/**
 * A planned row's sets and reps in words, as the generated-workout preview
 * shows them on both apps. A total-reps (bodyweight) exercise comes with null
 * rep bounds, which read as "4 sets × 0 reps": it shows its total-reps target
 * instead, or before it has one the default range the set hint shows.
 */
export function targetLabels(detail: SessionExerciseDetail): TargetLabels {
  const { sets, minReps, maxReps } = exerciseTargets(detail);
  const row = detail.session_exercise;
  const total = row.progression_mode === 'total_reps' ? row.total_reps_target : null;
  return {
    sets: `${sets} set${sets === 1 ? '' : 's'}`,
    reps: total != null ? `${total} total reps` : `${formatRepRange(minReps, maxReps)} reps`,
    perSet: total == null,
  };
}

/**
 * Server-owned (0015): `equipment_types.supports_added_weight`, seeded false for
 * BODYWEIGHT, TRX and BAND. An exercise with no equipment on record allows a
 * weight — refusing one would hide a field the user may need.
 */
export function allowsWeightLogging(
  exercise: Pick<ExerciseResource, 'equipment_type'> | null | undefined
): boolean {
  return exercise?.equipment_type?.supports_added_weight ?? true;
}

export type SetSlot =
  | {
      kind: 'completed';
      setNumber: number;
      setLogId: number;
      weight: number;
      reps: number;
      /** Logged past the target — shown like any other set (0005: floor). */
      aboveTarget: boolean;
    }
  | {
      kind: 'pending';
      setNumber: number;
      /** What the log card opens with. Without a weight the card asks for one (startingWeight.ts). */
      prefill: { weight: number | null; reps: number };
      /** Last session's set in this slot, for the "last time" hint. */
      previousReps: number | null;
      previousWeight: number | null;
    };

/** How many rows the exercise renders: the target, or further if the user logged past it. */
export function slotCount(detail: SessionExerciseDetail): number {
  const highest = Math.max(0, ...(detail.logged_sets ?? []).map(log => log.set_number));
  return Math.max(exerciseTargets(detail).sets, highest);
}

/**
 * The rows of one exercise, `1..slotCount`, each filled from the log whose
 * `set_number` matches. Prefill for a pending row: the nearest set already
 * logged below it today, weight and reps both (what the user is actually
 * doing — an adjusted set 1 carries to set 2). Before any set is logged:
 * weight is the suggested one (the server derives it from the user's latest
 * completed session), else last time's weight for that set, else none; reps are
 * last time's for that set when that weight matches today's, else the bottom
 * of the target: the range's minimum, or an even share of a total-reps
 * exercise's total. Never 0, which cannot be logged: a first-time push-up set
 * would open on a dead Log Set button.
 */
export function buildSlots(detail: SessionExerciseDetail): SetSlot[] {
  const targets = exerciseTargets(detail);
  const row = detail.session_exercise;
  const logged = detail.logged_sets ?? [];
  const previous = detail.previous_sets ?? [];
  const openingReps =
    row.progression_mode === 'total_reps' && row.total_reps_target
      ? Math.ceil(row.total_reps_target / targets.sets)
      : targets.minReps;
  return Array.from({ length: slotCount(detail) }, (_, i) => {
    const setNumber = i + 1;
    const log = logged.find(l => l.set_number === setNumber);
    if (log) {
      return {
        kind: 'completed',
        setNumber,
        setLogId: log.id,
        weight: log.weight,
        reps: log.reps,
        aboveTarget: setNumber > targets.sets,
      };
    }
    const prev = previous.find(p => p.set_number === setNumber);
    const carried = logged.reduce<SetLogResource | null>(
      (best, l) => (l.set_number < setNumber && (!best || l.set_number > best.set_number) ? l : best),
      null
    );
    const weight = carried?.weight ?? suggestedWeight(detail) ?? prev?.weight ?? null;
    // Last time's reps only stand at last time's load: after a raise they were
    // done at a lighter weight, so the set opens at the bottom of the range.
    const sameLoadAsLastTime = prev != null && weight != null && Math.abs(prev.weight - weight) < 0.001;
    return {
      kind: 'pending',
      setNumber,
      prefill: {
        weight,
        reps: carried?.reps ?? (sameLoadAsLastTime ? prev.reps : openingReps),
      },
      previousReps: prev?.reps ?? null,
      previousWeight: prev?.weight ?? null,
    };
  });
}

/**
 * Completion is measured in *slots*, not in logs.
 *
 * The screen renders rows `1..target_sets` and fills each from the log whose
 * `set_number` matches, so a slot-based count is the only one that agrees with
 * what the user is looking at. A count-based check (`logged.length >= target`)
 * reports complete while a pending row is still on screen as soon as any log
 * sits above the target.
 *
 * Note the server also ships `is_completed` on each exercise, computed
 * count-based (`WorkoutSessionResource.php:41`), so it can disagree with this
 * for the same reason — and it does not move with optimistic cache updates
 * during a live session. Deliberately not used here.
 */
export function countCompletedSlots(loggedSets: SetLogResource[] | undefined, target: number): number {
  if (target <= 0) return 0;
  let count = 0;
  for (let n = 1; n <= target; n++) {
    if (loggedSets?.some(l => l.set_number === n)) count++;
  }
  return count;
}

export function isExerciseComplete(detail: SessionExerciseDetail): boolean {
  const target = detail.session_exercise.target_sets ?? 0;
  return target > 0 && countCompletedSlots(detail.logged_sets, target) >= target;
}

export interface ExerciseProgress {
  completed: number;
  target: number;
  /** 0..1, for a progress bar. */
  ratio: number;
}

export function exerciseProgress(detail: SessionExerciseDetail): ExerciseProgress {
  const target = detail.session_exercise.target_sets ?? 0;
  const completed = countCompletedSlots(detail.logged_sets, target);
  return { completed, target, ratio: target > 0 ? Math.min(1, completed / target) : 0 };
}

/** The first exercise still to finish, or null when the session is done. */
export function nextIncompleteIndex(exercises: SessionExerciseDetail[]): number | null {
  const index = exercises.findIndex(detail => !isExerciseComplete(detail));
  return index === -1 ? null : index;
}

export function isSessionComplete(exercises: SessionExerciseDetail[]): boolean {
  return exercises.length > 0 && exercises.every(isExerciseComplete);
}

export interface ExerciseTotals {
  /** Every logged set counts — logs are the truth (0005), so a set above the target is in. */
  sets: number;
  volume: number;
  reps: number;
  bestSet: { weight: number; reps: number } | null;
}

export function exerciseTotals(detail: SessionExerciseDetail): ExerciseTotals {
  const logged = detail.logged_sets ?? [];
  return {
    sets: logged.length,
    volume: logged.reduce((sum, set) => sum + set.weight * set.reps, 0),
    reps: logged.reduce((sum, set) => sum + set.reps, 0),
    bestSet: logged.reduce<{ weight: number; reps: number } | null>(
      (best, set) => (best && best.weight * best.reps >= set.weight * set.reps ? best : { weight: set.weight, reps: set.reps }),
      null
    ),
  };
}

export interface SessionTotals {
  exercisesCount: number;
  totalSets: number;
  /** Σ weight × reps over weighted (double-progression) exercises. */
  weightedVolume: number;
  /** Σ reps over total-reps exercises. */
  bodyweightReps: number;
  hasWeighted: boolean;
  hasBodyweight: boolean;
}

/**
 * What was done: an exercise without a logged set doesn't count. Partitioned by progression
 * mode, which is server-owned: double progression is weighted, total reps is bodyweight.
 */
export function sessionTotals(session: SessionLike | null | undefined): SessionTotals {
  const exercises = session?.exercises ?? [];
  const totals: SessionTotals = {
    exercisesCount: 0,
    totalSets: 0,
    weightedVolume: 0,
    bodyweightReps: 0,
    hasWeighted: false,
    hasBodyweight: false,
  };
  for (const detail of exercises) {
    const { sets, volume, reps } = exerciseTotals(detail);
    if (sets === 0) continue;
    totals.exercisesCount++;
    totals.totalSets += sets;
    if (detail.session_exercise.progression_mode === 'double_progression') {
      totals.hasWeighted = true;
      totals.weightedVolume += volume;
    } else {
      totals.hasBodyweight = true;
      totals.bodyweightReps += reps;
    }
  }
  // Nothing logged yet: the plan says whether the zero is volume or reps.
  if (totals.totalSets === 0) {
    totals.hasWeighted = exercises.some((detail) => detail.session_exercise.progression_mode === 'double_progression');
  }
  return totals;
}
