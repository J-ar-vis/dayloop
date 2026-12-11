export const queryKeys = {
  habits: (userId: string) => ['habits', userId] as const,
  categories: (userId: string) => ['categories', userId] as const,
  subcategories: (userId: string) => ['subcategories', userId] as const,
  reminders: (userId: string) => ['reminders', userId] as const,
  logs: (userId: string, startDate: string, endDate: string) =>
    ['habit_logs', userId, startDate, endDate] as const,
  logsPrefix: (userId: string) => ['habit_logs', userId] as const,
  isAdmin: (userId: string) => ['is_admin', userId] as const,
  adminStats: (userId: string) => ['admin_stats', userId] as const,
  adminUsers: (userId: string) => ['admin_users', userId] as const,
  preferences: (userId: string) => ['preferences', userId] as const,
}
