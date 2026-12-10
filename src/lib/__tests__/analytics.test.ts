import { describe, expect, it } from 'vitest'
import { computeAnalytics } from '../analytics'
import { getEffectiveReminderTime, isReminderDueNow } from '../reminders'
import type { Category, Habit, HabitLog, Reminder } from '../../types/habit'

const categories: Category[] = [
  { id: 'cat-fit', user_id: 'u-1', name: 'Fitness', color: '#10b981', icon: '💪', sort_order: 1 },
  { id: 'cat-learn', user_id: 'u-1', name: 'Learning', color: '#3b82f6', icon: '📚', sort_order: 2 },
]

const habits: Habit[] = [
  {
    id: 'h-gym',
    user_id: 'u-1',
    category_id: 'cat-fit',
    subcategory_id: null,
    title: 'Morning Gym',
    start_time: '06:00',
    end_time: '07:00',
    planned_minutes: 60,
    recurrence_type: 'daily',
    weekdays: [],
    start_date: '2026-12-01',
    end_date: null,
    color: null,
    archived: false,
    sort_order: 1,
    created_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'h-read',
    user_id: 'u-1',
    category_id: 'cat-learn',
    subcategory_id: null,
    title: 'Evening Reading',
    start_time: '21:00',
    end_time: '21:30',
    planned_minutes: 30,
    recurrence_type: 'daily',
    weekdays: [],
    start_date: '2026-12-01',
    end_date: null,
    color: null,
    archived: false,
    sort_order: 2,
    created_at: '2026-12-01T00:00:00Z',
  },
]

describe('computeAnalytics', () => {
  it('computes expected vs achieved, streaks, and morning/evening insights', () => {
    const logs: HabitLog[] = [
      {
        id: 'l-1',
        user_id: 'u-1',
        habit_id: 'h-gym',
        log_date: '2026-12-01',
        status: 'completed',
        actual_minutes: 60,
        note: null,
        skip_reason: null,
        completed_at: '2026-12-01T07:00:00Z',
      },
      {
        id: 'l-2',
        user_id: 'u-1',
        habit_id: 'h-read',
        log_date: '2026-12-01',
        status: 'completed',
        actual_minutes: 30,
        note: null,
        skip_reason: null,
        completed_at: '2026-12-01T16:00:00Z',
      },
      {
        id: 'l-3',
        user_id: 'u-1',
        habit_id: 'h-gym',
        log_date: '2026-12-02',
        status: 'completed',
        actual_minutes: 60,
        note: null,
        skip_reason: null,
        completed_at: '2026-12-02T07:00:00Z',
      },
      {
        id: 'l-4',
        user_id: 'u-1',
        habit_id: 'h-read',
        log_date: '2026-12-02',
        status: 'skipped',
        actual_minutes: 0,
        note: null,
        skip_reason: 'Tired',
        completed_at: null,
      },
    ]

    const result = computeAnalytics({
      habits,
      categories,
      logs,
      startStr: '2026-12-01',
      endStr: '2026-12-02',
      todayStr: '2026-12-02',
      categoryFilter: 'all',
      habitFilter: 'all',
    })

    expect(result.expectedHabits).toBe(4)
    expect(result.completedHabits).toBe(3)
    expect(result.skippedHabits).toBe(1)
    expect(result.expectedMinutes).toBe(180)
    expect(result.achievedMinutes).toBe(150)
    expect(result.completionPct).toBe(75)
    expect(result.longestStreak).toBe(1)
    expect(result.sameDayLogs).toBe(3)
    expect(result.backdatedLogs).toBe(0)
    expect(result.onTimeLogPct).toBe(100)
    expect(
      result.insights.some((line) =>
        line.includes('100% of morning habits (before 12 PM) vs 50%')
      )
    ).toBe(true)
  })

  it('detects backdated catch-up logs and computes delay days', () => {
    const lateLogs: HabitLog[] = [
      {
        id: 'l-late',
        user_id: 'u-1',
        habit_id: 'h-gym',
        log_date: '2026-12-01',
        status: 'completed',
        actual_minutes: 60,
        note: null,
        skip_reason: null,
        completed_at: '2026-12-03T10:00:00Z', // 2 days after 2026-12-01
      },
    ]
    const result = computeAnalytics({
      habits,
      categories,
      logs: lateLogs,
      startStr: '2026-12-01',
      endStr: '2026-12-01',
      todayStr: '2026-12-03',
      categoryFilter: 'all',
      habitFilter: 'all',
    })
    expect(result.sameDayLogs).toBe(0)
    expect(result.backdatedLogs).toBe(1)
    expect(result.onTimeLogPct).toBe(0)
    expect(result.avgBackdateDelayDays).toBe(2)
  })
})

describe('reminders engine', () => {
  it('computes offset reminder time relative to habit start time', () => {
    const rem: Reminder = {
      id: 'r-1',
      user_id: 'u-1',
      habit_id: 'h-gym',
      title: 'Gym in 15m',
      offset_minutes: 15,
      remind_time: null,
      remind_date: null,
      recurrence_type: 'daily',
      weekdays: [],
      channel: 'push',
      snoozed_until: null,
      active: true,
      last_sent_at: null,
      created_at: '2026-12-01T00:00:00Z',
    }
    expect(getEffectiveReminderTime(rem, habits[0])).toBe('05:45')
    expect(isReminderDueNow(rem, habits[0], new Date(2026, 11, 11, 5, 50))).toBe(true)
    expect(isReminderDueNow(rem, habits[0], new Date(2026, 11, 11, 5, 30))).toBe(false)
  })
})
