import { privacyPolicy } from '@fit-nation/legal'
import { describe, expect, it } from 'vitest'
import { AD_TRACKING_MIN_AGE, adTracking, type AdTrackingInput } from './adTracking'

const US_ANDROID: AdTrackingInput = { available: true, timeZone: 'America/Chicago', turnedOff: false, age: 30, answer: 'no-question' }

describe('adTracking', () => {
  it.each<[string, Partial<AdTrackingInput>, string]>([
    ['an Android phone in the US', {}, 'full'],
    ['an iPhone in the US that has not been asked', { answer: 'not-asked' }, 'anonymous'],
    ['an iPhone in the US after a yes', { answer: 'yes' }, 'full'],
    ['an iPhone in the US after a no', { answer: 'no' }, 'anonymous'],
    ['someone whose age we do not know yet', { age: null }, 'full'],
    ['someone of 18', { age: 18 }, 'full'],
    ['someone of 17', { age: 17 }, 'off'],
    ['someone of 17 who said yes', { age: 17, answer: 'yes' }, 'off'],
    ['someone who turned it off', { turnedOff: true, answer: 'yes' }, 'off'],
    ['a phone in Skopje', { timeZone: 'Europe/Skopje', answer: 'yes' }, 'off'],
    ['a phone that does not say where it is', { timeZone: null }, 'off'],
    ['a build without Meta’s ids', { available: false }, 'off'],
  ])('%s', (_who, change, expected) => {
    expect(adTracking({ ...US_ANDROID, ...change })).toBe(expected)
  })
})

it('uses the age the privacy policy names', () => {
  expect(JSON.stringify(privacyPolicy)).toContain(`younger than ${AD_TRACKING_MIN_AGE}`)
})
