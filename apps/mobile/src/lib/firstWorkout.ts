import { formatDate, formatTime } from '@fit-nation/shared'

/**
 * "When's your first workout?" — the pure half: which days and hours can be
 * picked, when the reminder goes out, and every sentence about the plan the
 * person made. Storage and the OS notification live in `firstWorkoutReminder.ts`.
 *
 * Why it exists: a new user finished setup, landed on a dashboard that said
 * nothing about when to train, and never came back. Picking a day and an hour
 * is the commitment; the reminder is what brings them back for it.
 */

/**
 * The reminder goes out this long before: time to get to the gym, and room for
 * Android, which may hold a reminder back for up to an hour to save battery.
 * With less, it could come after the workout was due to start.
 */
export const REMIND_BEFORE_MINUTES = 60

/** Whole hours a workout can be planned for: gym hours, denser where people train. */
export const WORKOUT_HOURS = [6, 7, 8, 9, 10, 11, 12, 14, 16, 17, 18, 19, 20, 21, 22] as const

/** How many days are offered, starting with today. */
export const DAYS_OFFERED = 7

/** A planned workout nobody started counts as missed this long after its time. */
export const MISSED_AFTER_MS = 3 * 60 * 60 * 1000

const MINUTE_MS = 60 * 1000

export interface DayOption {
  /** Days from today: 0 is today. */
  offset: number
  /** "Today", "Tomorrow", then "Fri". */
  label: string
}

/** That day at that hour on the phone's own clock (a DST change keeps the hour). */
export function workoutTimeOn(now: Date, dayOffset: number, hour: number): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, hour, 0, 0, 0)
}

/** The hours still open on that day: the reminder has to fit before them. */
export function hourOptions(now: Date, dayOffset: number): number[] {
  const earliest = now.getTime() + REMIND_BEFORE_MINUTES * MINUTE_MS
  return WORKOUT_HOURS.filter((hour) => workoutTimeOn(now, dayOffset, hour).getTime() >= earliest)
}

/** "Mon" for a date, from the shared formatter's "Mon, Dec 28". */
function weekday(date: Date): string {
  return formatDate(date.toISOString(), 'weekdayShort').split(',')[0]
}

function dayName(now: Date, dayOffset: number): string {
  if (dayOffset === 0) return 'Today'
  if (dayOffset === 1) return 'Tomorrow'
  return weekday(workoutTimeOn(now, dayOffset, 12))
}

/** The next DAYS_OFFERED days with an hour left; late in the evening that starts at tomorrow. */
export function dayOptions(now: Date): DayOption[] {
  const first = hourOptions(now, 0).length > 0 ? 0 : 1
  return Array.from({ length: DAYS_OFFERED }, (_, i) => ({ offset: first + i, label: dayName(now, first + i) }))
}

/** "6 PM" or "18:00", as the phone writes the time; a 12-hour clock drops the zero minutes. */
export function hourLabel(hour: number): string {
  return clockLabel(new Date(2026, 0, 1, hour))
}

function clockLabel(date: Date): string {
  return formatTime(date.toISOString()).replace(/:00(?=\s)/, '')
}

/** When the reminder for a workout at `at` goes out. */
export function reminderTime(at: number): number {
  return at - REMIND_BEFORE_MINUTES * MINUTE_MS
}

/** Whole calendar days from `now` to `at`, on the phone's clock. */
function daysUntil(at: number, now: Date): number {
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  return Math.round((midnight(new Date(at)) - midnight(now)) / (24 * 60 * MINUTE_MS))
}

/** "Today at 6 PM", "Tomorrow at 6 PM", "Fri at 6 PM", and with the date once a weekday could mean two days. */
export function whenLabel(at: number, now: Date): string {
  const date = new Date(at)
  const days = daysUntil(at, now)
  const day = days >= 0 && days < DAYS_OFFERED ? dayName(now, days) : formatDate(date.toISOString(), 'weekdayShort')
  return `${day} at ${clockLabel(date)}`
}

/** The same, inside a sentence: "today at 6 PM", but still "Fri at 6 PM". */
export function whenInSentence(at: number, now: Date): string {
  return whenLabel(at, now).replace(/^To(?=day|morrow)/, 'to')
}

/** The button, once a day and an hour are picked: "Remind Me Tomorrow at 6 PM". */
export function remindMeLabel(at: number | null, now: Date): string {
  return at === null ? 'Pick a Time' : `Remind Me ${whenLabel(at, now)}`
}

/** What the phone shows then. It names the hour, not the time left: that stays true when the reminder comes late. */
export function reminderContent(at: number, workoutName: string | null): { title: string; body: string } {
  return {
    title: `First workout at ${clockLabel(new Date(at))}`,
    body: `${workoutName ?? 'Your workout'} is all set up. Just press Start Workout.`,
  }
}

/**
 * What a first-time user has decided so far, kept on this phone. The record
 * exists from the end of onboarding until the first workout is finished.
 */
export interface FirstWorkoutRecord {
  /** Whose first workout: another account on this phone never sees it. */
  userId: number
  /** The question has been on screen, whatever the answer was. */
  asked: boolean
  /** The picked time (epoch ms), or null when nothing is planned. */
  plannedAt: number | null
  /** The scheduled OS notification, or null without one. */
  notificationId: string | null
}

export function newRecord(userId: number): FirstWorkoutRecord {
  return { userId, asked: false, plannedAt: null, notificationId: null }
}

/**
 * The stored record if it is a valid one of this user's, else null (fail
 * closed: no record, no prompts). Without a `userId`, whoever's it is: for
 * signing out, which cleans up after anyone.
 */
export function parseRecord(raw: string | null, userId?: number): FirstWorkoutRecord | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<FirstWorkoutRecord> | null
    if (!value || typeof value.userId !== 'number') return null
    if (userId !== undefined && value.userId !== userId) return null
    return {
      userId: value.userId,
      asked: value.asked === true,
      plannedAt: typeof value.plannedAt === 'number' && Number.isFinite(value.plannedAt) ? value.plannedAt : null,
      notificationId: typeof value.notificationId === 'string' ? value.notificationId : null,
    }
  } catch {
    return null
  }
}

/** The link under the dashboard's Start Workout for someone who has not trained yet; it opens the question. */
export function startHint(record: FirstWorkoutRecord | null, now: Date): string | null {
  if (!record) return null
  if (record.plannedAt === null) return 'Not Now? Pick a Time'
  if (now.getTime() > record.plannedAt + MISSED_AFTER_MS) return 'Missed It? Pick a New Time'
  return `Planned for ${whenLabel(record.plannedAt, now)} · Change`
}

/** What the app answers once a time is picked, with or without a reminder behind it. */
export function plannedMessage(at: number, reminded: boolean, now: Date): string {
  return reminded
    ? `Set for ${whenInSentence(at, now)}. We'll remind you an hour before.`
    : `Planned for ${whenInSentence(at, now)}. Notifications are off, so there's no reminder.`
}

/** The day and hour already planned, to open the picker on; null once that time cannot be picked any more. */
export function pickedFrom(plannedAt: number | null, now: Date): { dayOffset: number; hour: number } | null {
  if (plannedAt === null) return null
  const dayOffset = daysUntil(plannedAt, now)
  const hour = new Date(plannedAt).getHours()
  return dayOffset >= 0 && dayOffset < DAYS_OFFERED && hourOptions(now, dayOffset).includes(hour) ? { dayOffset, hour } : null
}

/** The dashboard's hello: nobody is welcomed back to a place they have not trained in yet. */
export function greeting(firstName: string | null, isNew: boolean): string {
  return `${isNew ? 'Welcome' : 'Welcome back'}${firstName ? `, ${firstName}` : ''}`
}
