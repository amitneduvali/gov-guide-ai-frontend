"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowRight, FileText } from "lucide-react"

interface BestMatchProps {
  best_match: any | null
  alternatives?: any[]
  profile_gaps?: any
  onViewDetails?: (scheme: any) => void
}

export default function BestMatch({ best_match, alternatives = [], profile_gaps, onViewDetails }: BestMatchProps) {
  if (!best_match) {
    return (
      <div className="rounded-2xl border border-border/30 bg-card/40 p-4">
        <h3 className="text-sm font-semibold">🏆 Best Match for you</h3>
        <p className="mt-2 text-sm text-muted-foreground">No confirmed matches yet. Try completing your profile or use Explore to simulate changes.</p>
      </div>
    )
  }

  const scheme = best_match.scheme || best_match
  const matchPercent = best_match.match_percent
  const label = best_match.compatibility_label
  const why = best_match.why_best || (best_match.matched_conditions || [])
  const benefits = best_match.benefits || []

  return (
    <div className="rounded-2xl border border-border/30 bg-gradient-to-br from-card to-card/50 p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 md:flex-1">
          <h3 className="text-sm font-semibold">🏆 Best Match for you</h3>
          <h4 className="mt-2 text-lg font-bold leading-tight truncate">{scheme.name || scheme.scheme_name || scheme.title}</h4>
          <div className="mt-2 flex items-center gap-3">
            {label && <Badge variant="secondary" className="uppercase text-xs">{label}</Badge>}
            {typeof matchPercent !== 'undefined' && matchPercent !== null && (
              <div className="rounded-md bg-emerald-50 px-2 py-1 text-sm font-semibold text-emerald-700">{matchPercent}% Match</div>
            )}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <h5 className="text-sm font-semibold">Why this matches you</h5>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {Array.isArray(why) && why.slice(0,3).map((w: any, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 font-bold text-emerald-600">✓</span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h5 className="text-sm font-semibold">Main benefit</h5>
              <p className="mt-2 text-sm text-muted-foreground">{benefits && benefits.length > 0 ? (typeof benefits[0] === 'string' ? benefits[0] : (benefits[0].title || '—')) : '—'}</p>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-start gap-2">
          <Button onClick={() => onViewDetails && onViewDetails(scheme)} className="rounded-lg font-semibold">View Details <ArrowRight className="ml-2 h-4 w-4" /></Button>
        </div>
      </div>

      {Array.isArray(alternatives) && alternatives.length > 0 && (
        <div className="mt-5">
          <h5 className="text-sm font-semibold">Other good matches</h5>
          <div className="mt-3 space-y-2">
            {alternatives.slice(0,4).map((a: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between rounded-md border border-border/20 bg-background/50 p-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{(a.scheme && (a.scheme.name || a.scheme.scheme_name)) || (a.name || a.scheme_name)}</div>
                  {a.why_match && a.why_match.length > 0 && <div className="text-xs text-muted-foreground truncate">{String(a.why_match[0]).slice(0,80)}</div>}
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-sm font-semibold">{a.match_percent ? `${a.match_percent}%` : (a.matchPercent ? `${a.matchPercent}%` : '')}</div>
                  <Button size="sm" variant="outline" onClick={() => onViewDetails && onViewDetails(a.scheme || a)}>View</Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {profile_gaps && Array.isArray(profile_gaps.missing_fields) && profile_gaps.missing_fields.length > 0 && (
        <div className="mt-4 rounded-md border border-border/20 bg-background/60 p-3">
          <h5 className="text-sm font-semibold">Improve your match</h5>
          <p className="mt-1 text-sm text-muted-foreground">Your result could become more accurate if you provide:</p>
          <ul className="mt-2 list-disc pl-5 text-sm text-muted-foreground">
            {profile_gaps.missing_fields.map((f: string, i: number) => <li key={i}>{f}</li>)}
          </ul>
          <div className="mt-3">
            <Button onClick={() => window.location.href = '/settings/profile'} variant="outline">Complete Profile</Button>
          </div>
        </div>
      )}
    </div>
  )
}
