import { useState, useEffect, useRef } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { Sparkles } from 'lucide-react-native'
import {
  DEFAULT_TRAINING_STYLES,
  useEquipmentTypes,
  useGenerateDraftSession,
  useProfile,
  selectableEquipment,
  WORKOUT_DURATION_OPTIONS,
} from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { SCREEN } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { Key } from '../../components/ui/Big'
import { Button, BUTTON, useButtonContentColor } from '../../components/ui/Button'
import { Page } from '../../components/ui/Page'
import { PageFooter } from '../../components/ui/PageFooter'
import { PillRow } from '../../components/ui/PillRow'
import { PageTitle, ScreenBar } from '../../components/ui/ScreenHeader'
import { SectionLabel } from '../../components/ui/SectionLabel'
import type { AppScreenProps } from '../../navigation/types'

const PRESETS = [
  { key: 'push', name: 'Push', targetRegions: ['UPPER_PUSH'] },
  { key: 'pull', name: 'Pull', targetRegions: ['UPPER_PULL'] },
  { key: 'legs', name: 'Legs', targetRegions: ['LOWER'] },
  { key: 'upper', name: 'Upper Body', targetRegions: ['UPPER_PUSH', 'UPPER_PULL'] },
  { key: 'lower', name: 'Lower Body', targetRegions: ['LOWER', 'CORE'] },
  { key: 'fullBody', name: 'Full Body', targetRegions: [] },
]

const DURATION_OPTIONS = WORKOUT_DURATION_OPTIONS

type Props = AppScreenProps<'GenerateWorkout'>

export function GenerateWorkoutScreen({ navigation }: Props) {
  const { colors } = useTheme()
  const generateContentColor = useButtonContentColor('primary')
  const { data: profile } = useProfile()
  const generateDraft = useGenerateDraftSession()
  const { data: equipmentTypes = [] } = useEquipmentTypes(DEFAULT_TRAINING_STYLES[0])

  const [selectedPreset, setSelectedPreset] = useState<string | null>(null)
  const [selectedDuration, setSelectedDuration] = useState<number | null>(null)
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([])

  useEffect(() => {
    if (profile?.profile?.workout_duration_minutes) {
      const profileDuration = profile.profile.workout_duration_minutes
      const closest =
        DURATION_OPTIONS.find(opt => opt.value >= profileDuration) ??
        DURATION_OPTIONS[DURATION_OPTIONS.length - 1]
      setSelectedDuration(closest.value)
    } else {
      setSelectedDuration(45)
    }
  }, [profile?.profile?.workout_duration_minutes])

  // Starts on the stored Equipment Selection, once, when both the profile and
  // the chip list are in. A session-only starting point: edits are never saved,
  // and the server does not fall back to the profile, so generate sends it.
  const equipmentSeededRef = useRef(false)
  useEffect(() => {
    if (equipmentSeededRef.current || !profile?.profile || equipmentTypes.length === 0) return
    equipmentSeededRef.current = true
    setSelectedEquipment(selectableEquipment(profile.profile.equipment_types, equipmentTypes))
  }, [profile, equipmentTypes])

  const toggleEquipment = (code: string) => {
    // A tap before the profile loads is the member's choice; the late seed must not overwrite it.
    equipmentSeededRef.current = true
    setSelectedEquipment(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    )
  }

  const handleGenerate = async () => {
    try {
      const preset = selectedPreset ? PRESETS.find(p => p.key === selectedPreset) : null
      const generationParams = {
        target_regions: preset && preset.targetRegions.length > 0 ? preset.targetRegions : undefined,
        duration_minutes: selectedDuration ?? undefined,
        difficulty: profile?.profile?.training_experience ?? undefined,
        equipment_types: selectedEquipment.length > 0 ? selectedEquipment : undefined,
        // Style picker is hidden; every generation is bodybuilding.
        training_styles: [...DEFAULT_TRAINING_STYLES],
      }
      const response = await generateDraft.mutateAsync(generationParams)
      const sessionId = response.data.id
      navigation.navigate('WorkoutPreview', {
        sessionId: sessionId.toString(),
        generationParams,
      })
    } catch (error) {
      console.error('Failed to generate workout:', error)
    }
  }

  return (
    <Page>
      <View style={styles.bar}>
        <ScreenBar onBack={() => navigation.goBack()} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageTitle
          title={
            <>
              <Key>Smart</Key> Workout
            </>
          }
          subtitle="Powered by Fit Nation's Engine"
        />

        <View style={styles.part}>
          <SectionLabel>Quick Select</SectionLabel>
          <PillRow
            options={PRESETS.map((preset) => ({ value: preset.key, label: preset.name }))}
            selected={selectedPreset}
            onSelect={(key) => setSelectedPreset(selectedPreset === key ? null : key)}
          />
          {/* Keeps its place, so that a choice doesn't move what stands under it */}
          <Text style={[styles.hint, { color: colors.textSecondary, opacity: selectedPreset ? 0 : 1 }]}>
            Select a workout type or leave empty for full body
          </Text>
        </View>

        <View style={styles.part}>
          <SectionLabel>Duration</SectionLabel>
          <PillRow options={DURATION_OPTIONS} selected={selectedDuration} onSelect={setSelectedDuration} />
        </View>

        {equipmentTypes.length > 0 && (
          <View style={styles.part}>
            <SectionLabel>Equipment</SectionLabel>
            <PillRow
              multi
              options={equipmentTypes.map((equipment) => ({ value: equipment.code, label: equipment.name }))}
              selected={selectedEquipment}
              onSelect={toggleEquipment}
            />
          </View>
        )}
      </ScrollView>
      <PageFooter>
        <Button
          label="Generate Workout"
          icon={<Sparkles size={BUTTON.md.icon} color={generateContentColor} />}
          loading={generateDraft.isPending}
          disabled={generateDraft.isPending}
          onPress={handleGenerate}
        />
      </PageFooter>
    </Page>
  )
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: SCREEN.paddingX },
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  part: { marginTop: 10, marginBottom: 14 },
  hint: { ...TYPE.second, marginTop: 10 },
})
