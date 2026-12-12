// Config plugin for Nutrition's Scan label (app #113). Deficit's photo button
// is an <input type="file" capture>, which react-native-webview answers with
// the phone's own camera app (the camera intent), so the app needs no camera
// permission. Declaring android.permission.CAMERA would even stop it: then
// react-native-webview 13.15 drops the camera until the permission is granted,
// and never asks for it. Before it opens the camera app it checks
// resolveActivity(), which from Android 11 only finds one when the manifest
// lists the intent in <queries>. `android/` is generated (CNG), so the entry
// must come from here. Registered in app.json `plugins`.
const { withAndroidManifest } = require('expo/config-plugins')

const IMAGE_CAPTURE = 'android.media.action.IMAGE_CAPTURE'

/** @typedef {import('expo/config-plugins').AndroidConfig.Manifest.AndroidManifest} AndroidManifest */

/**
 * Pure manifest mutation, exported for tests. Adds the camera intent to the
 * first <queries> block, or a new block when there is none. Idempotent.
 * @param {AndroidManifest} androidManifest
 * @returns {AndroidManifest}
 */
function addCameraIntentQuery(androidManifest) {
  const manifest = androidManifest.manifest
  const queries = manifest.queries && manifest.queries.length > 0 ? manifest.queries : [{}]
  const declared = queries.some((query) =>
    (query.intent ?? []).some((intent) => (intent.action ?? []).some((action) => action.$['android:name'] === IMAGE_CAPTURE))
  )
  if (declared) return { ...androidManifest, manifest: { ...manifest, queries } }

  const [first, ...rest] = queries
  const intent = { action: [{ $: { 'android:name': IMAGE_CAPTURE } }] }
  return {
    ...androidManifest,
    manifest: { ...manifest, queries: [{ ...first, intent: [...(first.intent ?? []), intent] }, ...rest] },
  }
}

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withCameraIntentQuery = (config) =>
  withAndroidManifest(config, (config) => {
    config.modResults = addCameraIntentQuery(config.modResults)
    return config
  })

module.exports = withCameraIntentQuery
module.exports.addCameraIntentQuery = addCameraIntentQuery
module.exports.IMAGE_CAPTURE = IMAGE_CAPTURE
