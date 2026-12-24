import { describe, expect, it } from 'vitest'
import {
  DAYS_OFFERED,
  WORKOUT_HOURS,
  dayOptions,
  greeting,
  hourLabel,
  hourOptions,
  newRecord,
  parseRecord,
  pickedFrom,
  plannedMessage,
  remindMeLabel,
  reminderContent,
  reminderTime,
  startHint,
  whenInSentence,
  whenLabel,
  workoutTimeOn,
} from './firstWorkout'

// Wednesday 23 Dec 2026, 17:10 on the phone's clock.
const NOW = new Date(2026, 11, 23, 17, 10)
const at = (dayOffset: number, hour: number) => workoutTimeOn(NOW, dayOffset, hour).getTime()

describe('the hours offered', () => {
  it('leaves only the hours the reminder still fits before, today', () => {
    expect(hourOptions(NOW, 0)).toEqual([19, 20, 21, 22])
    expect(hourOptions(new Date(2026, 11, 23, 18, 0), 0)).toEqual([19, 20, 21, 22])
    expect(hourOptions(new Date(2026, 11, 23, 18, 1), 0)).toEqual([20, 21, 22])
  })

  it('offers every hour on the days after', () => {
    expect(hourOptions(NOW, 1)).toEqual([...WORKOUT_HOURS])
  })
})

describe('the days offered', () => {
  it('starts today and names the days after tomorrow', () => {
    expect(dayOptions(NOW).map((d) => d.label)).toEqual(['Today', 'Tomorrow', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue'])
    expect(dayOptions(NOW).map((d) => d.offset)).toEqual([0, 1, 2, 3, 4, 5, 6])
  })

  it('starts tomorrow once today has no hour left', () => {
    const late = new Date(2026, 11, 23, 21, 45)
    expect(dayOptions(late).map((d) => d.label)).toEqual(['Tomorrow', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'])
    expect(dayOptions(late)).toHaveLength(DAYS_OFFERED)
  })
})

describe('the wording', () => {
  // The clock format follows the device locale; both forms are asserted against it.
  const six = hourLabel(18)

  it('writes a whole hour without its zero minutes on a 12-hour clock', () => {
    expect(['6 PM', '18:00']).toContain(six.replace(/\s/g, ' '))
  })

  it('names the day and the hour', () => {
    expect(whenLabel(at(0, 18), NOW)).toBe(`Today at ${six}`)
    expect(whenLabel(at(1, 18), NOW)).toBe(`Tomorrow at ${six}`)
    expect(whenLabel(at(2, 18), NOW)).toBe(`Fri at ${six}`)
  })

  it('adds the date once the weekday alone could mean two days', () => {
    expect(whenLabel(at(7, 18), NOW)).toBe(`Wed, Dec 30 at ${six}`)
    expect(whenLabel(at(-1, 18), NOW)).toBe(`Tue, Dec 22 at ${six}`)
  })

  it('goes lower case inside a sentence, except for weekday names', () => {
    expect(whenInSentence(at(0, 18), NOW)).toBe(`today at ${six}`)
    expect(whenInSentence(at(1, 18), NOW)).toBe(`tomorrow at ${six}`)
    expect(whenInSentence(at(2, 18), NOW)).toBe(`Fri at ${six}`)
  })

  it('puts the choice on the button', () => {
    expect(remindMeLabel(null, NOW)).toBe('Pick a Time')
    expect(remindMeLabel(at(1, 18), NOW)).toBe(`Remind Me Tomorrow at ${six}`)
  })

  it('reminds early enough for a phone that holds it back an hour, in words that are still true then', () => {
    const longestDelay = 60 * 60 * 1000
    expect(reminderTime(at(1, 18))).toBe(new Date(2026, 11, 24, 17, 0).getTime())
    expect(reminderTime(at(1, 18)) + longestDelay).toBeLessThanOrEqual(at(1, 18))
    expect(reminderContent(at(1, 18), 'Upper Body Day')).toEqual({
      title: `First workout at ${six}`,
      body: 'Upper Body Day is all set up. Just press Start Workout.',
    })
    expect(reminderContent(at(1, 18), null).body).toBe('Your workout is all set up. Just press Start Workout.')
  })
})

describe('the stored record', () => {
  it('starts unasked with nothing planned', () => {
    expect(newRecord(7)).toEqual({ userId: 7, asked: false, plannedAt: null, notificationId: null })
  })

  it('reads back what was written', () => {
    const record = { userId: 7, asked: true, plannedAt: 1_800_000_000_000, notificationId: 'abc' }
    expect(parseRecord(JSON.stringify(record), 7)).toEqual(record)
  })

  it("is nobody else's", () => {
    expect(parseRecord(JSON.stringify(newRecord(7)), 8)).toBeNull()
  })

  it('can be read without knowing whose it is, for signing out', () => {
    expect(parseRecord(JSON.stringify(newRecord(7)))).toEqual(newRecord(7))
    expect(parseRecord('{"asked":true}')).toBeNull()
  })

  it('reads nothing and garbage as no record', () => {
    expect(parseRecord(null, 7)).toBeNull()
    expect(parseRecord('', 7)).toBeNull()
    expect(parseRecord('{oops', 7)).toBeNull()
    expect(parseRecord('null', 7)).toBeNull()
    expect(parseRecord('{"userId":7,"plannedAt":"soon"}', 7)).toEqual(newRecord(7))
  })
})

describe('the line under Start Workout', () => {
  it('says nothing to someone who has no first workout ahead', () => {
    expect(startHint(null, NOW)).toBeNull()
  })

  it('offers to plan, then shows the plan', () => {
    expect(startHint(newRecord(7), NOW)).toBe('Not Now? Pick a Time')
    expect(startHint({ ...newRecord(7), asked: true, plannedAt: at(1, 18) }, NOW)).toBe(`Planned for Tomorrow at ${hourLabel(18)} · Change`)
  })

  it('keeps the plan on screen while they may be training, then asks for a new time', () => {
    const planned = { ...newRecord(7), asked: true, plannedAt: at(0, 18) }
    expect(startHint(planned, new Date(2026, 11, 23, 20, 0))).toMatch(/^Planned for Today/)
    expect(startHint(planned, new Date(2026, 11, 23, 21, 30))).toBe('Missed It? Pick a New Time')
  })
})

describe('after picking', () => {
  it('says that a reminder comes, or that there is none', () => {
    expect(plannedMessage(at(1, 18), true, NOW)).toBe(`Set for tomorrow at ${hourLabel(18)}. We'll remind you an hour before.`)
    expect(plannedMessage(at(2, 18), false, NOW)).toBe(
      `Planned for Fri at ${hourLabel(18)}. Notifications are off, so there's no reminder.`,
    )
  })
})

describe('changing it', () => {
  it('opens on the planned day and hour', () => {
    expect(pickedFrom(at(1, 18), NOW)).toEqual({ dayOffset: 1, hour: 18 })
    expect(pickedFrom(at(0, 19), NOW)).toEqual({ dayOffset: 0, hour: 19 })
  })

  it('opens empty when nothing is planned or the time cannot be picked any more', () => {
    expect(pickedFrom(null, NOW)).toBeNull()
    expect(pickedFrom(at(-1, 18), NOW)).toBeNull()
    // 5:10 PM now: the reminder for 6 PM was due ten minutes ago.
    expect(pickedFrom(at(0, 18), NOW)).toBeNull()
  })
})

it('greets by name, and never "back" before the first workout', () => {
  expect(greeting('Ana', true)).toBe('Welcome, Ana')
  expect(greeting('Ana', false)).toBe('Welcome back, Ana')
  expect(greeting(null, true)).toBe('Welcome')
  expect(greeting(null, false)).toBe('Welcome back')
})
