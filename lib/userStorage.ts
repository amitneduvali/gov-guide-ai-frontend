/**
 * User-scoped localStorage helpers.
 * Prevents profile, bookmarks, and activity from leaking between accounts.
 */

export const STORAGE_KEYS = {
  profile: 'user_profile',
  savedSchemes: 'saved_schemes',
  recentSearches: 'recent_searches',
  chatSessions: 'chat_sessions',
  activity: 'user_activity',
  notifications: 'user_notifications',
  session: 'govguide_session',
  activeUserId: 'govguide_active_user_id',
  pinnedSchemes: 'pinned_schemes',
} as const

const LEGACY_KEYS = Object.values(STORAGE_KEYS).filter(
  (k) => k !== STORAGE_KEYS.activeUserId
)

export function getCurrentUserId(): string {
  if (typeof window === 'undefined') return 'anonymous'
  try {
    const raw = localStorage.getItem('user')
    if (!raw) return 'anonymous'
    const user = JSON.parse(raw)
    const id = user._id || user.id || user.email
    return id ? String(id) : 'anonymous'
  } catch {
    return 'anonymous'
  }
}

export function scopedKey(baseKey: string, userId?: string): string {
  const uid = userId ?? getCurrentUserId()
  return `${baseKey}__${uid}`
}

export function getScopedItem(baseKey: string): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(scopedKey(baseKey))
}

export function setScopedItem(baseKey: string, value: string): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(scopedKey(baseKey), value)
}

export function removeScopedItem(baseKey: string): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(scopedKey(baseKey))
}

/** Remove legacy global keys that are not user-scoped. */
function clearLegacyGlobalKeys(): void {
  LEGACY_KEYS.forEach((key) => localStorage.removeItem(key))
}

/** Clear all scoped data for a specific user id. */
export function clearUserScopedData(userId: string): void {
  if (typeof window === 'undefined') return
  Object.values(STORAGE_KEYS).forEach((key) => {
    if (key === STORAGE_KEYS.activeUserId) return
    localStorage.removeItem(scopedKey(key, userId))
  })
}

/**
 * Call after login/signup. Clears previous user's in-memory globals
 * and migrates any legacy global keys into the new user's scope once.
 */
export function onUserAuthChange(newUserId: string): void {
  if (typeof window === 'undefined') return

  const previousUserId = localStorage.getItem(STORAGE_KEYS.activeUserId)

  // Prevent duplicate storage migrations and event cascades if user is already active
  if (previousUserId === newUserId) {
    return
  }

  if (previousUserId && previousUserId !== newUserId) {
    clearLegacyGlobalKeys()
  }

  // Migrate legacy global data into scoped storage for this user (one-time)
  LEGACY_KEYS.forEach((key) => {
    const legacy = localStorage.getItem(key)
    const scoped = scopedKey(key, newUserId)
    if (legacy && !localStorage.getItem(scoped)) {
      localStorage.setItem(scoped, legacy)
    }
    localStorage.removeItem(key)
  })

  localStorage.setItem(STORAGE_KEYS.activeUserId, newUserId)
  window.dispatchEvent(new Event('profileUpdated'))
  window.dispatchEvent(new Event('bookmarksUpdated'))
  window.dispatchEvent(new Event('pinnedUpdated'))
  window.dispatchEvent(new Event('activityUpdated'))
}

/** Call on logout — clears scoped data for the current user. */
export function onUserLogout(): void {
  if (typeof window === 'undefined') return
  const userId = getCurrentUserId()
  if (userId !== 'anonymous') {
    clearUserScopedData(userId)
  }
  clearLegacyGlobalKeys()
  localStorage.removeItem(STORAGE_KEYS.activeUserId)
  window.dispatchEvent(new Event('profileUpdated'))
  window.dispatchEvent(new Event('bookmarksUpdated'))
  window.dispatchEvent(new Event('pinnedUpdated'))
  window.dispatchEvent(new Event('activityUpdated'))
}
