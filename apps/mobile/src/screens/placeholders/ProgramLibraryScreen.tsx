import { useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useProgramLibrary, useCloneProgram, useUpdateProgram, useDeleteProgram, startLibraryProgram } from '@fit-nation/shared'
import type { LibraryProgramResource } from '@fit-nation/shared'
import { SCREEN } from '../../constants/layout'
import { PlanHead } from '../../components/plans/PlanHead'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Page } from '../../components/ui/Page'
import { PageTitle, ScreenBar } from '../../components/ui/ScreenHeader'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { showToast } from '../../lib/toast'
import type { AppScreenProps } from '../../navigation/types'

type Props = AppScreenProps<'ProgramLibrary'>

export function ProgramLibraryScreen({ navigation }: Props) {
  const { data: libraryPrograms = [], isLoading, isError, refetch } = useProgramLibrary()
  const cloneProgram = useCloneProgram()
  const updateProgram = useUpdateProgram()
  const deleteProgram = useDeleteProgram()
  const [confirmProgram, setConfirmProgram] = useState<LibraryProgramResource | null>(null)
  const [isCloning, setIsCloning] = useState(false)

  async function handleStartProgram() {
    if (!confirmProgram) return
    setIsCloning(true)
    // Clone then activate as one named action (0026): a clone left inactive by a
    // failed activate is removed again, and a clone with no id is not "done".
    const outcome = await startLibraryProgram(
      {
        cloneProgram: async id => ((await cloneProgram.mutateAsync(id)) as any)?.data,
        activateProgram: id => updateProgram.mutateAsync({ programId: id, data: { is_active: true } }),
        deleteProgram: id => deleteProgram.mutateAsync(id),
      },
      { programId: confirmProgram.id }
    )
    setIsCloning(false)
    if (outcome.ok) {
      setConfirmProgram(null)
      navigation.goBack()
      return
    }
    showToast(
      outcome.failed === 'clone'
        ? "Couldn't add that program."
        : outcome.compensated
          ? "Couldn't activate the program, so it was not added."
          : 'The program was added but not activated — activate it from your programs.',
      'error'
    )
  }

  return (
    <Page>
      <View style={styles.bar}>
        <ScreenBar onBack={() => navigation.goBack()} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageTitle
          title="Program Library"
          subtitle="Browse professionally designed programs from your gym. Start a program to add it to your collection and set it as your active program."
        />

        {isLoading ? (
          <View style={styles.loading}>
            <SkeletonBox height={240} />
            <SkeletonBox height={240} />
          </View>
        ) : isError ? (
          <ErrorState message="Failed to load programs" onRetry={() => refetch()} />
        ) : libraryPrograms.length === 0 ? (
          <EmptyState
            variant="inline"
            title="No programs in the library"
            description="Your gym hasn't published any programs yet."
          />
        ) : (
          <View style={styles.programs}>
            {(libraryPrograms as LibraryProgramResource[]).map((program) => (
              <PlanHead
                key={program.id}
                name={program.name}
                meta={[
                  `${program.duration_weeks} weeks`,
                  program.workout_templates && `${program.workout_templates.length} workouts`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                description={program.description || 'No description.'}
                cover={program.cover_image}
              >
                <Button label="View Program" variant="secondary" onPress={() => setConfirmProgram(program)} style={styles.view} />
              </PlanHead>
            ))}
          </View>
        )}
      </ScrollView>

      <ConfirmDialog
        visible={!!confirmProgram}
        onClose={() => !isCloning && setConfirmProgram(null)}
        title="Start Program"
        message={`Start "${confirmProgram?.name}"? This will add the program to your collection and set it as your active program.`}
        confirmLabel={isCloning ? 'Starting...' : 'Start'}
        onConfirm={handleStartProgram}
      />
    </Page>
  )
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: SCREEN.paddingX },
  content: { flexGrow: 1, paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  loading: { gap: 24 },
  programs: { marginTop: 4 },
  view: { marginTop: 14 },
})
