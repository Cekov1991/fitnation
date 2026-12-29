import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * The privacy policy says the workout generator does not use AI, and it
 * doesn't: it is rule-based. So no copy may claim otherwise, in any client.
 * The one use of AI, Nutrition's Scan label (Claude reads a label photo,
 * app #113), is Deficit's own screen inside a WebView: its words live in
 * Deficit and in packages/legal, never in these packages. This scans every
 * source file of the three front-end packages for the word (code identifiers
 * that merely contain the letters, like `DETAIL`, are not matched).
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const PACKAGES = ['apps/mobile/src', 'apps/web/src', 'packages/shared/src']
const WORD = /\bAI\b|\bAI-|[Aa]rtificial [Ii]ntelligence/g

function files(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) out.push(...files(path))
    else if (/\.(tsx?|json)$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(path)
  }
  return out
}

// "Find your gym" read the phone's location until 1.0.15 and came out in
// 1.0.16. Coming back means Google's location form and the privacy policy too.
describe('privacy: the app never asks where someone is', () => {
  it('declares no location permission and carries no location library', () => {
    const { expo } = JSON.parse(readFileSync(join(ROOT, 'apps/mobile/app.json'), 'utf8'))
    const { dependencies } = JSON.parse(readFileSync(join(ROOT, 'apps/mobile/package.json'), 'utf8'))
    expect(JSON.stringify(expo)).not.toMatch(/location/i)
    expect(Object.keys(dependencies).filter((name) => /location/i.test(name))).toEqual([])
  })
})

describe('privacy: the product never claims to use AI', () => {
  it('no front-end source mentions AI', () => {
    const hits: string[] = []
    for (const pkg of PACKAGES) {
      for (const file of files(join(ROOT, pkg))) {
        const source = readFileSync(file, 'utf8')
        for (const match of source.matchAll(WORD)) {
          const line = source.slice(0, match.index ?? 0).split('\n').length
          hits.push(`${relative(ROOT, file)}:${line}`)
        }
      }
    }
    expect(hits).toEqual([])
  })
})
