// Whether Nutrition opened on its day page last time, for the person signed in.
// Then the opening can already show that page's outline; a new member is asked
// a few questions first, and an outline of the day would be the wrong page.
// Best effort: a read that fails opens on a plain page.
import * as SecureStore from 'expo-secure-store'

export const NUTRITION_DAY_KEY = 'nutritionDay'

/** The id of whoever has a day page; undefined until the phone has been read, once per launch. */
let known: string | null | undefined

export async function readNutritionDay(): Promise<void> {
  if (known !== undefined) return
  const stored = await SecureStore.getItemAsync(NUTRITION_DAY_KEY).catch(() => null)
  // What Deficit said while the read was in flight is newer.
  if (known === undefined) known = stored
}

export function hasNutritionDay(userId: number | undefined): boolean {
  return userId !== undefined && known === String(userId)
}

/** Deficit said which page it opened on. */
export async function keepNutritionDay(userId: number | undefined, day: boolean): Promise<void> {
  if (userId === undefined || hasNutritionDay(userId) === day) return
  known = day ? String(userId) : null
  await (day
    ? SecureStore.setItemAsync(NUTRITION_DAY_KEY, String(userId))
    : SecureStore.deleteItemAsync(NUTRITION_DAY_KEY)
  ).catch(() => {})
}
