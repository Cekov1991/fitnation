import { describe, expect, it } from 'vitest'
import {
  AD_ID_PERMISSION,
  AD_SERVICES_PERMISSIONS,
  STARTER,
  SWITCHED_OFF,
  TRACKING_REASON,
  addMetaAds,
  setMetaAds,
} from './withMetaAds'

type Manifest = Parameters<typeof addMetaAds>[0]

const IDS = { appId: '1234567890', clientToken: 'abc123' }
const NO_IDS = { appId: '', clientToken: '' }

function bareManifest(): Manifest {
  return {
    manifest: {
      $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
      'uses-permission': [{ $: { 'android:name': 'android.permission.INTERNET' } }],
      application: [
        {
          $: { 'android:name': '.MainApplication' },
          provider: [{ $: { 'android:name': 'some.other.Provider' } }],
          'meta-data': [{ $: { 'android:name': 'some.other.value', 'android:value': '1' } }],
        },
      ],
    },
  } as unknown as Manifest
}

interface Entry { $: Record<string, string> }
const app = (m: Manifest) => m.manifest.application![0] as unknown as Record<string, Entry[] | undefined>
const entry = (list: Entry[] | undefined, name: string) => (list ?? []).filter((e) => e.$['android:name'] === name).map((e) => e.$)
const permission = (m: Manifest, name: string) => entry(m.manifest['uses-permission'] as unknown as Entry[], name)
const metaData = (m: Manifest, name: string) => entry(app(m)['meta-data'], name).map((e) => e['android:value'])

describe('addMetaAds', () => {
  it.each([['with ids', IDS], ['without ids', NO_IDS]])('never lets Meta start by itself (%s)', (_when, ids) => {
    const m = addMetaAds(bareManifest(), ids)
    expect(entry(app(m).provider, STARTER)).toEqual([{ 'android:name': STARTER, 'tools:node': 'remove' }])
    expect(entry(app(m).provider, 'some.other.Provider')).toHaveLength(1)
    expect(m.manifest.$['xmlns:tools']).toBe('http://schemas.android.com/tools')
    for (const name of AD_SERVICES_PERMISSIONS) {
      expect(permission(m, name)).toEqual([{ 'android:name': name, 'tools:node': 'remove' }])
    }
  })

  it('writes the ids, and switches off what the kit does by itself', () => {
    const m = addMetaAds(bareManifest(), IDS)
    expect(metaData(m, 'com.facebook.sdk.ApplicationId')).toEqual(['fb1234567890'])
    expect(metaData(m, 'com.facebook.sdk.ClientToken')).toEqual(['abc123'])
    for (const name of SWITCHED_OFF) expect(metaData(m, name)).toEqual(['false'])
    expect(metaData(m, 'some.other.value')).toEqual(['1'])
    expect(permission(m, AD_ID_PERMISSION)).toEqual([])
  })

  it.each([
    ['nothing', {}],
    ['empty values', NO_IDS],
    ['an app id without its token', { appId: '1234567890', clientToken: '' }],
  ])('leaves no advertising ID in an app that has %s', (_what, ids) => {
    const m = addMetaAds(bareManifest(), ids)
    expect(permission(m, AD_ID_PERMISSION)).toEqual([{ 'android:name': AD_ID_PERMISSION, 'tools:node': 'remove' }])
    expect(metaData(m, 'com.facebook.sdk.ApplicationId')).toEqual([])
  })

  it('is idempotent — prebuild may run it over an already-modified manifest', () => {
    const once = addMetaAds(bareManifest(), IDS)
    const before = JSON.stringify(once)
    expect(JSON.stringify(addMetaAds(once, IDS))).toBe(before)
  })
})

describe('setMetaAds', () => {
  it('writes the ids, the reason for the question, and switches off what the kit does by itself', () => {
    expect(setMetaAds({ CFBundleName: 'Fit Nation' }, { ...IDS, name: 'Fit Nation' })).toEqual({
      CFBundleName: 'Fit Nation',
      FacebookAppID: '1234567890',
      FacebookClientToken: 'abc123',
      FacebookDisplayName: 'Fit Nation',
      FacebookAutoLogAppEventsEnabled: false,
      FacebookAdvertiserIDCollectionEnabled: false,
      NSUserTrackingUsageDescription: TRACKING_REASON,
    })
  })

  it('adds nothing without ids, so no question can be asked', () => {
    expect(setMetaAds({ CFBundleName: 'Fit Nation' }, { ...NO_IDS, name: 'Fit Nation' })).toEqual({ CFBundleName: 'Fit Nation' })
  })
})
