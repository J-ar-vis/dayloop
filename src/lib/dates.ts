/** Returns YYYY-MM-DD in the user's LOCAL timezone (avoids IST UTC midnight shifts). */
export function getLocalDateString(date: Date = new Date()): string {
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

/** Returns ISO weekday number: 1 = Mon ... 7 = Sun. */
export function getIsoWeekday(dateStr: string): number {
  const jsDay = parseLocalDate(dateStr).getDay()
  return jsDay === 0 ? 7 : jsDay
}

/** Returns first and last YYYY-MM-DD of the month containing dateStr. */
export function getMonthBounds(dateStr: string): { start: string; end: string } {
  const [y, m] = dateStr.split('-').map(Number)
  return {
    start: getLocalDateString(new Date(y, m - 1, 1)),
    end: getLocalDateString(new Date(y, m, 0)),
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
