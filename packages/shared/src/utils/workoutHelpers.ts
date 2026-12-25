/** Getting warm before the first set. */
const WARM_UP_MINUTES = 5;
/** Ten or so controlled reps, with getting into position and out of it. */
const SET_MINUTES = 0.75;
/** Between two exercises: walking over, setting the seat, loading the weight. */
const CHANGE_OVER_MINUTES = 2;
/** What a row without its own numbers trains with. */
const DEFAULT_SETS = 3;
const DEFAULT_REST_SECONDS = 60;
/** The answer is a guess, so it reads like one: 40 min, never 41. */
const ROUND_TO_MINUTES = 5;

/**
 * How long a workout takes in the gym, in minutes: a warm-up, every set, the
 * rest between them and the walk to the next exercise. 0 when it is empty.
 *
 * Someone who asks for "45-60 min" has to find about that on their plan. It
 * used to count half a minute per set and one per exercise, so an hour's
 * workout said 22 min.
 */
export function estimateWorkoutDuration(exercises: Array<{
  pivot?: {
    target_sets?: number | null;
    rest_seconds?: number | null;
  } | null;
  default_rest_sec?: number;
}>): number {
  if (!exercises || exercises.length === 0) return 0;

  const minutes = exercises.reduce((total, exercise) => {
    const sets = exercise.pivot?.target_sets || DEFAULT_SETS;
    const restMinutes = (exercise.pivot?.rest_seconds || exercise.default_rest_sec || DEFAULT_REST_SECONDS) / 60;
    return total + CHANGE_OVER_MINUTES + sets * SET_MINUTES + (sets - 1) * restMinutes;
  }, WARM_UP_MINUTES);

  return Math.round(minutes / ROUND_TO_MINUTES) * ROUND_TO_MINUTES;
}
