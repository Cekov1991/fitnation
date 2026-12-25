// Config plugin: tell Play which phone features the app can do without. Play
// also reads requirements between the lines: an activity locked to portrait
// means "needs a portrait screen", and netinfo's wifi-state permission means
// "needs wifi". It then hides the app from every device that lacks them, 7 at
// the pre-review check of 22 November 2026. Naming a feature with
// required="false" takes that back; nothing changes on the devices that have
// it. `android/` is generated (CNG), so the entries must come from here.
// Registered in app.json `plugins`.
// https://developer.android.com/guide/topics/manifest/uses-feature-element
const { withAndroidManifest } = require('expo/config-plugins')

const OPTIONAL_FEATURES = ['android.hardware.screen.portrait', 'android.hardware.wifi']

/** @typedef {import('expo/config-plugins').AndroidConfig.Manifest.AndroidManifest} AndroidManifest */

/**
 * Pure manifest mutation, exported for tests. Every feature in the list ends
 * up declared once, as not required. Idempotent.
 * @param {AndroidManifest} androidManifest
 * @returns {AndroidManifest}
 */
function markFeaturesOptional(androidManifest) {
  const manifest = androidManifest.manifest
  const others = (manifest['uses-feature'] ?? []).filter((feature) => !OPTIONAL_FEATURES.includes(feature.$['android:name'] ?? ''))
  /** @type {NonNullable<AndroidManifest['manifest']['uses-feature']>} */
  const optional = OPTIONAL_FEATURES.map((name) => ({ $: { 'android:name': name, 'android:required': 'false' } }))
  return { ...androidManifest, manifest: { ...manifest, 'uses-feature': [...others, ...optional] } }
}

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withOptionalFeatures = (config) =>
  withAndroidManifest(config, (config) => {
    config.modResults = markFeaturesOptional(config.modResults)
    return config
  })

module.exports = withOptionalFeatures
module.exports.markFeaturesOptional = markFeaturesOptional
module.exports.OPTIONAL_FEATURES = OPTIONAL_FEATURES
