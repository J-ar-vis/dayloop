import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { BellRing, CalendarPlus, Pause, Play, Plus, Smartphone, Trash2 } from 'lucide-react'
import { Navbar } from '../components/Navbar'
import { useAuth } from '../context/AuthContext'
import { downloadIcsCalendar } from '../lib/calendarExport'
import { getLocalDateString } from '../lib/dates'
import { WEEKDAY_LABELS } from '../lib/recurrence'
import {
  computeSnoozeUntil,
  getEffectiveReminderTime,
  urlBase64ToUint8Array,
} from '../lib/reminders'
import { supabase } from '../lib/supabase'
import type { Habit, Reminder, ReminderRecurrence } from '../types/habit'

export function RemindersPage() {
  const { user } = useAuth()
  const todayStr = getLocalDateString()

  const [reminders, setReminders] = useState<Reminder[]>([])
  const [habits, setHabits] = useState<Habit[]>([])
  const [loading, setLoading] = useState(true)
  const [pushStatus, setPushStatus] = useState<string | null>(null)

  const [mode, setMode] = useState<'standalone' | 'habit'>('standalone')
  const [habitId, setHabitId] = useState('')
  const [title, setTitle] = useState('')
  const [offsetMinutes, setOffsetMinutes] = useState('15')
  const [useFixedTime, setUseFixedTime] = useState(false)
  const [remindTime, setRemindTime] = useState('09:00')
  const [remindDate, setRemindDate] = useState(todayStr)
  const [recurrence, setRecurrence] = useState<ReminderRecurrence>('once')
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5])
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const fetchAll = useCallback(async () => {
    const [remRes, habRes] = await Promise.all([
      supabase.from('reminders').select('*').order('created_at', { ascending: false }),
      supabase.from('habits').select('*').eq('archived', false).order('title'),
    ])
    return {
      reminders: remRes.data ?? [],
      habits: habRes.data ?? [],
    }
  }, [])

  const reload = async () => {
    const data = await fetchAll()
    setReminders(data.reminders)
    setHabits(data.habits)
  }

  useEffect(() => {
    let cancelled = false
    fetchAll().then((data) => {
      if (cancelled) return
      setReminders(data.reminders)
      setHabits(data.habits)
      if (data.habits.length > 0) setHabitId(data.habits[0].id)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [fetchAll])

  const habitMap = new Map(habits.map((h) => [h.id, h]))

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setErrorMsg(null)
    setSaving(true)

    const linkedHabit = mode === 'habit' ? habitMap.get(habitId) : undefined
    const computedTitle =
      title.trim() || (linkedHabit ? `Time for ${linkedHabit.title}` : 'Reminder')

    const payload = {
      user_id: user.id,
      habit_id: mode === 'habit' && habitId ? habitId : null,
      title: computedTitle,
      offset_minutes:
        mode === 'habit' && !useFixedTime ? Number(offsetMinutes) || 15 : null,
      remind_time:
        mode === 'standalone' || useFixedTime ? remindTime || '09:00' : null,
      remind_date: mode === 'standalone' && recurrence === 'once' ? remindDate : null,
      recurrence_type: mode === 'habit' ? 'daily' : recurrence,
      weekdays: mode === 'standalone' && recurrence === 'weekdays' ? weekdays : [],
      channel: 'push',
      active: true,
    }

    const { error } = await supabase.from('reminders').insert(payload)
    setSaving(false)
    if (error) {
      setErrorMsg(error.message)
      return
    }
    setTitle('')
    await reload()
  }

  const toggleActive = async (r: Reminder) => {
    await supabase.from('reminders').update({ active: !r.active }).eq('id', r.id)
    await reload()
  }

  const snooze = async (r: Reminder, minutes: number) => {
    const until = computeSnoozeUntil(minutes)
    await supabase.from('reminders').update({ snoozed_until: until }).eq('id', r.id)
    await reload()
  }

  const remove = async (r: Reminder) => {
    await supabase.from('reminders').delete().eq('id', r.id)
    await reload()
  }

  const enableWebPush = async () => {
    setPushStatus(null)
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      setPushStatus('This browser does not support Web Push notifications.')
      return
    }
    const perm = await Notification.requestPermission()
    if (perm !== 'granted') {
      setPushStatus('Notification permission was denied.')
      return
    }

    const vapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY
    if (!vapidKey) {
      setPushStatus(
        'Browser alerts enabled! (Background Web Push needs VITE_VAPID_PUBLIC_KEY + Edge Function deployed.)'
      )
      return
    }

    try {
      const reg = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      })
      const json = sub.toJSON()
      if (user && json.endpoint && json.keys?.p256dh && json.keys?.auth) {
        await supabase.from('push_subscriptions').upsert(
          {
            user_id: user.id,
            endpoint: json.endpoint,
            p256dh: json.keys.p256dh,
            auth: json.keys.auth,
          },
          { onConflict: 'endpoint' }
        )
      }
      setPushStatus('Web Push subscribed on this device!')
    } catch (err) {
      setPushStatus(err instanceof Error ? err.message : 'Could not enable Web Push.')
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Reminders</h1>
            <p className="text-xs text-slate-400">
              Habit reminders repeat with your schedule; standalone reminders handle one-offs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadIcsCalendar(habits, reminders)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <CalendarPlus className="h-4 w-4 text-emerald-400" />
              Export .ics for Google Calendar
            </button>
            <button
              type="button"
              onClick={enableWebPush}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
            >
              <BellRing className="h-4 w-4" />
              Enable Browser &amp; Push Alerts
            </button>
          </div>
        </div>

        {pushStatus && (
          <p className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
            {pushStatus}
          </p>
        )}

        {/* Free-tier & Platform Info */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-xs text-slate-400 flex items-start gap-3">
          <Smartphone className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
          <p>
            <strong className="text-slate-200">Free Reminder Tiers:</strong> Tier 1 (In-app bell +
            Browser notifications) works while DayLoop is open. Tier 3 (
            <strong>Google Calendar <code>.ics</code></strong>) is the most reliable free phone
            fallback: click <em>Export .ics for Google Calendar</em> above, then open{' '}
            <code>calendar.google.com</code> → Settings → <strong>Import &amp; export</strong> to
            get native phone alerts even when DayLoop is closed!
          </p>
        </section>

        {/* Create Reminder Form */}
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('standalone')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                mode === 'standalone'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'border border-slate-700 text-slate-300'
              }`}
            >
              Standalone Reminder
            </button>
            <button
              type="button"
              onClick={() => setMode('habit')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                mode === 'habit'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'border border-slate-700 text-slate-300'
              }`}
            >
              Habit Reminder
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {mode === 'habit' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Habit</label>
                <select
                  value={habitId}
                  onChange={(e) => setHabitId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  {habits.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.title} ({h.start_time?.slice(0, 5) ?? 'no time'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className={mode === 'standalone' ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Reminder Title {mode === 'habit' ? '(optional)' : ''}
              </label>
              <input
                type="text"
                required={mode === 'standalone'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  mode === 'habit' ? 'e.g. Pack gym bag' : 'e.g. Submit job application'
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          {mode === 'habit' ? (
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={useFixedTime}
                  onChange={(e) => setUseFixedTime(e.target.checked)}
                />
                Use fixed clock time instead of offset
              </label>

              {useFixedTime ? (
                <input
                  type="time"
                  value={remindTime}
                  onChange={(e) => setRemindTime(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white"
                />
              ) : (
                <select
                  value={offsetMinutes}
                  onChange={(e) => setOffsetMinutes(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                >
                  <option value="0">At start time</option>
                  <option value="5">5 mins before</option>
                  <option value="15">15 mins before</option>
                  <option value="30">30 mins before</option>
                  <option value="60">1 hour before</option>
                </select>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Repeats</label>
                <select
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value as ReminderRecurrence)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  <option value="once">One-off</option>
                  <option value="daily">Every day</option>
                  <option value="weekdays">Weekdays</option>
                </select>
              </div>
              {recurrence === 'once' && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Date</label>
                  <input
                    type="date"
                    value={remindDate}
                    onChange={(e) => setRemindDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Time</label>
                <input
                  type="time"
                  value={remindTime}
                  onChange={(e) => setRemindTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
          )}

          {mode === 'standalone' && recurrence === 'weekdays' && (
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAY_LABELS.map((d) => {
                const active = weekdays.includes(d.iso)
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() =>
                      setWeekdays((prev) =>
                        prev.includes(d.iso)
                          ? prev.filter((x) => x !== d.iso)
                          : [...prev, d.iso].sort()
                      )
                    }
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      active
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-slate-700 text-slate-300'
                    }`}
                  >
                    {d.short}
                  </button>
                )
              })}
            </div>
          )}

          {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}

          <button
            type="submit"
            disabled={saving || (mode === 'habit' && habits.length === 0)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Adding...' : 'Add Reminder'}
          </button>
        </form>

        {/* Reminders List */}
        {loading ? (
          <p className="text-sm text-slate-400">Loading reminders...</p>
        ) : reminders.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
            No reminders yet. Add one above!
          </p>
        ) : (
          <div className="space-y-2.5">
            {reminders.map((r) => {
              const linked = r.habit_id ? habitMap.get(r.habit_id) : undefined
              const time = getEffectiveReminderTime(r, linked)
              const snoozed = r.snoozed_until && new Date(r.snoozed_until) > new Date()
              return (
                <div
                  key={r.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
                    r.active
                      ? 'border-slate-800 bg-slate-900'
                      : 'border-slate-800/60 bg-slate-900/40 opacity-60'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{r.title}</p>
                    <p className="text-xs text-slate-400">
                      {time ?? 'No time'} ·{' '}
                      {linked
                        ? `Linked to ${linked.title}${
                            r.offset_minutes != null ? ` (${r.offset_minutes}m before)` : ''
                          }`
                        : r.recurrence_type === 'once'
                          ? `Once on ${r.remind_date}`
                          : r.recurrence_type}
                      {snoozed && r.snoozed_until
                        ? ` · Snoozed until ${new Date(r.snoozed_until).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => snooze(r, 15)}
                      className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      +15m
                    </button>
                    <button
                      type="button"
                      onClick={() => snooze(r, 60)}
                      className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      +1h
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActive(r)}
                      title={r.active ? 'Pause' : 'Resume'}
                      className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      {r.active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(r)}
                      title="Delete"
                      className="rounded-lg border border-slate-700 p-1.5 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
