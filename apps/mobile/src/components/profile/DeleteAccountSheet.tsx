import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { failureOf } from '@fit-nation/shared'
import { STACK_GAP } from '../../constants/layout'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { SlideUpSheet } from '../ui/SlideUpSheet'
import { DELETE_CONFIRMATION_WORD, isDeleteConfirmed } from './deleteAccountCopy'

/**
 * The last step of deleting the account: a bottom card that says what goes
 * and asks for the word DELETE before the app's one solid-red button enables.
 * Nothing else is asked for — deleteAccountCopy.ts says why. `onConfirm` runs
 * the deletion; its failure shows under the field and the sheet stays open;
 * on success the caller signs out, which unmounts it.
 */
const CONFIRM_LABEL = `Type ${DELETE_CONFIRMATION_WORD} to confirm`

interface DeleteAccountSheetProps {
  visible: boolean
  onClose: () => void
  /** What the deletion removes and what it leaves running — from deleteAccountMessage. */
  message: string
  onConfirm: () => Promise<void>
}

export function DeleteAccountSheet({ visible, onClose, message, onConfirm }: DeleteAccountSheetProps) {
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const confirmed = isDeleteConfirmed(typed)

  const handleClose = () => {
    if (isLoading) return
    setTyped('')
    setError(null)
    onClose()
  }

  const handleConfirm = async () => {
    if (!confirmed || isLoading) return
    setError(null)
    setIsLoading(true)
    try {
      await onConfirm()
    } catch (err) {
      setError(failureOf(err).message)
      setIsLoading(false)
    }
  }

  return (
    <SlideUpSheet visible={visible} onClose={handleClose} hasField title="Delete your account?" titleSize="big" message={message}>
      <View style={styles.body}>
        <Input
          onSurface
          label={CONFIRM_LABEL}
          accessibilityLabel={CONFIRM_LABEL}
          value={typed}
          onChangeText={(v) => {
            setTyped(v)
            if (error) setError(null)
          }}
          placeholder={DELETE_CONFIRMATION_WORD}
          autoCapitalize="characters"
          autoCorrect={false}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={handleConfirm}
          editable={!isLoading}
          error={error ?? undefined}
        />

        <Button
          label="Delete Account"
          variant="destructiveSolid"
          disabled={!confirmed}
          loading={isLoading}
          onPress={handleConfirm}
        />
        <Button label="Cancel" variant="secondary" disabled={isLoading} onPress={handleClose} style={styles.cancel} />
      </View>
    </SlideUpSheet>
  )
}

const styles = StyleSheet.create({
  body: { marginTop: 20 },
  cancel: { marginTop: STACK_GAP },
})
