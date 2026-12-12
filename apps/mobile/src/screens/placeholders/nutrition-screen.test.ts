import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Structural guard for the Nutrition screen (app #113): Deficit opens in a
 * private WebView with the phone's look on its link, only Deficit's own pages
 * open inside, back goes a page back before it closes, and a failure is the
 * shared ErrorState with Try Again. The rules themselves are tested in
 * lib/nutrition.test.ts.
 */
const HERE = dirname(fileURLToPath(import.meta.url))
const screen = readFileSync(join(HERE, 'NutritionScreen.tsx'), 'utf8')

describe('the Nutrition screen', () => {
  it("opens Deficit's link in a private WebView, with the phone's look on it", () => {
    expect(screen).toMatch(/<WebView[\s\S]*?\n\s+incognito\n/)
    expect(screen).toMatch(/nutritionLink\(url, schemeRef\.current\)/)
  })

  it('opens only Deficit inside; other sites go to the phone’s browser', () => {
    expect(screen).toMatch(/onShouldStartLoadWithRequest=\{onShouldStartLoadWithRequest\}/)
    expect(screen).toMatch(/onOpenWindow=\{onOpenWindow\}/)
    expect(screen).toMatch(/staysInside\(request\.url, origin\)/)
  })

  it('goes a page back in Deficit before it closes', () => {
    expect(screen).toMatch(/BackHandler\.addEventListener\('hardwareBackPress'/)
    expect(screen).toMatch(/webView\.current\?\.goBack\(\)/)
    expect(screen).toMatch(/gestureEnabled: !canGoBack/)
  })

  it("says Nutrition isn't available, with Try Again for a new link", () => {
    expect(screen).toMatch(/<ErrorState message=\{NUTRITION_UNAVAILABLE\} onRetry=\{requestLink\} \/>/)
  })

  it("opens again with a new link when Deficit's login runs out", () => {
    expect(screen).toMatch(/onMessage=\{onMessage\}/)
    expect(screen).toMatch(/reopensAfterExpiry\(openedAt, Date\.now\(\)\)/)
  })
})
