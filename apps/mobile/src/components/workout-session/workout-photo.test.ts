import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * `expo-image` on an iPhone keeps the last picture on the screen when its
 * source goes away (3.0.11, `ios/ImageView.swift`, `reload`), so an exercise
 * without a photo stood under the photo of the one before. A picture that can
 * go away has to be taken off the page instead.
 */
const HERE = dirname(fileURLToPath(import.meta.url))
const SRC = join(HERE, '..', '..')

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    return statSync(path).isDirectory() ? sources(path) : entry.endsWith('.tsx') ? [path] : []
  })
}

describe('a photo that goes away', () => {
  it('no picture is told to show nothing', () => {
    const emptied = sources(SRC).filter((file) => /source=\{[^\n]*(?:\?\?|:|\|\|) *(?:null|undefined)\}/.test(readFileSync(file, 'utf8')))
    expect(emptied.map((file) => relative(SRC, file))).toEqual([])
  })

  it("the workout's photo fades out as it was and is then taken off the page", () => {
    const top = readFileSync(join(HERE, 'WorkoutTop.tsx'), 'utf8')
    expect(top).toMatch(/const \{ there, at \} = useInOut\(hasPhoto\)/)
    expect(top).toMatch(/useKept\(hasPhoto, \{ photo: image, sizes \}\)/)
    expect(top).toMatch(/if \(!there \|\| last\.photo == null\) return null/)
  })
})
