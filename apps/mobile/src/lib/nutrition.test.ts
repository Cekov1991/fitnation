import { describe, expect, it } from 'vitest'
import {
  NUTRITION_UNAVAILABLE,
  REOPEN_GUARD_MS,
  nutritionLink,
  originOf,
  parseNutritionMessage,
  reopensAfterExpiry,
  showsNutrition,
  staysInside,
} from './nutrition'

const DEFICIT = 'https://deficit.fitnation.mk'

describe('the Nutrition row (ADR 0004: fail-closed)', () => {
  it('shows only when the server says true', () => {
    expect(showsNutrition({ nutrition: true })).toBe(true)
    expect(showsNutrition({ nutrition: false })).toBe(false)
  })

  it('stays hidden for a payload without the field, and with no user', () => {
    expect(showsNutrition({})).toBe(false)
    expect(showsNutrition(undefined)).toBe(false)
    expect(showsNutrition(null)).toBe(false)
  })
})

describe("the phone's look on Deficit's link", () => {
  it('adds the theme to the code', () => {
    expect(nutritionLink(`${DEFICIT}/fitnation/login?code=abc123`, 'dark')).toBe(
      `${DEFICIT}/fitnation/login?code=abc123&theme=dark`
    )
    expect(nutritionLink(`${DEFICIT}/fitnation/login?code=abc123`, 'light')).toBe(
      `${DEFICIT}/fitnation/login?code=abc123&theme=light`
    )
  })

  it('starts the query when the link has none, and keeps a fragment last', () => {
    expect(nutritionLink(`${DEFICIT}/fitnation/login`, 'light')).toBe(`${DEFICIT}/fitnation/login?theme=light`)
    expect(nutritionLink(`${DEFICIT}/fitnation/login?code=x#top`, 'dark')).toBe(
      `${DEFICIT}/fitnation/login?code=x&theme=dark#top`
    )
  })
})

describe('what opens inside Nutrition', () => {
  it("knows Deficit's address from its link", () => {
    expect(originOf(`${DEFICIT}/fitnation/login?code=abc`)).toBe(DEFICIT)
    expect(originOf('http://127.0.0.1:8000/days/2026-12-12')).toBe('http://127.0.0.1:8000')
    expect(originOf('HTTPS://Deficit.FitNation.mk/')).toBe(DEFICIT)
    expect(originOf('mailto:support@fitnation.mk')).toBeNull()
  })

  it("keeps Deficit's own pages inside", () => {
    expect(staysInside(`${DEFICIT}/`, DEFICIT)).toBe(true)
    expect(staysInside(`${DEFICIT}/foods/create?from=log`, DEFICIT)).toBe(true)
    expect(staysInside('about:blank', DEFICIT)).toBe(true)
  })

  it('sends every other site to the phone’s browser', () => {
    expect(staysInside('https://joinfitnation.com/', DEFICIT)).toBe(false)
    // A look-alike host is another site.
    expect(staysInside('https://deficit.fitnation.mk.example.com/', DEFICIT)).toBe(false)
    expect(staysInside('http://deficit.fitnation.mk/', DEFICIT)).toBe(false)
    expect(staysInside('javascript:alert(1)', DEFICIT)).toBe(false)
  })
})

describe("Deficit's messages", () => {
  it('reads the login running out', () => {
    expect(parseNutritionMessage('{"type":"login-expired"}')).toEqual({ type: 'login-expired' })
  })

  it('ignores anything else', () => {
    expect(parseNutritionMessage('{"type":"something-else"}')).toBeNull()
    expect(parseNutritionMessage('login-expired')).toBeNull()
    expect(parseNutritionMessage('null')).toBeNull()
    expect(parseNutritionMessage('')).toBeNull()
  })
})

describe('opening Nutrition again when the login runs out', () => {
  const opened = 1_000_000

  it('opens again once the link is older than the guard', () => {
    expect(reopensAfterExpiry(opened, opened + REOPEN_GUARD_MS)).toBe(true)
    expect(reopensAfterExpiry(opened, opened + 2 * 60 * 60 * 1000)).toBe(true)
    expect(reopensAfterExpiry(null, opened)).toBe(true)
  })

  it('shows the error instead when a new link runs out at once, so it never loops', () => {
    expect(reopensAfterExpiry(opened, opened + 5_000)).toBe(false)
    expect(reopensAfterExpiry(opened, opened + REOPEN_GUARD_MS - 1)).toBe(false)
  })
})

it('says what the plan says when Nutrition cannot open', () => {
  expect(NUTRITION_UNAVAILABLE).toBe("Nutrition isn't available right now.")
})
