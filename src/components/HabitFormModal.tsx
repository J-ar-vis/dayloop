import { useState } from 'react'
import type { FormEvent } from 'react'
import { X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../hooks/usePreferences'
import {
  computeMinutesBetween,
  getMonthBounds,
  getYearBounds,
} from '../lib/dates'
import { WEEKDAY_LABELS } from '../lib/recurrence'
import { supabase } from '../lib/supabase'
import type { Category, Habit, RecurrenceType, Subcategory } from '../types/habit'

interface Props {
  habit: Habit | null
  categories: Category[]
  subcategories: Subcategory[]
  onClose: () => void
  onSaved: () => void
  onCategoryCreated: (cat: Category) => void
}

export function HabitFormModal({
  habit,
  categories,
  subcategories,
  onClose,
  onSaved,
  onCategoryCreated,
}: Props) {
  const { user } = useAuth()
  const { todayStr: today } = usePreferences()

  const [title, setTitle] = useState(habit?.title ?? '')
  const [categoryId, setCategoryId] = useState(habit?.category_id ?? categories[0]?.id ?? '')
  const [subcategoryId, setSubcategoryId] = useState(habit?.subcategory_id ?? '')
  const [startTime, setStartTime] = useState(habit?.start_time?.slice(0, 5) ?? '06:00')
  const [endTime, setEndTime] = useState(habit?.end_time?.slice(0, 5) ?? '07:00')
  const [plannedMinutes, setPlannedMinutes] = useState(habit?.planned_minutes ?? 60)
  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>(
    habit?.recurrence_type ?? 'daily'
  )
  const [weekdays, setWeekdays] = useState<number[]>(habit?.weekdays ?? [1, 3, 5])
  const [startDate, setStartDate] = useState(habit?.start_date ?? today)
  const [endDate, setEndDate] = useState(habit?.end_date ?? '')

  const [addingCat, setAddingCat] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [newCatIcon, setNewCatIcon] = useState('✨')
  const [reminderOffsets, setReminderOffsets] = useState<number[]>([])
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const filteredSubs = subcategories.filter((s) => s.category_id === categoryId)

  const handleTimeChange = (nextStart: string, nextEnd: string) => {
    setStartTime(nextStart)
    setEndTime(nextEnd)
    const mins = computeMinutesBetween(nextStart, nextEnd)
    if (mins !== null) setPlannedMinutes(mins)
  }

  const handleRecurrenceChange = (next: RecurrenceType) => {
    setRecurrenceType(next)
    if (next === 'monthly') {
      const bounds = getMonthBounds(today)
      setStartDate(bounds.start)
      setEndDate(bounds.end)
    } else if (next === 'yearly') {
      const bounds = getYearBounds(today)
      setStartDate(bounds.start)
      setEndDate(bounds.end)
    } else if (next === 'once') {
      setStartDate(today)
      setEndDate(today)
    } else if (next === 'daily' || next === 'weekdays') {
      setEndDate('')
    }
  }

  const toggleWeekday = (iso: number) => {
    setWeekdays((prev) =>
      prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso].sort()
    )
  }

  const handleCreateCategory = async () => {
    if (!user || !newCatName.trim()) return
    const { data, error } = await supabase
      .from('categories')
      .insert({
        user_id: user.id,
        name: newCatName.trim(),
        icon: newCatIcon.trim() || '✨',
        color: '#10b981',
        sort_order: categories.length + 1,
      })
      .select()
      .single()

    if (error) {
      setErrorMsg(error.message)
      return
    }
    onCategoryCreated(data)
    setCategoryId(data.id)
    setSubcategoryId('')
    setNewCatName('')
    setAddingCat(false)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (recurrenceType === 'weekdays' && weekdays.length === 0) {
      setErrorMsg('Pick at least one weekday.')
      return
    }

    setSaving(true)
    setErrorMsg(null)

    const payload = {
      user_id: user.id,
      title: title.trim(),
      category_id: categoryId || null,
      subcategory_id: subcategoryId || null,
      start_time: startTime || null,
      end_time: endTime || null,
      planned_minutes: Number(plannedMinutes) || 0,
      recurrence_type: recurrenceType,
      weekdays: recurrenceType === 'weekdays' ? weekdays : [],
      start_date: startDate,
      end_date: recurrenceType === 'once' ? startDate : endDate || null,
    }

    const { data: savedHabit, error } = habit
      ? await supabase.from('habits').update(payload).eq('id', habit.id).select('id').single()
      : await supabase.from('habits').insert(payload).select('id').single()

    if (error) {
      setSaving(false)
      setErrorMsg(error.message)
      return
    }

    if (savedHabit && reminderOffsets.length > 0) {
      await supabase.from('reminders').insert(
        reminderOffsets.map((offset) => ({
          user_id: user.id,
          habit_id: savedHabit.id,
          title:
            offset === 0
              ? `Time for ${title.trim()}`
              : `${title.trim()} in ${offset} mins`,
          offset_minutes: offset,
          recurrence_type: 'daily',
          channel: 'push',
          active: true,
        }))
      )
    }

    setSaving(false)
    onSaved()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-lg font-semibold text-white">
            {habit ? 'Edit Habit' : 'New Habit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Morning Gym"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-300">Category</label>
                <button
                  type="button"
                  onClick={() => setAddingCat((v) => !v)}
                  className="text-xs text-emerald-400 hover:underline cursor-pointer"
                >
                  {addingCat ? 'Cancel' : '+ New'}
                </button>
              </div>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value)
                  setSubcategoryId('')
                }}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Sub-category
              </label>
              <select
                value={subcategoryId}
                onChange={(e) => setSubcategoryId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="">None</option>
                {filteredSubs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {addingCat && (
            <div className="flex gap-2 rounded-lg border border-slate-800 bg-slate-950 p-2.5">
              <input
                type="text"
                value={newCatIcon}
                onChange={(e) => setNewCatIcon(e.target.value)}
                className="w-12 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-center text-sm"
                maxLength={4}
              />
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Category name"
                className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-white"
              />
              <button
                type="button"
                onClick={handleCreateCategory}
                className="rounded bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950 cursor-pointer"
              >
                Add
              </button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Start</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => handleTimeChange(e.target.value, endTime)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">End</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => handleTimeChange(startTime, e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Minutes
              </label>
              <input
                type="number"
                min={0}
                value={plannedMinutes}
                onChange={(e) => setPlannedMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Repeats</label>
            <select
              value={recurrenceType}
              onChange={(e) => handleRecurrenceChange(e.target.value as RecurrenceType)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="daily">Every day</option>
              <option value="weekdays">Specific weekdays</option>
              <option value="date_range">Custom date range</option>
              <option value="monthly">Whole month</option>
              <option value="yearly">Whole year</option>
              <option value="once">One-off (single date)</option>
            </select>
          </div>

          {recurrenceType === 'weekdays' && (
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAY_LABELS.map((d) => {
                const active = weekdays.includes(d.iso)
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => toggleWeekday(d.iso)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                      active
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-slate-700 bg-slate-950 text-slate-300'
                    }`}
                  >
                    {d.short}
                  </button>
                )
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {recurrenceType === 'once' ? 'Date' : 'Start Date'}
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            {recurrenceType !== 'once' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  End Date{' '}
                  {recurrenceType === 'daily' || recurrenceType === 'weekdays'
                    ? '(optional)'
                    : ''}
                </label>
                <input
                  type="date"
                  required={recurrenceType === 'date_range'}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
            )}
          </div>

          {!habit && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Reminders (optional)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { offset: 0, label: 'At start' },
                  { offset: 15, label: '15m before' },
                  { offset: 30, label: '30m before' },
                  { offset: 60, label: '1h before' },
                ].map((opt) => {
                  const selected = reminderOffsets.includes(opt.offset)
                  return (
                    <button
                      key={opt.offset}
                      type="button"
                      onClick={() =>
                        setReminderOffsets((prev) =>
                          prev.includes(opt.offset)
                            ? prev.filter((x) => x !== opt.offset)
                            : [...prev, opt.offset]
                        )
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs cursor-pointer ${
                        selected
                          ? 'bg-emerald-500 text-slate-950 font-medium'
                          : 'border border-slate-700 bg-slate-950 text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {errorMsg && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : habit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
