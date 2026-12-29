import { StyleSheet, View } from 'react-native'
import { STACK_GAP } from '../../constants/layout'
import { Button } from './Button'
import { SlideUpSheet } from './SlideUpSheet'

interface ConfirmDialogProps {
  visible: boolean
  onClose: () => void
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
}

/**
 * "Are you sure?", from the bottom like every other menu. The solid button is
 * the one that is safe to hit: for something that can't be undone that is the
 * way back, and the red words do it.
 */
export function ConfirmDialog({
  visible,
  onClose,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
}: ConfirmDialogProps) {
  const handleConfirm = () => {
    onConfirm()
    onClose()
  }

  return (
    <SlideUpSheet visible={visible} onClose={onClose} title={title} titleSize="big" message={message}>
      <View style={styles.buttons}>
        {destructive ? (
          <>
            <Button label={cancelLabel} onPress={onClose} />
            <Button label={confirmLabel} variant="destructive" onPress={handleConfirm} />
          </>
        ) : (
          <>
            <Button label={confirmLabel} onPress={handleConfirm} />
            <Button label={cancelLabel} variant="secondary" onPress={onClose} />
          </>
        )}
      </View>
    </SlideUpSheet>
  )
}

const styles = StyleSheet.create({ buttons: { marginTop: 24, gap: STACK_GAP } })
