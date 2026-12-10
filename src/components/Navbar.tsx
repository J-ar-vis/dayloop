import { useEffect, useState } from 'react'
import {
  Bell,
  CalendarDays,
  CheckSquare,
  Download,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Moon,
  Sun,
  WifiOff,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { NotificationBell } from './NotificationBell'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function Navbar() {
  const { user, signOut } = useAuth()
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    localStorage.getItem('dayloop-theme') === 'light' ? 'light' : 'dark'
  )
  const [offline, setOffline] = useState(!navigator.onLine)
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light')
    localStorage.setItem('dayloop-theme', theme)
  }, [theme])

  useEffect(() => {
    const onOnline = () => setOffline(false)
    const onOffline = () => setOffline(true)
    const onInstallPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }

    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('beforeinstallprompt', onInstallPrompt)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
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

  return (
    <>
      {offline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 bg-amber-500/15 border-b border-amber-500/30 px-4 py-1.5 text-xs text-amber-300"
        >
          <WifiOff className="h-3.5 w-3.5" />
          You are offline. Reconnect to sync changes with Supabase.
        </div>
      )}
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <span className="text-lg font-bold tracking-tight text-white">DayLoop</span>
            <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-1">
              <NavLink to="/" end className={linkClass}>
                <CheckSquare className="h-4 w-4" />
                Today
              </NavLink>
              <NavLink to="/habits" className={linkClass}>
                <ListTodo className="h-4 w-4" />
                Habits
              </NavLink>
              <NavLink to="/calendar" className={linkClass}>
                <CalendarDays className="h-4 w-4" />
                Calendar
              </NavLink>
              <NavLink to="/dashboard" className={linkClass}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </NavLink>
              <NavLink to="/reminders" className={linkClass}>
                <Bell className="h-4 w-4" />
                Reminders
              </NavLink>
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
                Install App
              </button>
            )}
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <NotificationBell />
            <span className="hidden md:inline text-xs text-slate-400">{user?.email}</span>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>
    </>
  )
}
