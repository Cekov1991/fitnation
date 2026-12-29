import { describe, expect, it, vi } from 'vitest'

/** Stands in for withTiming: it goes from 0 to 100 in 400 ms, evenly. */
const inner = {
  current: 0,
  startTime: 0,
  onStart(animation: any, value: number, now: number) {
    animation.current = value
    animation.startTime = now
  },
  onFrame(animation: any, now: number) {
    animation.current = Math.min(100, (now - animation.startTime) / 4)
    return animation.current === 100
  },
}
vi.mock('react-native-reanimated', () => ({
  defineAnimation: (_: unknown, factory: () => unknown) => factory(),
  withTiming: () => ({ ...inner }),
}))

const { glide } = await import('./glide')

/** Draws a picture at each of these times and says where the thing is in it. */
function picturesAt(times: number[]): number[] {
  const animation = glide(100, {}) as any
  animation.onStart(animation, 0, 0, null)
  return times.map((time) => {
    animation.onFrame(animation, time)
    return animation.current
  })
}

describe('glide', () => {
  it('is an ordinary movement on a phone that keeps up', () => {
    expect(picturesAt([16, 32, 48])).toEqual([4, 8, 12])
  })

  it('goes on from where it was after a picture that came late, instead of jumping', () => {
    const [before, late, next] = picturesAt([16, 316, 332])
    expect(before).toBe(4)
    expect(late).toBeLessThan(15)
    expect(next - late).toBe(4)
  })
})
