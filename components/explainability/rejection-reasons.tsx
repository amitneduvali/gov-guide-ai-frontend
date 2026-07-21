import React, { useState } from "react"
import { AlertCircle, ChevronDown, ChevronUp } from "lucide-react"
import { cn } from "@/lib/utils"

interface RejectionReasonsProps {
  reasons: string[];
}

export function RejectionReasons({ reasons }: RejectionReasonsProps) {
  const [expanded, setExpanded] = useState(false)

  if (!reasons || reasons.length === 0) return null;

  return (
    <div className="mt-2 w-full">
      <button 
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1.5 text-[11px] font-bold text-destructive/80 hover:text-destructive transition-colors uppercase tracking-wider"
      >
        <AlertCircle className="h-3.5 w-3.5" />
        Why wasn't I eligible?
        {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>

      <div className={cn(
        "overflow-hidden transition-all duration-300 ease-in-out",
        expanded ? "max-h-[200px] mt-2 opacity-100" : "max-h-0 opacity-0"
      )}>
        <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3">
          <div className="text-xs font-semibold text-destructive mb-1.5">Not eligible because:</div>
          <ul className="space-y-1">
            {reasons.map((reason, index) => (
              <li key={index} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <span className="text-destructive/60 mt-0.5">•</span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
