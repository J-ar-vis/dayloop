import { useMemo, useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageSquare,
  SkipForward,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChecklistSkeleton } from '../components/Skeletons'
import { useAuth } from '../context/AuthContext'
import {
  useCategories,
  useHabits,
  useLogs,
  useOptimisticLogMutation,
} from '../hooks/useDayLoopData'
import { usePreferences } from '../hooks/usePreferences'
import { formatFriendlyDate, shiftLocalDate } from '../lib/dates'
import { isHabitScheduledOnDate } from '../lib/recurrence'
import type { Habit } from '../types/habit'

export function TodayPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const { todayStr } = usePreferences()
  const paramDate = searchParams.get('date')
  const [selectedDate, setSelectedDate] = useState(
    paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate) ? paramDate : todayStr
  )

  const habitsQ = useHabits()
  const categoriesQ = useCategories()
  const logsQ = useLogs(selectedDate)
  const logMutation = useOptimisticLogMutation(selectedDate)

  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null)
  const [draftMinutes, setDraftMinutes] = useState('')
  const [draftNote, setDraftNote] = useState('')
  const [skippingHabitId, setSkippingHabitId] = useState<string | null>(null)
  const [skipReason, setSkipReason] = useState('')

  const habits = useMemo(
    () => (habitsQ.data ?? []).filter((h) => !h.archived),
    [habitsQ.data]
  )
  const categories = useMemo(() => categoriesQ.data ?? [], [categoriesQ.data])
  const logs = useMemo(() => logsQ.data ?? [], [logsQ.data])
  const loading =
    (habitsQ.isLoading && !habitsQ.data) || (logsQ.isLoading && !logsQ.data)

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const logByHabit = useMemo(() => new Map(logs.map((l) => [l.habit_id, l])), [logs])
  const scheduled = useMemo(
    () => habits.filter((h) => isHabitScheduledOnDate(h, selectedDate)),
    [habits, selectedDate]
  )
  const isFuture = selectedDate > todayStr
  const isPast = selectedDate < todayStr

  const { completedCount, plannedMinutes, achievedMinutes, pct } = useMemo(() => {
    const completed = scheduled.filter(
      (h) => logByHabit.get(h.id)?.status === 'completed'
    ).length
    const planned = scheduled.reduce((sum, h) => sum + h.planned_minutes, 0)
    const achieved = scheduled.reduce((sum, h) => {
      const log = logByHabit.get(h.id)
      if (log?.status !== 'completed') return sum
      return sum + (log.actual_minutes ?? h.planned_minutes)
    }, 0)
    const percent = scheduled.length > 0 ? Math.round((completed / scheduled.length) * 100) : 0
    return {
      completedCount: completed,
      plannedMinutes: planned,
      achievedMinutes: achieved,
      pct: percent,
    }
  }, [scheduled, logByHabit])

  const toggleCheck = async (habit: Habit) => {
    if (!user || isFuture) return
    setErrorMsg(null)
    const existing = logByHabit.get(habit.id)

    try {
      if (existing?.status === 'completed') {
        await logMutation.mutateAsync({
          kind: 'delete',
          habitId: habit.id,
          logDate: selectedDate,
        })
        return
      }

      await logMutation.mutateAsync({
        kind: 'upsert',
        habitId: habit.id,
        logDate: selectedDate,
        status: 'completed',
        actualMinutes: existing?.actual_minutes ?? habit.planned_minutes,
        note: existing?.note ?? null,
        skipReason: null,
        completedAt: new Date().toISOString(),
        existingId: existing?.id,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update habit'
      setErrorMsg(`Could not update "${habit.title}": ${msg}`)
    }
  }

  const openDetails = (habit: Habit) => {
    if (isFuture) return
    const existing = logByHabit.get(habit.id)
    setSkippingHabitId(null)
    setEditingHabitId(editingHabitId === habit.id ? null : habit.id)
    setDraftMinutes(String(existing?.actual_minutes ?? habit.planned_minutes))
    setDraftNote(existing?.note ?? '')
  }

  const saveDetails = async (habit: Habit) => {
    if (!user || isFuture) return
    setErrorMsg(null)
    const existing = logByHabit.get(habit.id)
    const mins = Math.max(0, Number(draftMinutes) || 0)

    try {
      await logMutation.mutateAsync({
        kind: 'upsert',
        habitId: habit.id,
        logDate: selectedDate,
        status: 'completed',
        actualMinutes: mins,
        note: draftNote.trim() || null,
        skipReason: null,
        completedAt: new Date().toISOString(),
        existingId: existing?.id,
      })
      setEditingHabitId(null)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save details')
    }
  }

  const saveSkip = async (habit: Habit) => {
    if (!user || isFuture) return
    setErrorMsg(null)
    const existing = logByHabit.get(habit.id)

    try {
      await logMutation.mutateAsync({
        kind: 'upsert',
        habitId: habit.id,
        logDate: selectedDate,
        status: 'skipped',
        actualMinutes: 0,
        note: existing?.note ?? null,
        skipReason: skipReason.trim() || 'Skipped',
        completedAt: null,
        existingId: existing?.id,
      })
      setSkippingHabitId(null)
      setSkipReason('')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to mark skipped')
    }
  }

  const changeDate = (nextDate: string) => {
    setEditingHabitId(null)
    setSkippingHabitId(null)
    setSelectedDate(nextDate)
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">
              {selectedDate === todayStr ? 'Today' : formatFriendlyDate(selectedDate)}
            </h1>
            <p className="text-xs text-slate-400">{formatFriendlyDate(selectedDate)}</p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => changeDate(shiftLocalDate(selectedDate, -1))}
              className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 cursor-pointer"
              title="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => changeDate(todayStr)}
              disabled={selectedDate === todayStr}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => changeDate(shiftLocalDate(selectedDate, 1))}
              className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 cursor-pointer"
              title="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Summary Card */}
        <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-200">
              {completedCount} of {scheduled.length} habits completed ({pct}%)
            </span>
            <span className="text-xs text-slate-400">
              {achievedMinutes} / {plannedMinutes} mins
            </span>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </section>

        {isFuture && (
          <p className="mt-4 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-300">
            Future date preview only — you can check off habits on Today or past days, not future dates.
          </p>
        )}

        {isPast && (
          <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-300">
            Viewing a past day — ticks logged today for this date are tracked as backdated catch-up logs in your Dashboard.
          </p>
        )}

        {errorMsg && (
          <p className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {errorMsg}
          </p>
        )}

        {/* Habits Checklist */}
        {loading ? (
          <div className="mt-6">
            <ChecklistSkeleton />
          </div>
        ) : scheduled.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-800 p-10 text-center">
            <p className="text-sm text-slate-400">
              No habits scheduled for this day.{' '}
              <Link to="/habits" className="text-emerald-400 hover:underline">
                Add one on the Habits page
              </Link>
              .
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {scheduled.map((h) => {
              const log = logByHabit.get(h.id)
              const isDone = log?.status === 'completed'
              const isSkipped = log?.status === 'skipped'
              const cat = h.category_id ? catMap.get(h.category_id) : undefined

              return (
                <div
                  key={h.id}
                  className={`rounded-xl border p-4 transition ${
                    isDone
                      ? 'border-emerald-500/40 bg-emerald-950/20'
                      : isSkipped
                        ? 'border-amber-500/30 bg-amber-950/10'
                        : 'border-slate-800 bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        disabled={isFuture}
                        onClick={() => toggleCheck(h)}
                        aria-label={`Mark ${h.title} complete`}
                        title={isFuture ? 'Cannot check off future dates' : 'Toggle complete'}
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition ${
                          isFuture
                            ? 'border-slate-800 bg-slate-950 opacity-40 cursor-not-allowed'
                            : isDone
                              ? 'border-emerald-500 bg-emerald-500 text-slate-950 cursor-pointer'
                              : 'border-slate-600 bg-slate-950 hover:border-emerald-400 cursor-pointer'
                        }`}
                      >
                        {isDone && <Check className="h-4 w-4 stroke-[3]" />}
                      </button>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`font-medium ${
                              isDone ? 'line-through text-slate-400' : 'text-white'
                            }`}
                          >
                            {h.title}
                          </span>
                          {cat && (
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                              {cat.icon} {cat.name}
                            </span>
                          )}
                          {isSkipped && (
                            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300">
                              Skipped: {log.skip_reason}
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-xs text-slate-400">
                          {h.start_time && h.end_time
                            ? `${h.start_time.slice(0, 5)}–${h.end_time.slice(0, 5)} · `
                            : ''}
                          {isDone && log?.actual_minutes != null
                            ? `${log.actual_minutes} / ${h.planned_minutes} mins`
                            : `${h.planned_minutes} mins planned`}
                          {log?.note ? ` · "${log.note}"` : ''}
                        </p>
                      </div>
                    </div>

                    {!isFuture && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openDetails(h)}
                          title="Log actual minutes & note"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
                        >
                          <Clock className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingHabitId(null)
                            setSkippingHabitId(skippingHabitId === h.id ? null : h.id)
                            setSkipReason(log?.skip_reason ?? '')
                          }}
                          title="Skip with reason"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-amber-300 cursor-pointer"
                        >
                          <SkipForward className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {editingHabitId === h.id && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
                      <input
                        type="number"
                        min={0}
                        value={draftMinutes}
                        onChange={(e) => setDraftMinutes(e.target.value)}
                        className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                        placeholder="Mins"
                      />
                      <div className="relative flex-1 min-w-[180px]">
                        <MessageSquare className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
                        <input
                          type="text"
                          value={draftNote}
                          onChange={(e) => setDraftNote(e.target.value)}
                          placeholder="Optional note (e.g. Felt great!)"
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-8 pr-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => saveDetails(h)}
                        className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  )}

                  {skippingHabitId === h.id && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
                      <input
                        type="text"
                        value={skipReason}
                        onChange={(e) => setSkipReason(e.target.value)}
                        placeholder="Reason (e.g. Travelling, Sick, Rest day)"
                        className="flex-1 min-w-[180px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => saveSkip(h)}
                        className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 cursor-pointer"
                      >
                        Mark Skipped
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </main>
  )
}
