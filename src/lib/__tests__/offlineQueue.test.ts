import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearOfflineQueue,
  compactOfflineQueue,
  enqueueOfflineMutation,
  readOfflineQueue,
  replayOfflineQueue,
} from '../offlineQueue'

describe('Phase 6 offline IndexedDB write queue', () => {
  beforeEach(async () => {
    await clearOfflineQueue()
  })

  it('compacts conflicting writes using last-write-wins by updatedAt and preserves chronological order', () => {
    const compacted = compactOfflineQueue([
      {
        queueId: 'q1',
        userId: 'u1',
        habitId: 'h1',
        logDate: '2026-12-13',
        kind: 'upsert',
        status: 'completed',
        actualMinutes: 30,
        updatedAt: '2026-12-13T08:00:00.000Z',
      },
      {
        queueId: 'q2',
        userId: 'u1',
        habitId: 'h2',
        logDate: '2026-12-13',
        kind: 'upsert',
        status: 'completed',
        actualMinutes: 45,
        updatedAt: '2026-12-13T08:01:00.000Z',
      },
      {
        queueId: 'q3',
        userId: 'u1',
        habitId: 'h1',
        logDate: '2026-12-13',
        kind: 'delete',
        updatedAt: '2026-12-13T08:05:00.000Z',
      },
    ])

    expect(compacted).toHaveLength(2)
    expect(compacted[0].habitId).toBe('h2')
    expect(compacted[1].habitId).toBe('h1')
    expect(compacted[1].kind).toBe('delete')
  })

  it('replays queued writes in chronological order when online and clears them on success', async () => {
    await enqueueOfflineMutation({
      userId: 'u1',
      habitId: 'h1',
      logDate: '2026-12-13',
      kind: 'upsert',
      status: 'completed',
      actualMinutes: 25,
      note: null,
      skipReason: null,
      completedAt: '2026-12-13T09:00:00.000Z',
      updatedAt: '2026-12-13T09:00:00.000Z',
    })
    await enqueueOfflineMutation({
      userId: 'u1',
      habitId: 'h2',
      logDate: '2026-12-13',
      kind: 'upsert',
      status: 'skipped',
      actualMinutes: 0,
      note: null,
      skipReason: 'Rest',
      completedAt: null,
      updatedAt: '2026-12-13T09:02:00.000Z',
    })

    const applied: string[] = []
    const res = await replayOfflineQueue('u1', async (item) => {
      applied.push(`${item.habitId}:${item.kind}:${item.status}`)
    })

    expect(res).toEqual({ replayed: 2, remaining: 0 })
    expect(applied).toEqual(['h1:upsert:completed', 'h2:upsert:skipped'])
    expect(await readOfflineQueue()).toHaveLength(0)
  })

  it('preserves remaining items in order if a network error interrupts replay', async () => {
    await enqueueOfflineMutation({
      userId: 'u1',
      habitId: 'h1',
      logDate: '2026-12-13',
      kind: 'upsert',
      status: 'completed',
      actualMinutes: 20,
      updatedAt: '2026-12-13T10:00:00.000Z',
    })
    await enqueueOfflineMutation({
      userId: 'u1',
      habitId: 'h2',
      logDate: '2026-12-13',
      kind: 'upsert',
      status: 'completed',
      actualMinutes: 30,
      updatedAt: '2026-12-13T10:01:00.000Z',
    })

    const applyFn = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))

    const res = await replayOfflineQueue('u1', applyFn)
    expect(res).toEqual({ replayed: 1, remaining: 1 })

    const remaining = await readOfflineQueue()
    expect(remaining).toHaveLength(1)
    expect(remaining[0].habitId).toBe('h2')
  })
})
