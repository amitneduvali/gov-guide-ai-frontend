"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"
import { API_BASE_URL } from "@/services/api"

// 30 minutes in milliseconds
const IDLE_TIMEOUT_MS = 30 * 60 * 1000
// Show warning 1 minute before timeout
const WARNING_BEFORE_MS = 1 * 60 * 1000
const WARNING_TIMEOUT_MS = IDLE_TIMEOUT_MS - WARNING_BEFORE_MS

export function SessionManager() {
  const router = useRouter()
  const [showWarning, setShowWarning] = useState(false)
  const [timeLeft, setTimeLeft] = useState(60) // 60 seconds for the warning

  const performLogout = useCallback(async () => {
    try {
      // Backend logout request for audit logging
      const email = localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")!).email : "unknown"
      fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      }).catch(console.error)
      
      const { onUserLogout } = await import("@/lib/userStorage")
      onUserLogout()
      localStorage.removeItem("token")
      localStorage.removeItem("user")
      window.dispatchEvent(new Event("authUpdated"))
      router.push("/login")
    } catch (err) {
      console.error("Error during auto-logout", err)
    }
  }, [router])

  useEffect(() => {
    // Only run this if user is logged in
    const token = localStorage.getItem("token")
    if (!token) return

    let warningTimer: NodeJS.Timeout
    let logoutTimer: NodeJS.Timeout
    let countdownInterval: NodeJS.Timeout

    const resetTimers = () => {
      clearTimeout(warningTimer)
      clearTimeout(logoutTimer)
      clearInterval(countdownInterval)
      setShowWarning(false)
      setTimeLeft(60)

      warningTimer = setTimeout(() => {
        setShowWarning(true)
        
        countdownInterval = setInterval(() => {
          setTimeLeft((prev) => {
            if (prev <= 1) {
              clearInterval(countdownInterval)
              return 0
            }
            return prev - 1
          })
        }, 1000)

      }, WARNING_TIMEOUT_MS)

      logoutTimer = setTimeout(() => {
        performLogout()
      }, IDLE_TIMEOUT_MS)
    }

    const handleUserActivity = () => {
      if (!showWarning) {
        resetTimers()
      }
    }

    // Initialize timers
    resetTimers()

    // Add event listeners
    const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart"]
    events.forEach(event => {
      window.addEventListener(event, handleUserActivity, { passive: true })
    })

    return () => {
      clearTimeout(warningTimer)
      clearTimeout(logoutTimer)
      clearInterval(countdownInterval)
      events.forEach(event => {
        window.removeEventListener(event, handleUserActivity)
      })
    }
  }, [performLogout, showWarning])

  const handleContinueSession = () => {
    setShowWarning(false)
    setTimeLeft(60)
    // Dispatch a dummy event just to trigger a re-render or reset timers via useEffect
    window.dispatchEvent(new Event("mousemove"))
  }

  return (
    <Dialog open={showWarning} onOpenChange={setShowWarning}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-500" />
            Session Inactive
          </DialogTitle>
          <DialogDescription>
            You have been idle for a while. Your session is about to expire in {timeLeft} seconds to protect your security.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-end gap-2 mt-4">
          <Button type="button" variant="outline" onClick={performLogout}>
            Log out now
          </Button>
          <Button type="button" onClick={handleContinueSession}>
            Continue Session
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
