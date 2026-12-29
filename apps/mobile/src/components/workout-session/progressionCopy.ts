import { allowsWeightLogging, exerciseTargets, formatWeight, suggestedWeight } from '@fit-nation/shared'
import type { SessionExerciseDetail, WeightUnit } from '@fit-nation/shared'

/**
 * Why the weight is what it is today: the one line that always stands over the
 * sets, the story behind it, what makes the weight go up next time, and the one
 * choice it may offer. There is something to say for every exercise, so the
 * line is never missing. Pure, so every shape is pinned by tests.
 */
export type ProgressionStatus = 'no_history' | 'below_min' | 'working' | 'ready'
export type ProgressionKind = 'new' | 'tough' | 'heavier' | 'total' | 'same'
export type ProgressionTone = 'info' | 'warning' | 'success' | 'quiet'

export interface ProgressionCopyInput {
  status: ProgressionStatus
  progressionMode: 'double_progression' | 'total_reps'
  /** Whether the exercise takes added weight at all. */
  weighted: boolean
  weightUnit: WeightUnit
  /** Today's suggested weight, already in the user's unit; null while there is none. */
  targetWeight: number | null
  /** The equipment step behind it (what a raise adds), null for bodyweight. */
  weightStep: number | null
  /** One step below the target, offered after a tough session; null when there is none. */
  loweredWeight: number | null
  maxTargetReps: number
  totalRepsPrevious?: number | null
  totalRepsTarget?: number | null
  /** Last session's weight on this exercise, to say exactly what a raise added. */
  previousWeight?: number | null
}

export interface ProgressionCopy {
  kind: ProgressionKind
  tone: ProgressionTone
  /** Over the sets, in a few words: "2.5 kg more than last time". */
  line: string
  title: string
  body: string
  /** What makes it go up next time; null when there is no rule to tell. */
  next: string | null
  /** After a tough session: the lighter weight to use, and the current one to keep. */
  offer: { use: number; keep: number } | null
}

type Story = Omit<ProgressionCopy, 'next'>

export function progressionCopy(i: ProgressionCopyInput): ProgressionCopy {
  return { ...storyOf(i), next: nextOf(i) }
}

/** The server's own rule: every set at the top of the range, at one weight, and it adds a step. A 0 it leaves alone. */
function nextOf(i: ProgressionCopyInput): string | null {
  if (i.progressionMode === 'total_reps') return "Next time, we'll ask for one rep more than you do today."
  if (!i.weighted) return null
  const allSets = `When every set reaches ${i.maxTargetReps} reps at the same weight`
  return i.weightStep && i.targetWeight !== 0
    ? `${allSets}, we'll add ${formatWeight(i.weightStep)} ${i.weightUnit} next time.`
    : `${allSets}, it's time to go heavier.`
}

function storyOf(i: ProgressionCopyInput): Story {
  const weight = (w: number) => `${formatWeight(w)} ${i.weightUnit}`

  if (i.progressionMode === 'total_reps' && i.status === 'working') {
    const goal = i.totalRepsTarget != null ? `${i.totalRepsTarget} total reps` : 'as many reps as you can'
    return {
      kind: 'total',
      tone: 'info',
      line: i.totalRepsPrevious != null ? `Go for ${goal}, last time ${i.totalRepsPrevious}` : `Go for ${goal}`,
      title: 'Total reps',
      body:
        i.totalRepsPrevious != null
          ? `Nice work hitting ${i.totalRepsPrevious} total reps last time. Go for ${i.totalRepsTarget ?? 'more'} today.`
          : `Go for ${goal} this session.`,
      offer: null,
    }
  }

  switch (i.status) {
    case 'no_history':
      return {
        kind: 'new',
        tone: 'info',
        line: !i.weighted
          ? 'New exercise, give it your best'
          : i.targetWeight
            ? 'New exercise, estimated weight'
            : 'New exercise, you pick the weight',
        title: 'New exercise',
        body: !i.weighted
          ? 'Give it your best effort; your targets build from this session.'
          : i.targetWeight
            ? "We've estimated a typical weight for you. Too light or too heavy? Just change it. From your next workout on, we'll suggest it from what you lifted."
            : "You choose the starting weight. From your next workout on, we'll suggest it from what you lifted.",
        offer: null,
      }

    case 'below_min': {
      // A real step down or no offer: a lighter weight that reads the same as
      // today's ("Use 20 lbs / Keep 20", lbs rounding) or reaches 0 is no choice.
      const canLower =
        i.weighted &&
        i.loweredWeight != null &&
        i.targetWeight != null &&
        i.loweredWeight > 0 &&
        i.loweredWeight < i.targetWeight
      return {
        kind: 'tough',
        tone: 'warning',
        line: 'Last time was tough',
        title: 'Last session was tough',
        body: !i.weighted
          ? 'You missed your target reps. Keep pushing toward the range.'
          : canLower
            ? 'You missed your target reps. Try a lighter weight today.'
            : 'You missed your target reps. Aim for the full range today.',
        offer: canLower ? { use: i.loweredWeight!, keep: i.targetWeight! } : null,
      }
    }

    case 'ready': {
      if (!i.weighted) {
        return {
          kind: 'heavier',
          tone: 'success',
          line: `You hit ${i.maxTargetReps} reps last time, try to beat it`,
          title: 'Ready for more',
          body: `You hit ${i.maxTargetReps} reps last time. Try to beat it.`,
          offer: null,
        }
      }
      // What the raise added: the real difference when last time is known,
      // else the equipment step the server used. A 0 it leaves alone, so there
      // nothing was added.
      const added =
        i.targetWeight === 0
          ? null
          : i.targetWeight != null && i.previousWeight != null && i.targetWeight > i.previousWeight
            ? i.targetWeight - i.previousWeight
            : i.weightStep
      return {
        kind: 'heavier',
        tone: 'success',
        line: added != null && added > 0 ? `${weight(added)} more than last time` : 'Time to add weight',
        title: 'Ready to go heavier',
        body: added != null && added > 0
          ? `You hit all your reps last time. We've added ${weight(added)}.`
          : 'You hit all your reps last time. Time to add weight.',
        offer: null,
      }
    }

    case 'working':
    default: {
      const goal = `aim for ${i.maxTargetReps} reps`
      // Also a weight typed into the plan, before there is a session to compare with.
      const same = i.targetWeight != null && i.targetWeight === i.previousWeight
      return {
        kind: 'same',
        tone: 'quiet',
        line: !i.weighted || !i.targetWeight
          ? `${goal[0].toUpperCase()}${goal.slice(1)} in every set`
          : same
            ? `Same weight as last time, ${goal}`
            : `${weight(i.targetWeight)} today, ${goal}`,
        title: same ? 'Same weight as last time' : "Today's target",
        body: same
          ? "You're in your target range. Stay at this weight and try for one more rep."
          : `Try to reach ${i.maxTargetReps} reps in every set.`,
        offer: null,
      }
    }
  }
}

/** The same, straight from an exercise of the workout. */
export function progressionOf(detail: SessionExerciseDetail, weightUnit: WeightUnit): ProgressionCopy {
  const { session_exercise: row, previous_sets } = detail
  const lifted = previous_sets.flatMap((set) => (set.weight == null ? [] : [set.weight]))
  return progressionCopy({
    status: row.progression_status ?? 'no_history',
    progressionMode: row.progression_mode,
    weighted: allowsWeightLogging(row.exercise),
    weightUnit,
    targetWeight: suggestedWeight(detail),
    weightStep: row.weight_step,
    loweredWeight: row.target_weight_lowered,
    maxTargetReps: exerciseTargets(detail).maxReps,
    totalRepsPrevious: row.total_reps_previous,
    totalRepsTarget: row.total_reps_target,
    // The server goes by the heaviest set too.
    previousWeight: lifted.length > 0 ? Math.max(...lifted) : null,
  })
}

/** What the line says once the choice is made. */
export function lineAfter(copy: ProgressionCopy, choice: { kind: 'lowered'; weight: number } | { kind: 'kept' } | null, weightUnit: WeightUnit): string {
  if (!copy.offer || !choice) return copy.line
  return choice.kind === 'lowered' ? `Lighter today: ${formatWeight(choice.weight)} ${weightUnit}` : `${copy.line}, same weight today`
}
