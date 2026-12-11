import { useMemo } from 'react'
import { formatFriendlyDate, getLocalDateString, parseLocalDate } from '../lib/dates'
import { isHabitScheduledOnDate } from '../lib/recurrence'
import type { Habit, HabitLog } from '../types/habit'

interface Props {
  year: number
  habits: Habit[]
  logs: HabitLog[]
  selectedDate?: string
  onSelectDate?: (dateStr: string) => void
}

interface HeatmapCell {
  dateStr: string | null
  scheduledCount: number
  completedCount: number
  pct: number
  tone: string
  tooltip: string
}

const ROW_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun']

function getSquareTone(scheduledCount: number, completedCount: number): string {
  if (scheduledCount === 0 || completedCount === 0) {
    return 'bg-slate-800/80 border-slate-800'
  }
  const ratio = completedCount / scheduledCount
  if (ratio >= 1) return 'bg-emerald-400 border-emerald-300'
  if (ratio >= 0.67) return 'bg-emerald-500 border-emerald-400/80'
  if (ratio >= 0.34) return 'bg-emerald-700 border-emerald-600/80'
  return 'bg-emerald-900 border-emerald-800/80'
}

export function HeatmapCalendar({
  year,
  habits,
  logs,
  selectedDate,
  onSelectDate,
}: Props) {
  const weeks = useMemo(() => {
    const logMap = new Map(logs.map((l) => [`${l.habit_id}_${l.log_date}`, l]))

    const jan1 = new Date(year, 0, 1)
    const dec31 = new Date(year, 11, 31)
    const jan1Iso = jan1.getDay() === 0 ? 7 : jan1.getDay()

    const cursor = new Date(jan1)
    cursor.setDate(cursor.getDate() - (jan1Iso - 1))

    const result: HeatmapCell[][] = []
    while (cursor <= dec31) {
      const week: HeatmapCell[] = []
      for (let i = 0; i < 7; i++) {
        if (cursor.getFullYear() === year) {
          const dateStr = getLocalDateString(cursor)
          let scheduledCount = 0
          let completedCount = 0

          for (const h of habits) {
            const log = logMap.get(`${h.id}_${dateStr}`)
            if (h.archived && !log) continue
            if (!isHabitScheduledOnDate(h, dateStr)) continue
            scheduledCount += 1
            if (log?.status === 'completed') completedCount += 1
          }

          const pct =
            scheduledCount > 0 ? Math.round((completedCount / scheduledCount) * 100) : 0
          week.push({
            dateStr,
            scheduledCount,
            completedCount,
            pct,
            tone: getSquareTone(scheduledCount, completedCount),
            tooltip: `${formatFriendlyDate(dateStr)} — ${completedCount}/${scheduledCount} (${pct}%)`,
          })
        } else {
          week.push({
            dateStr: null,
            scheduledCount: 0,
            completedCount: 0,
            pct: 0,
            tone: '',
            tooltip: '',
          })
        }
        cursor.setDate(cursor.getDate() + 1)
      }
      result.push(week)
    }
    return result
  }, [year, habits, logs])

  const monthLabels = useMemo(
    () =>
      Array.from({ length: 12 }, (_, m) =>
        parseLocalDate(`${year}-${String(m + 1).padStart(2, '0')}-01`).toLocaleDateString(
          'en-IN',
          { month: 'short' }
        )
      ),
    [year]
  )

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-white">{year} Consistency Heatmap</h2>
          <p className="text-xs text-slate-400">
            Dark to bright green squares based on daily completion %
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <span>Less</span>
          <span className="h-3 w-3 rounded-[3px] border border-slate-800 bg-slate-800/80" />
          <span className="h-3 w-3 rounded-[3px] border border-emerald-800/80 bg-emerald-900" />
          <span className="h-3 w-3 rounded-[3px] border border-emerald-600/80 bg-emerald-700" />
          <span className="h-3 w-3 rounded-[3px] border border-emerald-400/80 bg-emerald-500" />
          <span className="h-3 w-3 rounded-[3px] border border-emerald-300 bg-emerald-400" />
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="inline-flex gap-1.5">
          {/* Weekday labels */}
          <div className="grid grid-rows-7 gap-1 pr-1 text-[10px] text-slate-500">
            {ROW_LABELS.map((label, i) => (
              <span key={i} className="flex h-3.5 items-center">
                {label}
              </span>
            ))}
          </div>

          {/* Week columns */}
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-rows-7 gap-1">
              {week.map((cell, dIdx) => {
                if (!cell.dateStr) {
                  return <div key={`pad-${wIdx}-${dIdx}`} className="h-3.5 w-3.5" />
                }

                const dateStr = cell.dateStr
                const isSelected = dateStr === selectedDate

                return (
                  <button
                    key={dateStr}
                    type="button"
                    title={cell.tooltip}
                    aria-label={cell.tooltip}
                    onClick={() => onSelectDate?.(dateStr)}
                    className={`h-3.5 w-3.5 rounded-[3px] border transition cursor-pointer ${cell.tone} ${
                      isSelected ? 'ring-2 ring-white' : 'hover:ring-1 hover:ring-slate-300'
                    }`}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Month markers */}
      <div className="mt-1 flex justify-between px-7 text-[10px] text-slate-500">
        {monthLabels.map((mName) => (
          <span key={mName}>{mName}</span>
        ))}
      </div>
    </div>
  )
}
