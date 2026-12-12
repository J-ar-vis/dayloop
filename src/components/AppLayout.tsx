import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Navbar } from './Navbar'
import { PwaInstallBanner } from './PwaInstallBanner'
import { useAuth } from '../context/AuthContext'
import { useTouchLastSeen } from '../hooks/useAdmin'
import { usePreferences } from '../hooks/usePreferences'
import { prefetchAllAppRoutes } from '../lib/routes'
import {
  fetchCategories,
  fetchHabits,
  fetchLogsRange,
  fetchReminders,
  fetchSubcategories,
  queryKeys,
} from '../hooks/useDayLoopData'

/**
 * Persistent authenticated app shell.
 * Keeps Navbar + NotificationBell mounted across route changes, warms core
 * user data once after sign-in, and prefetches lazy route chunks on idle.
 */
export function AppLayout() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const userId = user?.id ?? ''
  const { todayStr } = usePreferences()

  useTouchLastSeen()

  useEffect(() => {
    if (!userId) return

    // Warm core datasets once in parallel after login so page switches are instant.
    void Promise.all([
      qc.prefetchQuery({
        queryKey: queryKeys.habits(userId),
        queryFn: () => fetchHabits(userId),
      }),
      qc.prefetchQuery({
        queryKey: queryKeys.categories(userId),
        queryFn: () => fetchCategories(userId),
      }),
      qc.prefetchQuery({
        queryKey: queryKeys.subcategories(userId),
        queryFn: () => fetchSubcategories(userId),
      }),
      qc.prefetchQuery({
        queryKey: queryKeys.reminders(userId),
        queryFn: () => fetchReminders(userId),
      }),
      qc.prefetchQuery({
        queryKey: queryKeys.logs(userId, todayStr, todayStr),
        queryFn: () => fetchLogsRange(userId, todayStr, todayStr),
      }),
    ])
  }, [qc, userId, todayStr])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(() => prefetchAllAppRoutes(), { timeout: 1500 })
      return () => window.cancelIdleCallback(id)
    }
    const timer = globalThis.setTimeout(() => prefetchAllAppRoutes(), 400)
    return () => globalThis.clearTimeout(timer)
  }, [])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <Outlet />
      <PwaInstallBanner />
    </div>
  )
}
