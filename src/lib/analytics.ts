import {
  diffCalendarDays,
  getIsoWeekday,
  getLocalDateString,
  getLogicalDateString,
  getMonthBounds,
  getYearBounds,
  parseUtcDate,
  shiftLocalDate,
} from './dates'
import { isHabitScheduledOnDate } from './recurrence'
import type { Category, Habit, HabitLog } from '../types/habit'

export type DashboardPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom'

export interface TrendPoint {
  label: string
  plannedHours: number
  achievedHours: number
  completionPct: number
}

export interface CategoryStat {
  id: string
  name: string
  icon: string
  color: string
  plannedMinutes: number
  achievedMinutes: number
  scheduledCount: number
  completedCount: number
  completionPct: number
  sparkline: number[]
}

export interface HabitStreakRow {
  habitId: string
  title: string
  currentStreak: number
  longestStreak: number
  completedCount: number
  scheduledCount: number
  completionPct: number
}

export interface DashboardAnalytics {
  expectedMinutes: number
  achievedMinutes: number
  expectedHabits: number
  completedHabits: number
  skippedHabits: number
  missedHabits: number
  completionPct: number
  paceStatus: 'ahead' | 'on_track' | 'behind'
  trendSeries: TrendPoint[]
  categoryStats: CategoryStat[]
  statusSplit: { name: string; value: number; color: string }[]
  bestDay: { date: string; pct: number } | null
  worstDay: { date: string; pct: number } | null
  currentStreak: number
  longestStreak: number
  habitStreaks: HabitStreakRow[]
  insights: string[]
  sameDayLogs: number
  backdatedLogs: number
  onTimeLogPct: number
  avgBackdateDelayDays: number
  timelinessSplit: { name: string; value: number; color: string }[]
  timelinessTrend: { label: string; sameDayPct: number; backdatedCount: number }[]
}

export function enumerateDates(startStr: string, endStr: string): string[] {
  if (!startStr || !endStr || startStr > endStr) return []
  const result: string[] = []
  let cursor = startStr
  // Safety cap at 400 days to avoid runaway loops on invalid inputs
  while (cursor <= endStr && result.length < 400) {
    result.push(cursor)
    cursor = shiftLocalDate(cursor, 1)
  }
  return result
}

export function getDateRangeForPeriod(
  period: DashboardPeriod,
  todayStr: string,
  customStart: string,
  customEnd: string
): { startStr: string; endStr: string } {
  if (period === 'daily') return { startStr: todayStr, endStr: todayStr }
  if (period === 'weekly') {
    const iso = getIsoWeekday(todayStr)
    const monday = shiftLocalDate(todayStr, -(iso - 1))
    const sunday = shiftLocalDate(monday, 6)
    return { startStr: monday, endStr: sunday }
  }
  if (period === 'monthly') {
    const b = getMonthBounds(todayStr)
    return { startStr: b.start, endStr: b.end }
  }
  if (period === 'yearly') {
    const b = getYearBounds(todayStr)
    return { startStr: b.start, endStr: b.end }
  }
  return {
    startStr: customStart <= customEnd ? customStart : customEnd,
    endStr: customStart <= customEnd ? customEnd : customStart,
  }
}

export function computeStreakForDates(
  datesAsc: string[],
  todayStr: string,
  isSuccessOnDate: (dateStr: string) => boolean | null
): { currentStreak: number; longestStreak: number } {
  let longest = 0
  let running = 0
  let lastApplicableStatus: boolean | null = null

  for (const d of datesAsc) {
    if (d > todayStr) break
    const ok = isSuccessOnDate(d)
    if (ok === null) continue // Not scheduled on this day -> doesn't break streak
    lastApplicableStatus = ok
    if (ok) {
      running += 1
      if (running > longest) longest = running
    } else {
      // Allow Today to still be in progress without zeroing yesterday's active streak
      if (d !== todayStr) {
        running = 0
      }
    }
  }

  // If today was scheduled and not yet completed, current streak is up to yesterday's run
  const current = lastApplicableStatus === false && datesAsc.includes(todayStr) ? running : running
  return { currentStreak: current, longestStreak: longest }
}

export function computeAnalytics(params: {
  habits: Habit[]
  categories: Category[]
  logs: HabitLog[]
  startStr: string
  endStr: string
  todayStr: string
  categoryFilter: string
  habitFilter: string
  timeZone?: string
  dayBoundaryHour?: number
  skipNeutral?: boolean
}): DashboardAnalytics {
  const {
    habits,
    categories,
    logs,
    startStr,
    endStr,
    todayStr,
    categoryFilter,
    habitFilter,
    timeZone,
    dayBoundaryHour = 0,
    skipNeutral = false,
  } = params

  const filteredHabits = habits.filter((h) => {
    if (categoryFilter !== 'all' && (h.category_id ?? 'uncategorized') !== categoryFilter) {
      return false
    }
    if (habitFilter !== 'all' && h.id !== habitFilter) return false
    return true
  })

  const logMap = new Map(logs.map((l) => [`${l.habit_id}_${l.log_date}`, l]))
  const allDates = enumerateDates(startStr, endStr)
  const effectiveEnd = endStr < todayStr ? endStr : todayStr

  let expectedMinutes = 0
  let achievedMinutes = 0
  let expectedHabits = 0
  let completedHabits = 0
  let skippedHabits = 0
  let missedHabits = 0

  let expectedToDate = 0
  let completedToDate = 0

  const dayRows: {
    date: string
    plannedMins: number
    achievedMins: number
    scheduled: number
    completed: number
    skipped: number
    sameDay: number
    backdated: number
  }[] = []

  let sameDayLogs = 0
  let backdatedLogs = 0
  let backdateDelaySum = 0

  const catTotals = new Map<
    string,
    { planned: number; achieved: number; scheduled: number; completed: number; dailyPcts: number[] }
  >()

  let morningScheduled = 0
  let morningCompleted = 0
  let eveningScheduled = 0
  let eveningCompleted = 0

  for (const d of allDates) {
    let dayPlanned = 0
    let dayAchieved = 0
    let dayScheduled = 0
    let dayCompleted = 0
    let daySkipped = 0
    let daySameDay = 0
    let dayBackdated = 0
    const catDayMap = new Map<string, { scheduled: number; completed: number }>()

    for (const h of filteredHabits) {
      const log = logMap.get(`${h.id}_${d}`)
      if (h.archived && !log) continue
      if (!isHabitScheduledOnDate(h, d)) continue

      dayScheduled += 1
      dayPlanned += h.planned_minutes
      expectedHabits += 1
      expectedMinutes += h.planned_minutes

      const catKey = h.category_id ?? 'uncategorized'
      const catEntry = catDayMap.get(catKey) ?? { scheduled: 0, completed: 0 }
      catEntry.scheduled += 1

      const isToDate = d <= effectiveEnd
      if (isToDate) expectedToDate += 1

      const startHour = h.start_time ? Number(h.start_time.split(':')[0]) : null
      if (isToDate && startHour !== null) {
        if (startHour < 12) morningScheduled += 1
        else if (startHour >= 17) eveningScheduled += 1
      }

      if (log?.status === 'completed') {
        const mins = log.actual_minutes ?? h.planned_minutes
        dayCompleted += 1
        dayAchieved += mins
        completedHabits += 1
        achievedMinutes += mins
        catEntry.completed += 1

        if (log.completed_at) {
          const completedLocal = timeZone
            ? getLogicalDateString(new Date(log.completed_at), timeZone, dayBoundaryHour)
            : getLocalDateString(new Date(log.completed_at))
          if (completedLocal > d) {
            dayBackdated += 1
            backdatedLogs += 1
            const diffDays = Math.max(1, diffCalendarDays(d, completedLocal))
            backdateDelaySum += diffDays
          } else {
            daySameDay += 1
            sameDayLogs += 1
          }
        } else {
          daySameDay += 1
          sameDayLogs += 1
        }
        if (isToDate) {
          completedToDate += 1
          if (startHour !== null) {
            if (startHour < 12) morningCompleted += 1
            else if (startHour >= 17) eveningCompleted += 1
          }
        }
      } else if (log?.status === 'skipped') {
        daySkipped += 1
        skippedHabits += 1
      } else if (d < todayStr) {
        missedHabits += 1
      }

      catDayMap.set(catKey, catEntry)

      const totalCat = catTotals.get(catKey) ?? {
        planned: 0,
        achieved: 0,
        scheduled: 0,
        completed: 0,
        dailyPcts: [],
      }
      totalCat.planned += h.planned_minutes
      totalCat.scheduled += 1
      if (log?.status === 'completed') {
        totalCat.achieved += log.actual_minutes ?? h.planned_minutes
        totalCat.completed += 1
      }
      catTotals.set(catKey, totalCat)
    }

    for (const [catKey, stats] of catDayMap.entries()) {
      const totalCat = catTotals.get(catKey)
      if (totalCat && stats.scheduled > 0) {
        totalCat.dailyPcts.push(Math.round((stats.completed / stats.scheduled) * 100))
      }
    }

    dayRows.push({
      date: d,
      plannedMins: dayPlanned,
      achievedMins: dayAchieved,
      scheduled: dayScheduled,
      completed: dayCompleted,
      skipped: daySkipped,
      sameDay: daySameDay,
      backdated: dayBackdated,
    })
  }

  // Group into monthly buckets if range > 45 days so charts stay readable
  const trendSeries: TrendPoint[] = []
  const timelinessTrend: { label: string; sameDayPct: number; backdatedCount: number }[] = []
  if (dayRows.length > 45) {
    const monthBuckets = new Map<
      string,
      {
        label: string
        planned: number
        achieved: number
        scheduled: number
        completed: number
        sameDay: number
        backdated: number
      }
    >()
    const monthLabelCache = new Map<string, string>()
    for (const r of dayRows) {
      const ym = r.date.slice(0, 7)
      let label = monthLabelCache.get(ym)
      if (!label) {
        label = parseUtcDate(`${ym}-01`).toLocaleDateString('en-IN', {
          timeZone: 'UTC',
          month: 'short',
        })
        monthLabelCache.set(ym, label)
      }
      const b = monthBuckets.get(ym) ?? {
        label,
        planned: 0,
        achieved: 0,
        scheduled: 0,
        completed: 0,
        sameDay: 0,
        backdated: 0,
      }
      b.planned += r.plannedMins
      b.achieved += r.achievedMins
      b.scheduled += r.scheduled
      b.completed += r.completed
      b.sameDay += r.sameDay
      b.backdated += r.backdated
      monthBuckets.set(ym, b)
    }
    for (const b of monthBuckets.values()) {
      trendSeries.push({
        label: b.label,
        plannedHours: Number((b.planned / 60).toFixed(1)),
        achievedHours: Number((b.achieved / 60).toFixed(1)),
        completionPct: b.scheduled > 0 ? Math.round((b.completed / b.scheduled) * 100) : 0,
      })
      const totalLogged = b.sameDay + b.backdated
      timelinessTrend.push({
        label: b.label,
        sameDayPct: totalLogged > 0 ? Math.round((b.sameDay / totalLogged) * 100) : 100,
        backdatedCount: b.backdated,
      })
    }
  } else {
    for (const r of dayRows) {
      const label = parseUtcDate(r.date).toLocaleDateString('en-IN', {
        timeZone: 'UTC',
        day: 'numeric',
        month: 'short',
      })
      trendSeries.push({
        label,
        plannedHours: Number((r.plannedMins / 60).toFixed(1)),
        achievedHours: Number((r.achievedMins / 60).toFixed(1)),
        completionPct: r.scheduled > 0 ? Math.round((r.completed / r.scheduled) * 100) : 0,
      })
      const totalLogged = r.sameDay + r.backdated
      timelinessTrend.push({
        label,
        sameDayPct: totalLogged > 0 ? Math.round((r.sameDay / totalLogged) * 100) : 100,
        backdatedCount: r.backdated,
      })
    }
  }

  const catLookup = new Map(categories.map((c) => [c.id, c]))
  const categoryStats: CategoryStat[] = Array.from(catTotals.entries())
    .map(([id, t]) => {
      const cat = catLookup.get(id)
      return {
        id,
        name: cat?.name ?? 'Uncategorized',
        icon: cat?.icon ?? '📌',
        color: cat?.color ?? '#64748b',
        plannedMinutes: t.planned,
        achievedMinutes: t.achieved,
        scheduledCount: t.scheduled,
        completedCount: t.completed,
        completionPct: t.scheduled > 0 ? Math.round((t.completed / t.scheduled) * 100) : 0,
        sparkline: t.dailyPcts.slice(-14),
      }
    })
    .sort((a, b) => b.achievedMinutes - a.achievedMinutes)

  const statusSplit = [
    { name: 'Completed', value: completedHabits, color: '#10b981' },
    { name: 'Skipped', value: skippedHabits, color: '#f59e0b' },
    { name: 'Missed', value: missedHabits, color: '#f43f5e' },
  ].filter((s) => s.value > 0)

  const scoredDays = dayRows
    .filter((r) => r.date <= effectiveEnd && r.scheduled > 0)
    .map((r) => ({ date: r.date, pct: Math.round((r.completed / r.scheduled) * 100) }))

  const bestDay =
    scoredDays.length > 0
      ? scoredDays.reduce((best, curr) => (curr.pct > best.pct ? curr : best))
      : null
  const worstDay =
    scoredDays.length > 0
      ? scoredDays.reduce((worst, curr) => (curr.pct < worst.pct ? curr : worst))
      : null

  const dayRowMap = new Map(dayRows.map((r) => [r.date, r]))
  const overallStreaks = computeStreakForDates(allDates, todayStr, (d) => {
    const row = dayRowMap.get(d)
    if (!row || row.scheduled === 0) return null
    if (skipNeutral && row.skipped > 0 && row.completed + row.skipped === row.scheduled) {
      return null
    }
    return row.completed === row.scheduled
  })

  const habitStreaks: HabitStreakRow[] = filteredHabits
    .filter((h) => !h.archived)
    .map((h) => {
      let scheduledCount = 0
      let completedCount = 0
      const s = computeStreakForDates(allDates, todayStr, (d) => {
        if (!isHabitScheduledOnDate(h, d)) return null
        scheduledCount += 1
        const status = logMap.get(`${h.id}_${d}`)?.status
        if (skipNeutral && status === 'skipped') return null
        const ok = status === 'completed'
        if (ok) completedCount += 1
        return ok
      })
      return {
        habitId: h.id,
        title: h.title,
        currentStreak: s.currentStreak,
        longestStreak: s.longestStreak,
        completedCount,
        scheduledCount,
        completionPct: scheduledCount > 0 ? Math.round((completedCount / scheduledCount) * 100) : 0,
      }
    })
    .sort((a, b) => b.currentStreak - a.currentStreak)

  const completionPct =
    expectedHabits > 0 ? Math.round((completedHabits / expectedHabits) * 100) : 0
  const toDatePct =
    expectedToDate > 0 ? Math.round((completedToDate / expectedToDate) * 100) : 100
  const paceStatus: 'ahead' | 'on_track' | 'behind' =
    toDatePct >= 90 ? 'ahead' : toDatePct >= 75 ? 'on_track' : 'behind'

  const insights: string[] = []
  if (morningScheduled >= 2 && eveningScheduled >= 2) {
    const mPct = Math.round((morningCompleted / morningScheduled) * 100)
    const ePct = Math.round((eveningCompleted / eveningScheduled) * 100)
    insights.push(
      `You complete ${mPct}% of morning habits (before 12 PM) vs ${ePct}% of evening ones (5 PM+).`
    )
  }
  if (categoryStats.length > 0 && categoryStats[0].achievedMinutes > 0) {
    const top = categoryStats[0]
    insights.push(
      `Top category by time: ${top.icon} ${top.name} (${(top.achievedMinutes / 60).toFixed(1)} hrs logged).`
    )
  }
  if (bestDay) {
    insights.push(
      `Best day in range: ${parseUtcDate(bestDay.date).toLocaleDateString('en-IN', {
        timeZone: 'UTC',
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      })} (${bestDay.pct}% completed).`
    )
  }
  if (overallStreaks.longestStreak > 0) {
    insights.push(
      `Longest 100% streak in this period: ${overallStreaks.longestStreak} day${
        overallStreaks.longestStreak === 1 ? '' : 's'
      }.`
    )
  }

  const totalTimedLogs = sameDayLogs + backdatedLogs
  const onTimeLogPct =
    totalTimedLogs > 0 ? Math.round((sameDayLogs / totalTimedLogs) * 100) : 100
  const avgBackdateDelayDays =
    backdatedLogs > 0 ? Number((backdateDelaySum / backdatedLogs).toFixed(1)) : 0
  const timelinessSplit = [
    { name: 'Same-Day Logged', value: sameDayLogs, color: '#10b981' },
    { name: 'Backdated (Catch-Up)', value: backdatedLogs, color: '#f59e0b' },
  ].filter((s) => s.value > 0)

  if (backdatedLogs > 0) {
    insights.push(
      `${backdatedLogs} of ${totalTimedLogs} completed habits were ticked on a later day (avg ${avgBackdateDelayDays}d catch-up delay).`
    )
  }

  return {
    expectedMinutes,
    achievedMinutes,
    expectedHabits,
    completedHabits,
    skippedHabits,
    missedHabits,
    completionPct,
    paceStatus,
    trendSeries,
    categoryStats,
    statusSplit,
    bestDay,
    worstDay,
    currentStreak: overallStreaks.currentStreak,
    longestStreak: overallStreaks.longestStreak,
    habitStreaks,
    insights,
    sameDayLogs,
    backdatedLogs,
    onTimeLogPct,
    avgBackdateDelayDays,
    timelinessSplit,
    timelinessTrend,
  }
}

function escapeCsv(val: string | number | null | undefined): string {
  const s = val == null ? '' : String(val)
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export function exportLogsToCsv(
  habits: Habit[],
  categories: Category[],
  logs: HabitLog[]
): void {
  const habMap = new Map(habits.map((h) => [h.id, h]))
  const catMap = new Map(categories.map((c) => [c.id, c]))

  const header = [
    'date',
    'habit',
    'category',
    'status',
    'planned_minutes',
    'actual_minutes',
    'note',
    'skip_reason',
  ].join(',')

  const rows = [...logs]
    .sort((a, b) => a.log_date.localeCompare(b.log_date))
    .map((l) => {
      const h = habMap.get(l.habit_id)
      const cat = h?.category_id ? catMap.get(h.category_id) : undefined
      return [
        escapeCsv(l.log_date),
        escapeCsv(h?.title ?? 'Deleted habit'),
        escapeCsv(cat?.name ?? 'Uncategorized'),
        escapeCsv(l.status),
        escapeCsv(h?.planned_minutes ?? ''),
        escapeCsv(l.actual_minutes ?? ''),
        escapeCsv(l.note ?? ''),
        escapeCsv(l.skip_reason ?? ''),
      ].join(',')
    })

  const csv = [header, ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `dayloop-export-${getLocalDateString()}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
