// Config plugin for Meta's ad kit (modules/meta-ads). `ios/` and `android/` are
// generated (CNG), so Meta's ids must come from here. Registered in app.json
// `plugins`, with the two values from Meta's dashboard:
//
//   ["./modules/meta-ads/plugin/withMetaAds.js", { "appId": "1234", "clientToken": "abcd" }]
//
// Both end up readable in every copy of the app, so they are no secrets. While
// they are empty the kit has nothing to report to: `isConfigured` is false, no
// question is asked and Google Play sees no advertising ID.
//
// Before they go in, in Meta's dashboard: "Log in-app events automatically" off
// for both the iPhone and the Android app, and Automatic Advanced Matching off.
// Those are stronger than the switches below, and the privacy policy says we
// don't do that. Why it is built this way: docs/adr/0005.
const { withAndroidManifest, withInfoPlist, AndroidConfig } = require('expo/config-plugins')

// Meta's own starter: runs before the app does and asks Meta for its settings,
// on every phone in the world. The kit may only run in the US.
const STARTER = 'com.facebook.internal.FacebookInitProvider'
const APP_ID = 'com.facebook.sdk.ApplicationId'
const CLIENT_TOKEN = 'com.facebook.sdk.ClientToken'
// What the kit would do by itself. The app reports by hand.
const SWITCHED_OFF = [
  'com.facebook.sdk.AutoInitEnabled',
  'com.facebook.sdk.AutoLogAppEventsEnabled',
  'com.facebook.sdk.AdvertiserIDCollectionEnabled',
]
// Comes with the kit. Google Play asks what an app that has it uses it for.
const AD_ID_PERMISSION = 'com.google.android.gms.permission.AD_ID'
// Android's own ad services, which the kit asks for as well: interests, audiences
// and a second way to count. Nothing here needs them.
const AD_SERVICES_PERMISSIONS = [
  'android.permission.ACCESS_ADSERVICES_AD_ID',
  'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
  'android.permission.ACCESS_ADSERVICES_CUSTOM_AUDIENCE',
  'android.permission.ACCESS_ADSERVICES_TOPICS',
]

/** Under Apple's own question, "Allow Fit Nation to track your activity across other companies' apps and websites?" */
const TRACKING_REASON =
  'We advertise on Facebook and Instagram. If you allow it, Meta can tell which of our ads brought you here. We never share your workouts, your body data or your food.'

/** @typedef {import('expo/config-plugins').AndroidConfig.Manifest.AndroidManifest} AndroidManifest */
/** @typedef {{ appId?: string, clientToken?: string }} MetaIds */

/** @param {MetaIds} ids */
const isConfigured = ({ appId, clientToken }) => Boolean(appId && clientToken)

/**
 * Pure manifest mutation, exported for tests. Idempotent.
 * @param {AndroidManifest} manifest
 * @param {MetaIds} ids
 * @returns {AndroidManifest}
 */
function addMetaAds(manifest, ids) {
  AndroidConfig.Manifest.ensureToolsAvailable(manifest)
  const app = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest)

  /** @type {{ provider?: any[] }} */
  const parts = app
  parts.provider = [
    ...(parts.provider ?? []).filter((p) => p.$?.['android:name'] !== STARTER),
    { $: { 'android:name': STARTER, 'tools:node': 'remove' } },
  ]
  AndroidConfig.Permissions.addBlockedPermissions(manifest, AD_SERVICES_PERMISSIONS)

  if (!isConfigured(ids)) {
    AndroidConfig.Permissions.addBlockedPermissions(manifest, [AD_ID_PERMISSION])
    return manifest
  }
  // Meta refuses a bare number here; "fb" in front is its own way out.
  AndroidConfig.Manifest.addMetaDataItemToMainApplication(app, APP_ID, `fb${ids.appId}`)
  AndroidConfig.Manifest.addMetaDataItemToMainApplication(app, CLIENT_TOKEN, String(ids.clientToken))
  for (const name of SWITCHED_OFF) AndroidConfig.Manifest.addMetaDataItemToMainApplication(app, name, 'false')
  return manifest
}

/**
 * Pure Info.plist mutation, exported for tests.
 * @param {Record<string, any>} infoPlist
 * @param {MetaIds & { name: string }} ids
 * @returns {Record<string, any>}
 */
function setMetaAds(infoPlist, { name, ...ids }) {
  if (!isConfigured(ids)) return infoPlist
  return {
    ...infoPlist,
    FacebookAppID: ids.appId,
    FacebookClientToken: ids.clientToken,
    FacebookDisplayName: name,
    FacebookAutoLogAppEventsEnabled: false,
    FacebookAdvertiserIDCollectionEnabled: false,
    NSUserTrackingUsageDescription: TRACKING_REASON,
  }
}

/** @type {import('expo/config-plugins').ConfigPlugin<MetaIds | void>} */
const withMetaAds = (config, ids) => {
  const given = ids ?? {}
  config = withAndroidManifest(config, (config) => {
    config.modResults = addMetaAds(config.modResults, given)
    return config
  })
  return withInfoPlist(config, (config) => {
    config.modResults = setMetaAds(config.modResults, { ...given, name: config.name })
    return config
  })
}

module.exports = withMetaAds
module.exports.addMetaAds = addMetaAds
module.exports.setMetaAds = setMetaAds
module.exports.STARTER = STARTER
module.exports.SWITCHED_OFF = SWITCHED_OFF
module.exports.AD_ID_PERMISSION = AD_ID_PERMISSION
module.exports.AD_SERVICES_PERMISSIONS = AD_SERVICES_PERMISSIONS
module.exports.TRACKING_REASON = TRACKING_REASON
