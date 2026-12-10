import { getLocalDateString, shiftLocalDate } from './dates'
import { supabase } from './supabase'
import type { Category } from '../types/habit'

export async function seedDemoData(userId: string, categories: Category[]): Promise<void> {
  const today = getLocalDateString()
  const startDate = shiftLocalDate(today, -13)

  const catByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]))

  const templates = [
    {
      title: 'Morning Gym',
      category_id: catByName.get('fitness') ?? null,
      start_time: '06:00',
      end_time: '07:00',
      planned_minutes: 60,
      recurrence_type: 'weekdays',
      weekdays: [1, 2, 3, 4, 5, 6],
    },
    {
      title: 'Coding & Portfolio',
      category_id: catByName.get('learning') ?? null,
      start_time: '08:30',
      end_time: '09:30',
      planned_minutes: 60,
      recurrence_type: 'daily',
      weekdays: [],
    },
    {
      title: 'Reading',
      category_id: catByName.get('learning') ?? null,
      start_time: '21:00',
      end_time: '21:30',
      planned_minutes: 30,
      recurrence_type: 'daily',
      weekdays: [],
    },
    {
      title: 'Evening Meditation',
      category_id: catByName.get('mindfulness') ?? null,
      start_time: '22:00',
      end_time: '22:15',
      planned_minutes: 15,
      recurrence_type: 'daily',
      weekdays: [],
    },
  ]

  const { data: insertedHabits, error: habErr } = await supabase
    .from('habits')
    .insert(
      templates.map((t, idx) => ({
        user_id: userId,
        ...t,
        start_date: startDate,
        sort_order: idx + 1,
      }))
    )
    .select()

  if (habErr || !insertedHabits) {
    throw new Error(habErr?.message ?? 'Could not seed demo habits')
  }

  const logsToInsert = []
  for (let offset = 13; offset >= 1; offset--) {
    const d = shiftLocalDate(today, -offset)
    for (let i = 0; i < insertedHabits.length; i++) {
      const h = insertedHabits[i]
      // Deterministic mix: ~80% completed, occasional skip or miss for realistic analytics
      if ((offset + i) % 7 === 0) {
        logsToInsert.push({
          user_id: userId,
          habit_id: h.id,
          log_date: d,
          status: 'skipped',
          actual_minutes: 0,
          skip_reason: 'Rest / busy evening',
          completed_at: null,
        })
      } else if ((offset + i) % 6 !== 0) {
        logsToInsert.push({
          user_id: userId,
          habit_id: h.id,
          log_date: d,
          status: 'completed',
          actual_minutes: h.planned_minutes,
          note: offset === 1 ? 'Solid session!' : null,
          skip_reason: null,
          completed_at: `${d}T12:00:00Z`,
        })
      }
    }
  }

  if (logsToInsert.length > 0) {
    const { error: logErr } = await supabase.from('habit_logs').insert(logsToInsert)
    if (logErr) throw new Error(logErr.message)
  }
}
