import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = new Map<string, string>()
vi.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => store.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void store.set(key, value),
  deleteItemAsync: async (key: string) => void store.delete(key),
}))

/** The module as it is after the app was started again. */
async function relaunch() {
  vi.resetModules()
  return import('./nutritionDay')
}

describe('whether Nutrition opens on the day', () => {
  beforeEach(() => store.clear())

  it('is no for someone new, and yes after Deficit said so, also after a restart', async () => {
    let day = await relaunch()
    await day.readNutritionDay()
    expect(day.hasNutritionDay(7)).toBe(false)
    await day.keepNutritionDay(7, true)
    expect(day.hasNutritionDay(7)).toBe(true)

    day = await relaunch()
    expect(day.hasNutritionDay(7)).toBe(false)
    await day.readNutritionDay()
    expect(day.hasNutritionDay(7)).toBe(true)
  })

  it('is for that person only: someone else on the phone starts with the questions', async () => {
    const day = await relaunch()
    await day.keepNutritionDay(7, true)
    expect(day.hasNutritionDay(8)).toBe(false)
    expect(day.hasNutritionDay(undefined)).toBe(false)
  })

  it('is no again when Deficit opened on the questions', async () => {
    const day = await relaunch()
    await day.keepNutritionDay(7, true)
    await day.keepNutritionDay(7, false)
    expect(day.hasNutritionDay(7)).toBe(false)
    expect(store.size).toBe(0)
  })

  it('keeps what Deficit said while the phone was still being read', async () => {
    const day = await relaunch()
    const reading = day.readNutritionDay()
    await day.keepNutritionDay(7, true)
    await reading
    expect(day.hasNutritionDay(7)).toBe(true)
  })
})
