import { useEffect, useState } from 'react'
import { Mail, RefreshCw, Shield, Users } from 'lucide-react'
import { Navigate } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { useAuth } from '../context/AuthContext'
import { isDeveloperEmail } from '../lib/admin'
import { supabase } from '../lib/supabase'

interface DevUserStat {
  user_id: string
  email: string
  display_name: string | null
  signed_up_at: string
  last_sign_in_at: string | null
  last_habit_activity_at: string | null
  total_habits: number
  total_logs: number
  idle_days: number
}

export function DevMetricsPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState<DevUserStat[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'active' | 'idle5' | 'idle7'>('all')

  const isDev = isDeveloperEmail(user?.email)

  const loadStats = async () => {
    setLoading(true)
    setErrorMsg(null)
    const { data, error } = await supabase.rpc('get_developer_user_stats')
    if (error) {
      setErrorMsg(error.message)
      setRows([])
    } else {
      setRows((data as DevUserStat[]) ?? [])
    }
    setLoading(false)
  }

  useEffect(() => {
    if (!isDev) return
    let cancelled = false
    supabase.rpc('get_developer_user_stats').then(({ data, error }) => {
      if (cancelled) return
      if (error) {
        setErrorMsg(error.message)
      } else {
        setRows((data as DevUserStat[]) ?? [])
      }
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [isDev])

  if (!isDev) {
    return <Navigate to="/today" replace />
  }

  const activeCount = rows.filter((r) => r.idle_days < 5).length
  const idle5Count = rows.filter((r) => r.idle_days >= 5 && r.idle_days < 7).length
  const idle7Count = rows.filter((r) => r.idle_days >= 7).length

  const visibleRows = rows.filter((r) => {
    if (filter === 'active') return r.idle_days < 5
    if (filter === 'idle5') return r.idle_days >= 5
    if (filter === 'idle7') return r.idle_days >= 7
    return true
  })

  const formatDate = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : 'Never'

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
              <Shield className="h-3.5 w-3.5" />
              Developer Console (Private to {user?.email})
            </span>
            <h1 className="mt-1 text-2xl font-bold">User Adoption &amp; Idle Monitor</h1>
            <p className="text-xs text-slate-400">
              Track signups, active users, and users idle for 5+ or 7+ days to send reminders.
            </p>
          </div>
          <button
            type="button"
            onClick={loadStats}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {/* KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-400 flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> Total Users
            </p>
            <p className="mt-1 text-2xl font-bold text-white">{rows.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-400">Active (&lt;5d idle)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-400">{activeCount}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-400">Idle 5–6 Days</p>
            <p className="mt-1 text-2xl font-bold text-amber-400">{idle5Count}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-400">Idle 7+ Days</p>
            <p className="mt-1 text-2xl font-bold text-rose-400">{idle7Count}</p>
          </div>
        </section>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 text-xs">
          {[
            { key: 'all', label: `All (${rows.length})` },
            { key: 'active', label: `Active (${activeCount})` },
            { key: 'idle5', label: `Idle 5+ Days (${idle5Count + idle7Count})` },
            { key: 'idle7', label: `Idle 7+ Days (${idle7Count})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key as typeof filter)}
              className={`rounded-lg px-3 py-1.5 font-medium cursor-pointer ${
                filter === t.key
                  ? 'bg-emerald-500 text-slate-950'
                  : 'border border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 space-y-1">
            <p className="font-semibold">Developer RPC not set up yet: {errorMsg}</p>
            <p className="text-amber-300/80">
              Run the <code>get_developer_user_stats()</code> SQL script in Supabase SQL Editor to
              enable this view.
            </p>
          </div>
        )}

        {/* Users Table */}
        {loading ? (
          <p className="text-sm text-slate-400">Loading developer metrics...</p>
        ) : (
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="pb-2.5 pr-4">User</th>
                  <th className="pb-2.5 pr-4">Signed Up</th>
                  <th className="pb-2.5 pr-4">Last Login</th>
                  <th className="pb-2.5 pr-4">Last Habit Log</th>
                  <th className="pb-2.5 pr-4">Habits / Logs</th>
                  <th className="pb-2.5 pr-4">Idle Status</th>
                  <th className="pb-2.5">Nudge</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {visibleRows.map((r) => {
                  const statusClass =
                    r.idle_days >= 7
                      ? 'bg-rose-500/15 text-rose-300'
                      : r.idle_days >= 5
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-300'

                  const subject = encodeURIComponent('We miss you on DayLoop!')
                  const body = encodeURIComponent(
                    `Hi ${r.display_name || 'there'},\n\nIt has been ${r.idle_days} days since your last check-in on DayLoop. Open your Today checklist to keep your momentum going:\nhttps://j-ar-vis.github.io/dayloop/\n\n— Raju (DayLoop)`
                  )

                  return (
                    <tr key={r.user_id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-white">{r.display_name || 'User'}</div>
                        <div className="text-[11px] text-slate-400">{r.email}</div>
                      </td>
                      <td className="py-3 pr-4 text-slate-300">{formatDate(r.signed_up_at)}</td>
                      <td className="py-3 pr-4 text-slate-300">{formatDate(r.last_sign_in_at)}</td>
                      <td className="py-3 pr-4 text-slate-300">
                        {formatDate(r.last_habit_activity_at)}
                      </td>
                      <td className="py-3 pr-4 text-slate-300">
                        {r.total_habits} habits · {r.total_logs} logs
                      </td>
                      <td className="py-3 pr-4">
                        <span className={`rounded-full px-2.5 py-0.5 font-medium ${statusClass}`}>
                          {r.idle_days}d idle
                        </span>
                      </td>
                      <td className="py-3">
                        <a
                          href={`mailto:${r.email}?subject=${subject}&body=${body}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                        >
                          <Mail className="h-3 w-3 text-emerald-400" />
                          Remind
                        </a>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
        )}
      </main>
    </div>
  )
}
