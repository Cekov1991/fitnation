import { useMemo } from 'react'
import { plansApi, programsApi, queryKeys, templatesApi } from '@fit-nation/shared'
import type { PlanResource, WorkoutTemplateResource } from '@fit-nation/shared'
import { change } from '../lib/atOnce'
import { useAtOnce } from './useAtOnce'

const TRY_AGAIN = 'Check your connection and try again.'

interface Named {
  id: number
  name: string
}

/** One of a kind is active at a time: setting one active switches off the one that was. */
const activate = (id: number, isActive: boolean) => (plans: PlanResource[]) => {
  const type = plans.find((plan) => plan.id === id)?.type
  return plans.map((plan) =>
    plan.id === id ? { ...plan, is_active: isActive } : isActive && plan.is_active && plan.type === type ? { ...plan, is_active: false } : plan
  )
}

const without = (id: number) => <R extends { id: number }>(rows: R[]) => rows.filter((row) => row.id !== id)

/** Changes to plans, programs and the workouts in them, from the lists and from their own pages. */
export function usePlanChanges() {
  const atOnce = useAtOnce()
  return useMemo(() => {
    const plans = queryKeys.plans.all()
    const programs = queryKeys.programs.all()
    const planner = queryKeys.planner.all()

    const savePlan = (planId: number, data: { name: string; description: string; is_active: boolean }) => {
      const { is_active, ...words } = data
      return atOnce({
        changes: [
          change<PlanResource[]>(plans, (all) =>
            activate(planId, is_active)(all).map((plan) => (plan.id === planId ? { ...plan, ...words } : plan))
          ),
          change<PlanResource>(queryKeys.plans.detail(planId), (plan) => ({ ...plan, ...data })),
        ],
        ask: () => plansApi.updatePlan(planId, data),
        refetch: [plans],
        failed: `Couldn't save ${data.name}. ${TRY_AGAIN}`,
      })
    }

    /** `name` and `description` of a workout, wherever it is listed. */
    const workouts = (to: (all: WorkoutTemplateResource[]) => WorkoutTemplateResource[]) =>
      change<PlanResource[]>(plans, (all) =>
        all.map((plan) => (plan.workout_templates ? { ...plan, workout_templates: to(plan.workout_templates) } : plan))
      )

    return {
      savePlan,
      togglePlan: (plan: PlanResource) =>
        savePlan(plan.id, { name: plan.name, description: plan.description || '', is_active: !plan.is_active }),
      deletePlan: ({ id, name }: Named) =>
        atOnce({
          changes: [change<PlanResource[]>(plans, without(id))],
          ask: () => plansApi.deletePlan(id),
          refetch: [plans, planner],
          failed: `Couldn't delete ${name}. ${TRY_AGAIN}`,
        }),
      toggleProgram: ({ id, name, is_active }: PlanResource) =>
        atOnce({
          changes: [change<PlanResource[]>(programs, activate(id, !is_active))],
          ask: () => programsApi.updateProgram(id, { is_active: !is_active }),
          refetch: [programs],
          failed: `Couldn't change ${name}. ${TRY_AGAIN}`,
        }),
      deleteProgram: ({ id, name }: Named) =>
        atOnce({
          changes: [change<PlanResource[]>(programs, without(id))],
          ask: () => programsApi.deleteProgram(id),
          refetch: [programs],
          failed: `Couldn't delete ${name}. ${TRY_AGAIN}`,
        }),
      saveWorkout: (templateId: number, data: { name: string; description: string }) =>
        atOnce({
          changes: [
            workouts((all) => all.map((workout) => (workout.id === templateId ? { ...workout, ...data } : workout))),
            change<WorkoutTemplateResource>(queryKeys.templates.detail(templateId), (workout) => ({ ...workout, ...data })),
          ],
          ask: () => templatesApi.updateTemplate(templateId, data),
          refetch: [queryKeys.templates.all(), plans, planner],
          failed: `Couldn't save ${data.name}. ${TRY_AGAIN}`,
        }),
      deleteWorkout: ({ id, name }: Named) =>
        atOnce({
          changes: [workouts(without(id))],
          ask: () => templatesApi.deleteTemplate(id),
          refetch: [queryKeys.templates.all(), plans, planner],
          failed: `Couldn't delete ${name}. ${TRY_AGAIN}`,
        }),
    }
  }, [atOnce])
}
