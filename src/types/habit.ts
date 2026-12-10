export type RecurrenceType =
  | 'daily'
  | 'weekdays'
  | 'date_range'
  | 'monthly'
  | 'yearly'
  | 'once'

export interface Category {
  id: string
  user_id: string
  name: string
  color: string
  icon: string
  sort_order: number
}

export interface Subcategory {
  id: string
  user_id: string
  category_id: string
  name: string
}

export interface Habit {
  id: string
  user_id: string
  category_id: string | null
  subcategory_id: string | null
  title: string
  start_time: string | null
  end_time: string | null
  planned_minutes: number
  recurrence_type: RecurrenceType
  weekdays: number[]
  start_date: string
  end_date: string | null
  color: string | null
  archived: boolean
  sort_order: number
  created_at: string
}

export type LogStatus = 'completed' | 'skipped'

export interface HabitLog {
  id: string
  user_id: string
  habit_id: string
  log_date: string
  status: LogStatus
  actual_minutes: number | null
  note: string | null
  skip_reason: string | null
  completed_at: string | null
}

export type ReminderRecurrence = 'once' | 'daily' | 'weekdays'
export type ReminderChannel = 'in_app' | 'push' | 'email'

export interface Reminder {
  id: string
  user_id: string
  habit_id: string | null
  title: string
  offset_minutes: number | null
  remind_time: string | null
  remind_date: string | null
  recurrence_type: ReminderRecurrence
  weekdays: number[]
  channel: ReminderChannel
  snoozed_until: string | null
  active: boolean
  last_sent_at: string | null
  created_at: string
}


