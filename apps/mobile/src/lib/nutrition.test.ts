import { describe, expect, it } from 'vitest'
import {
  NUTRITION_UNAVAILABLE,
  REOPEN_GUARD_MS,
  nutritionLink,
  originOf,
  parseNutritionMessage,
  reopensAfterExpiry,
  roomScript,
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

describe("the app's look on Deficit's link", () => {
  it('adds the theme to the code', () => {
    expect(nutritionLink(`${DEFICIT}/fitnation/login?code=abc123`)).toBe(
      `${DEFICIT}/fitnation/login?code=abc123&theme=dark`
    )
  })

  it('starts the query when the link has none, and keeps a fragment last', () => {
    expect(nutritionLink(`${DEFICIT}/fitnation/login`)).toBe(`${DEFICIT}/fitnation/login?theme=dark`)
    expect(nutritionLink(`${DEFICIT}/fitnation/login?code=x#top`)).toBe(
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

  it('reads that its page is drawn, and whether it is the day', () => {
    expect(parseNutritionMessage('{"type":"drawn","day":true}')).toEqual({ type: 'drawn', day: true })
    expect(parseNutritionMessage('{"type":"drawn","day":false}')).toEqual({ type: 'drawn', day: false })
    // Only a real yes: an outline of the day over another page would be wrong.
    expect(parseNutritionMessage('{"type":"drawn"}')).toEqual({ type: 'drawn', day: false })
    expect(parseNutritionMessage('{"type":"drawn","day":"yes"}')).toEqual({ type: 'drawn', day: false })
  })

  it('reads its X', () => {
    expect(parseNutritionMessage('{"type":"close"}')).toEqual({ type: 'close' })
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

it("tells Deficit how much room the phone's edges need", () => {
  expect(roomScript({ top: 47.6, bottom: 34 })).toBe('window.fitNation = {"top":48,"bottom":34}; true;')
})
