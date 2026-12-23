// "When's your first workout?" — the half that touches the phone: the record of
// what the person decided (SecureStore) and the reminder the OS holds for it.
// The rules and every sentence are in `firstWorkout.ts`.
//
// Life of a record: created when a first onboarding finishes, filled in on the
// FirstWorkout screen, shown under the dashboard's Start Workout, and deleted
// when the first workout is finished (or on sign-out). Someone without a record
// is never asked anything, so everybody who trained before this existed is left
// alone.
//
// Best effort throughout: a phone that refuses to store or to remind must never
// stand between a new user and their first workout.
import { useEffect, useSyncExternalStore } from 'react'
import * as SecureStore from 'expo-secure-store'
import { newRecord, parseRecord, reminderContent, reminderTime, type FirstWorkoutRecord } from './firstWorkout'
import { cancelReminder, getPermissionStatus, grantPushPermission, scheduleReminder } from './notifications'
import { markPushPromptShown } from './pushPrompt'

export const FIRST_WORKOUT_KEY = 'firstWorkout'

/** Where a tap on the reminder lands: the dashboard, with Start Workout in view. */
const REMINDER_URL = 'fitnation://dashboard'

let current: FirstWorkoutRecord | null = null
const listeners = new Set<() => void>()

function publish(record: FirstWorkoutRecord | null): void {
  current = record
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

async function save(record: FirstWorkoutRecord): Promise<void> {
  publish(record)
  await SecureStore.setItemAsync(FIRST_WORKOUT_KEY, JSON.stringify(record)).catch(() => {})
}

async function dropReminder(record: FirstWorkoutRecord | null): Promise<void> {
  if (record?.notificationId) await cancelReminder(record.notificationId)
}

/** Read this user's record from the phone; anyone else's reads as none. */
export async function loadFirstWorkout(userId: number): Promise<FirstWorkoutRecord | null> {
  const raw = await SecureStore.getItemAsync(FIRST_WORKOUT_KEY).catch(() => null)
  // An answer given while the read was in flight is newer than what it found.
  if (current?.userId !== userId) publish(parseRecord(raw, userId))
  return current
}

/** A first onboarding just finished: from here until the first workout is done, the app asks and reminds. */
export async function beginFirstWorkout(userId: number): Promise<void> {
  await dropReminder(current)
  await save(newRecord(userId))
}

/** The question was on screen. "Decide Later" is an answer too, so it is not asked again full screen. */
export async function markFirstWorkoutAsked(): Promise<void> {
  if (current && !current.asked) await save({ ...current, asked: true })
}

/**
 * Keep the picked time and set the reminder for it, replacing an earlier one.
 * The OS permission prompt belongs here, where the person has just asked to be
 * reminded. Resolves to whether the phone will remind them.
 */
export async function planFirstWorkout(at: number, workoutName: string | null): Promise<boolean> {
  const record = current
  if (!record) return false
  // The plan is worth keeping whatever the phone says about notifications.
  await dropReminder(record)
  await save({ ...record, asked: true, plannedAt: at, notificationId: null })

  const allowed = (await getPermissionStatus()) === 'granted' || (await grantPushPermission())
  // Counts as this week's ask, so the launch explainer does not follow it.
  await markPushPromptShown()
  if (!allowed) return false

  const id = await scheduleReminder({ at: reminderTime(at), ...reminderContent(at, workoutName), url: REMINDER_URL })
  // Signed out, or trained, while the prompt was open: nothing left to remind of.
  if (current?.userId !== record.userId || current.plannedAt !== at) {
    if (id) await cancelReminder(id)
    return false
  }
  await save({ ...current, notificationId: id })
  return id !== null
}

/** A workout has begun: no reminder for it any more. The record stays until one is finished. */
export async function pauseFirstWorkoutReminder(): Promise<void> {
  const record = current
  if (!record || (record.plannedAt === null && record.notificationId === null)) return
  await save({ ...record, asked: true, plannedAt: null, notificationId: null })
  await dropReminder(record)
}

/** The first workout is done, or the person signed out: forget it all. */
export async function clearFirstWorkout(): Promise<void> {
  // Signing out can come before anything on this launch read the record.
  const record = current ?? parseRecord(await SecureStore.getItemAsync(FIRST_WORKOUT_KEY).catch(() => null))
  publish(null)
  await SecureStore.deleteItemAsync(FIRST_WORKOUT_KEY).catch(() => {})
  await dropReminder(record)
}

/** This user's record, live: null for everyone who has no first workout ahead. */
export function useFirstWorkout(userId: number | undefined): FirstWorkoutRecord | null {
  const record = useSyncExternalStore(subscribe, () => current)
  useEffect(() => {
    if (userId !== undefined && current?.userId !== userId) void loadFirstWorkout(userId)
  }, [userId])
  return record && record.userId === userId ? record : null
}
