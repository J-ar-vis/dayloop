import type { Habit } from '../types/habit'
import { getIsoWeekday } from './dates'

export const WEEKDAY_LABELS = [
  { iso: 1, short: 'Mon' },
  { iso: 2, short: 'Tue' },
  { iso: 3, short: 'Wed' },
  { iso: 4, short: 'Thu' },
  { iso: 5, short: 'Fri' },
  { iso: 6, short: 'Sat' },
  { iso: 7, short: 'Sun' },
]

/** Checks if a habit's schedule includes a given YYYY-MM-DD date. */
export function isHabitScheduledOnDate(habit: Habit, dateStr: string): boolean {
  if (dateStr < habit.start_date) return false
  if (habit.end_date && dateStr > habit.end_date) return false

  switch (habit.recurrence_type) {
    case 'daily':
    case 'date_range':
    case 'monthly':
    case 'yearly':
      return true
    case 'once':
      return dateStr === habit.start_date
    case 'weekdays':
      return habit.weekdays.includes(getIsoWeekday(dateStr))
    default:
      return false
  }
}
