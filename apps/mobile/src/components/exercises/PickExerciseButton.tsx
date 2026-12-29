import { ArrowUpDown, Plus } from 'lucide-react-native'
import { Pill, usePillContentColor } from '../ui/Pill'

interface PickExerciseButtonProps {
  kind: 'swap' | 'add'
  /** The exercise on the row, for a screen reader. */
  name: string
  loading?: boolean
  disabled?: boolean
  onPress: () => void
}

const LABEL = { swap: 'Swap', add: 'Add' } as const

/**
 * The button at the end of a picker's row. It says what it does: a lone ↕
 * did not read as "swap", and the rest of the row opens the exercise instead.
 */
export function PickExerciseButton({ kind, name, loading, disabled, onPress }: PickExerciseButtonProps) {
  const color = usePillContentColor()
  const Icon = kind === 'swap' ? ArrowUpDown : Plus
  return (
    <Pill
      small
      label={LABEL[kind]}
      spoken={`${LABEL[kind]} ${name}`}
      icon={<Icon size={16} color={color} />}
      loading={loading}
      disabled={disabled}
      onPress={onPress}
    />
  )
}
