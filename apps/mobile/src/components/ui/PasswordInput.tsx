import { useState, type ComponentProps } from 'react'
import { TouchableOpacity } from 'react-native'
import { Eye, EyeOff, Lock } from 'lucide-react-native'
import { useTheme } from '../../context/ThemeContext'
import { Input } from './Input'

/** An `Input` for a password, with the eye that shows what was typed. */
export function PasswordInput(props: Omit<ComponentProps<typeof Input>, 'leftIcon' | 'rightElement' | 'secureTextEntry'>) {
  const { colors } = useTheme()
  const [shown, setShown] = useState(false)
  const Icon = shown ? EyeOff : Eye
  return (
    <Input
      {...props}
      secureTextEntry={!shown}
      leftIcon={<Lock color={colors.textMuted} size={18} />}
      rightElement={
        <TouchableOpacity
          onPress={() => setShown((v) => !v)}
          hitSlop={13}
          accessibilityRole="button"
          accessibilityLabel={shown ? 'Hide password' : 'Show password'}
        >
          <Icon color={colors.textMuted} size={18} />
        </TouchableOpacity>
      }
    />
  )
}
