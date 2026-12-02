"use client"

import { useState, useEffect, useMemo } from "react"
import { Badge } from "@/components/ui/badge"
import { Building2, CalendarCheck, ShieldCheck, Sparkles } from "lucide-react"
import { Scheme } from "@/types/scheme"
import { getUserProfile } from "@/lib/utils"

interface SchemeHeaderProps {
  scheme: Scheme
}

const toSafeArray = (val: any): string[] => {
  if (!val) return []
  if (Array.isArray(val)) return val.map((x) => (typeof x === "string" ? x.trim() : String(x).trim())).filter(Boolean)
  if (typeof val === "string") {
    const trimmed = val.trim()
    if (!trimmed) return []
    if (trimmed.includes(",")) {
      return trimmed.split(",").map((s) => s.trim()).filter(Boolean)
    }
    return [trimmed]
  }
  return []
}

export function SchemeHeader({ scheme }: SchemeHeaderProps) {
  const [profile, setProfile] = useState<any>(null)

  useEffect(() => {
    setProfile(getUserProfile())
  }, [])

  const qualificationReasons = useMemo(() => {
    if (!profile || !scheme) return []
    const reasons: string[] = []
    const targetGroups = toSafeArray(scheme.targetGroup)
    const statesList = toSafeArray(scheme.states)

    // 1. Income Check
    if (profile.income && scheme.maxIncome) {
      const pIncome = parseInt(profile.income)
      if (pIncome <= scheme.maxIncome) {
        const readableLimit = scheme.maxIncome >= 100000 
          ? `${scheme.maxIncome / 100000} Lakh` 
          : scheme.maxIncome.toLocaleString('en-IN')
        reasons.push(`Income below ₹${readableLimit}`)
      }
    }

    // 2. Gender Check
    if (profile.gender && targetGroups.length > 0) {
      const pGen = profile.gender.toLowerCase()
      const isFemaleScheme = targetGroups.some(g => g.toLowerCase().includes('women') || g.toLowerCase().includes('girl') || g.toLowerCase().includes('female'))
      if (pGen === 'female' && isFemaleScheme) {
        reasons.push("Female applicant priority")
      } else if (pGen === 'male' && !isFemaleScheme) {
        reasons.push("Gender eligibility satisfied")
      }
    }

    // 3. Occupation Check
    if (profile.occupation && targetGroups.length > 0) {
      const pOcc = profile.occupation.toLowerCase()
      const targets = targetGroups.map(t => t.toLowerCase())
      const isFarmerScheme = targets.some(t => t.includes('farmer') || t.includes('agriculture') || t.includes('rural') || t.includes('kisan'))
      const isStudentScheme = targets.some(t => t.includes('student') || t.includes('youth') || t.includes('child') || t.includes('sc/st/obc') || t.includes('scholarship'))
      
      if (pOcc === 'farmer' && isFarmerScheme) {
        reasons.push("Farmer target group benefits")
      } else if (pOcc === 'student' && isStudentScheme) {
        reasons.push("Student category criteria")
      } else if (targets.some(t => t.includes(pOcc))) {
        reasons.push(`${profile.occupation} target group matches`)
      }
    }

    // 4. Category Check
    if (profile.category) {
      const pCat = profile.category.toLowerCase()
      const categoryMatches = (scheme.category && scheme.category.toLowerCase() === pCat) || 
                               targetGroups.some(t => t.toLowerCase().includes(pCat))
      if (categoryMatches) {
        reasons.push(`${profile.category} social category`)
      }
    }

    // 5. State Check
    if (profile.state && statesList.length > 0) {
      const pState = profile.state.toLowerCase()
      const stateMatches = statesList.some(s => {
        const sLow = s.toLowerCase()
        return sLow === pState || sLow === 'all' || sLow === 'all india'
      })
      if (stateMatches) {
        reasons.push(`Resident of ${profile.state}`)
      }
    }

    return reasons
  }, [profile, scheme])

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="secondary" className="mb-4 bg-primary/10 text-primary hover:bg-primary/20">
          {scheme.category}
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl lg:text-5xl">
          {scheme.scheme_name || scheme.title || scheme.name || 'Unknown Scheme'}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground leading-relaxed">
          {scheme.shortDescription}
        </p>
      </div>

      <div className="flex flex-wrap gap-4 border-y border-border py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Building2 className="h-4 w-4" />
          </div>
          <div className="text-sm">
            <p className="text-muted-foreground text-xs">Ministry/Department</p>
            <p className="font-medium">{scheme.ministry}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 border-l border-border pl-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="text-sm">
            <p className="text-muted-foreground text-xs">Scheme Type</p>
            <p className="font-medium">{scheme.schemeType}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 border-l border-border pl-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <CalendarCheck className="h-4 w-4" />
          </div>
          <div className="text-sm">
            <p className="text-muted-foreground text-xs">Last Verified</p>
            <p className="font-medium">{scheme.lastVerified}</p>
          </div>
        </div>
      </div>

      {qualificationReasons.length > 0 && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-500">
              <Sparkles className="h-4 w-4" />
            </div>
            <h4 className="font-bold text-sm text-emerald-700 dark:text-emerald-400">
              Why you qualify for this scheme:
            </h4>
          </div>
          <ul className="grid sm:grid-cols-2 md:grid-cols-3 gap-2 pl-2">
            {qualificationReasons.map((reason, index) => (
              <li key={index} className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <span className="text-emerald-500 font-bold text-sm">✓</span>
                {reason}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
