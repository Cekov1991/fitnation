import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useCreateTemplate, usePlans } from '@fit-nation/shared'
import type { PlanResource } from '@fit-nation/shared'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { FormPage } from '../../components/ui/FormPage'
import { FIELD } from '../../components/ui/Input'
import { OptionSheet } from '../../components/ui/OptionSheet'
import { SelectField } from '../../components/ui/SelectField'
import { SectionLabel } from '../../components/ui/SectionLabel'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { showToast } from '../../lib/toast'
import type { AppScreenProps } from '../../navigation/types'

const workoutFormSchema = z.object({
  name: z.string().min(1, 'Workout name is required').max(100, 'Name too long'),
  description: z.string().max(500, 'Description too long').optional(),
})
type WorkoutFormData = z.infer<typeof workoutFormSchema>

type Props = AppScreenProps<'CreateWorkout'>

export function CreateWorkoutScreen({ navigation, route }: Props) {
  const { data: plans = [], isLoading: isPlansLoading } = usePlans()
  const createTemplate = useCreateTemplate()
  const [choosingPlan, setChoosingPlan] = useState(false)
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null)

  const preselectedPlanId = route.params?.planId ?? null

  const activePlan = (plans as PlanResource[]).find((p) => p.is_active)

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<WorkoutFormData>({
    resolver: zodResolver(workoutFormSchema),
    defaultValues: { name: '', description: '' },
  })

  const planId = preselectedPlanId ?? selectedPlanId ?? activePlan?.id ?? null
  const planName = (plans as PlanResource[]).find((p) => p.id === planId)?.name

  async function onSubmit(data: WorkoutFormData) {
    if (!planId) {
      showToast('Please select a plan first.', 'error')
      return
    }
    try {
      const result = await createTemplate.mutateAsync({
        plan_id: planId,
        name: data.name,
        description: data.description,
      })
      const templateId = (result as any)?.data?.id ?? (result as any)?.id
      if (templateId) {
        navigation.replace('ManageExercises', { templateId })
      } else {
        navigation.goBack()
      }
    } catch (e: any) {
      showToast(e?.message || 'Failed to create workout', 'error')
    }
  }

  return (
    <>
      <FormPage
        title="Create Workout"
        onBack={() => navigation.goBack()}
        footer={
          <Button
            label={isSubmitting ? 'Creating...' : 'Create Workout'}
            loading={isSubmitting}
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          />
        }
      >
        {/* Not for someone who comes from a plan */}
        {!preselectedPlanId && (
          <View style={styles.plan}>
            <SectionLabel>Plan *</SectionLabel>
            {isPlansLoading ? (
              <SkeletonBox height={FIELD.minHeight} />
            ) : (
              <SelectField
                label="Plan"
                value={planName}
                placeholder="Select a plan"
                disabled={plans.length === 0}
                onPress={() => setChoosingPlan(true)}
              />
            )}
          </View>
        )}
        <FormField
          control={control}
          name="name"
          label="Workout Name *"
          placeholder="e.g., Push Day"
          error={errors.name?.message}
        />
        <FormField
          control={control}
          name="description"
          label="Description"
          placeholder="Optional description"
          multiline
          error={errors.description?.message}
        />
      </FormPage>

      <OptionSheet
        visible={choosingPlan}
        onClose={() => setChoosingPlan(false)}
        title="Plan"
        options={(plans as PlanResource[]).map((p) => ({ value: p.id, label: p.name }))}
        selected={planId}
        onSelect={setSelectedPlanId}
      />
    </>
  )
}

const styles = StyleSheet.create({
  plan: { marginBottom: 18 },
})
