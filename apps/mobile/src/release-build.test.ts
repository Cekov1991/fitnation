import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

type Plugin = string | [string, { android?: { enableMinifyInReleaseBuilds?: boolean; extraProguardRules?: string } }]

/**
 * What only a store build does. Android release builds are minified, and the
 * minifier drops every method it finds no caller for. A debug build keeps them
 * all, so a feature can work on every test phone and be dead in the store.
 */
describe('the minified Android release build', () => {
  const { plugins } = JSON.parse(
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'app.json'), 'utf8')
  ).expo as { plugins: Plugin[] }
  const build = plugins.find((p): p is Exclude<Plugin, string> => p[0] === 'expo-build-properties')?.[1].android

  // A scheduled notification is saved until its time with Java serialization, whose private
  // writeObject/readObject have no visible caller. expo-notifications (0.32)
  // has a keep rule for them but never hands it to the app's build, so every
  // scheduleNotificationAsync() rejected: the rest timer's own alert, wherever
  // its foreground service cannot run.
  it('keeps what expo-notifications saves a scheduled notification with', () => {
    expect(build?.enableMinifyInReleaseBuilds).toBe(true)
    expect(build?.extraProguardRules).toContain('-keep class expo.modules.notifications.** { *; }')
  })
})
