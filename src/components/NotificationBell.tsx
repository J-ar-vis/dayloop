import { useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Bell, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { queryKeys, useHabits, useReminders } from '../hooks/useDayLoopData'
import { usePreferences } from '../hooks/usePreferences'
import {
  computeSnoozeUntil,
  getEffectiveReminderTime,
  isReminderDueNow,
} from '../lib/reminders'
import { supabase } from '../lib/supabase'
import type { Reminder } from '../types/habit'

export function NotificationBell() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const { prefs } = usePreferences()
  const { data: allReminders = [] } = useReminders()
  const { data: allHabits = [] } = useHabits()
  const [open, setOpen] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'denied'
  )
  const [nowTick, setNowTick] = useState(() => new Date())
  const notifiedKeys = useRef<Set<string>>(new Set())

  const reminders = useMemo(() => allReminders.filter((r) => r.active), [allReminders])
  const habits = useMemo(() => allHabits.filter((h) => !h.archived), [allHabits])

  useEffect(() => {
    const interval = setInterval(() => {
      setNowTick(new Date())
    }, 60_000)
    return () => clearInterval(interval)
  }, [])

  const habitMap = useMemo(() => new Map(habits.map((h) => [h.id, h])), [habits])
  const dueReminders = useMemo(
    () =>
      reminders.filter((r) =>
        isReminderDueNow(
          r,
          r.habit_id ? habitMap.get(r.habit_id) : undefined,
          nowTick,
          prefs.timezone,
          prefs.day_boundary_hour
        )
      ),
    [reminders, habitMap, nowTick, prefs.timezone, prefs.day_boundary_hour]
  )

  useEffect(() => {
    if (permission !== 'granted' || typeof Notification === 'undefined') return
    const dayKey = nowTick.toDateString()
    for (const r of dueReminders) {
      const key = `${r.id}_${dayKey}`
      if (notifiedKeys.current.has(key)) continue
      notifiedKeys.current.add(key)
      const linked = r.habit_id ? habitMap.get(r.habit_id) : undefined
      const body = linked
        ? `${linked.title} · scheduled ${linked.start_time?.slice(0, 5) ?? ''}`
        : 'DayLoop reminder'
      new Notification(r.title, { body })
    }
  }, [dueReminders, habitMap, nowTick, permission])

  const requestAlerts = async () => {
    if (typeof Notification === 'undefined') return
    const result = await Notification.requestPermission()
    setPermission(result)
  }

  const snooze15m = async (rem: Reminder) => {
    const until = computeSnoozeUntil(15)
    await supabase.from('reminders').update({ snoozed_until: until }).eq('id', rem.id)
    if (user) {
      void qc.invalidateQueries({ queryKey: queryKeys.reminders(user.id) })
    }
  }

  const dismissToday = async (rem: Reminder) => {
    await supabase
      .from('reminders')
      .update({ last_sent_at: new Date().toISOString() })
      .eq('id', rem.id)
    if (user) {
      void qc.invalidateQueries({ queryKey: queryKeys.reminders(user.id) })
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        className="relative rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {dueReminders.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {dueReminders.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-semibold text-white">
              Due Reminders ({dueReminders.length})
            </span>
            <Link
              to="/reminders"
              onClick={() => setOpen(false)}
              className="text-[11px] text-emerald-400 hover:underline"
            >
              Manage all
            </Link>
          </div>

          {permission !== 'granted' && typeof Notification !== 'undefined' && (
            <button
              type="button"
              onClick={requestAlerts}
              className="mt-3 w-full rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
            >
              Enable Browser Notifications
            </button>
          )}

          {dueReminders.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              All caught up! No due reminders right now.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 max-h-64 overflow-y-auto">
              {dueReminders.map((r) => {
                const linked = r.habit_id ? habitMap.get(r.habit_id) : undefined
                const time = getEffectiveReminderTime(r, linked)
                return (
                  <li
                    key={r.id}
                    className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs"
                  >
                    <p className="font-medium text-white">{r.title}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="h-3 w-3" />
                      {time ?? 'Anytime'}
                      {linked ? ` · ${linked.title}` : ''}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => snooze15m(r)}
                        className="rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800 cursor-pointer"
                      >
                        Snooze 15m
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissToday(r)}
                        className="rounded bg-emerald-500/15 px-2 py-1 text-[11px] text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        Dismiss today
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
