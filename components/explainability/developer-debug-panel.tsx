import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Terminal, ChevronDown, ChevronUp, Zap } from "lucide-react"

interface DebugInfo {
  nlu_payload?: any;
  vector_search_executed?: boolean;
  vector_schemes_count?: number;
  eligible_schemes_count?: number;
  rule_engine_skipped?: boolean;
  ranking_skipped?: boolean;
  latency_ms?: number;
  processing_time_ms?: number;
}

interface DeveloperDebugPanelProps {
  debugInfo?: DebugInfo;
}

export function DeveloperDebugPanel({ debugInfo }: DeveloperDebugPanelProps) {
  const [expanded, setExpanded] = useState(false)
  const isDevPanelEnabled = process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_SHOW_DEV_PANEL === 'true'

  if (!debugInfo || !isDevPanelEnabled) return null;

  const {
    nlu_payload,
    vector_search_executed,
    vector_schemes_count,
    eligible_schemes_count,
    rule_engine_skipped,
    ranking_skipped,
    latency_ms,
    processing_time_ms
  } = debugInfo;

  const displayedLatency = latency_ms || processing_time_ms;

  return (
    <div className="my-4 rounded-xl border border-primary/20 bg-muted/30 overflow-hidden font-mono text-xs">
      <button 
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-3 bg-primary/5 hover:bg-primary/10 transition-colors"
      >
        <div className="flex items-center gap-2 text-primary font-bold">
          <Terminal className="h-4 w-4" />
          <span>Developer Mode</span>
        </div>
        {expanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>

      {expanded && (
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 bg-black/5 dark:bg-black/20">
          
          <div className="space-y-1">
            <span className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Intent</span>
            <div className="text-foreground font-semibold">{nlu_payload?.intent || "N/A"}</div>
          </div>

          <div className="space-y-1">
            <span className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Confidence</span>
            <div className="text-foreground font-semibold text-emerald-500">{(nlu_payload?.confidence || 0).toFixed(2)}</div>
          </div>

          <div className="space-y-1">
            <span className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">AI Goal</span>
            <div className="text-foreground font-semibold">{nlu_payload?.entities?.goal || "None"}</div>
          </div>

          <div className="space-y-1">
            <span className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Field</span>
            <div className="text-foreground font-semibold">{nlu_payload?.entities?.field_of_interest || "None"}</div>
          </div>

          <div className="space-y-1">
            <span className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Vector Search</span>
            <div className="text-foreground font-semibold text-blue-500">
              {vector_search_executed ? `${vector_schemes_count} schemes retrieved` : "Skipped"}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Eligibility Filter</span>
            <div className="text-foreground font-semibold text-blue-500">
              {vector_search_executed ? `${eligible_schemes_count} eligible schemes` : "Skipped"}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Rule Engine</span>
            <div className="text-foreground font-semibold text-amber-500">
              {rule_engine_skipped ? "Skipped" : "Executed"}
            </div>
            {rule_engine_skipped && <div className="text-muted-foreground text-[10px]">Reason: Missing profile</div>}
          </div>

          <div className="space-y-1">
            <span className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Ranking</span>
            <div className="text-foreground font-semibold text-amber-500">
              {ranking_skipped ? "Skipped" : "Executed"}
            </div>
            {ranking_skipped && <div className="text-muted-foreground text-[10px]">Reason: Waiting for eligibility / \u2264 1 scheme</div>}
          </div>

          <div className="space-y-1">
            <span className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider flex items-center gap-1">
              <Zap className="h-3 w-3" /> Latency
            </span>
            <div className="text-foreground font-semibold">
              {displayedLatency ? `${(displayedLatency / 1000).toFixed(2)} s` : "N/A"}
            </div>
          </div>

        </div>
      )}
    </div>
  )
}
