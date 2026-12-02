import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

/**
 * Pre-warms auth chunks, destination route, and the backend instance on auth pages,
 * and tracks whether Google Sign-In has been waiting >2.5s (e.g. Render cold start).
 */
export function useAuthPrewarm(isGoogleLoading: boolean) {
  const router = useRouter()
  const [isSlowWakeup, setIsSlowWakeup] = useState(false)

  useEffect(() => {
    router.prefetch("/chat")
    import("@/frontend/firebase").catch(() => {})
    import("firebase/auth").catch(() => {})
    import("@/lib/userStorage").catch(() => {})
    import("@/services/api")
      .then(({ apiService }) => apiService.warmupBackend())
      .catch(() => {})
  }, [router])

  useEffect(() => {
    if (!isGoogleLoading) {
      setIsSlowWakeup(false)
      return
    }
    const timer = setTimeout(() => setIsSlowWakeup(true), 2500)
    return () => clearTimeout(timer)
  }, [isGoogleLoading])

  return isSlowWakeup
}

