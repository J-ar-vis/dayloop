import { DAYLOOP_APP_URL } from './config.js'
import {
  clearSession,
  fetchTodayChecklist,
  getLocalDateString,
  signInWithPassword,
  toggleHabit,
} from './shared.js'

const dateLabel = document.getElementById('date-label')
const openAppLink = document.getElementById('open-app-link')
const signoutBtn = document.getElementById('signout-btn')
const loginView = document.getElementById('login-view')
const listView = document.getElementById('list-view')
const loginForm = document.getElementById('login-form')
const loginError = document.getElementById('login-error')
const listError = document.getElementById('list-error')
const summaryEl = document.getElementById('summary')
const habitListEl = document.getElementById('habit-list')
const emptyStateEl = document.getElementById('empty-state')

openAppLink.href = DAYLOOP_APP_URL
dateLabel.textContent = getLocalDateString()

async function render() {
  listError.classList.add('hidden')
  const { session, scheduled = [], logs = [], todayStr } = await fetchTodayChecklist()

  if (!session) {
    loginView.classList.remove('hidden')
    listView.classList.add('hidden')
    signoutBtn.classList.add('hidden')
    return
  }

  loginView.classList.add('hidden')
  listView.classList.remove('hidden')
  signoutBtn.classList.remove('hidden')

  const logByHabit = new Map(logs.map((l) => [l.habit_id, l]))
  const doneCount = scheduled.filter((h) => logByHabit.get(h.id)?.status === 'completed').length
  summaryEl.textContent = `${doneCount} of ${scheduled.length} completed today`

  habitListEl.textContent = ''
  if (scheduled.length === 0) {
    emptyStateEl.classList.remove('hidden')
    return
  }
  emptyStateEl.classList.add('hidden')

  for (const h of scheduled) {
    const existingLog = logByHabit.get(h.id)
    const isDone = existingLog?.status === 'completed'

    const li = document.createElement('li')
    li.className = `habit-item${isDone ? ' done' : ''}`

    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.checked = isDone
    checkbox.style.width = '16px'
    checkbox.style.height = '16px'

    const textWrap = document.createElement('div')
    const titleSpan = document.createElement('div')
    titleSpan.className = 'habit-title'
    titleSpan.textContent = h.title

    const metaSpan = document.createElement('div')
    metaSpan.className = 'habit-meta'
    const timeStr = h.start_time ? `${h.start_time.slice(0, 5)} · ` : ''
    metaSpan.textContent = `${timeStr}${h.planned_minutes}m${
      existingLog?.status === 'skipped' ? ' · Skipped' : ''
    }`

    textWrap.append(titleSpan, metaSpan)
    li.append(checkbox, textWrap)

    const onToggle = async () => {
      try {
        await toggleHabit(h, existingLog, todayStr)
        await render()
      } catch (err) {
        listError.textContent = err instanceof Error ? err.message : 'Failed to update'
        listError.classList.remove('hidden')
      }
    }

    checkbox.addEventListener('click', (e) => {
      e.stopPropagation()
      onToggle()
    })
    li.addEventListener('click', onToggle)
    habitListEl.appendChild(li)
  }
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault()
  loginError.classList.add('hidden')
  const email = document.getElementById('email-input').value.trim()
  const password = document.getElementById('password-input').value

  try {
    await signInWithPassword(email, password)
    await render()
  } catch (err) {
    loginError.textContent = err instanceof Error ? err.message : 'Login failed'
    loginError.classList.remove('hidden')
  }
})

signoutBtn.addEventListener('click', async () => {
  await clearSession()
  await render()
})

render()
