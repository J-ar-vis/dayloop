import { describe, expect, it } from 'vitest'
import { computeAnalytics, computeStreakForDates, enumerateDates } from '../analytics'
import { buildIcsContent } from '../calendarExport'
import {
  diffCalendarDays,
  getIsoWeekday,
  getLogicalDateString,
  getMonthBounds,
  shiftLocalDate,
} from '../dates'
import { isHabitScheduledOnDate } from '../recurrence'
import { isReminderDueNow } from '../reminders'
import type { Category, Habit, HabitLog, Reminder } from '../../types/habit'

function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: 'h-1',
    user_id: 'u-1',
    category_id: null,
    subcategory_id: null,
    title: 'Morning Focus',
    start_time: '08:00',
    end_time: '09:00',
    planned_minutes: 60,
    recurrence_type: 'daily',
    weekdays: [],
    start_date: '2024-01-01',
    end_date: null,
    color: null,
    archived: false,
    sort_order: 1,
    created_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }
}

describe('Phase 5 timezone, DST, leap year & recurrence correctness', () => {
  it('resolves "today" differently for UTC+5:30 (Asia/Kolkata) vs UTC-8 (America/Los_Angeles)', () => {
    // 2026-12-11T20:00:00Z -> Dec 12 01:30 AM IST, Dec 11 12:00 PM PST
    const instant = new Date('2026-12-11T20:00:00Z')
    expect(getLogicalDateString(instant, 'Asia/Kolkata', 0)).toBe('2026-12-12')
    expect(getLogicalDateString(instant, 'America/Los_Angeles', 0)).toBe('2026-12-11')
  })

  it('applies day boundary hour (e.g. 3 AM rollover)', () => {
    // At 01:30 AM IST on Dec 12, with 3 AM boundary it still counts as Dec 11
    const lateNight = new Date('2026-12-11T20:00:00Z') // 01:30 AM IST on 2026-12-12
    expect(getLogicalDateString(lateNight, 'Asia/Kolkata', 3)).toBe('2026-12-11')

    // At 03:00 AM IST on Dec 12 (21:30Z), new day starts
    const atBoundary = new Date('2026-12-11T21:30:00Z')
    expect(getLogicalDateString(atBoundary, 'Asia/Kolkata', 3)).toBe('2026-12-12')
  })

  it('handles US DST spring-forward (Mar 8) and fall-back (Nov 1) without skipping or duplicating days', () => {
    // 2026-03-08 is US DST spring forward (23-hour day in America/Los_Angeles)
    const springDates = enumerateDates('2026-03-07', '2026-03-10')
    expect(springDates).toEqual(['2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10'])
    expect(diffCalendarDays('2026-03-07', '2026-03-10')).toBe(3)

    // 2026-11-01 is US DST fall back (25-hour day in America/Los_Angeles)
    const fallDates = enumerateDates('2026-10-31', '2026-11-03')
    expect(fallDates).toEqual(['2026-10-31', '2026-11-01', '2026-11-02', '2026-11-03'])
    expect(diffCalendarDays('2026-10-31', '2026-11-03')).toBe(3)

    // Clock check across DST fall-back at 08:30 AM PST (16:30Z on Nov 2 vs 15:30Z before DST on Oct 31)
    const rem: Reminder = {
      id: 'r-1',
      user_id: 'u-1',
      habit_id: 'h-1',
      title: 'Focus time',
      offset_minutes: 0,
      remind_time: null,
      remind_date: null,
      recurrence_type: 'daily',
      weekdays: [],
      channel: 'push',
      snoozed_until: null,
      active: true,
      last_sent_at: null,
      created_at: '2026-10-01T00:00:00Z',
    }
    const habit = makeHabit({ start_time: '08:30', end_time: '09:30' })
    // Oct 31 08:45 PDT = 15:45Z
    expect(isReminderDueNow(rem, habit, new Date('2026-10-31T15:45:00Z'), 'America/Los_Angeles')).toBe(true)
    // Nov 2 08:45 PST = 16:45Z
    expect(isReminderDueNow(rem, habit, new Date('2026-11-02T16:45:00Z'), 'America/Los_Angeles')).toBe(true)
  })

  it('handles leap years (Feb 29, 2024 vs non-leap 2025 & century rule) and year boundaries', () => {
    expect(shiftLocalDate('2024-02-28', 1)).toBe('2024-02-29')
    expect(shiftLocalDate('2024-02-29', 1)).toBe('2024-03-01')
    expect(shiftLocalDate('2025-02-28', 1)).toBe('2025-03-01')
    expect(getMonthBounds('2024-02-15')).toEqual({ start: '2024-02-01', end: '2024-02-29' })
    expect(getMonthBounds('2025-02-15')).toEqual({ start: '2025-02-01', end: '2025-02-28' })
    expect(getMonthBounds('2000-02-01').end).toBe('2000-02-29')
    expect(getMonthBounds('1900-02-01').end).toBe('1900-02-28')

    // Year rollover
    expect(shiftLocalDate('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftLocalDate('2027-01-01', -1)).toBe('2026-12-31')
    expect(getIsoWeekday('2024-02-29')).toBe(4) // Thursday
  })

  it('evaluates weekday recurrence and date_range bounds accurately across leap & year rollover', () => {
    const weekdayHabit = makeHabit({
      recurrence_type: 'weekdays',
      weekdays: [1, 4], // Mon & Thu
      start_date: '2024-02-26',
      end_date: '2024-03-04',
    })
    expect(isHabitScheduledOnDate(weekdayHabit, '2024-02-29')).toBe(true) // Thu leap day
    expect(isHabitScheduledOnDate(weekdayHabit, '2024-03-01')).toBe(false) // Fri
    expect(isHabitScheduledOnDate(weekdayHabit, '2024-03-04')).toBe(true) // Mon end bound
    expect(isHabitScheduledOnDate(weekdayHabit, '2024-03-07')).toBe(false) // Past end_date

    const rangeHabit = makeHabit({
      recurrence_type: 'date_range',
      start_date: '2026-12-30',
      end_date: '2027-01-02',
    })
    expect(enumerateDates('2026-12-29', '2027-01-03').filter((d) => isHabitScheduledOnDate(rangeHabit, d))).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ])
  })

  it('ignores unscheduled days and respects neutral vs breaking skip-day streaks', () => {
    const categories: Category[] = []
    // Mon/Wed/Fri habit
    const habit = makeHabit({
      recurrence_type: 'weekdays',
      weekdays: [1, 3, 5],
      start_date: '2026-12-07', // Mon
    })
    // Scheduled days in range Dec 7..Dec 11: Dec 7 (Mon), Dec 9 (Wed), Dec 11 (Fri)
    // Dec 8 (Tue) and Dec 10 (Thu) are unscheduled and must be ignored.
    const logs: HabitLog[] = [
      {
        id: 'l1',
        user_id: 'u-1',
        habit_id: 'h-1',
        log_date: '2026-12-07',
        status: 'completed',
        actual_minutes: 60,
        note: null,
        skip_reason: null,
        completed_at: '2026-12-07T09:00:00Z',
      },
      {
        id: 'l2',
        user_id: 'u-1',
        habit_id: 'h-1',
        log_date: '2026-12-09',
        status: 'skipped',
        actual_minutes: 0,
        note: null,
        skip_reason: 'Travel',
        completed_at: null,
      },
      {
        id: 'l3',
        user_id: 'u-1',
        habit_id: 'h-1',
        log_date: '2026-12-11',
        status: 'completed',
        actual_minutes: 60,
        note: null,
        skip_reason: null,
        completed_at: '2026-12-11T09:00:00Z',
      },
    ]

    const neutral = computeAnalytics({
      habits: [habit],
      categories,
      logs,
      startStr: '2026-12-07',
      endStr: '2026-12-11',
      todayStr: '2026-12-11',
      categoryFilter: 'all',
      habitFilter: 'all',
      skipNeutral: true,
    })
    // Neutral skip preserves streak (Mon=1, Wed=neutral, Fri=2)
    expect(neutral.currentStreak).toBe(2)
    expect(neutral.habitStreaks[0].currentStreak).toBe(2)

    const strict = computeAnalytics({
      habits: [habit],
      categories,
      logs,
      startStr: '2026-12-07',
      endStr: '2026-12-11',
      todayStr: '2026-12-11',
      categoryFilter: 'all',
      habitFilter: 'all',
      skipNeutral: false,
    })
    // Non-neutral skip breaks streak on Wed -> Fri restarts at 1
    expect(strict.currentStreak).toBe(1)
    expect(strict.habitStreaks[0].currentStreak).toBe(1)

    // Direct check: unscheduled days return null and never break streak
    const streak = computeStreakForDates(['2026-12-07', '2026-12-08', '2026-12-09'], '2026-12-09', (d) =>
      d === '2026-12-08' ? null : true
    )
    expect(streak.currentStreak).toBe(2)
  })

  it('includes TZID in .ics calendar exports for habits and reminders', () => {
    const ics = buildIcsContent(
      [makeHabit({ start_date: '2026-12-11', start_time: '07:00', end_time: '07:45' })],
      [
        {
          id: 'r-2',
          user_id: 'u-1',
          habit_id: null,
          title: 'Evening check',
          offset_minutes: null,
          remind_time: '20:00',
          remind_date: '2026-12-11',
          recurrence_type: 'daily',
          weekdays: [],
          channel: 'push',
          snoozed_until: null,
          active: true,
          last_sent_at: null,
          created_at: '2026-12-11T00:00:00Z',
        },
      ],
      'America/Los_Angeles',
      '2026-12-11'
    )

    expect(ics).toContain('X-WR-TIMEZONE:America/Los_Angeles')
    expect(ics).toContain('TZID:America/Los_Angeles')
    expect(ics).toContain('DTSTART;TZID=America/Los_Angeles:20261211T070000')
    expect(ics).toContain('DTSTART;TZID=America/Los_Angeles:20261211T200000')
  })
})
