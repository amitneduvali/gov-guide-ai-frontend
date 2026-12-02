"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { SchemeCard } from "@/components/scheme-card"
import { Button } from "@/components/ui/button"
import BestMatch from "./best-match"

interface SchemeRecommendationListProps {
  schemes: any[]
  totalSchemes?: number
  defaultLimit?: number
  onViewDetails?: (scheme: any) => void
  bestMatch?: any
  alternatives?: any[]
  profileGaps?: any
}

export function SchemeRecommendationList({ 
  schemes, 
  totalSchemes,
  defaultLimit = 3,
  onViewDetails
  , bestMatch, alternatives, profileGaps
}: SchemeRecommendationListProps) {
  const [showAll, setShowAll] = useState(false)

  const displayedSchemes = showAll ? schemes : schemes.slice(0, defaultLimit)
  const total = totalSchemes || schemes.length

  if (!schemes || schemes.length === 0) return null

  return (
    <div className="space-y-6">
      {bestMatch && (
        <div>
          <BestMatch best_match={bestMatch} alternatives={alternatives} profile_gaps={profileGaps} onViewDetails={onViewDetails} />
        </div>
      )}
      {/* Scheme Cards Layout with framer-motion animations */}
      <motion.div 
        layout
        className={bestMatch ? "space-y-3" : "grid gap-4 sm:gap-5 grid-cols-1 md:grid-cols-2"}
      >
        <AnimatePresence mode="popLayout">
          {bestMatch && Array.isArray(alternatives) && alternatives.length > 0 ? (
            alternatives.map((a, idx) => (
              <motion.div
                layout
                key={a.scheme?.id || a.id || idx}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.18, delay: idx * 0.03 }}
                className="flex items-center justify-between rounded-lg border border-border/40 bg-card p-3 shadow-xs"
              >
                <div className="min-w-0 flex-1 mr-2">
                  <div className="text-sm font-semibold truncate text-foreground">{(a.scheme && (a.scheme.name || a.scheme.scheme_name)) || a.name || a.scheme_name}</div>
                  {a.why_match && a.why_match.length > 0 && <div className="text-xs text-muted-foreground truncate">{String(a.why_match[0]).slice(0, 80)}</div>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{a.match_percent ? `${a.match_percent}%` : (a.matchPercent ? `${a.matchPercent}%` : '')}</div>
                  <Button size="sm" variant="outline" onClick={() => onViewDetails && onViewDetails(a.scheme || a)} className="h-7 text-xs whitespace-nowrap">View</Button>
                </div>
              </motion.div>
            ))
          ) : (
            displayedSchemes.map((scheme, idx) => (
              <motion.div
                layout
                key={scheme.id || idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                className="h-full flex flex-col"
              >
                <SchemeCard scheme={scheme} onViewDetails={onViewDetails} />
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </motion.div>

      {/* Show More / Collapse Button */}
      {schemes.length > defaultLimit && (
        <div className="flex justify-center mt-6">
          <Button
            variant="outline"
            onClick={() => setShowAll(!showAll)}
            className="rounded-full px-6 transition-all duration-300 hover:shadow-md"
          >
            {showAll ? "Collapse" : `View all (${total} Schemes) →`}
          </Button>
        </div>
      )}
    </div>
  )
}
