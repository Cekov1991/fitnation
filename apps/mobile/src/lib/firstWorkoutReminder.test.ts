import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = vi.hoisted(() => new Map<string, string>())
vi.mock('expo-secure-store', () => ({
  getItemAsync: vi.fn(async (k: string) => store.get(k) ?? null),
  setItemAsync: vi.fn(async (k: string, v: string) => void store.set(k, v)),
  deleteItemAsync: vi.fn(async (k: string) => void store.delete(k)),
}))
vi.mock('react', () => ({ useEffect: vi.fn(), useSyncExternalStore: vi.fn() }))

const phone = vi.hoisted(() => ({
  getPermissionStatus: vi.fn(async () => 'undetermined'),
  grantPushPermission: vi.fn(async () => true),
  scheduleReminder: vi.fn(async (): Promise<string | null> => 'reminder-1'),
  cancelReminder: vi.fn(async (_id: string) => {}),
}))
vi.mock('./notifications', () => phone)
const prompt = vi.hoisted(() => ({ markPushPromptShown: vi.fn(async () => {}) }))
vi.mock('./pushPrompt', () => prompt)

import { newRecord, reminderContent, reminderTime } from './firstWorkout'
import {
  FIRST_WORKOUT_KEY,
  beginFirstWorkout,
  clearFirstWorkout,
  loadFirstWorkout,
  markFirstWorkoutAsked,
  pauseFirstWorkoutReminder,
  planFirstWorkout,
} from './firstWorkoutReminder'

const USER = 7
const AT = new Date(2026, 11, 24, 18).getTime()
const LATER = new Date(2026, 11, 26, 9).getTime()
const stored = () => JSON.parse(store.get(FIRST_WORKOUT_KEY) ?? 'null')

beforeEach(async () => {
  await clearFirstWorkout()
  store.clear()
  vi.clearAllMocks()
  phone.getPermissionStatus.mockResolvedValue('undetermined')
  phone.grantPushPermission.mockResolvedValue(true)
  phone.scheduleReminder.mockResolvedValue('reminder-1')
})

describe('the first workout on this phone', () => {
  it('starts when onboarding finishes and survives a relaunch', async () => {
    await beginFirstWorkout(USER)
    expect(stored()).toEqual(newRecord(USER))
    await expect(loadFirstWorkout(USER)).resolves.toEqual(newRecord(USER))
  })

  it('does not exist for someone who never got one: nothing is stored, nothing asked', async () => {
    await expect(loadFirstWorkout(USER)).resolves.toBeNull()
    await markFirstWorkoutAsked()
    await expect(planFirstWorkout(AT, 'Push Day')).resolves.toBe(false)
    await pauseFirstWorkoutReminder()
    expect(store.size).toBe(0)
    expect(phone.grantPushPermission).not.toHaveBeenCalled()
  })

  it('remembers that the question was asked', async () => {
    await beginFirstWorkout(USER)
    await markFirstWorkoutAsked()
    expect(stored()).toEqual({ ...newRecord(USER), asked: true })
  })
})

describe('planning it', () => {
  beforeEach(() => beginFirstWorkout(USER))

  it('asks the phone for permission, then sets the reminder an hour before', async () => {
    await expect(planFirstWorkout(AT, 'Push Day')).resolves.toBe(true)
    expect(phone.grantPushPermission).toHaveBeenCalledTimes(1)
    expect(phone.scheduleReminder).toHaveBeenCalledWith(
      expect.objectContaining({ at: reminderTime(AT), ...reminderContent(AT, 'Push Day'), url: 'fitnation://dashboard' }),
    )
    expect(stored()).toEqual({ userId: USER, asked: true, plannedAt: AT, notificationId: 'reminder-1' })
    // The weekly explainer does not follow on the next launch.
    expect(prompt.markPushPromptShown).toHaveBeenCalled()
  })

  it('does not ask again once allowed', async () => {
    phone.getPermissionStatus.mockResolvedValue('granted')
    await expect(planFirstWorkout(AT, 'Push Day')).resolves.toBe(true)
    expect(phone.grantPushPermission).not.toHaveBeenCalled()
  })

  it('keeps the plan when notifications are refused, and says there is no reminder', async () => {
    phone.grantPushPermission.mockResolvedValue(false)
    await expect(planFirstWorkout(AT, 'Push Day')).resolves.toBe(false)
    expect(phone.scheduleReminder).not.toHaveBeenCalled()
    expect(stored()).toEqual({ userId: USER, asked: true, plannedAt: AT, notificationId: null })
  })

  it('keeps the plan when the phone will not schedule', async () => {
    phone.scheduleReminder.mockResolvedValue(null)
    await expect(planFirstWorkout(AT, 'Push Day')).resolves.toBe(false)
    expect(stored().plannedAt).toBe(AT)
  })

  it('replaces the earlier reminder when the time changes', async () => {
    await planFirstWorkout(AT, 'Push Day')
    phone.scheduleReminder.mockResolvedValue('reminder-2')
    await planFirstWorkout(LATER, 'Push Day')
    expect(phone.cancelReminder).toHaveBeenCalledWith('reminder-1')
    expect(stored()).toEqual({ userId: USER, asked: true, plannedAt: LATER, notificationId: 'reminder-2' })
  })

  it('leaves no reminder behind when the person signs out while the prompt is open', async () => {
    phone.grantPushPermission.mockImplementation(async () => {
      await clearFirstWorkout()
      return true
    })
    await expect(planFirstWorkout(AT, 'Push Day')).resolves.toBe(false)
    expect(phone.cancelReminder).toHaveBeenCalledWith('reminder-1')
    expect(store.size).toBe(0)
  })
})

describe('training', () => {
  beforeEach(async () => {
    await beginFirstWorkout(USER)
    await planFirstWorkout(AT, 'Push Day')
    vi.clearAllMocks()
  })

  it('starting any workout drops the reminder but keeps asking until one is finished', async () => {
    await pauseFirstWorkoutReminder()
    expect(phone.cancelReminder).toHaveBeenCalledWith('reminder-1')
    expect(stored()).toEqual({ userId: USER, asked: true, plannedAt: null, notificationId: null })
  })

  it('finishing one ends it', async () => {
    await clearFirstWorkout()
    expect(phone.cancelReminder).toHaveBeenCalledWith('reminder-1')
    expect(store.size).toBe(0)
    await expect(loadFirstWorkout(USER)).resolves.toBeNull()
  })
})

it('signing out right after a relaunch still cancels the reminder it finds stored', async () => {
  store.set(FIRST_WORKOUT_KEY, JSON.stringify({ userId: USER, asked: true, plannedAt: AT, notificationId: 'reminder-9' }))
  await clearFirstWorkout()
  expect(phone.cancelReminder).toHaveBeenCalledWith('reminder-9')
  expect(store.size).toBe(0)
})
