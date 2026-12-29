import { useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import type { LucideIcon } from 'lucide-react-native'
import { Button } from './Button'
import { MenuRow } from './MenuRow'
import { SlideUpSheet } from './SlideUpSheet'

export interface Action {
  label: string
  description?: string
  icon?: LucideIcon
  onPress: () => void
  destructive?: boolean
}

interface ActionSheetProps {
  visible: boolean
  onClose: () => void
  title?: string
  actions: Action[]
}

export function ActionSheet({ visible, onClose, title, actions }: ActionSheetProps) {
  // The tapped action runs once the sheet has slid away: some open a box of
  // their own ("Delete Plan"), and on an iPhone that one can't open before.
  const pickedRef = useRef<Action | null>(null)
  const runPicked = () => {
    const picked = pickedRef.current
    pickedRef.current = null
    picked?.onPress()
  }

  return (
    <SlideUpSheet visible={visible} onClose={onClose} onClosed={runPicked} title={title}>
      <View style={styles.actions}>
        {actions.map((action) => (
          <MenuRow
            key={action.label}
            label={action.label}
            description={action.description}
            icon={action.icon}
            destructive={action.destructive}
            onPress={() => {
              pickedRef.current = action
              onClose()
            }}
          />
        ))}
      </View>
      <Button label="Cancel" variant="secondary" onPress={onClose} />
    </SlideUpSheet>
  )
}

const styles = StyleSheet.create({ actions: { marginTop: 8, marginBottom: 12 } })
