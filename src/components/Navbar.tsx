import { useEffect, useState } from 'react'
import {
  Bell,
  CalendarDays,
  CheckSquare,
  Download,
  Info,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Moon,
  RefreshCw,
  Settings,
  Shield,
  Sun,
  WifiOff,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useIsAdmin } from '../hooks/useAdmin'
import { useOfflineSync } from '../hooks/useOfflineSync'
import { prefetchRouteChunk } from '../lib/routes'
import { DayLoopLogo } from './DayLoopLogo'
import { NotificationBell } from './NotificationBell'
import { PreferencesModal } from './PreferencesModal'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function Navbar() {
  const { user, signOut } = useAuth()
  const { data: isDev = false } = useIsAdmin()
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    localStorage.getItem('dayloop-theme') === 'light' ? 'light' : 'dark'
  )
  const { isOnline, pendingCount, isSyncing, syncError, syncNow } = useOfflineSync()
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [prefsOpen, setPrefsOpen] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light')
    localStorage.setItem('dayloop-theme', theme)
  }, [theme])

  useEffect(() => {
    const onInstallPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }

    window.addEventListener('beforeinstallprompt', onInstallPrompt)
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallPrompt)
    }
  }, [])

  const handleInstall = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
      isActive
        ? 'bg-emerald-500/15 text-emerald-400'
        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
    }`

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium ${
      isActive ? 'text-emerald-400' : 'text-slate-400'
    }`

  return (
    <>
      {!isOnline ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 bg-amber-500/15 border-b border-amber-500/30 px-4 py-1.5 text-xs text-amber-300"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>
            Offline mode — changes are saved locally
            {pendingCount > 0 ? ` (${pendingCount} queued)` : ''} and will sync when online.
          </span>
        </div>
      ) : isSyncing ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 bg-emerald-500/15 border-b border-emerald-500/30 px-4 py-1.5 text-xs text-emerald-300"
        >
          <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" />
          <span>Syncing {pendingCount} offline change(s)...</span>
        </div>
      ) : pendingCount > 0 ? (
        <div
          role="status"
          className="flex items-center justify-center gap-3 bg-sky-500/15 border-b border-sky-500/30 px-4 py-1.5 text-xs text-sky-200"
        >
          <span>
            {pendingCount} offline change(s) pending{syncError ? ` (${syncError})` : ''}
          </span>
          <button
            type="button"
            onClick={() => void syncNow()}
            className="rounded border border-sky-400/40 bg-sky-500/20 px-2 py-0.5 text-[11px] font-medium hover:bg-sky-500/30 cursor-pointer"
          >
            Sync Now
          </button>
        </div>
      ) : null}

      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <NavLink to="/" className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-white">
              <DayLoopLogo size={26} />
              DayLoop
            </NavLink>
            <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
              <NavLink
                to="/today"
                onMouseEnter={() => prefetchRouteChunk('/today')}
                onTouchStart={() => prefetchRouteChunk('/today')}
                className={linkClass}
              >
                <CheckSquare className="h-4 w-4" />
                Today
              </NavLink>
              <NavLink
                to="/habits"
                onMouseEnter={() => prefetchRouteChunk('/habits')}
                onTouchStart={() => prefetchRouteChunk('/habits')}
                className={linkClass}
              >
                <ListTodo className="h-4 w-4" />
                Habits
              </NavLink>
              <NavLink
                to="/calendar"
                onMouseEnter={() => prefetchRouteChunk('/calendar')}
                onTouchStart={() => prefetchRouteChunk('/calendar')}
                className={linkClass}
              >
                <CalendarDays className="h-4 w-4" />
                Calendar
              </NavLink>
              <NavLink
                to="/dashboard"
                onMouseEnter={() => prefetchRouteChunk('/dashboard')}
                onTouchStart={() => prefetchRouteChunk('/dashboard')}
                className={linkClass}
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </NavLink>
              <NavLink
                to="/reminders"
                onMouseEnter={() => prefetchRouteChunk('/reminders')}
                onTouchStart={() => prefetchRouteChunk('/reminders')}
                className={linkClass}
              >
                <Bell className="h-4 w-4" />
                Reminders
              </NavLink>
              <NavLink to="/downloads" className={linkClass}>
                <Info className="h-4 w-4" />
                Apps
              </NavLink>
              {isDev && (
                <NavLink
                  to="/dev"
                  onMouseEnter={() => prefetchRouteChunk('/dev')}
                  onTouchStart={() => prefetchRouteChunk('/dev')}
                  className={linkClass}
                >
                  <Shield className="h-4 w-4" />
                  Dev
                </NavLink>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstall}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-medium text-emerald-400 hover:bg-emerald-500/25 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            )}
            <NavLink
              to="/downloads"
              aria-label="Apps and downloads"
              className="md:hidden rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800"
            >
              <Info className="h-4 w-4" />
            </NavLink>
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <NotificationBell />
            <button
              type="button"
              onClick={() => setPrefsOpen(true)}
              aria-label="Timezone and preferences"
              title="Timezone and day boundary settings"
              className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
            <span className="hidden lg:inline text-xs text-slate-400">{user?.email}</span>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Small Tablet Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 flex border-t border-slate-800 bg-slate-900/95 backdrop-blur"
      >
        <NavLink to="/today" onTouchStart={() => prefetchRouteChunk('/today')} className={mobileLinkClass}>
          <CheckSquare className="h-4 w-4" />
          Today
        </NavLink>
        <NavLink to="/habits" onTouchStart={() => prefetchRouteChunk('/habits')} className={mobileLinkClass}>
          <ListTodo className="h-4 w-4" />
          Habits
        </NavLink>
        <NavLink to="/calendar" onTouchStart={() => prefetchRouteChunk('/calendar')} className={mobileLinkClass}>
          <CalendarDays className="h-4 w-4" />
          Calendar
        </NavLink>
        <NavLink to="/dashboard" onTouchStart={() => prefetchRouteChunk('/dashboard')} className={mobileLinkClass}>
          <LayoutDashboard className="h-4 w-4" />
          Stats
        </NavLink>
        <NavLink to="/reminders" onTouchStart={() => prefetchRouteChunk('/reminders')} className={mobileLinkClass}>
          <Bell className="h-4 w-4" />
          Alerts
        </NavLink>
      </nav>

      {prefsOpen && <PreferencesModal onClose={() => setPrefsOpen(false)} />}
    </>
  )
}
