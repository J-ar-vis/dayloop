#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'

const ROOT = path.resolve(import.meta.dirname, '..')
const ENV_FILE = path.join(ROOT, '.env.local')
const SESSION_FILE = path.join(process.env.HOME || '~', '.dayloop-mac-sync.json')

function loadEnv() {
  if (!fs.existsSync(ENV_FILE)) {
    throw new Error('Missing .env.local in DayLoop root directory.')
  }
  const env = {}
  for (const line of fs.readFileSync(ENV_FILE, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx > 0) env[trimmed.slice(0, idx)] = trimmed.slice(idx + 1)
  }
  return {
    url: env.VITE_SUPABASE_URL,
    key: env.VITE_SUPABASE_ANON_KEY,
  }
}

function getLocalDateString(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function isHabitScheduledOnDate(habit, dateStr) {
  if (dateStr < habit.start_date) return false
  if (habit.end_date && dateStr > habit.end_date) return false
  if (habit.recurrence_type === 'once') return dateStr === habit.start_date
  if (habit.recurrence_type === 'weekdays') {
    const [y, m, d] = dateStr.split('-').map(Number)
    const jsDay = new Date(y, m - 1, d).getDay()
    const iso = jsDay === 0 ? 7 : jsDay
    return Array.isArray(habit.weekdays) && habit.weekdays.includes(iso)
  }
  return true
}

function promptLine(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise((resolve) =>
    rl.question(question, (ans) => {
      rl.close()
      resolve(ans.trim())
    })
  )
}

async function getSession(url, key) {
  if (fs.existsSync(SESSION_FILE)) {
    const saved = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'))
    const nowSec = Math.floor(Date.now() / 1000)
    if (saved.expires_at && saved.expires_at - nowSec > 60) return saved
    if (saved.refresh_token) {
      const res = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: saved.refresh_token }),
      })
      if (res.ok) {
        const data = await res.json()
        const refreshed = {
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          expires_at: Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600),
          user: data.user,
        }
        fs.writeFileSync(SESSION_FILE, JSON.stringify(refreshed, null, 2), { mode: 0o600 })
        return refreshed
      }
    }
  }

  if (!process.stdin.isTTY) {
    throw new Error('Not signed in. Run "npm run sync:mac" in Terminal once to sign in.')
  }
  console.log('First-time setup: sign in to your DayLoop account.')
  const email = await promptLine('DayLoop Email: ')
  const password = await promptLine('DayLoop Password: ')
  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error_description || data.msg || 'Login failed')

  const session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600),
    user: data.user,
  }
  fs.writeFileSync(SESSION_FILE, JSON.stringify(session, null, 2), { mode: 0o600 })
  return session
}

async function sbFetch(url, key, session, endpoint, options = {}) {
  const res = await fetch(`${url}${endpoint}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  if (!res.ok) throw new Error(await res.text())
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

function readAppleReminders() {
  const script = `
    tell application "Reminders"
      if not (exists list "DayLoop") then
        make new list with properties {name:"DayLoop"}
      end if
      set outLines to {}
      repeat with r in (reminders of list "DayLoop")
        set rBody to ""
        try
          set rBody to body of r
          if rBody is missing value then set rBody to ""
        end try
        set rDone to completed of r
        set rName to name of r
        set end of outLines to (rName & "|||" & (rDone as string) & "|||" & rBody)
      end repeat
      set AppleScript's text item delimiters to linefeed
      return outLines as string
    end tell
  `
  const raw = execFileSync('osascript', ['-e', script], {
    encoding: 'utf8',
    timeout: 8000,
  }).trim()
  if (!raw) return []
  return raw.split('\n').map((line) => {
    const [name = '', done = 'false', body = ''] = line.split('|||')
    return { name, completed: done === 'true', body }
  })
}

function createAppleReminder(title, body, dateStr, timeStr) {
  const script = `
    on run argv
      set rTitle to item 1 of argv
      set rBody to item 2 of argv
      set hasDue to item 3 of argv
      set y to (item 4 of argv) as integer
      set m to (item 5 of argv) as integer
      set d to (item 6 of argv) as integer
      set hh to (item 7 of argv) as integer
      set mm to (item 8 of argv) as integer

      tell application "Reminders"
        if not (exists list "DayLoop") then
          make new list with properties {name:"DayLoop"}
        end if
        if hasDue is "yes" then
          set dueD to current date
          set year of dueD to y
          set month of dueD to m
          set day of dueD to d
          set hours of dueD to hh
          set minutes of dueD to mm
          set seconds of dueD to 0
          make new reminder at end of list "DayLoop" with properties {name:rTitle, body:rBody, remind me date:dueD}
        else
          make new reminder at end of list "DayLoop" with properties {name:rTitle, body:rBody}
        end if
      end tell
    end run
  `
  const [y, m, d] = dateStr.split('-')
  const [hh, mm] = timeStr ? timeStr.slice(0, 5).split(':') : ['9', '0']
  execFileSync(
    'osascript',
    ['-e', script, title, body, timeStr ? 'yes' : 'no', y, m, d, hh, mm],
    { timeout: 8000 }
  )
}

async function main() {
  const { url, key } = loadEnv()
  const session = await getSession(url, key)
  const todayStr = getLocalDateString()

  // Quick-add mode: node scripts/mac-reminders-sync.mjs add "Read 20 pages" 20
  if (process.argv[2] === 'add') {
    const title = process.argv[3]
    const mins = Number(process.argv[4] || 30)
    if (!title) throw new Error('Usage: node scripts/mac-reminders-sync.mjs add "Habit title" [minutes]')

    const created = await sbFetch(url, key, session, '/rest/v1/habits', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        user_id: session.user.id,
        title,
        planned_minutes: mins,
        recurrence_type: 'once',
        start_date: todayStr,
        end_date: todayStr,
      }),
    })
    const h = created[0]
    createAppleReminder(h.title, `[dayloop:${h.id}:${todayStr}]`, todayStr, null)
    console.log(`Added "${h.title}" to DayLoop and Apple Reminders!`)
    return
  }

  // Two-way sync mode
  const [habits, logs] = await Promise.all([
    sbFetch(url, key, session, '/rest/v1/habits?archived=eq.false'),
    sbFetch(url, key, session, `/rest/v1/habit_logs?log_date=eq.${todayStr}`),
  ])

  const habitMap = new Map(habits.map((h) => [h.id, h]))
  const logByHabit = new Map(logs.map((l) => [l.habit_id, l]))
  const appleItems = readAppleReminders()
  const existingTags = new Set()

  // 1. Pull completed checkboxes from Apple Reminders -> Supabase
  let pulled = 0
  for (const item of appleItems) {
    const match = item.body.match(/\[dayloop:([0-9a-f-]+):(\d{4}-\d{2}-\d{2})\]/)
    if (!match) continue
    const [, habitId, dateStr] = match
    existingTags.add(`${habitId}:${dateStr}`)

    if (item.completed && dateStr === todayStr && !logByHabit.has(habitId)) {
      const h = habitMap.get(habitId)
      await sbFetch(url, key, session, '/rest/v1/habit_logs?on_conflict=habit_id,log_date', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({
          user_id: session.user.id,
          habit_id: habitId,
          log_date: todayStr,
          status: 'completed',
          actual_minutes: h?.planned_minutes ?? 30,
          completed_at: new Date().toISOString(),
        }),
      })
      pulled += 1
    }
  }

  // 2. Push today's uncompleted DayLoop habits -> Apple Reminders "DayLoop" list
  let pushed = 0
  for (const h of habits) {
    if (!isHabitScheduledOnDate(h, todayStr)) continue
    if (logByHabit.get(h.id)?.status === 'completed') continue
    if (existingTags.has(`${h.id}:${todayStr}`)) continue

    createAppleReminder(h.title, `[dayloop:${h.id}:${todayStr}]`, todayStr, h.start_time)
    pushed += 1
  }

  console.log(`Apple Reminders sync complete: ${pushed} pushed, ${pulled} completed ticks synced back.`)
}

main().catch((err) => {
  console.error('Sync error:', err.message)
  process.exit(1)
})
