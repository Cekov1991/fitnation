import { StyleSheet, View } from 'react-native'
import { ArrowUpDown, Eye, Trash2 } from 'lucide-react-native'
import { Button } from '../ui/Button'
import { MenuRow } from '../ui/MenuRow'
import { SlideUpSheet } from '../ui/SlideUpSheet'

interface ExerciseOptionsMenuProps {
  /** Whose menu it is. */
  name: string
  visible: boolean
  onClose: () => void
  /** The menu has slid away: the moment to go where the tapped row leads. */
  onClosed: () => void
  onView: () => void
  onSwap: () => void
  onRemove: () => void
  isRemoveLoading?: boolean
  canRemove: boolean
  /** Sets logged on this exercise today: a swap takes them out of the workout, so the menu says so. */
  loggedSets: number
}

export function ExerciseOptionsMenu({
  name,
  visible,
  onClose,
  onClosed,
  onView,
  onSwap,
  onRemove,
  isRemoveLoading = false,
  canRemove,
  loggedSets,
}: ExerciseOptionsMenuProps) {
  return (
    <SlideUpSheet visible={visible} onClose={onClose} onClosed={onClosed} title={name}>
      <View style={styles.actions}>
        <MenuRow label="View Exercise" description="See instructions and video" icon={Eye} onPress={onView} />
        <MenuRow
          label="Swap Exercise"
          description={
            loggedSets > 0
              ? `Also removes the ${loggedSets === 1 ? 'set' : `${loggedSets} sets`} you logged`
              : 'Replace with another exercise'
          }
          icon={ArrowUpDown}
          onPress={onSwap}
        />
        {canRemove && (
          <MenuRow
            label={isRemoveLoading ? 'Removing...' : 'Remove Exercise'}
            description="Delete from workout"
            icon={Trash2}
            destructive
            loading={isRemoveLoading}
            onPress={onRemove}
          />
        )}
      </View>
      <Button label="Cancel" variant="secondary" onPress={onClose} />
    </SlideUpSheet>
  )
}

const styles = StyleSheet.create({ actions: { marginTop: 8, marginBottom: 12 } })
