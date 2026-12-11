import {
  getIsoWeekday,
  getLogicalDateString,
  getSystemTimeZone,
  getZonedDateTimeParts,
} from './dates'
import { isHabitScheduledOnDate } from './recurrence'
import type { Habit, Reminder } from '../types/habit'

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export function formatMinutesToHHMM(totalMins: number): string {
  const wrapped = ((totalMins % 1440) + 1440) % 1440
  const h = String(Math.floor(wrapped / 60)).padStart(2, '0')
  const m = String(wrapped % 60).padStart(2, '0')
  return `${h}:${m}`
}

/** Resolves effective HH:MM clock time for a reminder (offset from habit start or fixed time). */
export function getEffectiveReminderTime(
  reminder: Reminder,
  habit?: Habit
): string | null {
  if (reminder.offset_minutes != null && habit?.start_time) {
    const startMins = parseTimeToMinutes(habit.start_time.slice(0, 5))
    return formatMinutesToHHMM(startMins - reminder.offset_minutes)
  }
  return reminder.remind_time ? reminder.remind_time.slice(0, 5) : null
}

/** Checks whether a reminder is currently due (for in-app bell & browser notifications). */
export function isReminderDueNow(
  reminder: Reminder,
  habit: Habit | undefined,
  now: Date = new Date(),
  timeZone?: string,
  dayBoundaryHour = 0
): boolean {
  if (!reminder.active) return false
  if (reminder.snoozed_until && now < new Date(reminder.snoozed_until)) {
    return false
  }

  const tz = timeZone ?? getSystemTimeZone()
  const todayStr = getLogicalDateString(now, tz, dayBoundaryHour)
  const todayIso = getIsoWeekday(todayStr)

  // Check if dismissed/sent earlier today
  if (reminder.last_sent_at) {
    const lastSentDay = getLogicalDateString(new Date(reminder.last_sent_at), tz, dayBoundaryHour)
    if (lastSentDay === todayStr) return false
  }

  // Schedule check
  if (reminder.habit_id) {
    if (!habit || habit.archived || !isHabitScheduledOnDate(habit, todayStr)) {
      return false
    }
  } else {
    if (reminder.recurrence_type === 'once' && reminder.remind_date !== todayStr) {
      return false
    }
    if (
      reminder.recurrence_type === 'weekdays' &&
      !reminder.weekdays.includes(todayIso)
    ) {
      return false
    }
  }

  const effectiveTime = getEffectiveReminderTime(reminder, habit)
  if (!effectiveTime) return false

  const targetMins = parseTimeToMinutes(effectiveTime)
  const parts = getZonedDateTimeParts(now, tz)
  const nowMins = parts.hour * 60 + parts.minute
  // Due if within [targetMins, targetMins + 120] window today
  return nowMins >= targetMins && nowMins <= targetMins + 120
}

/** Converts a base64url VAPID public key into Uint8Array for PushManager.subscribe. */
export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const buffer = new ArrayBuffer(rawData.length)
  const output = new Uint8Array(buffer)
  for (let i = 0; i < rawData.length; ++i) {
    output[i] = rawData.charCodeAt(i)
  }
  return output
}

/** Returns an ISO timestamp `minutes` in the future. */
export function computeSnoozeUntil(minutes: number): string {
  const d = new Date()
  d.setMinutes(d.getMinutes() + minutes)
  return d.toISOString()
}

