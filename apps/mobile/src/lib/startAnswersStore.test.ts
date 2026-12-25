import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StartAnswers } from '../screens/Onboarding/startAnswers'

const store = vi.hoisted(() => new Map<string, string>())
const secureStore = vi.hoisted(() => ({
  getItemAsync: vi.fn(async (k: string) => store.get(k) ?? null),
  setItemAsync: vi.fn(async (k: string, v: string) => void store.set(k, v)),
  deleteItemAsync: vi.fn(async (k: string) => void store.delete(k)),
}))
vi.mock('expo-secure-store', () => secureStore)
vi.mock('react', () => ({ useEffect: vi.fn(), useSyncExternalStore: vi.fn() }))

const ANSWERS: StartAnswers = {
  unit_system: 'metric',
  fitness_goal: 'strength',
  training_experience: 'beginner',
  training_days_per_week: 3,
  workout_duration_minutes: 45,
  ping: false,
}

/** A fresh module is a fresh launch: the answers are read once per process. */
async function launch() {
  vi.resetModules()
  return import('./startAnswersStore')
}

beforeEach(() => {
  store.clear()
  vi.clearAllMocks()
  vi.useFakeTimers({ now: new Date('2026-12-25T18:00:00') })
})
afterEach(() => void vi.useRealTimers())

describe('the answers of the start chat', () => {
  it('are there after the app was closed on the way to the mailbox', async () => {
    await (await launch()).saveStartAnswers(ANSWERS)
    await expect((await launch()).readStartAnswers()).resolves.toEqual(ANSWERS)
  })

  it('are gone once there is a plan, after a relaunch too', async () => {
    const app = await launch()
    await app.saveStartAnswers(ANSWERS)
    await app.clearStartAnswers()
    await expect(app.readStartAnswers()).resolves.toBeNull()
    await expect((await launch()).readStartAnswers()).resolves.toBeNull()
  })

  it('are dropped without having been read: a sign-in to an account that has its plan', async () => {
    await (await launch()).saveStartAnswers(ANSWERS)
    await (await launch()).clearStartAnswers()
    await expect((await launch()).readStartAnswers()).resolves.toBeNull()
  })

  it('are kept for a week', async () => {
    const { saveStartAnswers, KEEP_ANSWERS_MS } = await launch()
    await saveStartAnswers(ANSWERS)
    vi.advanceTimersByTime(KEEP_ANSWERS_MS - 1)
    await expect((await launch()).readStartAnswers()).resolves.toEqual(ANSWERS)
    vi.advanceTimersByTime(1)
    await expect((await launch()).readStartAnswers()).resolves.toBeNull()
  })

  it('are asked again when what is stored makes no plan, or no sense', async () => {
    const { START_ANSWERS_KEY } = await launch()
    for (const raw of ['not json', 'null', '{}', JSON.stringify({ answers: { unit_system: 'metric' }, savedAt: Date.now() }), JSON.stringify({ answers: ANSWERS })]) {
      store.set(START_ANSWERS_KEY, raw)
      await expect((await launch()).readStartAnswers(), raw).resolves.toBeNull()
    }
  })

  it('a phone that cannot read or write still gets through this launch', async () => {
    secureStore.getItemAsync.mockRejectedValueOnce(new Error('locked'))
    secureStore.setItemAsync.mockRejectedValueOnce(new Error('full'))
    const app = await launch()
    await expect(app.readStartAnswers()).resolves.toBeNull()
    await app.saveStartAnswers(ANSWERS)
    await expect(app.readStartAnswers()).resolves.toEqual(ANSWERS)
  })

  it('a slow read does not bring back what was answered or dropped meanwhile', async () => {
    await (await launch()).saveStartAnswers(ANSWERS)
    const app = await launch()
    const reading = app.readStartAnswers()
    await app.clearStartAnswers()
    await expect(reading).resolves.toBeNull()
  })
})
