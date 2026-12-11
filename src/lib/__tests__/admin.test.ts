import { describe, expect, it, vi } from 'vitest'
import {
  LAST_SEEN_THROTTLE_MS,
  escapeCsvCell,
  exportAdminUsersToCsv,
  shouldTouchLastSeen,
} from '../admin'
import type { AdminUserRow } from '../admin'

describe('Phase 3 admin utilities and security helpers', () => {
  it('throttles last_seen_at updates to at most once per hour', () => {
    const t0 = 1_700_000_000_000
    expect(shouldTouchLastSeen(null, t0)).toBe(true)
    expect(shouldTouchLastSeen(t0 - 10_000, t0)).toBe(false)
    expect(shouldTouchLastSeen(t0 - LAST_SEEN_THROTTLE_MS + 1, t0)).toBe(false)
    expect(shouldTouchLastSeen(t0 - LAST_SEEN_THROTTLE_MS, t0)).toBe(true)
  })

  it('safely escapes CSV cells and exports admin user rows', () => {
    expect(escapeCsvCell('hello, world')).toBe('"hello, world"')
    expect(escapeCsvCell('a "quote" b')).toBe('"a ""quote"" b"')
    expect(escapeCsvCell('=CMD()')).toBe("'=CMD()")

    const rows: AdminUserRow[] = [
      {
        user_id: 'u-1',
        email: 'alice@example.com',
        display_name: 'Alice, Dev',
        provider: 'google',
        signed_up_at: '2026-12-01T00:00:00Z',
        last_seen_at: '2026-12-11T09:00:00Z',
        last_habit_activity_at: null,
        total_habits: 4,
        total_logs: 18,
        idle_days: 0,
      },
    ]

    const csv = exportAdminUsersToCsv(rows)
    const lines = csv.split('\n')
    expect(lines[0]).toBe(
      'email,display_name,provider,created_at,last_seen_at,last_habit_activity_at,habit_count,log_count,idle_days'
    )
    expect(lines[1]).toBe(
      'alice@example.com,"Alice, Dev",google,2026-12-01T00:00:00Z,2026-12-11T09:00:00Z,,4,18,0'
    )
  })

  it('models DB-enforced admin_stats access control via mocked RPC', async () => {
    const rpc = vi.fn(async (fn: string, role: 'anon' | 'user' | 'admin') => {
      if (fn === 'is_admin') return { data: role === 'admin', error: null }
      if (fn === 'admin_stats') {
        if (role !== 'admin') {
          return { data: null, error: { message: 'Forbidden: admin access only' } }
        }
        return { data: { total_signups: 12, dau: 5, wau: 9, mau: 12 }, error: null }
      }
      return { data: null, error: null }
    })

    const userRes = await rpc('admin_stats', 'user')
    expect(userRes.error?.message).toBe('Forbidden: admin access only')

    const adminFlag = await rpc('is_admin', 'admin')
    expect(adminFlag.data).toBe(true)

    const adminRes = await rpc('admin_stats', 'admin')
    expect(adminRes.data?.total_signups).toBe(12)
  })
})
