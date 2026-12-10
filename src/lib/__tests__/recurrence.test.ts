import { describe, expect, it } from 'vitest'
import {
  computeMinutesBetween,
  getCalendarGridDays,
  getIsoWeekday,
  getLocalDateString,
  shiftLocalDate,
} from '../dates'
import { isHabitScheduledOnDate } from '../recurrence'
import type { Habit } from '../../types/habit'

function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: 'h-1',
    user_id: 'u-1',
    category_id: null,
    subcategory_id: null,
    title: 'Test Habit',
    start_time: '06:00',
    end_time: '07:00',
    planned_minutes: 60,
    recurrence_type: 'daily',
    weekdays: [],
    start_date: '2026-12-01',
    end_date: null,
    color: null,
    archived: false,
    sort_order: 0,
    created_at: '2026-12-01T00:00:00Z',
    ...overrides,
  }
}

describe('dates helpers', () => {
  it('formats local date without UTC shift', () => {
    const localMidnight = new Date(2026, 11, 11, 0, 15) // Dec 11 00:15 local
    expect(getLocalDateString(localMidnight)).toBe('2026-12-11')
  })

  it('computes ISO weekday (1=Mon .. 7=Sun)', () => {
    expect(getIsoWeekday('2026-12-07')).toBe(1) // Monday
    expect(getIsoWeekday('2026-12-11')).toBe(5) // Friday
    expect(getIsoWeekday('2026-12-13')).toBe(7) // Sunday
  })

  it('shifts dates across month boundaries', () => {
    expect(shiftLocalDate('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftLocalDate('2026-12-01', -1)).toBe('2026-11-30')
  })

  it('computes minutes between start and end times', () => {
    expect(computeMinutesBetween('06:00', '08:00')).toBe(120)
    expect(computeMinutesBetween('08:00', '06:00')).toBeNull()
  })

  it('builds Monday-first calendar grid for December 2026', () => {
    const cells = getCalendarGridDays(2026, 11) // Dec 2026 starts on Tuesday (1 null pad)
    expect(cells[0]).toBeNull()
    expect(cells[1]).toBe('2026-12-01')
    expect(cells[cells.length - 1]).toBe('2026-12-31')
  })
})

describe('isHabitScheduledOnDate', () => {
  it('respects start_date and end_date bounds', () => {
    const h = makeHabit({ start_date: '2026-12-05', end_date: '2026-12-10' })
    expect(isHabitScheduledOnDate(h, '2026-12-04')).toBe(false)
    expect(isHabitScheduledOnDate(h, '2026-12-05')).toBe(true)
    expect(isHabitScheduledOnDate(h, '2026-12-10')).toBe(true)
    expect(isHabitScheduledOnDate(h, '2026-12-11')).toBe(false)
  })

  it('handles specific weekdays (Mon/Wed/Fri)', () => {
    const h = makeHabit({ recurrence_type: 'weekdays', weekdays: [1, 3, 5] })
    expect(isHabitScheduledOnDate(h, '2026-12-07')).toBe(true) // Mon
    expect(isHabitScheduledOnDate(h, '2026-12-08')).toBe(false) // Tue
    expect(isHabitScheduledOnDate(h, '2026-12-09')).toBe(true) // Wed
    expect(isHabitScheduledOnDate(h, '2026-12-11')).toBe(true) // Fri
  })

  it('handles one-off habits on single date only', () => {
    const h = makeHabit({ recurrence_type: 'once', start_date: '2026-12-11', end_date: '2026-12-11' })
    expect(isHabitScheduledOnDate(h, '2026-12-10')).toBe(false)
    expect(isHabitScheduledOnDate(h, '2026-12-11')).toBe(true)
    expect(isHabitScheduledOnDate(h, '2026-12-12')).toBe(false)
  })
})
