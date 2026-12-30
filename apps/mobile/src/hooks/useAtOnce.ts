import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { atOnce, type AtOnce } from '../lib/atOnce'

/** `atOnce` for a screen. What can be changed is in the hooks next to this one, one for each kind of thing. */
export function useAtOnce() {
  const queryClient = useQueryClient()
  return useCallback(<Answer>(what: AtOnce<Answer>) => atOnce(queryClient, what), [queryClient])
}
