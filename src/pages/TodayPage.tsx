import { useCallback, useEffect, useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageSquare,
  SkipForward,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { useAuth } from '../context/AuthContext'
import { useFocusRefresh } from '../hooks/useFocusRefresh'
import { formatFriendlyDate, getLocalDateString, shiftLocalDate } from '../lib/dates'
import { isHabitScheduledOnDate } from '../lib/recurrence'
import { supabase } from '../lib/supabase'
import type { Category, Habit, HabitLog } from '../types/habit'

export function TodayPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const todayStr = getLocalDateString()
  const paramDate = searchParams.get('date')
  const [selectedDate, setSelectedDate] = useState(
    paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate) ? paramDate : todayStr
  )

  const [habits, setHabits] = useState<Habit[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [logs, setLogs] = useState<HabitLog[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [editingHabitId, setEditingHabitId] = useState<string | null>(null)
  const [draftMinutes, setDraftMinutes] = useState('')
  const [draftNote, setDraftNote] = useState('')
  const [skippingHabitId, setSkippingHabitId] = useState<string | null>(null)
  const [skipReason, setSkipReason] = useState('')

  const fetchDay = useCallback(async () => {
    const [habRes, catRes, logRes] = await Promise.all([
      supabase.from('habits').select('*').eq('archived', false).order('start_time'),
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('habit_logs').select('*').eq('log_date', selectedDate),
    ])
    return {
      habits: habRes.data ?? [],
      categories: catRes.data ?? [],
      logs: logRes.data ?? [],
    }
  }, [selectedDate])

  useEffect(() => {
    let cancelled = false
    fetchDay().then((data) => {
      if (cancelled) return
      setHabits(data.habits)
      setCategories(data.categories)
      setLogs(data.logs)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [fetchDay])

  useFocusRefresh(
    useCallback(() => {
      fetchDay().then((data) => {
        setHabits(data.habits)
        setCategories(data.categories)
        setLogs(data.logs)
      })
    }, [fetchDay])
  )

  const catMap = new Map(categories.map((c) => [c.id, c]))
  const logByHabit = new Map(logs.map((l) => [l.habit_id, l]))
  const scheduled = habits.filter((h) => isHabitScheduledOnDate(h, selectedDate))
  const isFuture = selectedDate > todayStr
  const isPast = selectedDate < todayStr

  const completedCount = scheduled.filter(
    (h) => logByHabit.get(h.id)?.status === 'completed'
  ).length
  const plannedMinutes = scheduled.reduce((sum, h) => sum + h.planned_minutes, 0)
  const achievedMinutes = scheduled.reduce((sum, h) => {
    const log = logByHabit.get(h.id)
    if (log?.status !== 'completed') return sum
    return sum + (log.actual_minutes ?? h.planned_minutes)
  }, 0)
  const pct = scheduled.length > 0 ? Math.round((completedCount / scheduled.length) * 100) : 0

  const toggleCheck = async (habit: Habit) => {
    if (!user || isFuture) return
    setErrorMsg(null)
    const existing = logByHabit.get(habit.id)
    const prevLogs = logs

    if (existing?.status === 'completed') {
      // Optimistic untick
      setLogs((curr) => curr.filter((l) => l.habit_id !== habit.id))
      const { error } = await supabase
        .from('habit_logs')
        .delete()
        .eq('habit_id', habit.id)
        .eq('log_date', selectedDate)

      if (error) {
        setLogs(prevLogs)
        setErrorMsg(`Could not update "${habit.title}": ${error.message}`)
      }
      return
    }

    // Optimistic tick
    const optimisticLog: HabitLog = {
      id: existing?.id ?? `temp-${habit.id}`,
      user_id: user.id,
      habit_id: habit.id,
      log_date: selectedDate,
      status: 'completed',
      actual_minutes: existing?.actual_minutes ?? habit.planned_minutes,
      note: existing?.note ?? null,
      skip_reason: null,
      completed_at: new Date().toISOString(),
    }

    setLogs((curr) => [...curr.filter((l) => l.habit_id !== habit.id), optimisticLog])

    const { data, error } = await supabase
      .from('habit_logs')
      .upsert(
        {
          user_id: user.id,
          habit_id: habit.id,
          log_date: selectedDate,
          status: 'completed',
          actual_minutes: optimisticLog.actual_minutes,
          note: optimisticLog.note,
          skip_reason: null,
          completed_at: optimisticLog.completed_at,
        },
        { onConflict: 'habit_id,log_date' }
      )
      .select()
      .single()

    if (error) {
      setLogs(prevLogs)
      setErrorMsg(`Could not save "${habit.title}": ${error.message}`)
    } else if (data) {
      setLogs((curr) => [...curr.filter((l) => l.habit_id !== habit.id), data])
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
    const mins = Math.max(0, Number(draftMinutes) || 0)
    const { data, error } = await supabase
      .from('habit_logs')
      .upsert(
        {
          user_id: user.id,
          habit_id: habit.id,
          log_date: selectedDate,
          status: 'completed',
          actual_minutes: mins,
          note: draftNote.trim() || null,
          skip_reason: null,
          completed_at: new Date().toISOString(),
        },
        { onConflict: 'habit_id,log_date' }
      )
      .select()
      .single()

    if (error) {
      setErrorMsg(error.message)
      return
    }
    if (data) {
      setLogs((curr) => [...curr.filter((l) => l.habit_id !== habit.id), data])
    }
    setEditingHabitId(null)
  }

  const saveSkip = async (habit: Habit) => {
    if (!user || isFuture) return
    setErrorMsg(null)
    const { data, error } = await supabase
      .from('habit_logs')
      .upsert(
        {
          user_id: user.id,
          habit_id: habit.id,
          log_date: selectedDate,
          status: 'skipped',
          actual_minutes: 0,
          skip_reason: skipReason.trim() || 'Skipped',
          completed_at: null,
        },
        { onConflict: 'habit_id,log_date' }
      )
      .select()
      .single()

    if (error) {
      setErrorMsg(error.message)
      return
    }
    if (data) {
      setLogs((curr) => [...curr.filter((l) => l.habit_id !== habit.id), data])
    }
    setSkippingHabitId(null)
    setSkipReason('')
  }

  const changeDate = (nextDate: string) => {
    setLoading(true)
    setEditingHabitId(null)
    setSkippingHabitId(null)
    setSelectedDate(nextDate)
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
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
          <p className="mt-8 text-sm text-slate-400">Loading today&apos;s checklist...</p>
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
    </div>
  )
}
