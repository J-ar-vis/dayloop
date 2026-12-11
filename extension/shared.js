import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config.js'

const SESSION_KEY = 'dayloop_session'

export function getLocalDateString(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getIsoWeekday(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const jsDay = new Date(y, m - 1, d).getDay()
  return jsDay === 0 ? 7 : jsDay
}

export function isHabitScheduledOnDate(habit, dateStr) {
  if (dateStr < habit.start_date) return false
  if (habit.end_date && dateStr > habit.end_date) return false

  switch (habit.recurrence_type) {
    case 'daily':
    case 'date_range':
    case 'monthly':
    case 'yearly':
      return true
    case 'once':
      return dateStr === habit.start_date
    case 'weekdays':
      return Array.isArray(habit.weekdays) && habit.weekdays.includes(getIsoWeekday(dateStr))
    default:
      return false
  }
}

export async function getSession() {
  const stored = await chrome.storage.local.get(SESSION_KEY)
  return stored[SESSION_KEY] ?? null
}

export async function saveSession(session) {
  await chrome.storage.local.set({ [SESSION_KEY]: session })
}

export async function clearSession() {
  await chrome.storage.local.remove(SESSION_KEY)
  await updateBadge(0, false)
}

function toBase64Url(bytes) {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function createPkcePair() {
  const randomBytes = new Uint8Array(32)
  crypto.getRandomValues(randomBytes)
  const verifier = toBase64Url(randomBytes)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  const challenge = toBase64Url(new Uint8Array(digest))
  return { verifier, challenge }
}

export function getExtensionRedirectUrl() {
  return chrome.identity.getRedirectURL('supabase-auth')
}

export async function signInWithGoogle() {
  const redirectTo = getExtensionRedirectUrl()
  const { verifier, challenge } = await createPkcePair()
  const authUrl =
    `${SUPABASE_URL}/auth/v1/authorize?provider=google` +
    `&redirect_to=${encodeURIComponent(redirectTo)}` +
    `&code_challenge=${encodeURIComponent(challenge)}` +
    `&code_challenge_method=s256`

  const callbackUrl = await chrome.identity.launchWebAuthFlow({
    url: authUrl,
    interactive: true,
  })
  if (!callbackUrl) {
    throw new Error('Google sign-in was cancelled.')
  }

  const parsed = new URL(callbackUrl)
  const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''))
  const errorDesc =
    parsed.searchParams.get('error_description') ||
    hashParams.get('error_description') ||
    parsed.searchParams.get('error') ||
    hashParams.get('error')
  if (errorDesc) {
    throw new Error(errorDesc)
  }

  const code = parsed.searchParams.get('code')
  if (code) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=pkce`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
    })
    const data = await res.json()
    if (!res.ok) {
      throw new Error(data.error_description || data.msg || 'Google sign-in failed')
    }
    const session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600),
      user: data.user,
    }
    await saveSession(session)
    return session
  }

  const accessToken = hashParams.get('access_token')
  const refreshToken = hashParams.get('refresh_token')
  if (!accessToken || !refreshToken) {
    throw new Error('No auth session returned by Google.')
  }

  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  })
  if (!userRes.ok) {
    throw new Error('Could not load user profile after Google sign-in.')
  }
  const user = await userRes.json()
  const expiresIn = Number(hashParams.get('expires_in') || 3600)
  const session = {
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_at: Math.floor(Date.now() / 1000) + expiresIn,
    user,
  }
  await saveSession(session)
  return session
}

export async function signInWithPassword(email, password) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.error_description || data.msg || 'Sign in failed')
  }
  const session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600),
    user: data.user,
  }
  await saveSession(session)
  return session
}

export async function ensureFreshSession() {
  const session = await getSession()
  if (!session) return null

  const nowSec = Math.floor(Date.now() / 1000)
  if (session.expires_at && session.expires_at - nowSec > 60) {
    return session
  }

  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  })
  if (!res.ok) {
    await clearSession()
    return null
  }
  const data = await res.json()
  const refreshed = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600),
    user: data.user,
  }
  await saveSession(refreshed)
  return refreshed
}

async function supabaseFetch(path, session, options = {}) {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(errText || `HTTP ${res.status}`)
  }
  if (res.status === 204) return null
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

export async function fetchTodayChecklist() {
  const session = await ensureFreshSession()
  if (!session) return { session: null, habits: [], logs: [], todayStr: getLocalDateString() }

  const todayStr = getLocalDateString()
  const [habits, logs] = await Promise.all([
    supabaseFetch('/rest/v1/habits?archived=eq.false&order=start_time.asc', session),
    supabaseFetch(`/rest/v1/habit_logs?log_date=eq.${todayStr}`, session),
  ])

  const scheduled = (habits || []).filter((h) => isHabitScheduledOnDate(h, todayStr))
  const logByHabit = new Map((logs || []).map((l) => [l.habit_id, l]))
  const remaining = scheduled.filter((h) => !logByHabit.has(h.id)).length

  await updateBadge(remaining, true)
  return { session, scheduled, logs: logs || [], todayStr, remaining }
}

export async function toggleHabit(habit, existingLog, todayStr) {
  const session = await ensureFreshSession()
  if (!session) throw new Error('Not signed in')

  if (existingLog && existingLog.status === 'completed') {
    await supabaseFetch(
      `/rest/v1/habit_logs?habit_id=eq.${habit.id}&log_date=eq.${todayStr}`,
      session,
      { method: 'DELETE' }
    )
    return
  }

  await supabaseFetch('/rest/v1/habit_logs?on_conflict=habit_id,log_date', session, {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      user_id: session.user.id,
      habit_id: habit.id,
      log_date: todayStr,
      status: 'completed',
      actual_minutes: habit.planned_minutes,
      skip_reason: null,
      completed_at: new Date().toISOString(),
    }),
  })
}

export async function updateBadge(remaining, signedIn) {
  if (!signedIn) {
    await chrome.action.setBadgeText({ text: '' })
    return
  }
  await chrome.action.setBadgeBackgroundColor({ color: '#10b981' })
  await chrome.action.setBadgeText({ text: remaining > 0 ? String(remaining) : '' })
}

export async function createQuickHabit({
  title,
  plannedMinutes,
  startTime,
  recurrenceType,
  addReminder,
}) {
  const session = await ensureFreshSession()
  if (!session) throw new Error('Not signed in')

  const todayStr = getLocalDateString()
  const created = await supabaseFetch('/rest/v1/habits', session, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      user_id: session.user.id,
      title,
      planned_minutes: Number(plannedMinutes) || 30,
      start_time: startTime || null,
      recurrence_type: recurrenceType === 'daily' ? 'daily' : 'once',
      start_date: todayStr,
      end_date: recurrenceType === 'daily' ? null : todayStr,
    }),
  })

  const habit = Array.isArray(created) ? created[0] : created
  if (habit && addReminder) {
    await supabaseFetch('/rest/v1/reminders', session, {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        user_id: session.user.id,
        habit_id: habit.id,
        title: startTime ? `${title} in 15 mins` : `Time for ${title}`,
        offset_minutes: startTime ? 15 : null,
        remind_time: startTime ? null : '09:00',
        recurrence_type: 'daily',
        channel: 'push',
        active: true,
      }),
    })
  }
  return habit
}

export async function createQuickReminder({ title, remindTime }) {
  const session = await ensureFreshSession()
  if (!session) throw new Error('Not signed in')

  const todayStr = getLocalDateString()
  await supabaseFetch('/rest/v1/reminders', session, {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({
      user_id: session.user.id,
      habit_id: null,
      title,
      remind_date: todayStr,
      remind_time: remindTime || '09:00',
      recurrence_type: 'once',
      channel: 'push',
      active: true,
    }),
  })
}

