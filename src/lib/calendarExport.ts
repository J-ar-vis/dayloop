import { getLogicalDateString, getSystemTimeZone, isValidTimeZone } from './dates'
import { formatMinutesToHHMM } from './reminders'
import type { Habit, Reminder } from '../types/habit'

const ICS_WEEKDAYS = ['', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']

function compactDate(dateStr: string): string {
  return dateStr.replace(/-/g, '')
}

function compactTime(hhmm: string): string {
  const [h, m] = hhmm.slice(0, 5).split(':')
  return `${h}${m}00`
}

function computeEndTime(habit: Habit): string {
  if (habit.end_time) return habit.end_time.slice(0, 5)
  const start = habit.start_time ? habit.start_time.slice(0, 5) : '09:00'
  const [h, m] = start.split(':').map(Number)
  return formatMinutesToHHMM(h * 60 + m + (habit.planned_minutes || 30))
}

function buildRRule(habit: Habit): string | null {
  if (habit.recurrence_type === 'once') return null
  const until = habit.end_date ? `;UNTIL=${compactDate(habit.end_date)}T235959Z` : ''

  if (habit.recurrence_type === 'weekdays') {
    const byDay = habit.weekdays
      .map((iso) => ICS_WEEKDAYS[iso])
      .filter(Boolean)
      .join(',')
    return byDay ? `FREQ=WEEKLY;BYDAY=${byDay}${until}` : null
  }
  return `FREQ=DAILY${until}`
}

function resolveExportTz(timeZone?: string): string {
  if (timeZone && isValidTimeZone(timeZone)) return timeZone
  return getSystemTimeZone()
}

/** Builds a zero-config "Add to Google Calendar" URL for a single habit with TZID/ctz. */
export function buildGoogleCalendarUrl(habit: Habit, timeZone?: string): string {
  const tz = resolveExportTz(timeZone)
  const startDate = compactDate(habit.start_date)
  const dates = habit.start_time
    ? `${startDate}T${compactTime(habit.start_time)}/${startDate}T${compactTime(
        computeEndTime(habit)
      )}`
    : `${startDate}/${startDate}`

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: habit.title,
    dates,
    details: 'Tracked with DayLoop',
    ctz: tz,
  })

  const rrule = buildRRule(habit)
  if (rrule) params.set('recur', `RRULE:${rrule}`)
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

/** Builds RFC-5545 .ics calendar contents with TZID metadata and VALARM phone reminders. */
export function buildIcsContent(
  habits: Habit[],
  reminders: Reminder[],
  timeZone?: string,
  todayOverride?: string
): string {
  const tz = resolveExportTz(timeZone)
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DayLoop//Habit Tracker//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:DayLoop Habits',
    `X-WR-TIMEZONE:${tz}`,
    'BEGIN:VTIMEZONE',
    `TZID:${tz}`,
    'END:VTIMEZONE',
  ]

  const remindersByHabit = new Map<string, Reminder[]>()
  for (const r of reminders) {
    if (!r.active || !r.habit_id) continue
    const list = remindersByHabit.get(r.habit_id) ?? []
    list.push(r)
    remindersByHabit.set(r.habit_id, list)
  }

  for (const h of habits.filter((x) => !x.archived)) {
    const startCompact = compactDate(h.start_date)
    const startTime = h.start_time ? h.start_time.slice(0, 5) : '09:00'
    const endTime = computeEndTime(h)

    lines.push('BEGIN:VEVENT')
    lines.push(`UID:habit-${h.id}@dayloop`)
    lines.push(`DTSTAMP:${nowStamp}`)
    lines.push(`DTSTART;TZID=${tz}:${startCompact}T${compactTime(startTime)}`)
    lines.push(`DTEND;TZID=${tz}:${startCompact}T${compactTime(endTime)}`)
    lines.push(`SUMMARY:${escapeIcsText(h.title)}`)
    lines.push(`DESCRIPTION:${escapeIcsText(`DayLoop habit (${h.planned_minutes} mins planned)`)}`)

    const rrule = buildRRule(h)
    if (rrule) lines.push(`RRULE:${rrule}`)

    for (const r of remindersByHabit.get(h.id) ?? []) {
      const offset = r.offset_minutes ?? 15
      const trigger = offset === 0 ? 'PT0S' : `-PT${offset}M`
      lines.push('BEGIN:VALARM')
      lines.push('ACTION:DISPLAY')
      lines.push(`DESCRIPTION:${escapeIcsText(r.title)}`)
      lines.push(`TRIGGER:${trigger}`)
      lines.push('END:VALARM')
    }

    lines.push('END:VEVENT')
  }

  // Standalone reminders
  const todayStr = todayOverride ?? getLogicalDateString(new Date(), tz)
  for (const r of reminders.filter((x) => x.active && !x.habit_id)) {
    const dateStr = compactDate(r.remind_date ?? todayStr)
    const timeStr = r.remind_time ? r.remind_time.slice(0, 5) : '09:00'
    const [hh, mm] = timeStr.split(':').map(Number)
    const endTime = formatMinutesToHHMM(hh * 60 + mm + 15)

    lines.push('BEGIN:VEVENT')
    lines.push(`UID:reminder-${r.id}@dayloop`)
    lines.push(`DTSTAMP:${nowStamp}`)
    lines.push(`DTSTART;TZID=${tz}:${dateStr}T${compactTime(timeStr)}`)
    lines.push(`DTEND;TZID=${tz}:${dateStr}T${compactTime(endTime)}`)
    lines.push(`SUMMARY:${escapeIcsText(r.title)}`)
    if (r.recurrence_type === 'daily') {
      lines.push('RRULE:FREQ=DAILY')
    } else if (r.recurrence_type === 'weekdays' && r.weekdays.length > 0) {
      const byDay = r.weekdays.map((iso) => ICS_WEEKDAYS[iso]).filter(Boolean).join(',')
      if (byDay) lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${byDay}`)
    }
    lines.push('BEGIN:VALARM')
    lines.push('ACTION:DISPLAY')
    lines.push(`DESCRIPTION:${escapeIcsText(r.title)}`)
    lines.push('TRIGGER:PT0S')
    lines.push('END:VALARM')
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

/** Generates and downloads an RFC-5545 .ics file with TZID metadata and VALARM reminders. */
export function downloadIcsCalendar(
  habits: Habit[],
  reminders: Reminder[],
  timeZone?: string
): void {
  const tz = resolveExportTz(timeZone)
  const todayStr = getLogicalDateString(new Date(), tz)
  const ics = buildIcsContent(habits, reminders, tz, todayStr)

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `dayloop-habits-${todayStr}.ics`
  link.click()
  URL.revokeObjectURL(url)
}
