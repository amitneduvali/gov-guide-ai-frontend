"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Bookmark, CheckCircle2, FileText, Gift, Scale, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import WhatIfModal from "@/components/what-if-modal"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { cn, getUserProfile, isBookmarked, toggleBookmark } from "@/lib/utils"

function formatBenefits(benefits: any): Array<{ title: string; description?: string }> {
  if (!benefits) return []

  if (Array.isArray(benefits)) {
    return benefits.map((item) => {
      if (typeof item === "string") {
        return { title: item }
      }
      if (typeof item === "object" && item.title) {
        return { title: item.title || "", description: item.description || item.desc || "" }
      }
      return { title: String(item) }
    }).filter((b) => b.title)
  }

  if (typeof benefits === "string") {
    return [{ title: benefits }]
  }

  if (typeof benefits === "object" && benefits.title) {
    return [{ title: benefits.title, description: benefits.description }]
  }

  return []
}

interface SchemeCardProps {
  scheme: any
  className?: string
  variant?: "default" | "compact"
  onViewDetails?: (scheme: any) => void
}

export function SchemeCard({ scheme, className, variant = "compact", onViewDetails }: SchemeCardProps) {
  const router = useRouter()
  const [isSaved, setIsSaved] = useState(false)
  const [profile, setProfile] = useState<any>(null)

  const schemeHref = scheme.slug ? `/schemes/${scheme.slug}` : scheme.id ? `/schemes/${scheme.id}` : undefined

  const handleCardClick = () => {
    if (onViewDetails) {
      onViewDetails(scheme)
      return
    }
    if (schemeHref) {
      router.push(schemeHref)
    }
  }

  useEffect(() => {
    setIsSaved(isBookmarked(scheme.id))
    setProfile(getUserProfile())

    const handleBookmarksUpdate = () => {
      setIsSaved(isBookmarked(scheme.id))
    }
    const handleProfileUpdate = () => {
      setProfile(getUserProfile())
    }

    window.addEventListener("bookmarksUpdated", handleBookmarksUpdate)
    window.addEventListener("profileUpdated", handleProfileUpdate)

    return () => {
      window.removeEventListener("bookmarksUpdated", handleBookmarksUpdate)
      window.removeEventListener("profileUpdated", handleProfileUpdate)
    }
  }, [scheme.id])

  const handleBookmarkToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    toggleBookmark(scheme.id)
  }

  const handleCompareClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (scheme.slug) {
      router.push(`/compare?s1=${scheme.slug}`)
    }
  }


  const qualificationReasons = useMemo(() => {
    // Prefer backend-provided reasoning to avoid frontend hallucination.
    const reasons: string[] = []
    const schemeReasoning = scheme?.reasoning || {}
    const matched = Array.isArray(schemeReasoning.matched_on) ? schemeReasoning.matched_on : (schemeReasoning.matched_on ? [schemeReasoning.matched_on] : [])

    if (matched.length > 0) {
      matched.forEach((m: any) => {
        const label = String(m)
        // Normalize common backend keys to user-facing phrases
        const key = label.toLowerCase()
        if (key.includes("income")) reasons.push("Income requirement satisfied")
        else if (key.includes("occupation")) reasons.push("Matches target occupation")
        else if (key.includes("state")) reasons.push("Resident of eligible state")
        else if (key.includes("age")) reasons.push("Age requirement satisfied")
        else if (key.includes("social") || key.includes("category")) reasons.push("Social category requirement satisfied")
        else if (key.includes("gender")) reasons.push("Gender requirement satisfied")
        else reasons.push(label)
      })
      return reasons.slice(0, 3)
    }

    // If backend didn't supply matched reasons, fall back to explainability sources or matchPercent
    const sources = Array.isArray(scheme.explainability_sources) ? scheme.explainability_sources : Array.isArray((scheme as any).explainabilitySources) ? (scheme as any).explainabilitySources : []
    if (sources && sources.length > 0) {
      return [String(sources[0].title || sources[0]).slice(0, 60)]
    }

    if ((scheme.matchPercent || 0) > 0) {
      return [`Profile match ${scheme.matchPercent}%`] 
    }

    return []
  }, [scheme])

  const formattedBenefits = useMemo(() => formatBenefits(scheme.benefits), [scheme.benefits])
  const schemeConfidence = scheme.confidence ?? scheme.matchPercent ?? 0
  const schemeReasoning = scheme.reasoning || {}
  const explainabilitySources = Array.isArray(scheme.explainability_sources) ? scheme.explainability_sources : Array.isArray(scheme.explainabilitySources) ? scheme.explainabilitySources : []

  const explainabilitySourceLabels = explainabilitySources
    .map((source: any) => {
      if (typeof source === "string") return source
      if (typeof source === "object" && source !== null) {
        return source.label || source.name || source.source || JSON.stringify(source)
      }
      return String(source)
    })
    .filter(Boolean)

  const rawCategories = Array.isArray(scheme.category) ? scheme.category : (scheme.category ? [scheme.category] : [])
  const rawSchemeTypes = Array.isArray(scheme.schemeType) ? scheme.schemeType : (scheme.schemeType ? [scheme.schemeType] : [])
  const targetGroups = Array.isArray(scheme.targetGroup) ? scheme.targetGroup : typeof scheme.targetGroup === "string" ? [scheme.targetGroup] : []
  
  const allBadgeCandidates = [...rawSchemeTypes, ...rawCategories, ...targetGroups]
    .filter((v) => Boolean(v) && String(v).toLowerCase() !== "all citizens")
    .map((v) => String(v).trim())

  const topBadges = Array.from(new Set(allBadgeCandidates)).slice(0, 3)

  return (
    <Card
      onClick={handleCardClick}
      onKeyDown={(event) => {
        if ((event.key === "Enter" || event.key === " ") && (schemeHref || onViewDetails)) {
          event.preventDefault()
          handleCardClick()
        }
      }}
      role={schemeHref || onViewDetails ? "button" : undefined}
      tabIndex={schemeHref || onViewDetails ? 0 : undefined}
      className={cn(
        "group relative flex h-full w-full min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-border/50 bg-card text-card-foreground shadow-sm transition-all duration-200 hover:border-primary/30 hover:shadow-md",
        schemeHref || onViewDetails ? "cursor-pointer" : "",
        className
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none" />
      
      <CardHeader className="relative p-4 sm:p-5 pb-2 sm:pb-3">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="flex flex-1 flex-wrap items-center gap-1.5 min-w-0">
            {topBadges.map((badge) => (
              <Badge 
                key={badge} 
                variant="secondary" 
                className="rounded-md border border-border/40 bg-muted/50 dark:bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-foreground/90 dark:text-slate-200 break-words max-w-full"
              >
                {badge}
              </Badge>
            ))}
            {scheme.matchPercent !== undefined && scheme.matchPercent > 0 && (
              <Badge 
                variant="outline" 
                className={cn(
                  "px-2 py-0.5 text-[11px] font-bold rounded-md shrink-0", 
                  scheme.matchPercent >= 75 ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                )}
              > 
                {scheme.matchPercent}% Match
              </Badge>
            )}
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50" 
            onClick={handleBookmarkToggle}
            aria-label="Bookmark scheme"
          >
            <Bookmark className={cn("h-4 w-4 transition-colors", isSaved ? "fill-primary text-primary" : "text-muted-foreground")} />
          </Button>
        </div>

        <CardTitle className="text-base sm:text-lg font-bold leading-snug tracking-tight text-foreground break-words line-clamp-2">
          {scheme.name || scheme.scheme_name || scheme.title || "Government Scheme"}
        </CardTitle>
        <div className="mt-1.5">
          <CardDescription className="line-clamp-2 sm:line-clamp-3 text-xs sm:text-sm leading-relaxed text-foreground/80 dark:text-slate-300">
            {scheme.shortDescription || scheme.description || scheme.overview || "Government welfare and assistance initiative."}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="relative flex-1 space-y-3 p-4 sm:p-5 pt-1 sm:pt-2">
        {qualificationReasons.length > 0 && (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 dark:bg-emerald-500/15 p-2.5 sm:p-3">
            <div className="mb-1 flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h4 className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Why you qualify</h4>
            </div>
            <ul className="space-y-1 text-xs text-foreground/80 dark:text-slate-200">
              {qualificationReasons.slice(0, 2).map((reason, index) => (
                <li key={index} className="flex items-start gap-1.5">
                  <span className="flex-shrink-0 font-bold text-emerald-600 dark:text-emerald-400">✓</span>
                  <span className="line-clamp-1">{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/40 bg-muted/20 dark:bg-muted/10 p-2.5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Type</p>
            <p className="mt-0.5 text-xs font-semibold text-foreground truncate">{Array.isArray(scheme.schemeType) ? scheme.schemeType[0] : (scheme.schemeType || "Central Government")}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">State</p>
            <p className="mt-0.5 text-xs font-semibold text-foreground truncate">{Array.isArray(scheme.state) ? scheme.state.join(", ") : (scheme.state || "All India")}</p>
          </div>
        </div>

        {variant === "default" && formattedBenefits.length > 0 && (
          <div>
            <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Gift className="h-3.5 w-3.5 text-accent" />
              Benefits
            </h4>
            <ul className="space-y-1 text-xs text-foreground/80 dark:text-slate-300">
              {formattedBenefits.slice(0, 2).map((benefit, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="flex-shrink-0 text-accent font-bold">◆</span>
                  <span className="line-clamp-1">{benefit.title}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>

      <CardFooter className="mt-auto border-t border-border/40 bg-muted/10 dark:bg-muted/5 p-3 sm:px-4 sm:py-3">
        <div className="flex w-full flex-wrap items-center gap-2">
          {onViewDetails ? (
            <Button 
              size="sm"
              onClick={(e) => { e.stopPropagation(); onViewDetails(scheme) }} 
              className="flex-1 min-w-[110px] h-8 text-xs font-semibold gap-1.5 rounded-lg"
            >
              View Details <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : schemeHref ? (
            <Button 
              size="sm"
              onClick={(e) => { e.stopPropagation(); router.push(schemeHref) }} 
              className="flex-1 min-w-[110px] h-8 text-xs font-semibold gap-1.5 rounded-lg"
            >
              View Details <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button 
              size="sm"
              disabled 
              className="flex-1 min-w-[110px] h-8 text-xs font-semibold gap-1.5 rounded-lg"
            >
              View Details <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
          <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            <Button 
              size="sm"
              variant="outline" 
              onClick={handleCompareClick} 
              className="h-8 px-2.5 text-xs font-semibold rounded-lg"
            >
              Compare
            </Button>
            <WhatIfModal profile={profile} />
          </div>
        </div>
      </CardFooter>
    </Card>
  )
}
