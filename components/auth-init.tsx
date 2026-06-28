"use client"

import { useEffect } from "react"
import { getCurrentUserId, onUserAuthChange } from "@/lib/userStorage"

/** Ensures localStorage is scoped to the logged-in user on every page load. */
export function AuthInit() {
  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) return
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}")
      const userId = user._id || user.id || user.email
      if (userId) {
        onUserAuthChange(String(userId))
      }
    } catch {
      // ignore malformed user payload
    }
  }, [])

  return null
}
