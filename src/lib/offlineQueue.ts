import { del, get, set } from 'idb-keyval'

const OFFLINE_QUEUE_KEY = 'dayloop-offline-log-queue-v1'

export interface QueuedLogMutation {
  queueId: string
  userId: string
  habitId: string
  logDate: string
  kind: 'upsert' | 'delete'
  status?: 'completed' | 'skipped'
  actualMinutes?: number
  note?: string | null
  skipReason?: string | null
  completedAt?: string | null
  updatedAt: string
}

type QueueListener = (count: number) => void
const listeners = new Set<QueueListener>()
let memoryFallbackQueue: QueuedLogMutation[] = []

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined'
}

export async function readOfflineQueue(): Promise<QueuedLogMutation[]> {
  if (!hasIndexedDb()) return [...memoryFallbackQueue]
  try {
    const items = await get<QueuedLogMutation[]>(OFFLINE_QUEUE_KEY)
    return Array.isArray(items) ? items : []
  } catch {
    return [...memoryFallbackQueue]
  }
}

async function writeOfflineQueue(items: QueuedLogMutation[]): Promise<void> {
  if (hasIndexedDb()) {
    try {
      if (items.length === 0) {
        await del(OFFLINE_QUEUE_KEY)
      } else {
        await set(OFFLINE_QUEUE_KEY, items)
      }
    } catch {
      memoryFallbackQueue = [...items]
    }
  } else {
    memoryFallbackQueue = [...items]
  }
  for (const fn of listeners) {
    fn(items.length)
  }
}

export function subscribeOfflineQueue(listener: QueueListener): () => void {
  listeners.add(listener)
  void readOfflineQueue().then((items) => listener(items.length))
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Compacts mutations using last-write-wins by `updatedAt` per (userId, habitId, logDate)
 * and sorts chronologically so replay runs in exact chronological order.
 */
export function compactOfflineQueue(items: QueuedLogMutation[]): QueuedLogMutation[] {
  const latestByKey = new Map<string, QueuedLogMutation>()
  for (const item of items) {
    const k = `${item.userId}::${item.habitId}::${item.logDate}`
    const prev = latestByKey.get(k)
    if (!prev || item.updatedAt >= prev.updatedAt) {
      latestByKey.set(k, item)
    }
  }
  return Array.from(latestByKey.values()).sort((a, b) =>
    a.updatedAt.localeCompare(b.updatedAt)
  )
}

export async function enqueueOfflineMutation(
  mutation: Omit<QueuedLogMutation, 'queueId' | 'updatedAt'> & { updatedAt?: string }
): Promise<QueuedLogMutation[]> {
  const current = await readOfflineQueue()
  const entry: QueuedLogMutation = {
    ...mutation,
    queueId: `${mutation.habitId}-${mutation.logDate}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    updatedAt: mutation.updatedAt ?? new Date().toISOString(),
  }
  const compacted = compactOfflineQueue([...current, entry])
  await writeOfflineQueue(compacted)
  return compacted
}

export async function clearOfflineQueue(): Promise<void> {
  await writeOfflineQueue([])
}

export function isLikelyNetworkError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true
  if (!(err instanceof Error)) return false
  const msg = err.message.toLowerCase()
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('fetch')
  )
}

/**
 * Replays queued mutations for `userId` in chronological order.
 * Stops on network failure and leaves un-synced items intact in IndexedDB.
 */
export async function replayOfflineQueue(
  userId: string,
  applyItem: (item: QueuedLogMutation) => Promise<void>
): Promise<{ replayed: number; remaining: number }> {
  const all = compactOfflineQueue(await readOfflineQueue())
  const mine = all.filter((i) => i.userId === userId)
  const others = all.filter((i) => i.userId !== userId)

  let replayed = 0
  const failedOrRemaining: QueuedLogMutation[] = []

  for (let idx = 0; idx < mine.length; idx++) {
    const item = mine[idx]
    try {
      await applyItem(item)
      replayed += 1
    } catch (err) {
      if (isLikelyNetworkError(err)) {
        // Keep current and subsequent items in order to preserve causality
        failedOrRemaining.push(...mine.slice(idx))
        break
      }
      // Drop non-retryable validation errors only after attempting; or preserve if transient
      throw err
    }
  }

  const nextQueue = [...others, ...failedOrRemaining]
  await writeOfflineQueue(nextQueue)
  return { replayed, remaining: failedOrRemaining.length }
}
