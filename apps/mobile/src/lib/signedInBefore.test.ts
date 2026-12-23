import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = vi.hoisted(() => new Map<string, string>())
const secureStore = vi.hoisted(() => ({
  getItemAsync: vi.fn(async (k: string) => store.get(k) ?? null),
  setItemAsync: vi.fn(async (k: string, v: string) => void store.set(k, v)),
}))
vi.mock('expo-secure-store', () => secureStore)
vi.mock('react', () => ({ useEffect: vi.fn(), useState: vi.fn() }))

/** A fresh module is a fresh launch: the answer is remembered per process. */
async function launch() {
  vi.resetModules()
  return import('./signedInBefore')
}

beforeEach(() => {
  store.clear()
  vi.clearAllMocks()
})

describe('signedInBefore', () => {
  it('is false on a phone nobody has signed in on', async () => {
    const { hasSignedInBefore } = await launch()
    await expect(hasSignedInBefore()).resolves.toBe(false)
  })

  it('is true from the first sign-in on, after a relaunch too', async () => {
    const first = await launch()
    await first.hasSignedInBefore()
    await first.markSignedInBefore()
    await expect(first.hasSignedInBefore()).resolves.toBe(true)

    const second = await launch()
    await expect(second.hasSignedInBefore()).resolves.toBe(true)
  })

  it('writes once, however many times the user is set', async () => {
    const { markSignedInBefore } = await launch()
    await markSignedInBefore()
    await markSignedInBefore()
    expect(secureStore.setItemAsync).toHaveBeenCalledTimes(1)
  })

  it('shows the start screen when the phone cannot say', async () => {
    secureStore.getItemAsync.mockRejectedValueOnce(new Error('locked'))
    const { hasSignedInBefore } = await launch()
    await expect(hasSignedInBefore()).resolves.toBe(false)
  })
})
