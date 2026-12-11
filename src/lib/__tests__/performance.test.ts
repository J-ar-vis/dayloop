import { describe, expect, it } from 'vitest'
import { computeAnalytics } from '../analytics'
import { getLocalDateString, shiftLocalDate } from '../dates'
import { queryKeys } from '../queryKeys'
import type { Category, Habit, HabitLog } from '../../types/habit'

describe('Phase 1 performance helpers', () => {
  it('generates deterministic, cache-safe TanStack Query keys', () => {
    expect(queryKeys.habits('u-1')).toEqual(['habits', 'u-1'])
    expect(queryKeys.categories('u-1')).toEqual(['categories', 'u-1'])
    expect(queryKeys.subcategories('u-1')).toEqual(['subcategories', 'u-1'])
    expect(queryKeys.reminders('u-1')).toEqual(['reminders', 'u-1'])
    expect(queryKeys.logs('u-1', '2026-01-01', '2026-12-31')).toEqual([
      'habit_logs',
      'u-1',
      '2026-01-01',
      '2026-12-31',
    ])
    expect(queryKeys.logsPrefix('u-1')).toEqual(['habit_logs', 'u-1'])
  })

  it('computes 365-day analytics across 10 habits in well under 250ms', () => {
    const startStr = '2026-01-01'
    const endStr = '2026-12-31'

    const categories: Category[] = [
      { id: 'c1', user_id: 'u1', name: 'Health', color: '#10b981', icon: '💪', sort_order: 1 },
      { id: 'c2', user_id: 'u1', name: 'Focus', color: '#3b82f6', icon: '📚', sort_order: 2 },
    ]

    const habits: Habit[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `h-${idx}`,
      user_id: 'u1',
      category_id: idx % 2 === 0 ? 'c1' : 'c2',
      subcategory_id: null,
      title: `Habit ${idx}`,
      start_time: '07:00',
      end_time: '07:30',
      planned_minutes: 30,
      recurrence_type: 'daily',
      weekdays: [],
      start_date: startStr,
      end_date: null,
      color: null,
      archived: false,
      sort_order: idx,
      created_at: '2026-01-01T00:00:00Z',
    }))

    const logs: HabitLog[] = []
    let cursor = startStr
    for (let d = 0; d < 365; d++) {
      for (const h of habits) {
        logs.push({
          id: `log-${h.id}-${cursor}`,
          user_id: 'u1',
          habit_id: h.id,
          log_date: cursor,
          status: 'completed',
          actual_minutes: 30,
          note: null,
          skip_reason: null,
          completed_at: `${cursor}T08:00:00Z`,
        })
      }
      cursor = shiftLocalDate(cursor, 1)
    }

    const t0 = performance.now()
    const result = computeAnalytics({
      habits,
      categories,
      logs,
      startStr,
      endStr,
      todayStr: endStr,
      categoryFilter: 'all',
      habitFilter: 'all',
    })
    const elapsedMs = performance.now() - t0

    expect(result.expectedHabits).toBe(3650)
    expect(result.completedHabits).toBe(3650)
    expect(result.currentStreak).toBe(365)
    expect(result.longestStreak).toBe(365)
    expect(elapsedMs).toBeLessThan(250)
  })

  it('formats local dates cleanly without UTC drift', () => {
    const sample = getLocalDateString(new Date(2026, 6, 15))
    expect(sample).toBe('2026-07-15')
  })
})
