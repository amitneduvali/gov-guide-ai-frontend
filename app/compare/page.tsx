"use client"

import { useState, useEffect, useMemo, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { normalizeScheme, Scheme } from "@/services/schemeService"
import rawSchemes from "@/data/schemes.json"
import { 
  GitCompare, 
  Building2, 
  HelpCircle, 
  ExternalLink, 
  FileText, 
  CheckCircle,
  TrendingUp,
  MapPin,
  Clock,
  Briefcase,
  Layers,
  ShieldCheck,
  ArrowRight,
  Filter
} from "lucide-react"
import Link from "next/link"

const CRITERIA_CATEGORIES = [
  { id: "details", label: "Quick Details", description: "Concise overview of launch, mode, scope and official portal" },
  { id: "benefits", label: "Benefits", description: "Side-by-side comparison of welfare and financial entitlements" },
  { id: "eligibility", label: "Eligibility", description: "Eligibility criteria, age limits, and maximum family income" },
  { id: "documents", label: "Documents", description: "Required official paperwork and identity proofs" },
  { id: "ministry", label: "Sector & Ministry", description: "Sector categorization and sponsoring ministry details" },
  { id: "all", label: "Full Comparison", description: "Complete side-by-side view across all criteria" },
]

function ComparePageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  
  const allSchemes = useMemo(() => {
    return rawSchemes.map(normalizeScheme)
  }, [])

  // Slugs from query params
  const s1Param = searchParams.get("s1")
  const s2Param = searchParams.get("s2")

  const [scheme1Id, setScheme1Id] = useState<string>("")
  const [scheme2Id, setScheme2Id] = useState<string>("")
  const [activeCriterionFilter, setActiveCriterionFilter] = useState<string>("details")

  // Sync state with URL params
  useEffect(() => {
    if (s1Param) {
      const match = allSchemes.find(s => s.slug === s1Param || s.id === s1Param)
      if (match) setScheme1Id(match.id)
    } else if (allSchemes.length > 0) {
      setScheme1Id(allSchemes[0].id)
    }

    if (s2Param) {
      const match = allSchemes.find(s => s.slug === s2Param || s.id === s2Param)
      if (match) setScheme2Id(match.id)
    } else if (allSchemes.length > 1) {
      setScheme2Id(allSchemes[1].id)
    }
  }, [s1Param, s2Param, allSchemes])

  // Get selected schemes
  const scheme1 = useMemo(() => {
    return allSchemes.find(s => s.id === scheme1Id)
  }, [scheme1Id, allSchemes])

  const scheme2 = useMemo(() => {
    return allSchemes.find(s => s.id === scheme2Id)
  }, [scheme2Id, allSchemes])

  // Update query params when selection changes
  const handleSelectScheme1 = (id: string) => {
    setScheme1Id(id)
    const match = allSchemes.find(s => s.id === id)
    if (match) {
      const params = new URLSearchParams(searchParams.toString())
      params.set("s1", match.slug)
      router.push(`/compare?${params.toString()}`)
    }
  }

  const handleSelectScheme2 = (id: string) => {
    setScheme2Id(id)
    const match = allSchemes.find(s => s.id === id)
    if (match) {
      const params = new URLSearchParams(searchParams.toString())
      params.set("s2", match.slug)
      router.push(`/compare?${params.toString()}`)
    }
  }

  const showRow = (category: string) => {
    if (activeCriterionFilter === "all") return true
    if (activeCriterionFilter === "details") {
      return category === "details" || category === "ministry"
    }
    return activeCriterionFilter === category
  }

  const activeCategoryInfo = CRITERIA_CATEGORIES.find(c => c.id === activeCriterionFilter)

  return (
    <div className="space-y-6">
      {/* Scheme Selectors Bar */}
      <div className="grid gap-4 sm:gap-6 md:grid-cols-2 p-5 sm:p-6 rounded-2xl border border-border/50 bg-card/70 backdrop-blur-md shadow-sm">
        <div className="space-y-2">
          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            Scheme A (Primary)
          </label>
          <select
            value={scheme1Id}
            onChange={(e) => handleSelectScheme1(e.target.value)}
            className="w-full h-11 px-3 sm:px-4 rounded-xl border border-border/60 bg-background text-sm font-semibold outline-none cursor-pointer focus:ring-2 focus:ring-primary/20 transition-colors"
          >
            {allSchemes.map(s => (
              <option key={s.id} value={s.id} disabled={s.id === scheme2Id}>{s.name}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" />
            Scheme B (Comparison)
          </label>
          <select
            value={scheme2Id}
            onChange={(e) => handleSelectScheme2(e.target.value)}
            className="w-full h-11 px-3 sm:px-4 rounded-xl border border-border/60 bg-background text-sm font-semibold outline-none cursor-pointer focus:ring-2 focus:ring-primary/20 transition-colors"
          >
            {allSchemes.map(s => (
              <option key={s.id} value={s.id} disabled={s.id === scheme1Id}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Comparison Criteria Section Controls */}
      <div className="p-4 sm:p-5 rounded-2xl border border-border/50 bg-card/50 backdrop-blur-md space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-primary" />
            Comparison Criteria
          </span>
          {activeCategoryInfo && (
            <span className="text-xs text-muted-foreground italic">
              Showing: <strong className="text-foreground not-italic">{activeCategoryInfo.label}</strong> — {activeCategoryInfo.description}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {CRITERIA_CATEGORIES.map((cat) => {
            const isSelected = activeCriterionFilter === cat.id
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCriterionFilter(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                  isSelected
                    ? "bg-primary text-primary-foreground ring-2 ring-primary/30 shadow-md"
                    : "bg-muted/40 text-muted-foreground hover:bg-muted/80 hover:text-foreground border border-border/50"
                }`}
              >
                {cat.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Full-width Responsive Comparison Table */}
      {scheme1 && scheme2 ? (
        <div className="w-full overflow-hidden rounded-2xl border border-border/50 bg-card/60 backdrop-blur-md shadow-md">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th className="p-4 sm:p-5 text-xs font-bold uppercase tracking-wider text-muted-foreground w-1/4 min-w-[180px] max-w-[240px]">
                    Criteria
                  </th>
                  <th className="p-4 sm:p-5 text-sm sm:text-base font-extrabold text-foreground w-[37.5%] min-w-[280px] border-l border-border/30">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-primary break-words leading-tight">{scheme1.name}</span>
                      <Button variant="ghost" size="sm" asChild className="shrink-0 text-xs gap-1 hidden sm:inline-flex">
                        <Link href={`/schemes/${scheme1.slug}`}>
                          Details <ArrowRight className="h-3 w-3" />
                        </Link>
                      </Button>
                    </div>
                  </th>
                  <th className="p-4 sm:p-5 text-sm sm:text-base font-extrabold text-foreground w-[37.5%] min-w-[280px] border-l border-border/30">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-accent break-words leading-tight">{scheme2.name}</span>
                      <Button variant="ghost" size="sm" asChild className="shrink-0 text-xs gap-1 hidden sm:inline-flex">
                        <Link href={`/schemes/${scheme2.slug}`}>
                          Details <ArrowRight className="h-3 w-3" />
                        </Link>
                      </Button>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {/* Sector / Category */}
                {showRow("ministry") && (
                  <tr className="hover:bg-muted/10 transition-colors">
                    <td className="p-4 sm:p-5 font-bold text-xs text-muted-foreground uppercase tracking-wider">
                      Sector / Category
                    </td>
                    <td className="p-4 sm:p-5 border-l border-border/30">
                      <Badge variant="secondary" className="font-semibold">{scheme1.category}</Badge>
                    </td>
                    <td className="p-4 sm:p-5 border-l border-border/30">
                      <Badge variant="secondary" className="font-semibold">{scheme2.category}</Badge>
                    </td>
                  </tr>
                )}

                {/* Ministry */}
                {showRow("ministry") && (
                  <tr className="hover:bg-muted/10 transition-colors">
                    <td className="p-4 sm:p-5 font-bold text-xs text-muted-foreground uppercase tracking-wider">
                      Ministry
                    </td>
                    <td className="p-4 sm:p-5 text-sm font-medium border-l border-border/30">
                      <div className="flex items-center gap-2 text-foreground">
                        <Building2 className="h-4 w-4 text-primary shrink-0" />
                        <span>{scheme1.ministry}</span>
                      </div>
                    </td>
                    <td className="p-4 sm:p-5 text-sm font-medium border-l border-border/30">
                      <div className="flex items-center gap-2 text-foreground">
                        <Building2 className="h-4 w-4 text-accent shrink-0" />
                        <span>{scheme2.ministry}</span>
                      </div>
                    </td>
                  </tr>
                )}

                {/* Key Benefits */}
                {showRow("benefits") && (
                  <tr className="hover:bg-muted/10 transition-colors">
                    <td className="p-4 sm:p-5 font-bold text-xs text-muted-foreground uppercase tracking-wider align-top">
                      Key Benefits
                    </td>
                    <td className="p-4 sm:p-5 border-l border-border/30 align-top">
                      <ul className="space-y-2">
                        {scheme1.benefits.map((b, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="text-emerald-500 font-bold shrink-0 mt-0.5">✓</span>
                            <span className="text-xs sm:text-sm font-medium text-foreground leading-relaxed break-words">{b}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="p-4 sm:p-5 border-l border-border/30 align-top">
                      <ul className="space-y-2">
                        {scheme2.benefits.map((b, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="text-emerald-500 font-bold shrink-0 mt-0.5">✓</span>
                            <span className="text-xs sm:text-sm font-medium text-foreground leading-relaxed break-words">{b}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                )}

                {/* Eligibility Criteria */}
                {showRow("eligibility") && (
                  <tr className="hover:bg-muted/10 transition-colors">
                    <td className="p-4 sm:p-5 font-bold text-xs text-muted-foreground uppercase tracking-wider align-top">
                      Eligibility
                    </td>
                    <td className="p-4 sm:p-5 border-l border-border/30 align-top">
                      <ul className="space-y-2">
                        {scheme1.eligibility.map((e, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm font-medium text-muted-foreground leading-relaxed break-words">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary mt-2 shrink-0" />
                            <span>{e}</span>
                          </li>
                        ))}
                        {scheme1.maxIncome && (
                          <li className="flex items-start gap-2.5 text-xs sm:text-sm font-medium text-foreground leading-relaxed">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary mt-2 shrink-0" />
                            <span>Income Limit: ₹{scheme1.maxIncome.toLocaleString('en-IN')}</span>
                          </li>
                        )}
                      </ul>
                    </td>
                    <td className="p-4 sm:p-5 border-l border-border/30 align-top">
                      <ul className="space-y-2">
                        {scheme2.eligibility.map((e, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm font-medium text-muted-foreground leading-relaxed break-words">
                            <span className="h-1.5 w-1.5 rounded-full bg-accent mt-2 shrink-0" />
                            <span>{e}</span>
                          </li>
                        ))}
                        {scheme2.maxIncome && (
                          <li className="flex items-start gap-2.5 text-xs sm:text-sm font-medium text-foreground leading-relaxed">
                            <span className="h-1.5 w-1.5 rounded-full bg-accent mt-2 shrink-0" />
                            <span>Income Limit: ₹{scheme2.maxIncome.toLocaleString('en-IN')}</span>
                          </li>
                        )}
                      </ul>
                    </td>
                  </tr>
                )}

                {/* Required Documents */}
                {showRow("documents") && (
                  <tr className="hover:bg-muted/10 transition-colors">
                    <td className="p-4 sm:p-5 font-bold text-xs text-muted-foreground uppercase tracking-wider align-top">
                      Required Documents
                    </td>
                    <td className="p-4 sm:p-5 border-l border-border/30 align-top">
                      <div className="flex flex-wrap gap-2">
                        {scheme1.documents.map((d, i) => (
                          <Badge key={i} variant="outline" className="text-xs font-medium py-1 px-2.5 bg-muted/20">
                            {d}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="p-4 sm:p-5 border-l border-border/30 align-top">
                      <div className="flex flex-wrap gap-2">
                        {scheme2.documents.map((d, i) => (
                          <Badge key={i} variant="outline" className="text-xs font-medium py-1 px-2.5 bg-muted/20">
                            {d}
                          </Badge>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}

                {/* Quick Details (Scope, Mode, Launch) */}
                {showRow("details") && (
                  <tr className="hover:bg-muted/10 transition-colors">
                    <td className="p-4 sm:p-5 font-bold text-xs text-muted-foreground uppercase tracking-wider align-top">
                      Quick Details
                    </td>
                    <td className="p-4 sm:p-5 border-l border-border/30 text-xs sm:text-sm text-muted-foreground font-medium space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-primary shrink-0" />
                        <span>Launch: {scheme1.launchYear || 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4 text-primary shrink-0" />
                        <span>Application Mode: {scheme1.applicationMode || 'Online'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-primary shrink-0" />
                        <span>Scope: {Array.isArray(scheme1.states) ? scheme1.states.join(', ') : scheme1.states || 'All India'}</span>
                      </div>
                    </td>
                    <td className="p-4 sm:p-5 border-l border-border/30 text-xs sm:text-sm text-muted-foreground font-medium space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-accent shrink-0" />
                        <span>Launch: {scheme2.launchYear || 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4 text-accent shrink-0" />
                        <span>Application Mode: {scheme2.applicationMode || 'Online'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-accent shrink-0" />
                        <span>Scope: {Array.isArray(scheme2.states) ? scheme2.states.join(', ') : scheme2.states || 'All India'}</span>
                      </div>
                    </td>
                  </tr>
                )}

                {/* Official Application Portal */}
                <tr className="hover:bg-muted/10 transition-colors">
                  <td className="p-4 sm:p-5 font-bold text-xs text-muted-foreground uppercase tracking-wider">
                    Official Portal
                  </td>
                  <td className="p-4 sm:p-5 border-l border-border/30">
                    {scheme1.officialUrl && scheme1.officialUrl !== "#" ? (
                      <Button variant="outline" size="sm" className="gap-2 text-xs font-semibold" asChild>
                        <a href={scheme1.officialUrl} target="_blank" rel="noopener noreferrer">
                          Apply / Portal <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    ) : (
                      <span className="text-xs font-medium text-muted-foreground">Not Available</span>
                    )}
                  </td>
                  <td className="p-4 sm:p-5 border-l border-border/30">
                    {scheme2.officialUrl && scheme2.officialUrl !== "#" ? (
                      <Button variant="outline" size="sm" className="gap-2 text-xs font-semibold" asChild>
                        <a href={scheme2.officialUrl} target="_blank" rel="noopener noreferrer">
                          Apply / Portal <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    ) : (
                      <span className="text-xs font-medium text-muted-foreground">Not Available</span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 text-muted-foreground">
          Select two schemes above to compare their features.
        </div>
      )}
    </div>
  )
}

export default function ComparePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      
      <main className="flex-1 bg-gradient-to-b from-background via-background to-background/95">
        {/* Hero Section */}
        <section className="border-b border-border bg-gradient-to-b from-primary/5 via-primary/[0.02] to-transparent py-10 md:py-14">
          <div className="container mx-auto px-4 max-w-7xl">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="secondary" className="mb-3.5 bg-primary/10 text-primary border border-primary/25 rounded-full px-3 py-1 font-semibold">
                <GitCompare className="mr-1.5 h-3.5 w-3.5" />
                Scheme Comparer
              </Badge>
              <h1 className="mb-3 text-3xl font-extrabold md:text-4xl tracking-tight bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
                Compare Welfare Schemes
              </h1>
              <p className="text-muted-foreground text-sm md:text-base max-w-lg mx-auto">
                Compare benefits, eligibility criteria, and required documents side-by-side.
              </p>
            </div>
          </div>
        </section>

        {/* Full-width Comparison Container */}
        <div className="container mx-auto px-4 sm:px-6 py-8 md:py-10 max-w-7xl">
          <Suspense fallback={<div className="text-center py-12">Loading Comparer...</div>}>
            <ComparePageContent />
          </Suspense>
        </div>
      </main>

      <Footer />
    </div>
  )
}
