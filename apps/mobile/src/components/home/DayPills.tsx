import { useEffect, useRef } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { Check } from 'lucide-react-native'
import type { WorkoutTemplateResource } from '@fit-nation/shared'
import { SCREEN } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'
import { isWorkoutCompleted } from '../../lib/programOverview'
import { Pill, PILL } from '../ui/Pill'

interface DayPillsProps {
  templates: WorkoutTemplateResource[]
  selectedId: number | null
  /** The one the plan has up next: named in the brand's colour while another day is open. */
  nextId: number | null
  onSelect: (templateId: number) => void
  /** A finished day opens what was done that day. */
  onOpenDone: (sessionId: number) => void
}

/** This week's workouts, one pill a day, over the page's full width. */
export function DayPills({ templates, selectedId, nextId, onSelect, onOpenDone }: DayPillsProps) {
  const { colors } = useTheme()
  const scrollRef = useRef<ScrollView>(null)
  const xOf = useRef<Record<number, number>>({})

  useEffect(() => {
    const x = selectedId == null ? undefined : xOf.current[selectedId]
    if (x !== undefined) scrollRef.current?.scrollTo({ x: Math.max(0, x - 120), animated: true })
  }, [selectedId])

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.edges}
      contentContainerStyle={styles.row}
    >
      {templates.map((template, index) => {
        const done = isWorkoutCompleted(template)
        const label = `Day ${index + 1}`
        return (
          <Pill
            key={template.id}
            label={label}
            spoken={done ? `${label}, done` : undefined}
            selected={template.id === selectedId}
            accent={template.id === nextId}
            outline={done}
            icon={done && template.id !== selectedId ? <Check size={18} color={colors.done} /> : undefined}
            onPress={() => (template.last_completed_session_id ? onOpenDone(template.last_completed_session_id) : onSelect(template.id))}
            onLayout={(e) => {
              xOf.current[template.id] = e.nativeEvent.layout.x
            }}
          />
        )
      })}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  // Days scroll out under the edge of the phone, not under a margin.
  edges: { marginHorizontal: -SCREEN.paddingX, flexGrow: 0 },
  row: { gap: PILL.gap, paddingHorizontal: SCREEN.paddingX },
})
