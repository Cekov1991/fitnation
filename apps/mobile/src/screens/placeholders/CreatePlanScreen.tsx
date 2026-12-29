import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { planSchema, useCreatePlan } from '@fit-nation/shared'
import type { PlanFormData } from '@fit-nation/shared'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { FormPage } from '../../components/ui/FormPage'
import { Toggle } from '../../components/ui/Toggle'
import { showToast } from '../../lib/toast'
import type { AppScreenProps } from '../../navigation/types'

type Props = AppScreenProps<'CreatePlan'>

export function CreatePlanScreen({ navigation }: Props) {
  const createPlan = useCreatePlan()

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PlanFormData>({
    resolver: zodResolver(planSchema),
    defaultValues: { name: '', description: '', is_active: false },
  })

  const isActive = watch('is_active')

  async function onSubmit(data: PlanFormData) {
    try {
      await createPlan.mutateAsync({
        name: data.name,
        description: data.description,
        is_active: data.is_active,
      })
      navigation.navigate('Tabs', { screen: 'Plans' })
    } catch (e: any) {
      showToast(e?.message || 'Failed to create plan', 'error')
    }
  }

  return (
    <FormPage
      title="Create Plan"
      onBack={() => navigation.goBack()}
      footer={
        <Button
          label={isSubmitting ? 'Creating...' : 'Create Plan'}
          loading={isSubmitting}
          onPress={handleSubmit(onSubmit)}
          disabled={isSubmitting}
        />
      }
    >
      <FormField
        control={control}
        name="name"
        label="Plan Name *"
        placeholder="e.g., Bulking Plan"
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
      <Toggle
        label="Active Plan"
        detail="Active plans are highlighted and used as the default when creating workouts."
        value={isActive}
        onChange={(value) => setValue('is_active', value)}
      />
    </FormPage>
  )
}
