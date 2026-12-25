interface SetRow {
  id: string;
  setLogId?: number;
  setNumber: number;
  /** Logged past the target — shown like any other set (0005). */
  aboveTarget?: boolean;
  reps: number;
  previousReps?: number | null;
}

/** A logged set has its weight. One still to do has none until somebody chooses it; the card then asks. */
export type Set = SetRow & ({ completed: true; weight: number } | { completed: false; weight: number | null });

export interface Exercise {
  id: string;
  exerciseId: number;
  sessionExerciseId: number;
  name: string;
  type: string;
  muscleGroup: string;
  primaryMuscleGroupIds: number[];
  sets: Set[];
  progressionMode: 'double_progression' | 'total_reps';
  minTargetReps: number;
  maxTargetReps: number;
  progressionStatus: 'no_history' | 'below_min' | 'working' | 'ready';
  totalRepsPrevious: number | null;
  totalRepsTarget: number | null;
  targetSets: number;
  /** Null the first time: there is nothing to base a suggestion on. */
  suggestedWeight: number | null;
  maxWeightLifted: number;
  imageUrl: string;
  videoUrl: string | null;
  restSeconds: number | null;
  allowWeightLogging: boolean;
}

export interface ExerciseCompletionStatus {
  completed: number;
  total: number;
  isComplete: boolean;
}
