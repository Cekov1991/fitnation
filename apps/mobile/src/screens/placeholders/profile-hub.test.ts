import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Structural guard for the Profile hub's shape (decided 2026-10-02): the tab
 * offers one prominent way in — subscribing — and nothing else about a plan;
 * managing a plan and deleting the account live on the Account page, the
 * former through its own Subscription page, the latter as a Danger Zone row
 * that opens a sheet confirmed by typing DELETE, never a password. Log out is
 * a settings row on the tab, not a button.
 */
const HERE = dirname(fileURLToPath(import.meta.url))
const read = (rel: string) => readFileSync(join(HERE, rel), 'utf8')

describe('the Profile hub', () => {
  const hub = read('ProfileScreen.tsx')
  const account = read('EditProfileSectionScreen.tsx')
  const sheet = read('../../components/profile/DeleteAccountSheet.tsx')

  // Since 2026-10-12 that includes the Signup Trial, whose days left the card shows.
  it('shows the subscription card only to subscribe, and only while enforced, without the store button', () => {
    expect(hub).toMatch(/\{plan\.shown && plan\.offersPlans && \(/)
    expect(hub).toMatch(/<SubscriptionCard manage=\{false\} onSeePlans=\{\(\) => navigation\.navigate\('SubscriptionPlans'\)\}/)
  })

  it('logs out from a settings row, not a button', () => {
    expect(hub).toMatch(/<ProfileSectionRow icon=\{LogOut\} title="Log out"/)
    expect(hub).not.toMatch(/label="Log Out"/)
  })

  // Backend ADR-0016: nothing waits for a confirmed email, so this line is the only thing that says it is open.
  it('says under the account that the email is not confirmed, and leads to the page that helps', () => {
    expect(hub).toMatch(/\{key === 'account' && user\?\.email_verified_at === null && \(/)
    expect(hub).toMatch(/title="Confirm your email"/)
    expect(hub).toMatch(/navigation\.navigate\('EmailVerification'\)/)
  })

  it('a changed email reaches the whole app at once, so the line is there when the page closes', () => {
    expect(account).toMatch(/const \{ user \} = await updateProfile\.mutateAsync\(pickSection\(section, draft\)\)\n\s+setUser\(user\)/)
  })

  it('no longer deletes the account from the tab', () => {
    expect(hub).not.toMatch(/DeleteAccountSheet|Delete account|useDeleteAccount/)
  })

  it('the Account page owns the Danger Zone and the way to the Subscription page', () => {
    expect(account).toMatch(/<SectionLabel[^>]*>Danger Zone<\/SectionLabel>/)
    expect(account).toMatch(/tone="danger"/)
    expect(account).toMatch(/title="Delete account"/)
    expect(account).toMatch(/<DeleteAccountSheet/)
    expect(account).toMatch(/navigation\.navigate\('Subscription'\)/)
  })

  it('the delete sheet is confirmed by typing DELETE, never a password', () => {
    expect(sheet).toMatch(/isDeleteConfirmed\(/)
    expect(sheet).not.toMatch(/secureTextEntry|requiresPassword/)
    expect(account).not.toMatch(/has_password/)
  })

  // Ticket #96, backend ADR 0006: joining a gym is one-way, and the only in-app
  // mention of the way out is this low-prominence settings line. It shows
  // exactly to customers on a Partner (showsChangeGymLine).
  it('carries the change-gyms support line, gated to customers on a gym', () => {
    expect(hub).toMatch(/showsChangeGymLine\(/)
    expect(hub).toMatch(/To change gyms, contact support/)
  })

  // Home always shows the way to Nutrition (start-wiring.test.ts), so Profile
  // has no second one. Its screen is on the stack, so the tabs are hidden.
  it('leaves Nutrition to home', () => {
    expect(hub).not.toMatch(/Nutrition/)
    expect(read('../../navigation/AppNavigator.tsx')).toMatch(/<Stack\.Screen\s+name="Nutrition"\s+component=\{NutritionScreen\}/)
  })

  it('the Subscription page is registered and manages through the shared card', () => {
    expect(read('../../navigation/AppNavigator.tsx')).toMatch(/<Stack\.Screen name="Subscription" component=\{SubscriptionScreen\}/)
    const page = read('SubscriptionScreen.tsx')
    expect(page).toMatch(/<ScreenHeader title="Subscription"/)
    expect(page).toMatch(/<SubscriptionCard onSeePlans=/)
  })
})
