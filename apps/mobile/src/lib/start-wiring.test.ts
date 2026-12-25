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

  it('the answers are kept on the phone, and sent with a new account', () => {
    expect(read('screens/placeholders/StartScreen.tsx')).toMatch(/onAnswered=\{\(answers\) => void saveStartAnswers\(answers\)\}/)
    const register = read('screens/placeholders/RegisterScreen.tsx')
    // The token first: the request needs it. The user last: it takes this screen away.
    const order = ['SecureStore.setItemAsync(AUTH_TOKEN_KEY', 'await sendAnswers(', 'setUser(response.user)'].map((line) => register.indexOf(line))
    expect(order.every((at) => at > 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  it('they go when the user has a plan', () => {
    expect(read('context/AuthContext.tsx')).toMatch(/if \(nextUser\?\.onboarding_completed_at\) void clearStartAnswers\(\)/)
  })

  it('Start Workout stands above the exercise list', () => {
    const card = read('components/ui/WorkoutCard.tsx')
    expect(card.indexOf('{showStartButton && (')).toBeGreaterThan(0)
    expect(card.indexOf('{showStartButton && (')).toBeLessThan(card.indexOf('Workout plan</SectionLabel>'))
  })
})
