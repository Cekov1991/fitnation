import { useEffect, useState } from 'react'

/** The current time, refreshed while the screen stays open, for choices that run out ("today at 6 PM"). */
export function useNow(everyMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), everyMs)
    return () => clearInterval(timer)
  }, [everyMs])
  return now
}
