export interface SignupTrendPoint {
  date: string
  signups: number
}

export interface ProviderBreakdownPoint {
  provider: string
  count: number
}

export interface AdminStatsPayload {
  total_signups: number
  dau: number
  wau: number
  mau: number
  new_users_7d: number
  returning_users_7d: number
  total_habits: number
  total_logs: number
  signups_by_day: SignupTrendPoint[]
  providers: ProviderBreakdownPoint[]
}

export interface AdminUserRow {
  user_id: string
  email: string
  display_name: string | null
  provider: string
  signed_up_at: string
  last_seen_at: string | null
  last_habit_activity_at: string | null
  total_habits: number
  total_logs: number
  idle_days: number
}

export const LAST_SEEN_THROTTLE_MS = 60 * 60 * 1000

export function shouldTouchLastSeen(lastTouchedMs: number | null, nowMs = Date.now()): boolean {
  if (lastTouchedMs === null || !Number.isFinite(lastTouchedMs)) return true
  return nowMs - lastTouchedMs >= LAST_SEEN_THROTTLE_MS
}

export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value)
  const neutralized = /^[=+\-@]/.test(raw) ? `'${raw}` : raw
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`
  }
  return neutralized
}

export function exportAdminUsersToCsv(rows: AdminUserRow[]): string {
  const headers = [
    'email',
    'display_name',
    'provider',
    'created_at',
    'last_seen_at',
    'last_habit_activity_at',
    'habit_count',
    'log_count',
    'idle_days',
  ]
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [
        escapeCsvCell(r.email),
        escapeCsvCell(r.display_name ?? ''),
        escapeCsvCell(r.provider),
        escapeCsvCell(r.signed_up_at),
        escapeCsvCell(r.last_seen_at ?? ''),
        escapeCsvCell(r.last_habit_activity_at ?? ''),
        escapeCsvCell(r.total_habits),
        escapeCsvCell(r.total_logs),
        escapeCsvCell(r.idle_days),
      ].join(',')
    ),
  ]
  return lines.join('\n')
}
