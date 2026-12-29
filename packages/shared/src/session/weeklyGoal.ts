import type { WorkoutSessionCalendarResource } from '../types/api';

/**
 * How the week measures against the user's training-days goal (0031 #3).
 * Goal-comparison policy plus the copy that states it — domain, not display —
 * and byte-identical in two modals before it lived here.
 */
export function getWeeklyGoalMessage(currentWeekWorkouts: number, trainingDaysGoal: number | null | undefined): string | null {
  if (trainingDaysGoal == null || trainingDaysGoal <= 0) return null;
  if (currentWeekWorkouts > trainingDaysGoal) {
    return `You exceeded your ${trainingDaysGoal}-day goal — great week!`;
  }
  if (currentWeekWorkouts === trainingDaysGoal) {
    return `You hit your ${trainingDaysGoal}-day goal this week`;
  }
  return `${currentWeekWorkouts} of ${trainingDaysGoal} day${trainingDaysGoal !== 1 ? 's' : ''} done — finish strong!`;
}

/**
 * The same goal right after a workout, while the week is still running: what
 * is done and what is left of it. Never less than nothing to go.
 */
export function getWeekSoFarMessage(workouts: number, trainingDaysGoal: number | null | undefined): string | null {
  if (trainingDaysGoal == null || trainingDaysGoal <= 0) return null;
  if (workouts > trainingDaysGoal) return `${workouts} workouts this week, your goal was ${trainingDaysGoal}`;
  if (workouts === trainingDaysGoal) return `${workouts} of ${trainingDaysGoal} this week, goal reached`;
  return `${workouts} of ${trainingDaysGoal} this week, ${trainingDaysGoal - workouts} to go`;
}

/**
 * This week's workouts, the one just finished always among them: the calendar
 * may not have it yet, or has it on another day (it goes by the start).
 */
export function workoutsThisWeek(
  sessions: readonly Pick<WorkoutSessionCalendarResource, 'id' | 'completed'>[],
  finishedId: number
): number {
  return sessions.filter(session => session.completed && session.id !== finishedId).length + 1;
}
