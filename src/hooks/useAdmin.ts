import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import { shouldTouchLastSeen } from '../lib/admin'
import type { AdminStatsPayload, AdminUserRow } from '../lib/admin'
import { queryKeys } from '../lib/queryKeys'
import { supabase } from '../lib/supabase'

export function useIsAdmin() {
  const { user } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: queryKeys.isAdmin(userId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('is_admin')
      if (error) return false
      return Boolean(data)
    },
    enabled: Boolean(userId),
    staleTime: 5 * 60 * 1000,
  })
}

export function useTouchLastSeen() {
  const { user } = useAuth()
  const userId = user?.id ?? ''

  useEffect(() => {
    if (!userId || typeof window === 'undefined') return
    const storageKey = `dayloop_last_seen_at_${userId}`
    const raw = window.localStorage.getItem(storageKey)
    const lastMs = raw ? Number(raw) : null
    const nowMs = Date.now()
    if (!shouldTouchLastSeen(lastMs, nowMs)) return

    window.localStorage.setItem(storageKey, String(nowMs))
    void supabase.rpc('touch_last_seen').then(({ error }) => {
      if (error) {
        window.localStorage.removeItem(storageKey)
      }
    })
  }, [userId])
}

export function useAdminStats(enabled: boolean) {
  const { user } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: queryKeys.adminStats(userId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_stats')
      if (error) throw error
      return data as AdminStatsPayload
    },
    enabled: enabled && Boolean(userId),
  })
}

export function useAdminUsers(enabled: boolean) {
  const { user } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: queryKeys.adminUsers(userId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_users')
      if (error) throw error
      return (data ?? []) as AdminUserRow[]
    },
    enabled: enabled && Boolean(userId),
  })
}
