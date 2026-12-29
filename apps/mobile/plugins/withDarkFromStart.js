// Config plugin that makes Android dark before the first page exists. The app
// has one look, dark, on every phone. `userInterfaceStyle: "dark"` alone comes
// too late: expo-system-ui applies it after the bar at the bottom of the
// screen has picked its colors, so a phone set to light showed a light strip
// under our black. `android/` is generated (CNG), so the line must come from
// here. Registered in app.json `plugins`.
const { withMainApplication } = require('expo/config-plugins')

const DELEGATE = 'androidx.appcompat.app.AppCompatDelegate'
const LINE = `${DELEGATE}.setDefaultNightMode(${DELEGATE}.MODE_NIGHT_YES)`

/**
 * Pure MainApplication.kt mutation, exported for tests. Puts the line right
 * after `super.onCreate()`. Idempotent; stops the build when that place is gone.
 * @param {string} source
 * @returns {string}
 */
function addDarkFromStart(source) {
  if (source.includes(LINE)) return source
  const start = /^([ \t]*)super\.onCreate\(\)[ \t]*$/m
  if (!start.test(source)) throw new Error('withDarkFromStart: no super.onCreate() in MainApplication')
  return source.replace(start, (line, indent) => `${line}\n${indent}${LINE}`)
}

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withDarkFromStart = (config) =>
  withMainApplication(config, (config) => {
    config.modResults.contents = addDarkFromStart(config.modResults.contents)
    return config
  })

module.exports = withDarkFromStart
module.exports.addDarkFromStart = addDarkFromStart
module.exports.LINE = LINE
