import { getScopedItem, setScopedItem, STORAGE_KEYS } from './userStorage'

export type ActivityType =
  | 'viewed'
  | 'eligibility_checked'
  | 'saved'
  | 'compared'
  | 'applied'

export interface ActivityEntry {
  id: string
  type: ActivityType
  scheme: string
  schemeId?: string
  timestamp: string
}

export type NotificationType =
  | 'eligible_scheme'
  | 'application_submitted'
  | 'application_approved'
  | 'deadline_reminder'
  | 'new_scheme_match'
  | 'profile_completion'

export interface NotificationEntry {
  id: string
  type: NotificationType
  title: string
  description: string
  timestamp: string
  unread: boolean
}

function readActivities(): ActivityEntry[] {
  try {
    const raw = getScopedItem(STORAGE_KEYS.activity)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeActivities(entries: ActivityEntry[]): void {
  setScopedItem(STORAGE_KEYS.activity, JSON.stringify(entries.slice(0, 50)))
  window.dispatchEvent(new Event('activityUpdated'))
}

function readNotifications(): NotificationEntry[] {
  try {
    const raw = getScopedItem(STORAGE_KEYS.notifications)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeNotifications(entries: NotificationEntry[]): void {
  setScopedItem(STORAGE_KEYS.notifications, JSON.stringify(entries.slice(0, 30)))
  window.dispatchEvent(new Event('activityUpdated'))
}

export function logActivity(
  type: ActivityType,
  scheme: string,
  schemeId?: string
): void {
  if (typeof window === 'undefined' || !scheme.trim()) return
  const entry: ActivityEntry = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    scheme: scheme.trim(),
    schemeId,
    timestamp: new Date().toISOString(),
  }
  writeActivities([entry, ...readActivities()])
}

export function getRecentActivities(limit = 10): ActivityEntry[] {
  return readActivities().slice(0, limit)
}

export function addNotification(
  notification: Omit<NotificationEntry, 'id' | 'timestamp' | 'unread'> & {
    unread?: boolean
  }
): void {
  if (typeof window === 'undefined') return
  const entry: NotificationEntry = {
    ...notification,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    unread: notification.unread ?? true,
  }
  writeNotifications([entry, ...readNotifications()])
}

export function getNotifications(limit = 10): NotificationEntry[] {
  return readNotifications().slice(0, limit)
}

export function markAllNotificationsRead(): void {
  const updated = readNotifications().map((n) => ({ ...n, unread: false }))
  setScopedItem(STORAGE_KEYS.notifications, JSON.stringify(updated))
  window.dispatchEvent(new Event('activityUpdated'))
}

export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return new Date(iso).toLocaleDateString()
}

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  viewed: 'Viewed scheme',
  eligibility_checked: 'Eligibility checked',
  saved: 'Saved scheme',
  compared: 'Compared schemes',
  applied: 'Applied to scheme',
}
