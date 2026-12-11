import { useMemo, useState } from 'react'
import {
  Activity,
  Download,
  Mail,
  RefreshCw,
  Search,
  Shield,
  Users,
} from 'lucide-react'
import { Navigate } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DashboardSkeleton } from '../components/Skeletons'
import { useAdminStats, useAdminUsers, useIsAdmin } from '../hooks/useAdmin'
import { exportAdminUsersToCsv } from '../lib/admin'

const PROVIDER_COLORS: Record<string, string> = {
  google: '#10b981',
  email: '#38bdf8',
}

export function DevMetricsPage() {
  const adminQ = useIsAdmin()
  const isAdmin = Boolean(adminQ.data)
  const statsQ = useAdminStats(isAdmin)
  const usersQ = useAdminUsers(isAdmin)

  const [filter, setFilter] = useState<'all' | 'active' | 'idle5' | 'idle7'>('all')
  const [search, setSearch] = useState('')

  const rows = useMemo(() => usersQ.data ?? [], [usersQ.data])
  const stats = statsQ.data

  const { activeCount, idle5Count, idle7Count } = useMemo(
    () => ({
      activeCount: rows.filter((r) => r.idle_days < 5).length,
      idle5Count: rows.filter((r) => r.idle_days >= 5 && r.idle_days < 7).length,
      idle7Count: rows.filter((r) => r.idle_days >= 7).length,
    }),
    [rows]
  )

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      if (filter === 'active' && r.idle_days >= 5) return false
      if (filter === 'idle5' && r.idle_days < 5) return false
      if (filter === 'idle7' && r.idle_days < 7) return false
      if (q) {
        const hay = `${r.email} ${r.display_name ?? ''} ${r.provider}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [rows, filter, search])

  if (adminQ.isLoading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8">
        <DashboardSkeleton />
      </main>
    )
  }

  if (!isAdmin) {
    return <Navigate to="/today" replace />
  }

  const loading = (statsQ.isLoading && !stats) || (usersQ.isLoading && rows.length === 0)
  const errorObj = statsQ.error ?? usersQ.error
  const errorMsg = errorObj instanceof Error ? errorObj.message : null

  const signupSeries = (stats?.signups_by_day ?? []).map((pt) => ({
    ...pt,
    shortDate: pt.date.slice(5),
  }))

  const retentionSeries = stats
    ? [
        { name: 'DAU (24h)', users: stats.dau, fill: '#10b981' },
        { name: 'WAU (7d)', users: stats.wau, fill: '#38bdf8' },
        { name: 'MAU (30d)', users: stats.mau, fill: '#a855f7' },
        { name: 'New (7d)', users: stats.new_users_7d, fill: '#f59e0b' },
        { name: 'Returning (7d)', users: stats.returning_users_7d, fill: '#34d399' },
      ]
    : []

  const providerSeries = (stats?.providers ?? []).map((p) => ({
    name: p.provider.toUpperCase(),
    value: p.count,
    color: PROVIDER_COLORS[p.provider.toLowerCase()] ?? '#94a3b8',
  }))

  const formatDate = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : 'Never'

  const handleDownloadCsv = () => {
    const csv = exportAdminUsersToCsv(visibleRows)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dayloop-users-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
            <Shield className="h-3.5 w-3.5" />
            Admin Analytics (DB-Protected)
          </span>
          <h1 className="mt-1 text-2xl font-bold">Adoption, Retention &amp; Activity</h1>
          <p className="text-xs text-slate-400">
            Live signups, DAU/WAU/MAU retention, auth providers, and idle accounts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={visibleRows.length === 0}
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-emerald-400" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              void statsQ.refetch()
              void usersQ.refetch()
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 space-y-1">
          <p className="font-semibold">Admin RPC unavailable: {errorMsg}</p>
          <p className="text-amber-300/80">
            Run <code>004_admin_profiles_stats.sql</code> in Supabase SQL Editor and insert your{' '}
            <code>user_id</code> into <code>public.admins</code>.
          </p>
        </div>
      )}

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* Overview KPI Cards */}
          <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Users className="h-3.5 w-3.5" /> Total Signups
              </p>
              <p className="mt-1 text-2xl font-bold text-white">{stats?.total_signups ?? rows.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-400">DAU (24h)</p>
              <p className="mt-1 text-2xl font-bold text-emerald-400">{stats?.dau ?? 0}</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-400">WAU (7d)</p>
              <p className="mt-1 text-2xl font-bold text-sky-400">{stats?.wau ?? 0}</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-400">MAU (30d)</p>
              <p className="mt-1 text-2xl font-bold text-violet-400">{stats?.mau ?? 0}</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-400">New / Returning (7d)</p>
              <p className="mt-1 text-xl font-bold text-amber-300">
                {stats?.new_users_7d ?? 0} / {stats?.returning_users_7d ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Activity className="h-3.5 w-3.5" /> Habits / Logs
              </p>
              <p className="mt-1 text-xl font-bold text-white">
                {stats?.total_habits ?? 0} / {stats?.total_logs ?? 0}
              </p>
            </div>
          </section>

          {/* Charts Row */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <h2 className="text-sm font-semibold text-white mb-1">Signups (Last 30 Days)</h2>
              <p className="text-xs text-slate-400 mb-4">Daily new accounts created in UTC</p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={signupSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="shortDate" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="signups"
                      name="Signups"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 flex flex-col justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white mb-1">Providers &amp; Active Split</h2>
                <p className="text-xs text-slate-400 mb-3">Google vs Email signups</p>
                <div className="h-40 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={providerSeries}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={38}
                        outerRadius={60}
                        paddingAngle={3}
                      >
                        {providerSeries.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                {providerSeries.map((p) => (
                  <span
                    key={p.name}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 px-2.5 py-1 text-slate-200"
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                    {p.name}: {p.value}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-sm font-semibold text-white mb-1">Retention &amp; Cohort Activity</h2>
            <p className="text-xs text-slate-400 mb-4">DAU / WAU / MAU vs New &amp; Returning users</p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={retentionSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="users" name="Users" radius={[6, 6, 0, 0]}>
                    {retentionSeries.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Filter Tabs & Search */}
          <div className="flex flex-wrap items-center justify-between gap-3">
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

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search email or provider..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Users Table */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="pb-2.5 pr-4">User</th>
                  <th className="pb-2.5 pr-4">Provider</th>
                  <th className="pb-2.5 pr-4">Created</th>
                  <th className="pb-2.5 pr-4">Last Seen</th>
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
                    `Hi ${r.display_name || 'there'},\n\nIt has been ${r.idle_days} days since your last check-in on DayLoop. Open your Today checklist to keep your momentum going:\nhttps://j-ar-vis.github.io/dayloop/\n\n— DayLoop`
                  )

                  return (
                    <tr key={r.user_id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-white">{r.display_name || 'User'}</div>
                        <div className="text-[11px] text-slate-400">{r.email}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] uppercase text-slate-300">
                          {r.provider}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-slate-300">{formatDate(r.signed_up_at)}</td>
                      <td className="py-3 pr-4 text-slate-300">{formatDate(r.last_seen_at)}</td>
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
        </>
      )}
    </main>
  )
}
