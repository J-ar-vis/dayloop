import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, Flame, Sparkles, TrendingUp } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { HeatmapCalendar } from '../components/HeatmapCalendar'
import { Navbar } from '../components/Navbar'
import { useFocusRefresh } from '../hooks/useFocusRefresh'
import {
  computeAnalytics,
  exportLogsToCsv,
  getDateRangeForPeriod,
} from '../lib/analytics'
import type { DashboardPeriod } from '../lib/analytics'
import { formatFriendlyDate, getLocalDateString, getMonthBounds } from '../lib/dates'
import { supabase } from '../lib/supabase'
import type { Category, Habit, HabitLog } from '../types/habit'

function MiniSparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) {
    return <span className="text-[11px] text-slate-500">—</span>
  }
  const w = 72
  const h = 22
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w
      const y = h - (v / 100) * (h - 4) - 2
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline fill="none" stroke={color} strokeWidth={2} points={points} />
    </svg>
  )
}

export function DashboardPage() {
  const todayStr = getLocalDateString()
  const monthBounds = getMonthBounds(todayStr)
  const currentYear = new Date().getFullYear()

  const [period, setPeriod] = useState<DashboardPeriod>('monthly')
  const [customStart, setCustomStart] = useState(monthBounds.start)
  const [customEnd, setCustomEnd] = useState(todayStr)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [habitFilter, setHabitFilter] = useState('all')

  const [habits, setHabits] = useState<Habit[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [logs, setLogs] = useState<HabitLog[]>([])
  const [loading, setLoading] = useState(true)

  const { startStr, endStr } = getDateRangeForPeriod(
    period,
    todayStr,
    customStart,
    customEnd
  )

  const fetchStart = startStr < `${currentYear}-01-01` ? startStr : `${currentYear}-01-01`
  const fetchEnd = endStr > `${currentYear}-12-31` ? endStr : `${currentYear}-12-31`

  const fetchDashboard = useCallback(async () => {
    const [habRes, catRes, logRes] = await Promise.all([
      supabase.from('habits').select('*').order('created_at'),
      supabase.from('categories').select('*').order('sort_order'),
      supabase
        .from('habit_logs')
        .select('*')
        .gte('log_date', fetchStart)
        .lte('log_date', fetchEnd),
    ])
    return {
      habits: habRes.data ?? [],
      categories: catRes.data ?? [],
      logs: logRes.data ?? [],
    }
  }, [fetchStart, fetchEnd])

  useEffect(() => {
    let cancelled = false
    fetchDashboard().then((data) => {
      if (cancelled) return
      setHabits(data.habits)
      setCategories(data.categories)
      setLogs(data.logs)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [fetchDashboard])

  useFocusRefresh(
    useCallback(() => {
      fetchDashboard().then((data) => {
        setHabits(data.habits)
        setCategories(data.categories)
        setLogs(data.logs)
      })
    }, [fetchDashboard])
  )

  const analytics = useMemo(
    () =>
      computeAnalytics({
        habits,
        categories,
        logs,
        startStr,
        endStr,
        todayStr,
        categoryFilter,
        habitFilter,
      }),
    [habits, categories, logs, startStr, endStr, todayStr, categoryFilter, habitFilter]
  )

  const expectedHrs = (analytics.expectedMinutes / 60).toFixed(1)
  const achievedHrs = (analytics.achievedMinutes / 60).toFixed(1)
  const timePct =
    analytics.expectedMinutes > 0
      ? Math.round((analytics.achievedMinutes / analytics.expectedMinutes) * 100)
      : 0

  const paceMeta = {
    ahead: { label: 'Ahead of Target', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
    on_track: { label: 'On Track', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
    behind: { label: 'Behind Pace', cls: 'bg-rose-500/15 text-rose-300 border-rose-500/40' },
  }[analytics.paceStatus]

  const timePieData = analytics.categoryStats
    .filter((c) => c.achievedMinutes > 0)
    .map((c) => ({
      name: `${c.icon} ${c.name}`,
      value: Number((c.achievedMinutes / 60).toFixed(2)),
      color: c.color,
    }))

  const filteredHabitsForHeatmap = habits.filter((h) => {
    if (categoryFilter !== 'all' && (h.category_id ?? 'uncategorized') !== categoryFilter) {
      return false
    }
    if (habitFilter !== 'all' && h.id !== habitFilter) return false
    return true
  })

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        {/* Header + Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h1 className="text-2xl font-bold">Analytics Dashboard</h1>
              <p className="text-xs text-slate-400">
                {startStr} to {endStr}
              </p>
            </div>
            <span className={`rounded-full border px-3 py-1 text-xs font-medium ${paceMeta.cls}`}>
              {paceMeta.label}
            </span>
          </div>

          <button
            type="button"
            onClick={() => exportLogsToCsv(habits, categories, logs)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>

        {/* Period & Filters Bar */}
        <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-3">
          <div className="inline-flex flex-wrap rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
            {(['daily', 'weekly', 'monthly', 'yearly', 'custom'] as DashboardPeriod[]).map(
              (p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`rounded-md px-3 py-1.5 capitalize font-medium cursor-pointer ${
                    period === p ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  {p}
                </button>
              )
            )}
          </div>

          {period === 'custom' && (
            <div className="flex items-center gap-2 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
              />
              <span className="text-slate-500">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
              />
            </div>
          )}

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value)
              setHabitFilter('all')
            }}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
          </select>

          <select
            value={habitFilter}
            onChange={(e) => setHabitFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
          >
            <option value="all">All Habits</option>
            {habits
              .filter(
                (h) =>
                  categoryFilter === 'all' ||
                  (h.category_id ?? 'uncategorized') === categoryFilter
              )
              .map((h) => (
                <option key={h.id} value={h.id}>
                  {h.title}
                </option>
              ))}
          </select>
        </section>

        {loading ? (
          <p className="text-sm text-slate-400">Crunching your habit analytics...</p>
        ) : (
          <>
            {/* KPI Row */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-xs text-slate-400">Expected vs Achieved Time</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {achievedHrs} / {expectedHrs} hrs
                </p>
                <p className="text-xs text-emerald-400 mt-0.5">{timePct}% of planned hours</p>
                <div className="mt-3 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${Math.min(100, timePct)}%` }}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-xs text-slate-400">Consistency Score</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {analytics.completionPct}%
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {analytics.completedHabits} completed · {analytics.skippedHabits} skipped ·{' '}
                  {analytics.missedHabits} missed
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-xs text-slate-400 flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                  100% Day Streak
                </p>
                <p className="mt-1 text-xl font-bold text-white">
                  {analytics.currentStreak} days
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Longest in range: {analytics.longestStreak} days
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-xs text-slate-400">Best &amp; Worst Day</p>
                <p className="mt-1 text-xs text-emerald-300">
                  Best:{' '}
                  {analytics.bestDay
                    ? `${formatFriendlyDate(analytics.bestDay.date)} (${analytics.bestDay.pct}%)`
                    : '—'}
                </p>
                <p className="mt-1.5 text-xs text-rose-300">
                  Worst:{' '}
                  {analytics.worstDay
                    ? `${formatFriendlyDate(analytics.worstDay.date)} (${analytics.worstDay.pct}%)`
                    : '—'}
                </p>
              </div>
            </section>

            {/* Charts Row 1: Grouped Bar + Trend Area */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <h2 className="text-sm font-semibold text-white">
                  Expected vs Achieved (Hours)
                </h2>
                <p className="text-xs text-slate-400 mb-4">
                  Planned hours compared against actual completed hours
                </p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.trendSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          border: '1px solid #334155',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="plannedHours" name="Planned (hrs)" fill="#475569" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="achievedHours" name="Achieved (hrs)" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <h2 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                  Completion % Trend (Target: 80%)
                </h2>
                <p className="text-xs text-slate-400 mb-4">
                  Dotted line shows your 80% consistency benchmark
                </p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.trendSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} unit="%" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          border: '1px solid #334155',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <ReferenceLine
                        y={80}
                        stroke="#f59e0b"
                        strokeDasharray="4 4"
                        label={{ value: 'Target 80%', fill: '#f59e0b', fontSize: 10 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="completionPct"
                        name="Completion %"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            {/* Charts Row 2: Two Donut Charts */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <h2 className="text-sm font-semibold text-white">Time Split by Category (hrs)</h2>
                {timePieData.length === 0 ? (
                  <p className="py-16 text-center text-xs text-slate-500">
                    Complete habits to see your category time split.
                  </p>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={timePieData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={55}
                          outerRadius={85}
                          paddingAngle={3}
                        >
                          {timePieData.map((entry, idx) => (
                            <Cell key={idx} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid #334155',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <h2 className="text-sm font-semibold text-white">
                  Completed vs Skipped vs Missed
                </h2>
                {analytics.statusSplit.length === 0 ? (
                  <p className="py-16 text-center text-xs text-slate-500">
                    No scheduled habit data in this date range yet.
                  </p>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.statusSplit}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={55}
                          outerRadius={85}
                          paddingAngle={3}
                        >
                          {analytics.statusSplit.map((entry, idx) => (
                            <Cell key={idx} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid #334155',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </section>

            {/* GitHub-style Green-Square Heatmap */}
            <HeatmapCalendar
              year={currentYear}
              habits={filteredHabitsForHeatmap}
              logs={logs}
            />

            {/* Same-Day vs. Backdated Logging Timeliness Analysis */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Logging Timeliness (Same-Day vs. Backdated Catch-Up)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Tracks how often habits were checked off on the exact day vs. caught up later
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-emerald-300 font-medium">
                    Same-Day: {analytics.onTimeLogPct}% ({analytics.sameDayLogs})
                  </span>
                  <span className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-amber-300 font-medium">
                    Backdated: {analytics.backdatedLogs}
                  </span>
                  <span className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-slate-300">
                    Avg Catch-Up Delay: {analytics.avgBackdateDelayDays}d
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <h3 className="text-xs font-semibold text-slate-200 mb-2">
                    Same-Day vs. Backdated Split
                  </h3>
                  {analytics.timelinessSplit.length === 0 ? (
                    <p className="py-14 text-center text-xs text-slate-500">
                      Complete habits to measure logging timeliness.
                    </p>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={analytics.timelinessSplit}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={48}
                            outerRadius={76}
                            paddingAngle={3}
                          >
                            {analytics.timelinessSplit.map((entry, idx) => (
                              <Cell key={idx} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#0f172a',
                              border: '1px solid #334155',
                              borderRadius: '8px',
                              fontSize: '12px',
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '12px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <h3 className="text-xs font-semibold text-slate-200 mb-2">
                    Same-Day Logging % Over Time
                  </h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={analytics.timelinessTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                        <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} unit="%" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid #334155',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Line
                          type="monotone"
                          dataKey="sameDayPct"
                          name="Same-Day %"
                          stroke="#10b981"
                          strokeWidth={2}
                          dot={{ r: 3 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </section>

            {/* Category Breakdown Table with Sparklines */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 overflow-x-auto">
              <h2 className="text-sm font-semibold text-white mb-4">
                Category Breakdown &amp; Trend
              </h2>
              {analytics.categoryStats.length === 0 ? (
                <p className="text-xs text-slate-400">No category activity in this range.</p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="pb-2">Category</th>
                      <th className="pb-2">Completed / Planned</th>
                      <th className="pb-2">Hours (Actual / Plan)</th>
                      <th className="pb-2">Rate</th>
                      <th className="pb-2">Trend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {analytics.categoryStats.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2.5 font-medium text-slate-100">
                          {c.icon} {c.name}
                        </td>
                        <td className="py-2.5 text-slate-300">
                          {c.completedCount} / {c.scheduledCount}
                        </td>
                        <td className="py-2.5 text-slate-300">
                          {(c.achievedMinutes / 60).toFixed(1)} /{' '}
                          {(c.plannedMinutes / 60).toFixed(1)} hrs
                        </td>
                        <td className="py-2.5 text-emerald-400 font-medium">
                          {c.completionPct}%
                        </td>
                        <td className="py-2.5">
                          <MiniSparkline values={c.sparkline} color={c.color} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            {/* Insights & Per-Habit Streaks */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <h2 className="text-sm font-semibold text-white flex items-center gap-1.5 mb-3">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  Smart Insights
                </h2>
                {analytics.insights.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Log a few days of morning and evening habits to unlock personalized insights.
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs text-slate-300">
                    {analytics.insights.map((line, i) => (
                      <li
                        key={i}
                        className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2"
                      >
                        {line}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <h2 className="text-sm font-semibold text-white mb-3">Habit Streaks</h2>
                {analytics.habitStreaks.length === 0 ? (
                  <p className="text-xs text-slate-400">No active habits in this filter.</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {analytics.habitStreaks.map((s) => (
                      <li
                        key={s.habitId}
                        className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2"
                      >
                        <span className="font-medium text-slate-200">{s.title}</span>
                        <span className="text-slate-400">
                          🔥 {s.currentStreak}d · Best {s.longestStreak}d ({s.completionPct}%)
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
