import { useMemo } from 'react';
import { Clock, Dumbbell, Activity, Edit2 } from 'lucide-react';
import { ExerciseImage } from './ExerciseImage';
import { estimateWorkoutDuration, formatWeight } from '@fit-nation/shared';
import { formatRepRange, planRowWeight, useWeightUnit } from '@fit-nation/shared';
import type { PlanResource, WorkoutTemplateResource, TemplateExercise } from '@fit-nation/shared';

interface WorkoutCardProps {
  template: WorkoutTemplateResource | null;
  /** The plan it belongs to: a plan the app made shows no weights (planRowWeight). */
  plan: Pick<PlanResource, 'is_auto_generated'> | null;
  title?: string;
  onStartWorkout?: (templateId: number) => void;
  onStartNextWorkout?: () => void;
  showStartButton?: boolean;
  startButtonText?: string;
  startButtonDisabled?: boolean;
  onExerciseClick?: (exerciseName: string) => void;
  onEditWorkout?: (templateId: number) => void;
}

// Type for the raw API response structure from /workout-sessions/today
interface RawWorkoutTemplateExercise {
  id: number;
  workout_template_id: number;
  exercise_id: number;
  order: number;
  target_sets: number | null;
  min_target_reps: number | null;
  max_target_reps: number | null;
  target_weight: number | null;
  rest_seconds: number | null;
  exercise: {
    id: number;
    name: string;
    image: string | null;
    muscle_group_image: string | null;
    default_rest_sec: number;
    category?: {
      id: number;
      type: string;
      name: string;
    } | null;
  };
}

/**
 * Normalize exercises from either the standard format (exercises) or raw API format (workout_template_exercises)
 */
function normalizeExercises(template: WorkoutTemplateResource | null | Record<string, unknown>): TemplateExercise[] {
  if (!template) return [];

  // Check if it's the standard format (exercises array)
  if ('exercises' in template && Array.isArray(template.exercises)) {
    return template.exercises as TemplateExercise[];
  }

  // Check if it's the raw API format (workout_template_exercises array)
  if ('workout_template_exercises' in template && Array.isArray(template.workout_template_exercises)) {
    return (template.workout_template_exercises as RawWorkoutTemplateExercise[]).map((item: RawWorkoutTemplateExercise) => ({
      id: item.exercise.id,
      name: item.exercise.name,
      image: item.exercise.image,
      muscle_group_image: item.exercise.muscle_group_image || null,
      default_rest_sec: item.exercise.default_rest_sec,
      category: null, // Raw API format doesn't include full category details
      muscle_groups: [],
      pivot: {
        id: item.id,
        order: item.order,
        target_sets: item.target_sets,
        min_target_reps: item.min_target_reps,
        max_target_reps: item.max_target_reps,
        target_weight: item.target_weight,
        rest_seconds: item.rest_seconds
      }
    })) as TemplateExercise[];
  }

  return [];
}

export function WorkoutCard({ 
  template, 
  plan,
  title = "TODAY'S WORKOUT", 
  onStartWorkout,
  onStartNextWorkout,
  showStartButton = false,
  startButtonText = "START WORKOUT",
  startButtonDisabled = false,
  onExerciseClick, 
  onEditWorkout 
}: WorkoutCardProps) {
  const weightUnit = useWeightUnit();
  // Normalize exercises to handle both API response formats
  const normalizedExercises = useMemo(() => normalizeExercises(template), [template]);
  const duration = useMemo(() => estimateWorkoutDuration(normalizedExercises), [normalizedExercises]);
  const exerciseCount = normalizedExercises.length;

  // Sort exercises by order
  const sortedExercises = useMemo(() => {
    if (!normalizedExercises || normalizedExercises.length === 0) return [];
    return [...normalizedExercises].sort((a, b) => (a.pivot.order || 0) - (b.pivot.order || 0));
  }, [normalizedExercises]);

  if (!template) {
    return null;
  }

  const handleExerciseClick = (exerciseName: string) => {
    if (onExerciseClick) {
      onExerciseClick(exerciseName);
    }
  };

  const handleEditClick = () => {
    if (onEditWorkout && template.id) {
      onEditWorkout(template.id);
    }
  };

  return (
    <div 
      className="rounded-2xl p-6 border"
      style={{ 
        backgroundColor: 'var(--color-bg-surface)',
        borderColor: 'var(--color-border-subtle)'
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5" style={{ color: 'var(--color-primary)' }} />
          <h1 
            className="text-1xl font-bold bg-clip-text text-transparent"
            style={{ backgroundImage: 'linear-gradient(to right, var(--color-primary), var(--color-secondary))' }}
          >
            {title}
          </h1>
        </div>
        {onEditWorkout && (
          <button
            onClick={handleEditClick}
            className="p-2 rounded-full transition-colors"
            style={{ 
              backgroundColor: 'var(--color-border-subtle)',
              color: 'var(--color-text-secondary)'
            }}
          >
            <Edit2 className="w-4 h-4" />
          </button>
        )}
      </div>



      {/* Duration and Exercise Count */}
      <div className="flex items-center gap-6 mb-6">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
          <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
            {duration} min
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Dumbbell className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
          <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
            {exerciseCount} exercises
          </span>
        </div>
      </div>

      {/* Divider */}
      <div className="h-px mb-4" style={{ backgroundColor: 'var(--color-border-subtle)' }} />

      {/* Workout Plan Section */}
      <div>
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2" style={{ color: 'var(--color-text-primary)' }}>
          WORKOUT PLAN
        </h4>

        {/* Exercise List */}
        <div className="space-y-3">
          {sortedExercises.length === 0 ? (
            <p className="text-sm text-center py-4" style={{ color: 'var(--color-text-secondary)' }}>
              No exercises in this workout
            </p>
          ) : (
            sortedExercises.map((exercise) => {
              const sets = exercise.pivot.target_sets || 0;
              const minReps = exercise.pivot.min_target_reps || 0;
              const maxReps = exercise.pivot.max_target_reps || 0;
              const weight = planRowWeight(exercise.pivot, plan);

              return (
                <div
                  key={exercise.pivot.id}
                  onClick={() => handleExerciseClick(exercise.name)}
                  className={`flex items-center gap-4 rounded-xl transition-colors ${onExerciseClick ? 'cursor-pointer' : ''}`}
                  style={{ backgroundColor: 'var(--color-bg-elevated)' }}
                >
                  {/* Exercise Image */}
                  <div className="flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden">
                    <ExerciseImage src={exercise.image} alt={exercise.name} className="w-full h-full" />
                  </div>

                  {/* Exercise Info */}
                  <div className="flex-1 min-w-0">
                    <h5 className="text-sm font-bold mb-1 leading-tight break-words" style={{ color: 'var(--color-text-primary)' }}>
                      {exercise.name}
                    </h5>
                    <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                      {sets} sets × {formatRepRange(minReps, maxReps)} reps
                      {weight != null && ` × ${formatWeight(weight)} ${weightUnit}`}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Start Workout Button */}
      {showStartButton && (
        <div className="mt-6 pt-4 border-t" style={{ borderColor: 'var(--color-border-subtle)' }}>
          <button
            onClick={() => {
              if (onStartNextWorkout) {
                onStartNextWorkout();
              } else if (onStartWorkout && template?.id) {
                onStartWorkout(template.id);
              }
            }}
            disabled={startButtonDisabled}
            className="w-full h-12 rounded-xl font-bold text-base shadow-lg active:scale-[0.98] transition-transform flex items-center justify-center tracking-wide disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: startButtonDisabled
                ? 'var(--color-border-subtle)'
                : 'linear-gradient(to right, var(--color-primary), var(--color-secondary))',
              color: startButtonDisabled
                ? 'var(--color-text-secondary)'
                : 'var(--color-text-button)'
            }}
          >
            {startButtonText}
          </button>
        </div>
      )}
    </div>
  );
}
