import React from "react"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { AlertCircle, CheckCircle2, HelpCircle } from "lucide-react"

interface ExplainabilitySource {
  title: string;
  section?: string;
  score?: number;
}

interface ExplainabilityDashboardProps {
  confidence?: number;
  semanticMatch?: number;
  matchedFields?: string[];
  missingFields?: string[];
  explainabilitySources?: ExplainabilitySource[];
  reason?: string;
}

export function ExplainabilityDashboard({
  confidence = 94,
  semanticMatch,
  matchedFields = [],
  missingFields = [],
  explainabilitySources = [],
  reason
}: ExplainabilityDashboardProps) {
  // Safe defaults and bounds
  const displayConfidence = Math.min(100, Math.max(0, confidence))
  const displaySemantic = semanticMatch !== undefined && semanticMatch !== null ? Math.min(100, Math.max(0, Math.round(semanticMatch * 100))) : null

  return (
    <div className="space-y-4 rounded-xl border border-border/50 bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between border-b border-border/40 pb-3">
        <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">AI Recommendation</h4>
        
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-medium text-muted-foreground uppercase">Confidence</span>
            <span className="text-sm font-bold text-primary">{displayConfidence}%</span>
          </div>
          {displaySemantic !== null && (
            <div className="flex flex-col items-end border-l pl-4 border-border/40">
              <span className="text-[10px] font-medium text-muted-foreground uppercase">Semantic Match</span>
              <span className="text-sm font-bold text-accent">{displaySemantic}%</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Matched</span>
          {matchedFields.length > 0 ? (
            <ul className="space-y-1">
              {matchedFields.map(field => (
                <li key={field} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="capitalize">{field}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-xs text-muted-foreground italic">No strict matches yet</div>
          )}
        </div>

        <div className="space-y-2">
          <span className="text-xs font-bold text-amber-600 dark:text-amber-400">Missing</span>
          {missingFields.length > 0 ? (
            <ul className="space-y-1">
              {missingFields.map(field => (
                <li key={field} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <HelpCircle className="h-3.5 w-3.5 text-amber-500" />
                  <span className="capitalize">{field}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-xs text-muted-foreground italic flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-emerald-500" /> Complete</div>
          )}
        </div>
      </div>

      {explainabilitySources.length > 0 && (
        <div className="rounded-lg border border-border/40 bg-muted/10 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Based on</span>
          <ul className="space-y-2 text-xs text-muted-foreground">
            {explainabilitySources.map((source) => (
              <li key={`${source.title}-${source.section || 'main'}`} className="flex flex-col gap-1 rounded-md border border-border/30 bg-background/80 p-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Badge variant="secondary" className="rounded-full px-2 py-1 text-[10px] font-semibold">✓</Badge>
                  <span>{source.title}</span>
                </div>
                <div className="flex items-center justify-between gap-4 text-[11px] text-muted-foreground">
                  <span>{source.section}</span>
                  {source.score !== undefined && source.score !== null ? (
                    <span>{source.score}%</span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {reason && (
        <div className="mt-3 rounded-lg bg-muted/40 p-3 border border-border/30">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1 block">Reason</span>
          <p className="text-xs text-foreground/80 leading-relaxed">{reason}</p>
        </div>
      )}
    </div>
  )
}
