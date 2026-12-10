import { CalendarDays, CheckSquare, LayoutDashboard, ListTodo, LogOut } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function Navbar() {
  const { user, signOut } = useAuth()

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
      isActive
        ? 'bg-emerald-500/15 text-emerald-400'
        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
    }`

  return (
    <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-6">
          <span className="text-lg font-bold tracking-tight text-white">DayLoop</span>
          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={linkClass}>
              <CheckSquare className="h-4 w-4" />
              Today
            </NavLink>
            <NavLink to="/habits" className={linkClass}>
              <ListTodo className="h-4 w-4" />
              Habits
            </NavLink>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 cursor-not-allowed">
              <CalendarDays className="h-4 w-4" />
              Calendar
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 cursor-not-allowed">
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </span>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-xs text-slate-400">{user?.email}</span>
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
  )
}
