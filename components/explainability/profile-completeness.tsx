import React from "react"
import { Progress } from "@/components/ui/progress"
import { CheckCircle2, CircleDashed } from "lucide-react"

interface ProfileCompletenessProps {
  presentFields?: string[];
  missingFields?: string[];
}

export function ProfileCompleteness({
  presentFields = [],
  missingFields = []
}: ProfileCompletenessProps) {
  const total = presentFields.length + missingFields.length
  const percentComplete = total > 0 ? Math.round((presentFields.length / total) * 100) : 0

  return (
    <div className="space-y-4 rounded-xl border border-border/50 bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Profile</h4>
        <span className="text-sm font-bold text-primary">{percentComplete}% Complete</span>
      </div>
      
      <Progress value={percentComplete} className="h-2" />
      
      <div className="grid grid-cols-2 gap-4 mt-2">
        <div className="space-y-2">
          {presentFields.map(field => (
            <div key={field} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span className="capitalize">{field}</span>
            </div>
          ))}
        </div>
        
        <div className="space-y-2">
          <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider block mb-1">Missing</span>
          {missingFields.map(field => (
            <div key={field} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CircleDashed className="h-3.5 w-3.5 text-amber-500" />
              <span className="capitalize">{field}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
