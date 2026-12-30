import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Structural guard for the Nutrition screen (app #113): Deficit opens in a
 * private WebView with the app's look on its link, only Deficit's own pages
 * open inside, back goes a page back before it closes, the opening stands there
 * until the page is drawn, and a failure is the shared ErrorState with Try Again. The rules themselves are tested in
 * lib/nutrition.test.ts.
 */
const HERE = dirname(fileURLToPath(import.meta.url))
const screen = readFileSync(join(HERE, 'NutritionScreen.tsx'), 'utf8')
const navigator = readFileSync(join(HERE, '../../navigation/AppNavigator.tsx'), 'utf8')

describe('the Nutrition screen', () => {
  it("opens Deficit's link in a private WebView, with the app's look on it", () => {
    expect(screen).toMatch(/<WebView[\s\S]*?\n\s+incognito\n/)
    expect(screen).toMatch(/nutritionLink\(url\)/)
  })

  it('opens only Deficit inside; other sites go to the phone’s browser', () => {
    expect(screen).toMatch(/onShouldStartLoadWithRequest=\{onShouldStartLoadWithRequest\}/)
    expect(screen).toMatch(/onOpenWindow=\{onOpenWindow\}/)
    expect(screen).toMatch(/staysInside\(request\.url, origin\)/)
  })

  it('goes a page back in Deficit before it closes', () => {
    expect(screen).toMatch(/BackHandler\.addEventListener\('hardwareBackPress'/)
    expect(screen).toMatch(/webView\.current\?\.goBack\(\)/)
  })

  it("says Nutrition isn't available, with Try Again for a new link", () => {
    expect(screen).toMatch(/<ErrorState message=\{NUTRITION_UNAVAILABLE\} onRetry=\{requestLink\} \/>/)
  })

  it('comes up with the tap, and its opening fades once Deficit has drawn its page', () => {
    expect(navigator).toMatch(/name="Nutrition"[\s\S]{0,120}presentation: 'fullScreenModal', animation: 'slide_from_bottom'/)
    expect(screen).toMatch(/<FadesAway[^>]*when=\{inside !== 'coming'\}>\s*<NutritionOpening/)
    expect(screen).not.toMatch(/ActivityIndicator/)
  })

  it('always has a way out: a page that stays silent gets the X of the app', () => {
    expect(screen).toMatch(/setInside\('silent'\), SILENT_MS/)
    expect(screen).toMatch(/inside === 'silent' && \([\s\S]{0,120}<ScreenBar closes onBack=\{close\} \/>/)
  })

  it("opens again with a new link when Deficit's login runs out", () => {
    expect(screen).toMatch(/onMessage=\{onMessage\}/)
    expect(screen).toMatch(/reopensAfterExpiry\(openedAt, Date\.now\(\)\)/)
  })
})
