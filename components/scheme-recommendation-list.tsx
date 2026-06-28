"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { SchemeCard } from "@/components/scheme-card"
import { Button } from "@/components/ui/button"

interface SchemeRecommendationListProps {
  schemes: any[]
  totalSchemes?: number
  defaultLimit?: number
  onViewDetails?: (scheme: any) => void
}

export function SchemeRecommendationList({ 
  schemes, 
  totalSchemes,
  defaultLimit = 3,
  onViewDetails
}: SchemeRecommendationListProps) {
  const [showAll, setShowAll] = useState(false)

  const displayedSchemes = showAll ? schemes : schemes.slice(0, defaultLimit)
  const total = totalSchemes || schemes.length

  if (!schemes || schemes.length === 0) return null

  return (
    <div className="space-y-4">
      {/* Scheme Cards Layout with framer-motion animations */}
      <motion.div 
        layout
        className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
      >
        <AnimatePresence mode="popLayout">
          {displayedSchemes.map((scheme, idx) => (
            <motion.div
              layout
              key={scheme.id || idx}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25 }}
            >
              <SchemeCard scheme={scheme} onViewDetails={onViewDetails} />
            </motion.div>
          ))}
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
