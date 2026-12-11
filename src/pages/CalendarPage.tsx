import { useCallback, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { HeatmapCalendar } from '../components/HeatmapCalendar'
import { GridSkeleton } from '../components/Skeletons'
import { useCategories, useHabits, useLogs } from '../hooks/useDayLoopData'
import { usePreferences } from '../hooks/usePreferences'
import {
  formatFriendlyDate,
  formatMonthTitle,
  getCalendarGridDays,
  getMonthBounds,
} from '../lib/dates'
import { isHabitScheduledOnDate } from '../lib/recurrence'

const DAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function CalendarPage() {
  const { todayStr } = usePreferences()
  const [viewMode, setViewMode] = useState<'month' | 'heatmap'>('month')
  const [year, setYear] = useState(() => Number(todayStr.slice(0, 4)))
  const [month0, setMonth0] = useState(() => Number(todayStr.slice(5, 7)) - 1)
  const [selectedDay, setSelectedDay] = useState(todayStr)

  const monthFirstStr = `${year}-${String(month0 + 1).padStart(2, '0')}-01`
  const monthBounds = getMonthBounds(monthFirstStr)
  const rangeStart = viewMode === 'heatmap' ? `${year}-01-01` : monthBounds.start
  const rangeEnd = viewMode === 'heatmap' ? `${year}-12-31` : monthBounds.end

  const habitsQ = useHabits()
  const categoriesQ = useCategories()
  const logsQ = useLogs(rangeStart, rangeEnd)

  const habits = useMemo(() => habitsQ.data ?? [], [habitsQ.data])
  const categories = useMemo(() => categoriesQ.data ?? [], [categoriesQ.data])
  const logs = useMemo(() => logsQ.data ?? [], [logsQ.data])
  const loading = (habitsQ.isLoading && !habitsQ.data) || (logsQ.isLoading && !logsQ.data)

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const logMap = useMemo(
    () => new Map(logs.map((l) => [`${l.habit_id}_${l.log_date}`, l])),
    [logs]
  )
  const cells = useMemo(() => getCalendarGridDays(year, month0), [year, month0])

  const getDaySummary = useCallback(
    (dateStr: string) => {
      const scheduled = habits.filter((h) => {
        const hasLog = logMap.has(`${h.id}_${dateStr}`)
        if (h.archived && !hasLog) return false
        return isHabitScheduledOnDate(h, dateStr)
      })
      let completed = 0
      let skipped = 0
      for (const h of scheduled) {
        const log = logMap.get(`${h.id}_${dateStr}`)
        if (log?.status === 'completed') completed += 1
        else if (log?.status === 'skipped') skipped += 1
      }
      return { scheduled, completed, skipped }
    },
    [habits, logMap]
  )

  const monthTotals = useMemo(
    () =>
      cells.reduce(
        (acc, cell) => {
          if (!cell) return acc
          const s = getDaySummary(cell)
          acc.scheduled += s.scheduled.length
          acc.completed += s.completed
          acc.skipped += s.skipped
          return acc
        },
        { scheduled: 0, completed: 0, skipped: 0 }
      ),
    [cells, getDaySummary]
  )

  const monthPct =
    monthTotals.scheduled > 0
      ? Math.round((monthTotals.completed / monthTotals.scheduled) * 100)
      : 0

  const shiftPeriod = (delta: number) => {
    if (viewMode === 'heatmap') {
      setYear((y) => y + delta)
      return
    }
    const d = new Date(Date.UTC(year, month0 + delta, 1))
    const nextY = d.getUTCFullYear()
    const nextM0 = d.getUTCMonth()
    setYear(nextY)
    setMonth0(nextM0)
    setSelectedDay(`${nextY}-${String(nextM0 + 1).padStart(2, '0')}-01`)
  }

  const selectedSummary = useMemo(
    () => getDaySummary(selectedDay),
    [getDaySummary, selectedDay]
  )

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">
              {viewMode === 'heatmap' ? `${year} Habit Heatmap` : formatMonthTitle(year, month0)}
            </h1>
            {viewMode === 'month' ? (
              <p className="text-xs text-slate-400">
                {monthTotals.completed} / {monthTotals.scheduled} scheduled completions ({monthPct}
                %) · {monthTotals.skipped} skipped
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                Click any green square to inspect that day&apos;s habits
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View switcher */}
            <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  if (viewMode !== 'month') {
                    setViewMode('month')
                  }
                }}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  viewMode === 'month' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                Month Grid
              </button>
              <button
                type="button"
                onClick={() => {
                  if (viewMode !== 'heatmap') {
                    setViewMode('heatmap')
                  }
                }}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  viewMode === 'heatmap' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                Year Green Squares
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftPeriod(-1)}
                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 cursor-pointer"
                title={viewMode === 'heatmap' ? 'Previous year' : 'Previous month'}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setYear(Number(todayStr.slice(0, 4)))
                  setMonth0(Number(todayStr.slice(5, 7)) - 1)
                  setSelectedDay(todayStr)
                }}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                {viewMode === 'heatmap' ? 'This Year' : 'This Month'}
              </button>
              <button
                type="button"
                onClick={() => shiftPeriod(1)}
                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 cursor-pointer"
                title={viewMode === 'heatmap' ? 'Next year' : 'Next month'}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="mt-6">
            <GridSkeleton rows={6} />
          </div>
        ) : viewMode === 'heatmap' ? (
          <div className="mt-6">
            <HeatmapCalendar
              year={year}
              habits={habits}
              logs={logs}
              selectedDate={selectedDay}
              onSelectDate={setSelectedDay}
            />
          </div>
        ) : (
          <>
            {/* Legend */}
            <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-emerald-500/40 border border-emerald-500" />
                100% done
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-emerald-500/15 border border-emerald-500/40" />
                Partial
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-rose-500/15 border border-rose-500/40" />
                Missed (past)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-slate-900 border border-slate-700" />
                Upcoming / None
              </span>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <div className="grid grid-cols-7 gap-2 text-center text-xs font-medium text-slate-400 pb-2">
                {DAY_HEADERS.map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {cells.map((dateStr, idx) => {
                  if (!dateStr) {
                    return <div key={`empty-${idx}`} className="h-16 sm:h-20 rounded-xl" />
                  }

                  const { scheduled, completed } = getDaySummary(dateStr)
                  const total = scheduled.length
                  const dayNum = Number(dateStr.split('-')[2])
                  const isToday = dateStr === todayStr
                  const isSelected = dateStr === selectedDay
                  const isPast = dateStr < todayStr

                  let tone = 'border-slate-800 bg-slate-950/70'
                  if (total > 0) {
                    if (completed === total) {
                      tone = 'border-emerald-500/60 bg-emerald-500/20'
                    } else if (completed > 0) {
                      tone = 'border-emerald-500/30 bg-emerald-500/10'
                    } else if (isPast) {
                      tone = 'border-rose-500/30 bg-rose-500/10'
                    }
                  }

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => setSelectedDay(dateStr)}
                      className={`flex h-16 sm:h-20 flex-col justify-between rounded-xl border p-2 text-left transition cursor-pointer ${tone} ${
                        isSelected ? 'ring-2 ring-white/80' : 'hover:border-slate-600'
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                          isToday ? 'bg-emerald-500 text-slate-950' : 'text-slate-200'
                        }`}
                      >
                        {dayNum}
                      </span>

                      {total > 0 && (
                        <span className="text-[11px] font-medium text-slate-300">
                          {completed}/{total}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )}

        {/* Selected Day Details */}
        <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">
                {formatFriendlyDate(selectedDay)}
              </h2>
              <p className="text-xs text-slate-400">
                {selectedSummary.completed} of {selectedSummary.scheduled.length} completed
              </p>
            </div>
            <Link
              to={`/?date=${selectedDay}`}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Open in Today View
            </Link>
          </div>

          {selectedSummary.scheduled.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">No habits scheduled on this day.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {selectedSummary.scheduled.map((h) => {
                const log = logMap.get(`${h.id}_${selectedDay}`)
                const cat = h.category_id ? catMap.get(h.category_id) : undefined
                const status =
                  log?.status === 'completed'
                    ? 'Completed'
                    : log?.status === 'skipped'
                      ? `Skipped (${log.skip_reason ?? 'Skipped'})`
                      : selectedDay < todayStr
                        ? 'Missed'
                        : 'Pending'

                const badgeClass =
                  log?.status === 'completed'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : log?.status === 'skipped'
                      ? 'bg-amber-500/15 text-amber-300'
                      : selectedDay < todayStr
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-slate-800 text-slate-300'

                return (
                  <li
                    key={h.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {cat && <span>{cat.icon}</span>}
                      <span className="font-medium text-slate-100">{h.title}</span>
                      <span className="text-slate-500">
                        · {log?.actual_minutes ?? h.planned_minutes} mins
                      </span>
                      {log?.note && <span className="text-slate-400">· &ldquo;{log.note}&rdquo;</span>}
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 font-medium ${badgeClass}`}>
                      {status}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </main>
  )
}
