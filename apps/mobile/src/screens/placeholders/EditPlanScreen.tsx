import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { planSchema, usePlan, useUpdatePlan, useDeletePlan } from '@fit-nation/shared'
import type { PlanFormData } from '@fit-nation/shared'
import { STACK_GAP } from '../../constants/layout'
import { Button, BUTTON, useButtonContentColor } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { FormField } from '../../components/ui/FormField'
import { FormPage } from '../../components/ui/FormPage'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { Toggle } from '../../components/ui/Toggle'
import { Trash2 } from 'lucide-react-native'
import { showToast } from '../../lib/toast'
import type { AppScreenProps } from '../../navigation/types'

type Props = AppScreenProps<'EditPlan'>

export function EditPlanScreen({ route, navigation }: Props) {
  const { planId } = route.params
  const destructiveColor = useButtonContentColor('destructive')
  const { data: plan, isLoading } = usePlan(planId)
  const updatePlan = useUpdatePlan()
  const deletePlan = useDeletePlan()
  const [deleteVisible, setDeleteVisible] = useState(false)

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PlanFormData>({
    resolver: zodResolver(planSchema),
    defaultValues: { name: '', description: '', is_active: false },
  })

  const isActive = watch('is_active')

  useEffect(() => {
    if (plan) {
      reset({
        name: plan.name,
        description: plan.description || '',
        is_active: plan.is_active,
      })
    }
  }, [plan, reset])

  async function onSubmit(data: PlanFormData) {
    try {
      await updatePlan.mutateAsync({
        planId,
        data: { name: data.name, description: data.description, is_active: data.is_active },
      })
      navigation.goBack()
    } catch (e: any) {
      showToast(e?.message || 'Failed to save plan', 'error')
    }
  }

  async function performDelete() {
    try {
      await deletePlan.mutateAsync(planId)
      navigation.goBack()
    } catch (e: any) {
      showToast(e?.message || 'Failed to delete plan', 'error')
    }
  }

  return (
    <>
      <FormPage
        title="Edit Plan"
        onBack={() => navigation.goBack()}
        footer={
          !isLoading && (
            <Button
              label={isSubmitting ? 'Saving...' : 'Save Changes'}
              loading={isSubmitting}
              onPress={handleSubmit(onSubmit)}
              disabled={isSubmitting}
            />
          )
        }
      >
        {isLoading ? (
          <View style={styles.loading}>
            <SkeletonBox height={80} />
            <SkeletonBox height={128} />
            <SkeletonBox height={60} />
          </View>
        ) : (
          <>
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
            <Button
              label="Delete Plan"
              variant="destructive"
              icon={<Trash2 size={BUTTON.md.icon} color={destructiveColor} />}
              style={styles.delete}
              onPress={() => setDeleteVisible(true)}
            />
          </>
        )}
      </FormPage>

      <ConfirmDialog
        visible={deleteVisible}
        onClose={() => setDeleteVisible(false)}
        title="Delete Plan"
        message={`Are you sure you want to delete "${plan?.name}"? This will also delete all workouts in this plan.`}
        confirmLabel="Delete"
        destructive
        onConfirm={performDelete}
      />
    </>
  )
}

const styles = StyleSheet.create({
  loading: { gap: STACK_GAP },
  delete: { marginTop: 28 },
})
