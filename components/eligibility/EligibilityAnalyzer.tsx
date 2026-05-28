import { CheckCircle2, XCircle, AlertTriangle, ShieldCheck, Sparkles, TrendingUp } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export interface FormData {
  age: string
  gender: string
  state: string
  occupation: string
  income: string
  category: string
  education: string
}

interface EligibilityAnalyzerProps {
  formData: FormData
  totalSchemesFound: number
}

const FIELD_LABELS: Record<keyof FormData, string> = {
  age: "Age",
  gender: "Gender",
  state: "State",
  occupation: "Occupation",
  income: "Annual Income",
  category: "Social Category",
  education: "Education Level"
}

export function EligibilityAnalyzer({ formData, totalSchemesFound }: EligibilityAnalyzerProps) {
  const fields = Object.entries(formData) as [keyof FormData, string][]
  const filledFields = fields.filter(([_, value]) => value && value.trim() !== "")
  const missingFields = fields.filter(([_, value]) => !value || value.trim() === "")
  
  const completionPercentage = Math.round((filledFields.length / fields.length) * 100)

  // Qualitative confidence score logic
  let confidenceText = "Requires Verification"
  let confidenceColor = "bg-amber-500/10 text-amber-500 border-amber-500/20"
  
  if (filledFields.length === fields.length && totalSchemesFound > 0) {
    confidenceText = "Strong Match"
    confidenceColor = "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
  } else if (filledFields.length >= 4 && totalSchemesFound > 0) {
    confidenceText = "Likely Eligible"
    confidenceColor = "bg-blue-500/10 text-blue-500 border-blue-500/20"
  }

  // Circular progress math
  const radius = 36
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (completionPercentage / 100) * circumference

  return (
    <div className="space-y-6">
      <Card className="border-border/60 bg-card/60 backdrop-blur-md overflow-hidden shadow-md">
        {/* Banner with subtle premium gradient background */}
        <div className="bg-gradient-to-r from-primary/5 via-primary/[0.02] to-transparent px-6 py-4 border-b border-border/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-base tracking-tight">Eligibility Analyzer</h3>
                <p className="text-xs text-muted-foreground">Verification status and eligibility metrics</p>
              </div>
            </div>
            {totalSchemesFound > 0 && (
              <Badge variant="outline" className={`w-fit py-1 px-2.5 font-medium text-xs rounded-full border ${confidenceColor} flex items-center gap-1.5`}>
                <Sparkles className="h-3 w-3" />
                {confidenceText}
              </Badge>
            )}
          </div>
        </div>

        <CardContent className="p-6">
          <div className="grid gap-6 md:grid-cols-12">
            
            {/* Left Column: Field Status Table (7 cols on desktop) */}
            <div className="md:col-span-7 space-y-4">
              <div className="overflow-x-auto rounded-lg border border-border/40 bg-background/30">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border/40 bg-muted/20">
                      <th className="px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Profile Field</th>
                      <th className="px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30">
                    {fields.map(([key, value]) => {
                      const isFilled = value && value.trim() !== ""
                      return (
                        <tr key={key} className="hover:bg-muted/10 transition-colors">
                          <td className="px-4 py-3 text-sm font-medium text-foreground/90">
                            {FIELD_LABELS[key]}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {isFilled ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground/60 bg-muted/40 px-2 py-0.5 rounded-full border border-border/50">
                                <XCircle className="h-3.5 w-3.5" />
                                Missing
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Column: Visualization & Alerts (5 cols on desktop) */}
            <div className="md:col-span-5 flex flex-col gap-4">
              
              {/* Circular Completeness Indicator */}
              <div className="rounded-xl border border-border/40 bg-background/25 p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Profile Completeness</span>
                  <div className="text-2xl font-bold tracking-tight">{completionPercentage}%</div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    Fill all parameters to unlock high-fidelity recommendations.
                  </p>
                </div>
                
                {/* Custom SVG Circular Chart */}
                <div className="relative flex items-center justify-center shrink-0">
                  <svg className="w-20 h-20 transform -rotate-90">
                    {/* Background Circle */}
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      className="stroke-muted/40 fill-none"
                      strokeWidth="6"
                    />
                    {/* Foreground Circle */}
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      className="stroke-primary fill-none transition-all duration-500 ease-out"
                      strokeWidth="6"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-xs font-bold text-foreground">
                    {completionPercentage}%
                  </span>
                </div>
              </div>

              {/* Recommended Schemes Visual Block */}
              <div className="rounded-xl border border-border/40 bg-gradient-to-br from-primary/[0.03] to-accent/[0.03] p-4 flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Recommended Schemes</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-primary tracking-tight">{totalSchemesFound}</span>
                    <span className="text-xs font-medium text-muted-foreground">matches</span>
                  </div>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </div>

              {/* Missing Details Actionable Warning */}
              {missingFields.length > 0 && (
                <div className="bg-amber-500/[0.04] border border-amber-500/20 rounded-xl p-4 flex gap-3">
                  <AlertTriangle className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Attention Required</h4>
                    <p className="text-[11px] text-amber-700/90 dark:text-amber-400/90 leading-relaxed">
                      You can enrich your eligibility matching by filling out: 
                      <span className="font-semibold text-foreground/90"> {missingFields.map(f => FIELD_LABELS[f[0]]).join(", ")}</span>.
                    </p>
                  </div>
                </div>
              )}

            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
