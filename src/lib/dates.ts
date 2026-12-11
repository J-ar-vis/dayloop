export const COMMON_TIMEZONES: string[] = [
  'Asia/Kolkata',
  'UTC',
  'America/Los_Angeles',
  'America/Denver',
  'America/Chicago',
  'America/New_York',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
]

export function isValidTimeZone(tz: string): boolean {
  if (!tz) return false
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz })
    return true
  } catch {
    return false
  }
}

export function getSystemTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (tz && isValidTimeZone(tz)) return tz
  } catch {
    // Fallback below
  }
  return 'UTC'
}

export interface ZonedDateTimeParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

const formatterCache = new Map<string, Intl.DateTimeFormat>()

function getZonedFormatter(timeZone: string): Intl.DateTimeFormat {
  const safeTz = isValidTimeZone(timeZone) ? timeZone : 'UTC'
  let fmt = formatterCache.get(safeTz)
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: safeTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
    formatterCache.set(safeTz, fmt)
  }
  return fmt
}

/** Extracts calendar date & 24h clock parts for an instant in any IANA timezone. */
export function getZonedDateTimeParts(date: Date, timeZone: string): ZonedDateTimeParts {
  const parts = getZonedFormatter(timeZone).formatToParts(date)
  const map: Record<string, number> = {}
  for (const p of parts) {
    if (p.type !== 'literal') {
      map[p.type] = Number(p.value)
    }
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  }
}

function formatYmd(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/**
 * Returns YYYY-MM-DD for `date` in the given IANA timezone (defaulting to host local TZ)
 * and shifts back 1 calendar day when local hour < `dayBoundaryHour` (e.g., 3 AM day rollover).
 */
export function getLogicalDateString(
  date: Date = new Date(),
  timeZone?: string,
  dayBoundaryHour = 0
): string {
  const tz = timeZone && isValidTimeZone(timeZone) ? timeZone : getSystemTimeZone()
  const parts = getZonedDateTimeParts(date, tz)
  const base = formatYmd(parts.year, parts.month, parts.day)
  const boundary = Math.max(0, Math.min(12, Math.floor(dayBoundaryHour || 0)))
  if (boundary > 0 && parts.hour < boundary) {
    return shiftLocalDate(base, -1)
  }
  return base
}

/** Backward-compatible YYYY-MM-DD formatter (accepts optional IANA timezone & boundary). */
export function getLocalDateString(
  date: Date = new Date(),
  timeZone?: string,
  dayBoundaryHour = 0
): string {
  if (timeZone || dayBoundaryHour) {
    return getLogicalDateString(date, timeZone, dayBoundaryHour)
  }
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Parses YYYY-MM-DD as local midnight without UTC conversion. */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Parses YYYY-MM-DD as UTC midnight for DST-invariant calendar math. */
export function parseUtcDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

/** Returns exact calendar day difference (to - from) using UTC serial days (DST-safe). */
export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const [fy, fm, fd] = fromDateStr.split('-').map(Number)
  const [ty, tm, td] = toDateStr.split('-').map(Number)
  const fromUtc = Date.UTC(fy, fm - 1, fd)
  const toUtc = Date.UTC(ty, tm - 1, td)
  return Math.round((toUtc - fromUtc) / 86_400_000)
}

/** Returns ISO weekday number: 1 = Mon ... 7 = Sun (DST-safe via UTC calendar date). */
export function getIsoWeekday(dateStr: string): number {
  const jsDay = parseUtcDate(dateStr).getUTCDay()
  return jsDay === 0 ? 7 : jsDay
}

/** Returns first and last YYYY-MM-DD of the month containing dateStr (leap-year safe). */
export function getMonthBounds(dateStr: string): { start: string; end: string } {
  const [y, m] = dateStr.split('-').map(Number)
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return {
    start: formatYmd(y, m, 1),
    end: formatYmd(y, m, lastDay),
  }
}

/** Returns Jan 1 and Dec 31 YYYY-MM-DD of the year containing dateStr. */
export function getYearBounds(dateStr: string): { start: string; end: string } {
  const [y] = dateStr.split('-').map(Number)
  return {
    start: `${y}-01-01`,
    end: `${y}-12-31`,
  }
}

/** Computes duration in minutes between two HH:MM strings, or null if invalid. */
export function computeMinutesBetween(start: string, end: string): number | null {
  if (!start || !end) return null
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  const diff = eh * 60 + em - (sh * 60 + sm)
  return diff > 0 ? diff : null
}

/** Moves YYYY-MM-DD forward or backward by deltaDays using UTC calendar math (never +24h DST skew). */
export function shiftLocalDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const shifted = new Date(Date.UTC(y, m - 1, d + deltaDays))
  return formatYmd(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate()
  )
}

/** Formats YYYY-MM-DD nicely, e.g. "Fri, 11 Dec 2026". */
export function formatFriendlyDate(dateStr: string): string {
  return parseUtcDate(dateStr).toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** Returns leading nulls (Mon-first) + YYYY-MM-DD strings for all days in a month. */
export function getCalendarGridDays(year: number, monthIndex0: number): (string | null)[] {
  const firstDay = new Date(Date.UTC(year, monthIndex0, 1))
  const firstIso = firstDay.getUTCDay() === 0 ? 7 : firstDay.getUTCDay()
  const daysInMonth = new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate()

  const cells: (string | null)[] = Array(firstIso - 1).fill(null)
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(formatYmd(year, monthIndex0 + 1, day))
  }
  return cells
}

/** Formats month title, e.g. "December 2026". */
export function formatMonthTitle(year: number, monthIndex0: number): string {
  return new Date(Date.UTC(year, monthIndex0, 1)).toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  })
}
