import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  ArchiveRestore,
  CalendarPlus,
  Download,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { HabitFormModal } from '../components/HabitFormModal'
import { GridSkeleton } from '../components/Skeletons'
import { useAuth } from '../context/AuthContext'
import {
  queryKeys,
  useCategories,
  useHabits,
  useReminders,
  useSubcategories,
} from '../hooks/useDayLoopData'
import { usePreferences } from '../hooks/usePreferences'
import { buildGoogleCalendarUrl, downloadIcsCalendar } from '../lib/calendarExport'
import { seedDemoData } from '../lib/demoData'
import { WEEKDAY_LABELS } from '../lib/recurrence'
import { supabase } from '../lib/supabase'
import type { Category, Habit } from '../types/habit'

export function HabitsPage() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const userId = user?.id ?? ''
  const { prefs } = usePreferences()

  const habitsQ = useHabits()
  const categoriesQ = useCategories()
  const subcategoriesQ = useSubcategories()
  const remindersQ = useReminders()

  const [showArchived, setShowArchived] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)

  const habits = useMemo(
    () =>
      [...(habitsQ.data ?? [])].sort((a, b) =>
        b.created_at.localeCompare(a.created_at)
      ),
    [habitsQ.data]
  )
  const categories = useMemo(() => categoriesQ.data ?? [], [categoriesQ.data])
  const subcategories = useMemo(() => subcategoriesQ.data ?? [], [subcategoriesQ.data])
  const reminders = useMemo(
    () => (remindersQ.data ?? []).filter((r) => r.active),
    [remindersQ.data]
  )
  const loading = habitsQ.isLoading && !habitsQ.data

  const invalidateAll = async () => {
    if (!userId) return
    await Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.habits(userId) }),
      qc.invalidateQueries({ queryKey: queryKeys.categories(userId) }),
      qc.invalidateQueries({ queryKey: queryKeys.subcategories(userId) }),
      qc.invalidateQueries({ queryKey: queryKeys.reminders(userId) }),
      qc.invalidateQueries({ queryKey: queryKeys.logsPrefix(userId) }),
    ])
  }

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const subMap = useMemo(() => new Map(subcategories.map((s) => [s.id, s])), [subcategories])
  const visibleHabits = useMemo(
    () => habits.filter((h) => h.archived === showArchived),
    [habits, showArchived]
  )

  const toggleArchive = async (habit: Habit) => {
    await supabase
      .from('habits')
      .update({ archived: !habit.archived })
      .eq('id', habit.id)
    if (userId) {
      await qc.invalidateQueries({ queryKey: queryKeys.habits(userId) })
    }
  }

  const deleteHabit = async (habit: Habit) => {
    if (!window.confirm(`Delete "${habit.title}" and all its logs?`)) return
    await supabase.from('habits').delete().eq('id', habit.id)
    await invalidateAll()
  }

  const formatSchedule = (h: Habit) => {
    if (h.recurrence_type === 'weekdays') {
      const names = WEEKDAY_LABELS.filter((d) => h.weekdays.includes(d.iso))
        .map((d) => d.short)
        .join(', ')
      return `Weekdays (${names})`
    }
    if (h.recurrence_type === 'once') return `Once on ${h.start_date}`
    if (h.end_date) return `${h.recurrence_type} (${h.start_date} → ${h.end_date})`
    return `${h.recurrence_type} (from ${h.start_date})`
  }

  return (
    <>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Your Habits</h1>
            <p className="text-xs text-slate-400">
              Define your routines once; DayLoop schedules them automatically.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadIcsCalendar(habits, reminders, prefs.timezone)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
              title="Import into Google Calendar or Apple Calendar"
            >
              <Download className="h-3.5 w-3.5" />
              Export .ics
            </button>
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              {showArchived ? 'View Active' : 'View Archived'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingHabit(null)
                setModalOpen(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New Habit
            </button>
          </div>
        </div>

        {loading ? (
          <div className="mt-6">
            <GridSkeleton rows={4} />
          </div>
        ) : visibleHabits.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-800 p-10 text-center space-y-4">
            <p className="text-sm text-slate-400">
              {showArchived
                ? 'No archived habits.'
                : 'No habits yet. Click "New Habit" to add your first one, or load sample data to preview the Dashboard!'}
            </p>
            {!showArchived && user && (
              <button
                type="button"
                disabled={seeding}
                onClick={async () => {
                  setSeeding(true)
                  try {
                    await seedDemoData(user.id, categories)
                    await invalidateAll()
                  } finally {
                    setSeeding(false)
                  }
                }}
                className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer"
              >
                {seeding ? 'Loading sample habits...' : 'Load 14-Day Sample Data'}
              </button>
            )}
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {visibleHabits.map((h) => {
              const cat = h.category_id ? catMap.get(h.category_id) : undefined
              const sub = h.subcategory_id ? subMap.get(h.subcategory_id) : undefined
              return (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      {cat && (
                        <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs">
                          {cat.icon} {cat.name}
                          {sub ? ` · ${sub.name}` : ''}
                        </span>
                      )}
                      <h2 className="font-semibold text-white">{h.title}</h2>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {h.start_time && h.end_time
                        ? `${h.start_time.slice(0, 5)}–${h.end_time.slice(0, 5)} · `
                        : ''}
                      {h.planned_minutes} mins · {formatSchedule(h)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <a
                      href={buildGoogleCalendarUrl(h, prefs.timezone)}
                      target="_blank"
                      rel="noreferrer"
                      title="Add to Google Calendar"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-slate-300 hover:bg-slate-800"
                    >
                      <CalendarPlus className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="hidden sm:inline">GCal</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingHabit(h)
                        setModalOpen(true)
                      }}
                      title="Edit"
                      className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleArchive(h)}
                      title={h.archived ? 'Restore' : 'Archive'}
                      className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      {h.archived ? (
                        <ArchiveRestore className="h-4 w-4" />
                      ) : (
                        <Archive className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHabit(h)}
                      title="Delete"
                      className="rounded-lg border border-slate-700 p-2 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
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

      {modalOpen && (
        <HabitFormModal
          habit={editingHabit}
          categories={categories}
          subcategories={subcategories}
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setModalOpen(false)
            void invalidateAll()
          }}
          onCategoryCreated={(cat: Category) => {
            if (userId) {
              qc.setQueryData<Category[]>(queryKeys.categories(userId), (curr = []) => [
                ...curr,
                cat,
              ])
            }
          }}
        />
      )}
    </>
  )
}
