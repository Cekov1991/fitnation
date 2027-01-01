import { useEffect, useState } from 'react'

/**
 * Seconds left, and how to start again. It goes by the clock: a phone's timers
 * stand still while someone is in their mail app.
 */
export function useCountdown(seconds: number): [left: number, start: (seconds: number) => void] {
  const [time, setTime] = useState(() => from(seconds))
  const ms = time.until - time.now
  const left = Math.max(0, Math.ceil(ms / 1_000))

  useEffect(() => {
    if (left === 0) return
    const nextSecond = setTimeout(() => setTime({ until: time.until, now: Date.now() }), ms - (left - 1) * 1_000)
    return () => clearTimeout(nextSecond)
  }, [time, ms, left])

  return [left, (again) => setTime(from(again))]
}

function from(seconds: number) {
  const now = Date.now()
  return { until: now + seconds * 1_000, now }
}
