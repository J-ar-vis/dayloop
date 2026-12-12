import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import { enqueueOfflineMutation, isLikelyNetworkError } from '../lib/offlineQueue'
import { queryKeys } from '../lib/queryKeys'
import { supabase } from '../lib/supabase'
import type { Category, Habit, HabitLog, Reminder, Subcategory } from '../types/habit'

export { queryKeys }

const HABIT_COLS =
  'id, user_id, category_id, subcategory_id, title, start_time, end_time, planned_minutes, recurrence_type, weekdays, start_date, end_date, color, archived, sort_order, created_at'
const CATEGORY_COLS = 'id, user_id, name, color, icon, sort_order'
const SUBCATEGORY_COLS = 'id, user_id, category_id, name'
const REMINDER_COLS =
  'id, user_id, habit_id, title, offset_minutes, remind_time, remind_date, recurrence_type, weekdays, channel, snoozed_until, active, last_sent_at, created_at'
const LOG_COLS =
  'id, user_id, habit_id, log_date, status, actual_minutes, note, skip_reason, completed_at'

export async function fetchHabits(userId: string): Promise<Habit[]> {
  const { data, error } = await supabase
    .from('habits')
    .select(HABIT_COLS)
    .eq('user_id', userId)
    .order('start_time')
  if (error) throw error
  return (data ?? []) as Habit[]
}

export async function fetchCategories(userId: string): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select(CATEGORY_COLS)
    .eq('user_id', userId)
    .order('sort_order')
  if (error) throw error
  return (data ?? []) as Category[]
}

export async function fetchSubcategories(userId: string): Promise<Subcategory[]> {
  const { data, error } = await supabase
    .from('subcategories')
    .select(SUBCATEGORY_COLS)
    .eq('user_id', userId)
    .order('name')
  if (error) throw error
  return (data ?? []) as Subcategory[]
}

export async function fetchReminders(userId: string): Promise<Reminder[]> {
  const { data, error } = await supabase
    .from('reminders')
    .select(REMINDER_COLS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Reminder[]
}

export async function fetchLogsRange(
  userId: string,
  startDate: string,
  endDate: string
): Promise<HabitLog[]> {
  let query = supabase.from('habit_logs').select(LOG_COLS).eq('user_id', userId)
  if (startDate === endDate) {
    query = query.eq('log_date', startDate)
  } else {
    query = query.gte('log_date', startDate).lte('log_date', endDate)
  }
  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as HabitLog[]
}

export function useHabits() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  return useQuery({
    queryKey: queryKeys.habits(userId),
    queryFn: () => fetchHabits(userId),
    enabled: Boolean(userId),
  })
}

export function useCategories() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  return useQuery({
    queryKey: queryKeys.categories(userId),
    queryFn: () => fetchCategories(userId),
    enabled: Boolean(userId),
  })
}

export function useSubcategories() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  return useQuery({
    queryKey: queryKeys.subcategories(userId),
    queryFn: () => fetchSubcategories(userId),
    enabled: Boolean(userId),
  })
}

export function useReminders() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  return useQuery({
    queryKey: queryKeys.reminders(userId),
    queryFn: () => fetchReminders(userId),
    enabled: Boolean(userId),
  })
}

export function useLogs(startDate: string, endDate?: string) {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const end = endDate ?? startDate
  return useQuery({
    queryKey: queryKeys.logs(userId, startDate, end),
    queryFn: () => fetchLogsRange(userId, startDate, end),
    enabled: Boolean(userId && startDate && end),
  })
}

export type LogMutationInput =
  | { kind: 'delete'; habitId: string; logDate: string }
  | {
      kind: 'upsert'
      habitId: string
      logDate: string
      status: 'completed' | 'skipped'
      actualMinutes: number
      note: string | null
      skipReason: string | null
      completedAt: string | null
      existingId?: string
    }

/** Optimistic habit_logs mutation with automatic cache rollback on failure. */
export function useOptimisticLogMutation(logDate: string) {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const qc = useQueryClient()
  const dayKey = queryKeys.logs(userId, logDate, logDate)

  return useMutation({
    mutationFn: async (input: LogMutationInput) => {
      if (!userId) throw new Error('Not signed in')
      const updatedAt = new Date().toISOString()

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await enqueueOfflineMutation({ ...input, userId, updatedAt })
        return { queuedOffline: true as const, log: null }
      }

      try {
        if (input.kind === 'delete') {
          const { error } = await supabase
            .from('habit_logs')
            .delete()
            .eq('habit_id', input.habitId)
            .eq('log_date', input.logDate)
          if (error) throw error
          return { queuedOffline: false as const, log: null }
        }

        const { data, error } = await supabase
          .from('habit_logs')
          .upsert(
            {
              user_id: userId,
              habit_id: input.habitId,
              log_date: input.logDate,
              status: input.status,
              actual_minutes: input.actualMinutes,
              note: input.note,
              skip_reason: input.skipReason,
              completed_at: input.completedAt,
            },
            { onConflict: 'habit_id,log_date' }
          )
          .select(LOG_COLS)
          .single()
        if (error) throw error
        return { queuedOffline: false as const, log: data as HabitLog }
      } catch (err) {
        if (isLikelyNetworkError(err)) {
          await enqueueOfflineMutation({ ...input, userId, updatedAt })
          return { queuedOffline: true as const, log: null }
        }
        throw err
      }
    },
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: dayKey })
      const previous = qc.getQueryData<HabitLog[]>(dayKey) ?? []

      if (input.kind === 'delete') {
        qc.setQueryData<HabitLog[]>(
          dayKey,
          previous.filter((l) => l.habit_id !== input.habitId)
        )
      } else {
        const optimistic: HabitLog = {
          id: input.existingId ?? `temp-${input.habitId}`,
          user_id: userId,
          habit_id: input.habitId,
          log_date: input.logDate,
          status: input.status,
          actual_minutes: input.actualMinutes,
          note: input.note,
          skip_reason: input.skipReason,
          completed_at: input.completedAt,
        }
        qc.setQueryData<HabitLog[]>(dayKey, [
          ...previous.filter((l) => l.habit_id !== input.habitId),
          optimistic,
        ])
      }

      return { previous }
    },
    onError: (_err, _input, context) => {
      if (context?.previous) {
        qc.setQueryData(dayKey, context.previous)
      }
    },
    onSuccess: (res, input) => {
      if (input.kind === 'upsert' && res.log) {
        const saved = res.log
        qc.setQueryData<HabitLog[]>(dayKey, (curr = []) => [
          ...curr.filter((l) => l.habit_id !== input.habitId),
          saved,
        ])
      }
      if (!res.queuedOffline) {
        // Mark range queries (Calendar/Dashboard) stale so they reflect changes cleanly
        qc.invalidateQueries({
          queryKey: queryKeys.logsPrefix(userId),
          predicate: (q) => q.queryKey[2] !== logDate || q.queryKey[3] !== logDate,
        })
      }
    },
  })
}
