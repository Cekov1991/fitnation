import { StyleSheet, Text, View } from 'react-native'
import { Pencil, Trash2 } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Button } from '../ui/Button'
import { MenuRow } from '../ui/MenuRow'
import { SlideUpSheet } from '../ui/SlideUpSheet'

interface SetOptionsMenuProps {
  /** Null once the menu closes. */
  setNumber: number | null
  visible: boolean
  onClose: () => void
  onEditSet: () => void
  onRemoveSet: () => void
  canEdit: boolean
  canRemove: boolean
  isRemoveLoading?: boolean
}

export function SetOptionsMenu({
  setNumber,
  visible,
  onClose,
  onEditSet,
  onRemoveSet,
  canEdit,
  canRemove,
  isRemoveLoading = false,
}: SetOptionsMenuProps) {
  const { colors } = useTheme()

  return (
    <SlideUpSheet visible={visible} onClose={onClose} title={`Set ${setNumber}`}>
      <View style={styles.actions}>
        {canEdit && <MenuRow label="Edit Set" description="Modify weight and reps" icon={Pencil} onPress={onEditSet} />}
        {canRemove && (
          <MenuRow
            label={isRemoveLoading ? 'Removing...' : 'Remove Set'}
            description="Delete this set"
            icon={Trash2}
            destructive
            loading={isRemoveLoading}
            onPress={onRemoveSet}
          />
        )}
        {!canEdit && !canRemove && (
          <Text style={[styles.nothing, { color: colors.textSecondary }]}>No actions available for this set.</Text>
        )}
      </View>
      <Button label="Cancel" variant="secondary" onPress={onClose} />
    </SlideUpSheet>
  )
}

const styles = StyleSheet.create({
  actions: { marginTop: 8, marginBottom: 12 },
  nothing: { ...TYPE.second, paddingVertical: 12 },
})
