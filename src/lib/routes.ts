import { lazy } from 'react'

export const loadAboutPage = () => import('../pages/AboutPage')
export const loadTodayPage = () => import('../pages/TodayPage')
export const loadHabitsPage = () => import('../pages/HabitsPage')
export const loadCalendarPage = () => import('../pages/CalendarPage')
export const loadDashboardPage = () => import('../pages/DashboardPage')
export const loadRemindersPage = () => import('../pages/RemindersPage')
export const loadDevMetricsPage = () => import('../pages/DevMetricsPage')
export const loadForgotPasswordPage = () => import('../pages/ForgotPasswordPage')
export const loadResetPasswordPage = () => import('../pages/ResetPasswordPage')

export const LazyAboutPage = lazy(() =>
  loadAboutPage().then((m) => ({ default: m.AboutPage }))
)

export const LazyTodayPage = lazy(() =>
  loadTodayPage().then((m) => ({ default: m.TodayPage }))
)
export const LazyHabitsPage = lazy(() =>
  loadHabitsPage().then((m) => ({ default: m.HabitsPage }))
)
export const LazyCalendarPage = lazy(() =>
  loadCalendarPage().then((m) => ({ default: m.CalendarPage }))
)
export const LazyDashboardPage = lazy(() =>
  loadDashboardPage().then((m) => ({ default: m.DashboardPage }))
)
export const LazyRemindersPage = lazy(() =>
  loadRemindersPage().then((m) => ({ default: m.RemindersPage }))
)
export const LazyDevMetricsPage = lazy(() =>
  loadDevMetricsPage().then((m) => ({ default: m.DevMetricsPage }))
)
export const LazyForgotPasswordPage = lazy(() =>
  loadForgotPasswordPage().then((m) => ({ default: m.ForgotPasswordPage }))
)
export const LazyResetPasswordPage = lazy(() =>
  loadResetPasswordPage().then((m) => ({ default: m.ResetPasswordPage }))
)

const ROUTE_PREFETCHERS: Record<string, () => Promise<unknown>> = {
  '/today': loadTodayPage,
  '/habits': loadHabitsPage,
  '/calendar': loadCalendarPage,
  '/dashboard': loadDashboardPage,
  '/reminders': loadRemindersPage,
  '/dev': loadDevMetricsPage,
}

export function prefetchRouteChunk(path: string) {
  const loader = ROUTE_PREFETCHERS[path]
  if (loader) {
    void loader()
  }
}

let idlePrefetched = false

export function prefetchAllAppRoutes() {
  if (idlePrefetched) return
  idlePrefetched = true
  void Promise.all([
    loadTodayPage(),
    loadHabitsPage(),
    loadCalendarPage(),
    loadDashboardPage(),
    loadRemindersPage(),
  ])
}
