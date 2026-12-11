export interface RouteSeoMeta {
  title: string
  description: string
  path: string
  noindex?: boolean
}

export const SITE_ORIGIN = 'https://j-ar-vis.github.io'
export const SITE_BASE_PATH = '/dayloop'
export const OG_IMAGE_URL = `${SITE_ORIGIN}${SITE_BASE_PATH}/og-image.png`

export const ROUTE_SEO: Record<string, RouteSeoMeta> = {
  '/': {
    title: 'DayLoop — Checkbox-First Daily Habit Tracker & Analytics',
    description:
      'Track daily habits in one tap, measure expected vs. achieved hours, skip guilt-free, and visualize consistency with a GitHub-style green heatmap.',
    path: '/',
  },
  '/about': {
    title: 'About DayLoop — Private, Free Habit Tracking Built for Consistency',
    description:
      'Learn who DayLoop is built for, where your habit data lives, and our strict zero-ads, zero-tracking privacy commitment.',
    path: '/about',
  },
  '/downloads': {
    title: 'Downloads & Devices — DayLoop for Web, Mobile, Desktop & Extension',
    description:
      'Install DayLoop on iPhone, iPad, Android, macOS, Windows, Linux, and Chrome/Edge with automatic cross-device sync.',
    path: '/downloads',
  },
  '/login': {
    title: 'Sign In or Create Free Account — DayLoop',
    description:
      'Sign in with Google or email to sync your daily habits, streaks, analytics, and reminders across every device.',
    path: '/login',
  },
  '/forgot-password': {
    title: 'Reset Password — DayLoop',
    description: 'Request a password reset link for your DayLoop account.',
    path: '/forgot-password',
    noindex: true,
  },
  '/reset-password': {
    title: 'Choose New Password — DayLoop',
    description: 'Set a new password for your DayLoop account.',
    path: '/reset-password',
    noindex: true,
  },
  '/auth/callback': {
    title: 'Completing Sign-In — DayLoop',
    description: 'Completing authentication for DayLoop.',
    path: '/auth/callback',
    noindex: true,
  },
  '/today': {
    title: 'Today Checklist — DayLoop',
    description: 'Check off habits scheduled for today, log notes, or skip guilt-free.',
    path: '/today',
    noindex: true,
  },
  '/habits': {
    title: 'Your Habits — DayLoop',
    description: 'Create and organize recurring habits, durations, categories, and schedules.',
    path: '/habits',
    noindex: true,
  },
  '/calendar': {
    title: 'Calendar & Heatmap — DayLoop',
    description: 'Inspect monthly completions and your 365-day green consistency heatmap.',
    path: '/calendar',
    noindex: true,
  },
  '/dashboard': {
    title: 'Analytics Dashboard — DayLoop',
    description: 'Deep habit analytics: planned vs. achieved hours, streaks, categories, and timeliness.',
    path: '/dashboard',
    noindex: true,
  },
  '/reminders': {
    title: 'Reminders — DayLoop',
    description: 'Manage habit alerts, Web Push subscriptions, and Google Calendar .ics exports.',
    path: '/reminders',
    noindex: true,
  },
  '/dev': {
    title: 'Admin Metrics — DayLoop',
    description: 'Protected developer adoption and retention console.',
    path: '/dev',
    noindex: true,
  },
}

export function getSeoMetaForPath(routePath: string): RouteSeoMeta {
  return ROUTE_SEO[routePath] ?? ROUTE_SEO['/']
}

export function buildCanonicalUrl(routePath: string): string {
  const clean = routePath === '/' ? '/' : `/${routePath.replace(/^\/+|\/+$/g, '')}`
  return `${SITE_ORIGIN}${SITE_BASE_PATH}${clean}`
}
