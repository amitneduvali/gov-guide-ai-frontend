"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Scheme } from "@/types/scheme"
import Link from "next/link"
import { ArrowRight, Bookmark, CheckCircle2, Gift } from "lucide-react"
import { cn, isBookmarked, toggleBookmark, getUserProfile } from "@/lib/utils"
import { ExplainabilityDashboard } from "./explainability/explainability-dashboard"
import { RejectionReasons } from "./explainability/rejection-reasons"
import { RecommendationFeedback } from "./explainability/recommendation-feedback"

interface SchemeCardProps {
  scheme: any
  className?: string
  variant?: "default" | "compact"
  onViewDetails?: (scheme: any) => void
}

export function SchemeCard({ scheme, className, variant = "default", onViewDetails }: SchemeCardProps) {
  const [isSaved, setIsSaved] = useState(false)
  const [profile, setProfile] = useState<any>(null)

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

  const qualificationReasons = useMemo(() => {
    if (!profile) return []
    const reasons: string[] = []

    // 1. Income Check
    if (profile.income && scheme.maxIncome) {
      const pIncome = parseInt(profile.income)
      if (pIncome <= scheme.maxIncome) {
        const readableLimit = scheme.maxIncome >= 100000
          ? `${scheme.maxIncome / 100000} Lakh`
          : scheme.maxIncome.toLocaleString('en-IN')
        reasons.push(`Income is below ₹${readableLimit}`)
      }
    }

    // 2. Gender Check
    if (profile.gender && scheme.targetGroup) {
      const pGen = profile.gender.toLowerCase()
      const isFemaleScheme = (scheme.targetGroup || []).some((g: string) => g.toLowerCase().includes('women') || g.toLowerCase().includes('girl') || g.toLowerCase().includes('female'))
      if (pGen === 'female' && isFemaleScheme) {
        reasons.push("Female applicant priority")
      } else if (pGen === 'male' && !isFemaleScheme) {
        reasons.push("Gender eligibility matches")
      }
    }

    // 3. Occupation Check
    if (profile.occupation) {
      const pOcc = profile.occupation.toLowerCase()
      const targets = (scheme.targetGroup || []).map((t: string) => t.toLowerCase())
      const isFarmerScheme = targets.some((t: string) => t.includes('farmer') || t.includes('agriculture') || t.includes('rural') || t.includes('kisan'))
      const isStudentScheme = targets.some((t: string) => t.includes('student') || t.includes('youth') || t.includes('child') || t.includes('sc/st/obc') || t.includes('scholarship'))

      if (pOcc === 'farmer' && isFarmerScheme) {
        reasons.push("Farmer target group benefits")
      } else if (pOcc === 'student' && isStudentScheme) {
        reasons.push("Student category criteria")
      } else if (targets.some((t: string) => t.includes(pOcc))) {
        reasons.push(`${profile.occupation} target group matches`)
      }
    }

    // 4. Category Check
    if (profile.category) {
      const pCat = profile.category.toLowerCase()
      const categoryMatches = scheme.category?.toLowerCase() === pCat ||
        (scheme.targetGroup || []).some((t: string) => t.toLowerCase().includes(pCat))
      if (categoryMatches) {
        reasons.push(`${profile.category} social category`)
      }
    }

    // 5. State Check
    const states = Array.isArray(scheme.states)
      ? scheme.states
      : ["All India"];

    if (profile.state) {
      const pState = profile.state.toLowerCase();

      const stateMatches = states.some(
        (s: string) =>
          s.toLowerCase() === pState ||
          s.toLowerCase() === "all india"
      );

      if (stateMatches) {
        reasons.push(`Resident of eligible state (${profile.state})`);
      }
    }

    // Fallback using matchPercent or reasoning if reasons are empty but matchPercent is high
    if (reasons.length === 0 && scheme.matchPercent && scheme.matchPercent >= 50) {
      if (scheme.reasoning && scheme.reasoning.matched_on.length > 0) {
        scheme.reasoning.matched_on.slice(0, 3).forEach((field: string) => {
          reasons.push(`${field} criteria satisfied`);
        });
      } else {
        reasons.push("Satisfies demographic rules");
      }
    }

    return reasons;
  }, [profile, scheme])

  return (
    <Card className={cn(
      "group relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-primary/5",
      "border-border/50 bg-card",
      className
    )}>
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      <CardHeader className="relative pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 items-center">
            {(scheme.category || scheme.match_label) && (
              <Badge variant="secondary" className="text-xs">
                {scheme.match_label || scheme.category}
              </Badge>
            )}
            {scheme.matchPercent !== undefined && (
              <Badge
                variant="outline"
                className={cn(
                  "text-xs font-bold border rounded-full px-2.5 py-0.5",
                  scheme.matchPercent >= 75
                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                    : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                )}
              >
                {scheme.matchPercent >= 75 ? "High Compatibility" : "Moderate Compatibility"} ({scheme.matchPercent}%)
              </Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 rounded-full hover:bg-muted"
            onClick={handleBookmarkToggle}
          >
            <Bookmark className={cn("h-4 w-4 transition-colors", isSaved ? "fill-primary text-primary" : "text-muted-foreground")} />
            <span className="sr-only">Save scheme</span>
          </Button>
        </div>
        <CardTitle className="line-clamp-2 text-lg leading-tight">
          {scheme.name}
        </CardTitle>
        <CardDescription className="line-clamp-2">
          {scheme.shortDescription || (typeof scheme.benefits === 'string' ? scheme.benefits : "Scheme benefits and details available.")}
        </CardDescription>
      </CardHeader>

      <CardContent className="relative space-y-4">
        {qualificationReasons.length > 0 && (
          <div className="space-y-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 p-3.5 shadow-sm transition-all duration-300">
            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              Why you qualify:
            </div>
            <ul className="space-y-1 text-xs text-muted-foreground font-semibold">
              {qualificationReasons.slice(0, 3).map((reason, index) => (
                <li key={index} className="flex items-center gap-1.5">
                  <span className="text-emerald-500 font-bold">✓</span>
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        {variant === "default" && (
          <>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Eligibility
              </div>
              <ul className="space-y-1 pl-6 text-sm text-muted-foreground">
                {scheme.eligibility ? scheme.eligibility.slice(0, 2).map((item: string, index: number) => (
                  <li key={index} className="list-disc">
                    {item}
                  </li>
                )) : (
                  <li className="list-disc">Check detailed eligibility criteria</li>
                )}
              </ul>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Gift className="h-4 w-4 text-accent" />
                Benefits
              </div>
              <ul className="space-y-1 pl-6 text-sm text-muted-foreground">
                {Array.isArray(scheme.benefits) ? scheme.benefits.slice(0, 2).map((item: any, index: number) => (
                  <li key={index} className="list-disc line-clamp-1">
                    {typeof item === 'string' ? item : JSON.stringify(item)}
                  </li>
                )) : (
                  <li className="list-disc line-clamp-2">{typeof scheme.benefits === 'string' ? scheme.benefits : "Financial and social benefits included."}</li>
                )}
              </ul>
            </div>
          </>
        )}

        {((scheme.reasoning && Object.keys(scheme.reasoning).length > 0) || scheme.confidence != null || scheme.semantic_similarity != null) && (
          <ExplainabilityDashboard
            confidence={scheme.confidence ?? scheme.compatibility_score ?? scheme.match_percent ?? scheme.matchPercent}
            semanticMatch={scheme.semantic_similarity != null ? scheme.semantic_similarity : undefined}
            matchedFields={scheme.reasoning?.matched_on ?? []}
            missingFields={scheme.reasoning?.missing_fields ?? []}
            explainabilitySources={scheme.explainability_sources ?? scheme.explainabilitySources ?? []}
            reason={
              scheme.reasoning?.matched_on?.length
                ? `Matched on ${scheme.reasoning.matched_on.join(", ")}.`
                : scheme.reasoning?.missing_fields?.length
                ? `Missing profile fields: ${scheme.reasoning.missing_fields.join(", ")}.`
                : scheme.reasoning?.rejection_reasons?.length
                ? `Not eligible because ${scheme.reasoning.rejection_reasons.join("; ")}.`
                : `Eligibility inference based on available profile criteria.`
            }
          />
        )}

        {scheme.is_eligible === false && scheme.reasoning?.rejection_reasons && (
          <RejectionReasons reasons={scheme.reasoning.rejection_reasons} />
        )}
        
        {scheme.id && <RecommendationFeedback schemeId={scheme.id} />}

        <div className="flex flex-wrap gap-1.5">
          {scheme.targetGroup && scheme.targetGroup.slice(0, 3).map((group: string) => (
            <Badge key={group} variant="outline" className="text-xs">
              {group}
            </Badge>
          ))}
        </div>
      </CardContent>

      <CardFooter className="relative pt-0 pb-4 flex gap-2">
        {onViewDetails ? (
          <Button onClick={() => onViewDetails(scheme)} className="w-full gap-2 transition-all hover:gap-3 rounded-xl">
            View Details <ArrowRight className="h-4 w-4" />
          </Button>
        ) : scheme.id ? (
          <Link href={`/schemes/${scheme.id}`} className="w-full">
            <Button className="w-full gap-2 transition-all hover:gap-3 rounded-xl">
              View Details <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        ) : (
          <Button disabled className="w-full gap-2 rounded-xl">
            View Details <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
