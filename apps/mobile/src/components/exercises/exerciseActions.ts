import { ArrowUpDown, Eye, Pencil, Trash2 } from 'lucide-react-native'
import type { Action } from '../ui/ActionSheet'

interface ExerciseActions {
  onView: () => void
  onEdit: () => void
  onSwap: () => void
  onRemove: () => void
}

/** What can be done with an exercise of a workout that hasn't started. */
export function exerciseActions({ onView, onEdit, onSwap, onRemove }: ExerciseActions): Action[] {
  return [
    { label: 'View Exercise', description: 'See instructions and video', icon: Eye, onPress: onView },
    { label: 'Edit Exercise', description: 'Change its sets and reps', icon: Pencil, onPress: onEdit },
    { label: 'Swap Exercise', description: 'Replace with another exercise', icon: ArrowUpDown, onPress: onSwap },
    { label: 'Remove Exercise', description: 'Delete from workout', icon: Trash2, destructive: true, onPress: onRemove },
  ]
}
