import { DAYLOOP_APP_URL } from './config.js'
import {
  clearSession,
  createQuickHabit,
  createQuickReminder,
  fetchTodayChecklist,
  getLocalDateString,
  signInWithGoogle,
  signInWithPassword,
  toggleHabit,
} from './shared.js'

const dateLabel = document.getElementById('date-label')
const openAppLink = document.getElementById('open-app-link')
const forgotLink = document.getElementById('forgot-link')
const googleSignInBtn = document.getElementById('google-signin-btn')
const toggleAddBtn = document.getElementById('toggle-add-btn')
const signoutBtn = document.getElementById('signout-btn')
const loginView = document.getElementById('login-view')
const listView = document.getElementById('list-view')
const loginForm = document.getElementById('login-form')
const loginError = document.getElementById('login-error')
const listError = document.getElementById('list-error')
const summaryEl = document.getElementById('summary')
const habitListEl = document.getElementById('habit-list')
const emptyStateEl = document.getElementById('empty-state')

const quickAddCard = document.getElementById('quick-add-card')
const quickAddForm = document.getElementById('quick-add-form')
const tabHabit = document.getElementById('tab-habit')
const tabReminder = document.getElementById('tab-reminder')
const qaTitle = document.getElementById('qa-title')
const qaHabitFields = document.getElementById('qa-habit-fields')
const qaRemCheckWrap = document.getElementById('qa-rem-check-wrap')
const qaReminderFields = document.getElementById('qa-reminder-fields')
const qaError = document.getElementById('qa-error')

let addKind = 'habit'
openAppLink.href = DAYLOOP_APP_URL
forgotLink.href = `${DAYLOOP_APP_URL}#/forgot-password`
dateLabel.textContent = getLocalDateString()

function setAddKind(kind) {
  addKind = kind
  tabHabit.classList.toggle('active', kind === 'habit')
  tabReminder.classList.toggle('active', kind === 'reminder')
  qaHabitFields.classList.toggle('hidden', kind !== 'habit')
  qaRemCheckWrap.classList.toggle('hidden', kind !== 'habit')
  qaReminderFields.classList.toggle('hidden', kind !== 'reminder')
  qaTitle.placeholder = kind === 'habit' ? 'e.g. Read 20 mins' : 'e.g. Call mentor'
}

tabHabit.addEventListener('click', () => setAddKind('habit'))
tabReminder.addEventListener('click', () => setAddKind('reminder'))
toggleAddBtn.addEventListener('click', () => {
  quickAddCard.classList.toggle('hidden')
  if (!quickAddCard.classList.contains('hidden')) qaTitle.focus()
})

async function render() {
  listError.classList.add('hidden')
  const { session, scheduled = [], logs = [], todayStr } = await fetchTodayChecklist()

  if (!session) {
    loginView.classList.remove('hidden')
    listView.classList.add('hidden')
    toggleAddBtn.classList.add('hidden')
    signoutBtn.classList.add('hidden')
    return
  }

  loginView.classList.add('hidden')
  listView.classList.remove('hidden')
  toggleAddBtn.classList.remove('hidden')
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

quickAddForm.addEventListener('submit', async (e) => {
  e.preventDefault()
  qaError.classList.add('hidden')
  const title = qaTitle.value.trim()
  if (!title) return

  try {
    if (addKind === 'habit') {
      await createQuickHabit({
        title,
        plannedMinutes: document.getElementById('qa-mins').value,
        startTime: document.getElementById('qa-time').value,
        recurrenceType: document.getElementById('qa-repeat').value,
        addReminder: document.getElementById('qa-with-reminder').checked,
      })
    } else {
      await createQuickReminder({
        title,
        remindTime: document.getElementById('qa-rem-time').value,
      })
    }
    qaTitle.value = ''
    quickAddCard.classList.add('hidden')
    await render()
  } catch (err) {
    qaError.textContent = err instanceof Error ? err.message : 'Could not save'
    qaError.classList.remove('hidden')
  }
})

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

googleSignInBtn.addEventListener('click', async () => {
  loginError.classList.add('hidden')
  googleSignInBtn.disabled = true
  googleSignInBtn.textContent = 'Opening Google...'
  try {
    await signInWithGoogle()
    await render()
  } catch (err) {
    loginError.textContent = err instanceof Error ? err.message : 'Google sign-in failed'
    loginError.classList.remove('hidden')
  } finally {
    googleSignInBtn.disabled = false
    googleSignInBtn.textContent = 'Continue with Google'
  }
})

signoutBtn.addEventListener('click', async () => {
  await clearSession()
  await render()
})

render()
