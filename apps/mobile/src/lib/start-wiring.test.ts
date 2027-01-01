import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Structural guard for the start: the questions come before the account, so the
 * answers have to find their way to it, and must not outlive the plan.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string) => readFileSync(join(SRC, rel), 'utf8')

describe('the start chat is wired in', () => {
  it('both ways in for someone new lead to the questions, not to a form', () => {
    expect(read('screens/placeholders/WelcomeScreen.tsx')).toMatch(/label="Get Started" onPress=\{\(\) => navigation\.navigate\('Start'\)\}/)
    const login = read('screens/placeholders/LoginScreen.tsx')
    expect(login).toMatch(/navigation\.navigate\('Start'\)/)
    expect(login).not.toMatch(/navigate\('Register'/)
  })

  it('the answers are kept on the phone, and the name joins them with a new account', () => {
    expect(read('screens/placeholders/StartScreen.tsx')).toMatch(/onAnswered=\{\(answers\) => void saveStartAnswers\(answers\)\}/)
    const register = read('screens/placeholders/RegisterScreen.tsx')
    // The token first: every request after it needs it. The user last: it takes this screen away and the plan is made.
    const order = ['SecureStore.setItemAsync(AUTH_TOKEN_KEY', 'await keepName(', 'setUser(response.user)'].map((line) => register.indexOf(line))
    expect(order.every((at) => at > 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  // The plan page opens right after Create Account. Two saves of a new profile at the same moment can clash.
  it('only the plan page sends the answers', () => {
    expect(read('screens/placeholders/RegisterScreen.tsx')).not.toMatch(/profilePayload/)
    expect(read('screens/placeholders/OnboardingScreen.tsx')).toMatch(/profile: profilePayload\(from\)/)
  })

  it('they go when the user has a plan', () => {
    expect(read('context/AuthContext.tsx')).toMatch(/if \(nextUser\?\.onboarding_completed_at\) void clearStartAnswers\(\)/)
  })

  it('Start Workout is always on the screen: it stands under what scrolls, not in it', () => {
    const home = read('screens/placeholders/DashboardScreen.tsx')
    expect(home.match(/label="Start Workout"/g)).toHaveLength(1)
    expect(home.indexOf('label="Start Workout"')).toBeGreaterThan(home.indexOf('</ScrollView>'))
  })

  it('home shows the way to Nutrition only behind the server flag', () => {
    const home = read('screens/placeholders/DashboardScreen.tsx')
    expect(home).toMatch(/onNutrition=\{showsNutrition\(profileData\) \? \(\) => navigation\.navigate\('Nutrition'\) : undefined\}/)
    expect(home.match(/'Nutrition'/g)).toHaveLength(1)
    expect(read('components/home/HomeHeader.tsx')).toMatch(/\{onNutrition && \(/)
  })
})
