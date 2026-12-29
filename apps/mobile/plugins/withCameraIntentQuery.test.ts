import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { IMAGE_CAPTURE, addCameraIntentQuery } from './withCameraIntentQuery'

type Manifest = Parameters<typeof addCameraIntentQuery>[0]

const camera = { action: [{ $: { 'android:name': IMAGE_CAPTURE } }] }

/** The <queries> block Expo's template already has: links the app may open in a browser. */
const browsable = {
  action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
  category: [{ $: { 'android:name': 'android.intent.category.BROWSABLE' } }],
  data: [{ $: { 'android:scheme': 'https' } }],
}

function manifest(queries: Manifest['manifest']['queries']): Manifest {
  return { manifest: { $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' }, queries } }
}

describe('addCameraIntentQuery', () => {
  it("adds the camera intent next to the template's queries", () => {
    expect(addCameraIntentQuery(manifest([{ intent: [browsable] }])).manifest.queries).toEqual([
      { intent: [browsable, camera] },
    ])
  })

  it('makes a <queries> block when there is none, and is idempotent', () => {
    const once = addCameraIntentQuery(manifest([]))
    expect(once.manifest.queries).toEqual([{ intent: [camera] }])
    expect(addCameraIntentQuery(once)).toEqual(once)
  })

  it('keeps the rest of the manifest as it was', () => {
    const before = manifest([{ intent: [browsable], package: [{ $: { 'android:name': 'com.example' } }] }])
    const after = addCameraIntentQuery(before)
    expect(after.manifest.$).toEqual(before.manifest.$)
    expect(after.manifest.queries[0].package).toEqual([{ $: { 'android:name': 'com.example' } }])
  })
})

describe('the app config', () => {
  const config = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'app.json'), 'utf8')).expo

  it('registers the plugin', () => {
    expect(config.plugins).toContain('./plugins/withCameraIntentQuery.js')
  })

  // With the permission declared, react-native-webview 13.15 drops the camera
  // until it is granted, and never asks: Scan label would do nothing.
  it('never asks Android for the camera permission', () => {
    expect(config.android.permissions ?? []).not.toContain('android.permission.CAMERA')
  })

  it("explains the camera on iOS, which asks the first time Scan label opens it", () => {
    expect(config.ios.infoPlist.NSCameraUsageDescription).toMatch(/nutrition label/i)
  })
})
