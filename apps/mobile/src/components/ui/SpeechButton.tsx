import { useEffect, useRef, useState } from 'react'
import { StyleSheet, TouchableOpacity } from 'react-native'
import * as Speech from 'expo-speech'
import { Volume2, VolumeX } from 'lucide-react-native'
import { useTheme } from '../../context/ThemeContext'

interface SpeechButtonProps {
  text: string | undefined | null
}

/** Reads a text aloud, and stops. */
export function SpeechButton({ text }: SpeechButtonProps) {
  const { colors } = useTheme()
  const [isSpeaking, setIsSpeaking] = useState(false)
  const speakingRef = useRef(false)

  useEffect(() => {
    return () => {
      if (speakingRef.current) {
        Speech.stop()
      }
    }
  }, [])

  const handlePress = async () => {
    if (isSpeaking) {
      await Speech.stop()
      speakingRef.current = false
      setIsSpeaking(false)
      return
    }

    if (!text) return

    speakingRef.current = true
    setIsSpeaking(true)

    Speech.speak(text, {
      language: 'en-US',
      rate: 0.9,
      onDone: () => {
        speakingRef.current = false
        setIsSpeaking(false)
      },
      onError: () => {
        speakingRef.current = false
        setIsSpeaking(false)
      },
    })
  }

  const Icon = isSpeaking ? VolumeX : Volume2

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={!text}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={isSpeaking ? 'Stop Reading' : 'Read Aloud'}
      accessibilityState={{ disabled: !text }}
      style={[styles.button, !text && styles.nothing]}
    >
      <Icon size={22} color={isSpeaking ? colors.primary : colors.textSecondary} />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -11 },
  nothing: { opacity: 0.3 },
})
