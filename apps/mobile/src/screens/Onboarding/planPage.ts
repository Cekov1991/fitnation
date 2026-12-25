import type { WorkoutTemplateResource } from '@fit-nation/shared'
import { shortWorkoutName } from '../../lib/programOverview'

/** The finished plan, as the last page of the start shows it: its first week and its length. */
export interface PlanPage {
  weeks: number
  days: PlanDay[]
}

export interface PlanDay {
  templateId: number
  /** "Day 1: Upper Body" */
  title: string
  /** The muscles it trains most, in the order the workout does: "Chest, back, shoulders". */
  muscles: string
  image: string | null
}

const MUSCLES_SHOWN = 4
/** "Full Body (Push)": the muscles under it say that better, and the chat just said "Full Body". */
const FOCUS = /\s*\([^)]*\)$/

/** Null when the answer holds no workouts: there is nothing to show, so the page is skipped. */
export function planPage(templates: WorkoutTemplateResource[] | null | undefined): PlanPage | null {
  if (!templates?.length) return null
  const first = Math.min(...templates.map((t) => t.week_number))
  const days = templates
    .filter((t) => t.week_number === first)
    .sort((a, b) => a.order_index - b.order_index)
    .map((t, i): PlanDay => {
      const exercises = [...(t.exercises ?? [])].sort((a, b) => (a.pivot?.order ?? 0) - (b.pivot?.order ?? 0))
      return {
        templateId: t.id,
        title: `Day ${i + 1}: ${shortWorkoutName(t.name).replace(FOCUS, '')}`,
        muscles: musclesLine(exercises.flatMap((e) => (e.muscle_groups ?? []).filter((m) => m.is_primary).map((m) => m.name))),
        image: exercises.find((e) => e.image)?.image ?? null,
      }
    })
  return { weeks: Math.max(...templates.map((t) => t.week_number)), days }
}

/** Each muscle once; the list reads as a sentence, so only its first word has a capital. */
function musclesLine(names: string[]): string {
  const line = [...new Set(names)].slice(0, MUSCLES_SHOWN).join(', ').toLowerCase()
  return line.charAt(0).toUpperCase() + line.slice(1)
}
