import { fetchTodayChecklist, updateBadge } from './shared.js'

const ALARM_NAME = 'dayloop-badge-refresh'

async function refreshBadge() {
  try {
    const res = await fetchTodayChecklist()
    if (!res.session) {
      await updateBadge(0, false)
    }
  } catch {
    // Silent retry on next alarm if offline
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 5 })
  refreshBadge()
})

chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 5 })
  refreshBadge()
})

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    refreshBadge()
  }
})
