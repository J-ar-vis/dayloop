import { QueryClient } from '@tanstack/react-query'
import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client'
import { del, get, set } from 'idb-keyval'

const CACHE_KEY = 'dayloop-rq-cache-v1'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes fresh before background revalidation
      gcTime: 24 * 60 * 60 * 1000, // keep persisted cache for 24h
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

export const idbPersister: Persister = {
  persistClient: async (client: PersistedClient) => {
    await set(CACHE_KEY, client)
  },
  restoreClient: async () => {
    return await get<PersistedClient>(CACHE_KEY)
  },
  removeClient: async () => {
    await del(CACHE_KEY)
  },
}

export async function clearPersistedQueryCache() {
  queryClient.clear()
  await del(CACHE_KEY)
}
