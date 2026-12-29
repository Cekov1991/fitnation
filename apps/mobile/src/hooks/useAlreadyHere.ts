import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@fit-nation/shared'
import type { ProgramResource } from '@fit-nation/shared'
import { programIn, workoutIn } from '../lib/alreadyHere'

/**
 * What Home and Plans already loaded, for a page that asks the server for one
 * of them again: it comes in with its words at once, and what the server says
 * takes over when it arrives. Looked up once, when the page opens.
 */
export function useProgramAlreadyHere(programId: number) {
  const queryClient = useQueryClient()
  return useState(() => programIn(queryClient.getQueryData<ProgramResource[]>(queryKeys.programs.all()), programId))[0]
}

export function useWorkoutAlreadyHere(templateId: number) {
  const queryClient = useQueryClient()
  return useState(() =>
    workoutIn(
      [
        queryClient.getQueryData<ProgramResource[]>(queryKeys.programs.all()),
        queryClient.getQueryData<ProgramResource[]>(queryKeys.plans.all()),
        // The list, and every routine that was opened.
        queryClient.getQueriesData<ProgramResource | ProgramResource[]>({ queryKey: queryKeys.routines.all() }).flatMap(([, data]) => data ?? []),
      ],
      templateId
    )
  )[0]
}
