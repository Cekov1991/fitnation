import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

/** progressionCopy() is drawn twice: a line that always stands over the sets, with the choice, and the story behind it. */
const HERE = dirname(fileURLToPath(import.meta.url))
const read = (rel: string) => readFileSync(join(HERE, rel), 'utf8')

describe('ProgressionBanner', () => {
  const banner = read('ProgressionBanner.tsx')

  it('takes its words from progressionCopy and draws no copy of its own', () => {
    expect(banner).toMatch(/from '\.\/progressionCopy'/)
    expect(banner).not.toMatch(/First time|Last session was tough|Weight increase/)
  })

  it('offers the lighter weight through Button, on theme tokens only', () => {
    const line = read('WhyLine.tsx')
    expect(line).toMatch(/<Button[\s\S]*label=\{`Use \$\{formatWeight\(copy\.offer\.use\)\}/)
    expect(line).toMatch(/variant="secondary"[^>]*label=\{`Keep /)
    expect(line + banner).not.toMatch(/#[0-9a-fA-F]{3,8}\b|className=/)
  })

  // It used to be behind an icon, where people missed it.
  it('the line is there for every exercise, before and after the sets', () => {
    const page = read('ExercisePage.tsx')
    expect(page).toMatch(/const items = \[\.\.\.above, \.\.\.sets\]/)
    expect(page).toMatch(/place: 'why'/)
    expect(page).not.toMatch(/why &&|why \?/)
  })

  it('the exercise page fills the Weight field from the offer', () => {
    const page = read('ExercisePage.tsx')
    expect(page).toMatch(/onUse: \(w\) =>/)
    expect(page).toMatch(/weightBadge=\{/)
  })

  // Reported 2026-10-12: "Use 60 kg" reached the first set only; the second fell back to the suggestion.
  // The offer writes the Weight draft; buildSlots carries the logged weight to
  // every later set (readModel.test.ts, "carries today's logged weight").
  it('the lighter weight holds for every set of the exercise, past a remount', () => {
    const page = read('ExercisePage.tsx')
    expect(page).toMatch(/const progressionChoices = new Map</)
    expect(page).toMatch(/progressionChoices\.set\(choiceKey, choice\)/)
    expect(page).toMatch(/onLogWeightChange\(formatWeight\(w\)\)/)
    expect(page).toMatch(/const defaultWeight = firstPending\?\.kind === 'pending' \? firstPending\.prefill\.weight/)
    expect(page).not.toMatch(/setBannerDismissed|setLoweredApplied/)
  })
})
