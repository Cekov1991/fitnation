import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { markFeaturesOptional } from './withOptionalFeatures'

type Manifest = Parameters<typeof markFeaturesOptional>[0]
type Features = Manifest['manifest']['uses-feature']

const feature = (name: string, required: 'true' | 'false') => ({ $: { 'android:name': name, 'android:required': required } })
const manifest = (features?: Features): Manifest => ({
  manifest: { $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' }, queries: [], 'uses-feature': features },
})
const optional = [feature('android.hardware.screen.portrait', 'false'), feature('android.hardware.wifi', 'false')]

describe('markFeaturesOptional', () => {
  it('declares both as not required when the manifest names no feature', () => {
    expect(markFeaturesOptional(manifest()).manifest['uses-feature']).toEqual(optional)
  })

  it('overrules one that was required, keeps the others, and is idempotent', () => {
    const camera = feature('android.hardware.camera', 'false')
    const once = markFeaturesOptional(manifest([feature('android.hardware.wifi', 'true'), camera]))
    expect(once.manifest['uses-feature']).toEqual([camera, ...optional])
    expect(markFeaturesOptional(once)).toEqual(once)
  })
})

describe('the app config', () => {
  const config = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'app.json'), 'utf8')).expo

  it('registers the plugin', () => {
    expect(config.plugins).toContain('./plugins/withOptionalFeatures.js')
  })
})
