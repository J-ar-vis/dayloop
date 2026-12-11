import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import { getLogicalDateString, getSystemTimeZone, isValidTimeZone } from '../lib/dates'
import { queryKeys } from '../lib/queryKeys'
import { supabase } from '../lib/supabase'

export interface UserPreferences {
  timezone: string
  day_boundary_hour: number
  skip_neutral_streaks: boolean
}

const PREF_STORAGE_PREFIX = 'dayloop_prefs_v1_'

export function getDefaultPreferences(): UserPreferences {
  return {
    timezone: getSystemTimeZone(),
    day_boundary_hour: 0,
    skip_neutral_streaks: true,
  }
}

function readLocalPrefs(userId: string): UserPreferences | null {
  if (typeof window === 'undefined' || !userId) return null
  try {
    const raw = window.localStorage.getItem(`${PREF_STORAGE_PREFIX}${userId}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<UserPreferences>
    return {
      timezone:
        parsed.timezone && isValidTimeZone(parsed.timezone)
          ? parsed.timezone
          : getSystemTimeZone(),
      day_boundary_hour:
        typeof parsed.day_boundary_hour === 'number'
          ? Math.max(0, Math.min(12, Math.floor(parsed.day_boundary_hour)))
          : 0,
      skip_neutral_streaks:
        typeof parsed.skip_neutral_streaks === 'boolean' ? parsed.skip_neutral_streaks : true,
    }
  } catch {
    return null
  }
}

function writeLocalPrefs(userId: string, prefs: UserPreferences) {
  if (typeof window === 'undefined' || !userId) return
  try {
    window.localStorage.setItem(`${PREF_STORAGE_PREFIX}${userId}`, JSON.stringify(prefs))
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchUserPreferences(userId: string): Promise<UserPreferences> {
  const detectedTz = getSystemTimeZone()
  const { data, error } = await supabase
    .from('profiles')
    .select('timezone, day_boundary_hour, skip_neutral_streaks')
    .eq('id', userId)
    .maybeSingle()

  if (error || !data) {
    return readLocalPrefs(userId) ?? getDefaultPreferences()
  }

  const rawTz = typeof data.timezone === 'string' ? data.timezone : ''
  const resolvedTz =
    rawTz && rawTz !== 'UTC' && isValidTimeZone(rawTz)
      ? rawTz
      : rawTz === 'UTC' && readLocalPrefs(userId)?.timezone === 'UTC'
        ? 'UTC'
        : detectedTz

  const prefs: UserPreferences = {
    timezone: resolvedTz,
    day_boundary_hour:
      typeof data.day_boundary_hour === 'number'
        ? Math.max(0, Math.min(12, Math.floor(data.day_boundary_hour)))
        : 0,
    skip_neutral_streaks:
      typeof data.skip_neutral_streaks === 'boolean' ? data.skip_neutral_streaks : true,
  }

  // Persist auto-detected timezone back to profile if still at initial UTC default
  if (rawTz === 'UTC' && detectedTz !== 'UTC' && !readLocalPrefs(userId)) {
    void supabase.from('profiles').update({ timezone: detectedTz }).eq('id', userId)
  }

  writeLocalPrefs(userId, prefs)
  return prefs
}

export function usePreferences() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const fallback = readLocalPrefs(userId) ?? getDefaultPreferences()

  const query = useQuery({
    queryKey: queryKeys.preferences(userId),
    queryFn: () => fetchUserPreferences(userId),
    enabled: Boolean(userId),
    placeholderData: fallback,
  })

  const prefs = query.data ?? fallback
  const todayStr = getLogicalDateString(new Date(), prefs.timezone, prefs.day_boundary_hour)

  return {
    ...query,
    prefs,
    todayStr,
  }
}

export function useUpdatePreferences() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async (next: UserPreferences) => {
      if (!userId) throw new Error('Not signed in')
      const sanitized: UserPreferences = {
        timezone: isValidTimeZone(next.timezone) ? next.timezone : getSystemTimeZone(),
        day_boundary_hour: Math.max(0, Math.min(12, Math.floor(next.day_boundary_hour))),
        skip_neutral_streaks: Boolean(next.skip_neutral_streaks),
      }
      writeLocalPrefs(userId, sanitized)

      const { error } = await supabase
        .from('profiles')
        .update({
          timezone: sanitized.timezone,
          day_boundary_hour: sanitized.day_boundary_hour,
          skip_neutral_streaks: sanitized.skip_neutral_streaks,
        })
        .eq('id', userId)

      if (error) throw error
      return sanitized
    },
    onSuccess: (saved) => {
      if (userId) {
        qc.setQueryData(queryKeys.preferences(userId), saved)
      }
    },
  })
}
