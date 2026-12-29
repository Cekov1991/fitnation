import { defineAnimation, withTiming, type AnimationObject, type WithTimingConfig } from 'react-native-reanimated'

/** What one picture may count for: two of them on a 60 Hz screen. */
const STEP_MS = 34

interface Glide extends AnimationObject<number> {
  /** When the last picture was drawn, and the time that was taken off because the phone was busy. */
  last: number
  late: number
}

/**
 * How everything in the app gets from one place to another: `withTiming`, with
 * a clock that waits for the phone.
 *
 * Something new is often drawn in the very moment a movement starts (the next
 * set, a page, a menu), and that can keep a phone busy for 0.1 s. `withTiming`
 * counts that time: in the first picture after it, the set card had already
 * made two thirds of its way, and what was left to see was a jump. Here a late
 * picture moves no further than one that came on time.
 */
export function glide(to: number, how: WithTimingConfig, done?: (finished?: boolean) => void): number {
  'worklet'
  // A number as far as TypeScript knows; really the animation, or a recipe for it.
  const timing = withTiming(to, how, done) as unknown as AnimationObject<number> | (() => AnimationObject<number>)
  return defineAnimation<Glide, AnimationObject<number>>(timing, () => {
    'worklet'
    const inner = typeof timing === 'function' ? timing() : timing
    return {
      isHigherOrder: true,
      current: inner.current,
      last: 0,
      late: 0,
      callback: (finished) => inner.callback?.(finished),
      onStart: (animation, value, now, previous) => {
        // "Reduce motion" on the phone: the inner one is simply there then.
        if (inner.reduceMotion === undefined) inner.reduceMotion = animation.reduceMotion
        animation.last = now
        animation.late = 0
        inner.onStart(inner, value, now, previous)
        animation.current = inner.current
      },
      onFrame: (animation, now) => {
        animation.late += Math.max(0, now - animation.last - STEP_MS)
        animation.last = now
        const finished = inner.onFrame(inner, now - animation.late)
        animation.current = inner.current
        return finished
      },
    }
  }) as unknown as number
}
