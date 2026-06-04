import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// LocalStorage helpers with SSR safety checks
export function getBookmarkedIds(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const saved = localStorage.getItem('saved_schemes')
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

    localStorage.setItem('saved_schemes', JSON.stringify(next))
    
    // Dispatch a custom event to notify other components of bookmark changes
    window.dispatchEvent(new Event('bookmarksUpdated'))
    return result
  } catch (e) {
    console.error('Error toggling bookmark', e)
    return false
  }
}

export function saveSearchQuery(query: string): void {
  if (typeof window === 'undefined' || !query.trim()) return
  try {
    const trimmed = query.trim()
    const saved = localStorage.getItem('recent_searches')
    const current: string[] = saved ? JSON.parse(saved) : []
    
    // Remove if exists to push it to front
    const filtered = current.filter(q => q.toLowerCase() !== trimmed.toLowerCase())
    const next = [trimmed, ...filtered].slice(0, 5) // keep last 5
    
    localStorage.setItem('recent_searches', JSON.stringify(next))
    window.dispatchEvent(new Event('recentSearchesUpdated'))
  } catch (e) {
    console.error('Error saving search query', e)
  }
}

export function getRecentSearches(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const saved = localStorage.getItem('recent_searches')
    return saved ? JSON.parse(saved) : []
  } catch (e) {
    console.error('Error reading recent searches', e)
    return []
  }
}

export function clearRecentSearches(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem('recent_searches')
    window.dispatchEvent(new Event('recentSearchesUpdated'))
  } catch (e) {
    console.error('Error clearing recent searches', e)
  }
}

export function saveUserProfile(profile: any): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem('user_profile', JSON.stringify(profile))
    window.dispatchEvent(new Event('profileUpdated'))
  } catch (e) {
    console.error('Error saving user profile', e)
  }
}

export function getUserProfile(): any {
  if (typeof window === 'undefined') return null
  try {
    const saved = localStorage.getItem('user_profile')
    return saved ? JSON.parse(saved) : null
  } catch (e) {
    console.error('Error reading user profile', e)
    return null
  }
}

