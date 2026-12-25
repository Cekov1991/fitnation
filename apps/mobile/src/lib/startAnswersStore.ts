// The start chat's answers, on this phone, from the last question until there
// is an account with a plan made from them: signing up may take a trip to the
// mailbox, and the app can be closed on the way. Best effort: what cannot be
// read back is asked again.
import { useEffect, useSyncExternalStore } from 'react'
import * as SecureStore from 'expo-secure-store'
import { hasPlanAnswers, type StartAnswers } from '../screens/Onboarding/startAnswers'

export const START_ANSWERS_KEY = 'startAnswers'
/** After a week they are a stranger's answers, or outdated ones. */
export const KEEP_ANSWERS_MS = 7 * 24 * 60 * 60 * 1000

/** Undefined until the phone has been read, once per launch. */
let known: StartAnswers | null | undefined
const listeners = new Set<() => void>()

function set(next: StartAnswers | null) {
  if (known === next) return
  known = next
  listeners.forEach((listener) => listener())
}

function parse(raw: string | null, now: number): StartAnswers | null {
  try {
    const { answers, savedAt } = JSON.parse(raw ?? 'null') ?? {}
    const age = now - savedAt
    return answers && hasPlanAnswers(answers) && age >= 0 && age < KEEP_ANSWERS_MS ? answers : null
  } catch {
    return null
  }
}

export async function readStartAnswers(): Promise<StartAnswers | null> {
  if (known === undefined) {
    const raw = await SecureStore.getItemAsync(START_ANSWERS_KEY).catch(() => null)
    // Answers saved or dropped while the read was in flight are newer.
    if (known === undefined) set(parse(raw, Date.now()))
  }
  return known ?? null
}

export async function saveStartAnswers(answers: StartAnswers): Promise<void> {
  set(answers)
  await SecureStore.setItemAsync(START_ANSWERS_KEY, JSON.stringify({ answers, savedAt: Date.now() })).catch(() => {})
}

/** There is a plan, made from these answers or from before them. */
export async function clearStartAnswers(): Promise<void> {
  if (known === null) return
  set(null)
  await SecureStore.deleteItemAsync(START_ANSWERS_KEY).catch(() => {})
}

/** Undefined for a moment on a cold start, then the answers or null. */
export function useStartAnswers(): StartAnswers | null | undefined {
  const value = useSyncExternalStore(subscribe, () => known)
  useEffect(() => {
    if (value === undefined) void readStartAnswers()
  }, [value])
  return value
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
