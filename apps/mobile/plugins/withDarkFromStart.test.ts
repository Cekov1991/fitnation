import { describe, expect, it } from 'vitest'
import app from '../app.json'
import { LINE, addDarkFromStart } from './withDarkFromStart'

const template = `class MainApplication : Application(), ReactApplication {
  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
  }
}
`

describe('addDarkFromStart', () => {
  it('makes the app dark before anything else starts', () => {
    expect(addDarkFromStart(template)).toContain(`    super.onCreate()\n    ${LINE}\n    loadReactNative(this)`)
  })

  it('is idempotent', () => {
    const once = addDarkFromStart(template)
    expect(addDarkFromStart(once)).toBe(once)
  })

  it('stops the build when the place for it is gone', () => {
    expect(() => addDarkFromStart('class MainApplication')).toThrow('withDarkFromStart')
  })

  it('is switched on', () => {
    expect(app.expo.plugins).toContain('./plugins/withDarkFromStart.js')
  })
})
