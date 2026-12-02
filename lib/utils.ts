import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  getScopedItem,
  setScopedItem,
  removeScopedItem,
  STORAGE_KEYS,
} from './userStorage'
import { logActivity, addNotification } from './activity'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getBookmarkedIds(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const saved = getScopedItem(STORAGE_KEYS.savedSchemes)
    return saved ? JSON.parse(saved) : []
  } catch (e) {
    console.error('Error reading bookmarks', e)
    return []
  }
}

export function isBookmarked(schemeId: string): boolean {
  return getBookmarkedIds().includes(schemeId)
}

export function toggleBookmark(schemeId: string): boolean {
  if (typeof window === 'undefined') return false
  try {
    const current = getBookmarkedIds()
    const index = current.indexOf(schemeId)
    let next: string[]
    let result = false

    if (index >= 0) {
      next = current.filter(id => id !== schemeId)
      result = false
    } else {
      next = [...current, schemeId]
      result = true
    }

    setScopedItem(STORAGE_KEYS.savedSchemes, JSON.stringify(next))
    if (result) {
      logActivity('saved', schemeId, schemeId)
      addNotification({
        type: 'new_scheme_match',
        title: 'Scheme Saved',
        description: 'You saved a scheme to your bookmarks.',
      })
    }
    window.dispatchEvent(new Event('bookmarksUpdated'))
    return result
  } catch (e) {
    console.error('Error toggling bookmark', e)
    return false
  }
}

export function getPinnedIds(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const pinned = getScopedItem(STORAGE_KEYS.pinnedSchemes)
    return pinned ? JSON.parse(pinned) : []
  } catch (e) {
    console.error('Error reading pinned schemes', e)
    return []
  }
}

export function isPinnedScheme(schemeId: string): boolean {
  return getPinnedIds().includes(schemeId)
}

export function togglePinScheme(schemeId: string): boolean {
  if (typeof window === 'undefined') return false
  try {
    const current = getPinnedIds()
    const index = current.indexOf(schemeId)
    let next: string[]
    let result = false

    if (index >= 0) {
      next = current.filter(id => id !== schemeId)
      result = false
    } else {
      next = [...current, schemeId]
      result = true
    }

    setScopedItem(STORAGE_KEYS.pinnedSchemes, JSON.stringify(next))
    if (result) {
      logActivity('saved', schemeId, schemeId)
      addNotification({
        type: 'new_scheme_match',
        title: 'Scheme Pinned',
        description: 'You pinned a scheme to your dashboard.',
      })
    }
    window.dispatchEvent(new Event('pinnedUpdated'))
    return result
  } catch (e) {
    console.error('Error toggling pin', e)
    return false
  }
}

export function saveSearchQuery(query: string): void {
  if (typeof window === 'undefined' || !query.trim()) return
  try {
    const trimmed = query.trim()
    const saved = getScopedItem(STORAGE_KEYS.recentSearches)
    const current: string[] = saved ? JSON.parse(saved) : []
    const filtered = current.filter(q => q.toLowerCase() !== trimmed.toLowerCase())
    const next = [trimmed, ...filtered].slice(0, 5)
    setScopedItem(STORAGE_KEYS.recentSearches, JSON.stringify(next))
    window.dispatchEvent(new Event('recentSearchesUpdated'))
  } catch (e) {
    console.error('Error saving search query', e)
  }
}

export function getRecentSearches(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const saved = getScopedItem(STORAGE_KEYS.recentSearches)
    return saved ? JSON.parse(saved) : []
  } catch (e) {
    console.error('Error reading recent searches', e)
    return []
  }
}

export function clearRecentSearches(): void {
  if (typeof window === 'undefined') return
  try {
    removeScopedItem(STORAGE_KEYS.recentSearches)
    window.dispatchEvent(new Event('recentSearchesUpdated'))
  } catch (e) {
    console.error('Error clearing recent searches', e)
  }
}

export function saveUserProfile(profile: Record<string, unknown> | null): void {
  if (typeof window === 'undefined') return
  try {
    setScopedItem(STORAGE_KEYS.profile, JSON.stringify(profile))
    window.dispatchEvent(new Event('profileUpdated'))
  } catch (e) {
    console.error('Error saving user profile', e)
  }
}

export function getUserProfile(): Record<string, unknown> | null {
  if (typeof window === 'undefined') return null
  try {
    const saved = getScopedItem(STORAGE_KEYS.profile)
    return saved ? JSON.parse(saved) : null
  } catch (e) {
    console.error('Error reading user profile', e)
    return null
  }
}

export function clearUserProfile(): void {
  if (typeof window === 'undefined') return
  removeScopedItem(STORAGE_KEYS.profile)
  window.dispatchEvent(new Event('profileUpdated'))
}

/**
 * Get the user-friendly display name for a scheme.
 * Tries multiple properties in order of preference:
 * 1. scheme_name (backend standard field)
 * 2. title (fallback)
 * 3. name (legacy)
 * 4. abbreviation (last resort)
 * 5. "Unknown Scheme" (final fallback)
 */
export function getDisplaySchemeName(scheme: any): string {
  if (!scheme) return 'Unknown Scheme'
  
  if (scheme.scheme_name && String(scheme.scheme_name).trim()) {
    return String(scheme.scheme_name).trim()
  }
  
  if (scheme.title && String(scheme.title).trim()) {
    return String(scheme.title).trim()
  }
  
  if (scheme.name && String(scheme.name).trim()) {
    return String(scheme.name).trim()
  }
  
  if (scheme.abbreviation && String(scheme.abbreviation).trim()) {
    return String(scheme.abbreviation).trim()
  }
  
  return 'Unknown Scheme'
}
