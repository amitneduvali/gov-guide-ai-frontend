"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function SavedSchemesPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace("/dashboard#saved")
  }, [router])

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
        <p className="text-muted-foreground">Redirecting to Dashboard...</p>
      </div>
    </div>
  )
}

