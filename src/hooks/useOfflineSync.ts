import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import {
  readOfflineQueue,
  replayOfflineQueue,
  subscribeOfflineQueue,
} from '../lib/offlineQueue'
import type { QueuedLogMutation } from '../lib/offlineQueue'
import { queryKeys } from '../lib/queryKeys'
import { supabase } from '../lib/supabase'

async function applyLogMutationToSupabase(item: QueuedLogMutation): Promise<void> {
  // Last-write-wins guard: skip if server already has a newer log timestamp
  const { data: existing } = await supabase
    .from('habit_logs')
    .select('completed_at')
    .eq('habit_id', item.habitId)
    .eq('log_date', item.logDate)
    .maybeSingle()

  if (existing?.completed_at && existing.completed_at > item.updatedAt) {
    return
  }

  if (item.kind === 'delete') {
    const { error } = await supabase
      .from('habit_logs')
      .delete()
      .eq('habit_id', item.habitId)
      .eq('log_date', item.logDate)
    if (error) throw error
    return
  }

  const { error } = await supabase.from('habit_logs').upsert(
    {
      user_id: item.userId,
      habit_id: item.habitId,
      log_date: item.logDate,
      status: item.status ?? 'completed',
      actual_minutes: item.actualMinutes ?? 0,
      note: item.note ?? null,
      skip_reason: item.skipReason ?? null,
      completed_at: item.completedAt ?? null,
    },
    { onConflict: 'habit_id,log_date' }
  )
  if (error) throw error
}

export function useOfflineSync() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const userId = user?.id ?? ''

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  )
  const [pendingCount, setPendingCount] = useState(0)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const syncingRef = useRef(false)

  useEffect(() => {
    return subscribeOfflineQueue((totalCount) => {
      if (!userId) {
        setPendingCount(totalCount)
        return
      }
      void readOfflineQueue().then((items) => {
        setPendingCount(items.filter((i) => i.userId === userId).length)
      })
    })
  }, [userId])

  const syncNow = useCallback(async () => {
    if (!userId || syncingRef.current) return
    if (typeof navigator !== 'undefined' && !navigator.onLine) return

    const items = await readOfflineQueue()
    const mine = items.filter((i) => i.userId === userId)
    if (mine.length === 0) return

    syncingRef.current = true
    setIsSyncing(true)
    setSyncError(null)
    try {
      const { replayed } = await replayOfflineQueue(userId, applyLogMutationToSupabase)
      if (replayed > 0) {
        await qc.invalidateQueries({ queryKey: queryKeys.logsPrefix(userId) })
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Sync failed')
    } finally {
      syncingRef.current = false
      setIsSyncing(false)
    }
  }, [qc, userId])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const onOnline = () => {
      setIsOnline(true)
      void syncNow()
    }
    const onOffline = () => {
      setIsOnline(false)
    }

    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)

    const timer =
      navigator.onLine && userId
        ? window.setTimeout(() => {
            void syncNow()
          }, 0)
        : undefined

    return () => {
      if (timer !== undefined) window.clearTimeout(timer)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [syncNow, userId])

  return {
    isOnline,
    pendingCount,
    isSyncing,
    syncError,
    syncNow,
  }
}
