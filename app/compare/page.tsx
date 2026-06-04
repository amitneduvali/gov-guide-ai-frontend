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
  Briefcase
} from "lucide-react"
import Link from "next/link"

function ComparePageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  
  const allSchemes = useMemo(() => {
    return rawSchemes.map(normalizeScheme)
  }, [])

  // Slugs from query params
  const s1Param = searchParams.get("s1")
  const s2Param = searchParams.get("s2")
  const s3Param = searchParams.get("s3")

  const [scheme1Id, setScheme1Id] = useState<string>("")
  const [scheme2Id, setScheme2Id] = useState<string>("")
  const [scheme3Id, setScheme3Id] = useState<string>("")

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

    if (s3Param) {
      const match = allSchemes.find(s => s.slug === s3Param || s.id === s3Param)
      if (match) setScheme3Id(match.id)
    } else {
      setScheme3Id("")
    }
  }, [s1Param, s2Param, s3Param, allSchemes])

  // Get selected schemes
  const scheme1 = useMemo(() => {
    return allSchemes.find(s => s.id === scheme1Id)
  }, [scheme1Id, allSchemes])

  const scheme2 = useMemo(() => {
    return allSchemes.find(s => s.id === scheme2Id)
  }, [scheme2Id, allSchemes])

  const scheme3 = useMemo(() => {
    return allSchemes.find(s => s.id === scheme3Id)
  }, [scheme3Id, allSchemes])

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

  const handleSelectScheme3 = (id: string) => {
    setScheme3Id(id)
    const params = new URLSearchParams(searchParams.toString())
    if (id) {
      const match = allSchemes.find(s => s.id === id)
      if (match) {
        params.set("s3", match.slug)
      } else {
        params.delete("s3")
      }
    } else {
      params.delete("s3")
    }
    router.push(`/compare?${params.toString()}`)
  }

  return (
    <div className="space-y-10">
      {/* Dynamic Dropdown Selectors */}
      <div className="grid gap-6 md:grid-cols-3 p-6 rounded-2xl border border-border/45 bg-card/60 backdrop-blur-md shadow-sm">
        <div className="space-y-2">
          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-primary" />
            Select Primary Scheme
          </label>
          <select
            value={scheme1Id}
            onChange={(e) => handleSelectScheme1(e.target.value)}
            className="w-full h-11 px-4 rounded-xl border border-border/50 bg-background/50 text-sm font-semibold outline-none cursor-pointer focus:ring-2 focus:ring-primary/20"
          >
            {allSchemes.map(s => (
              <option key={s.id} value={s.id} disabled={s.id === scheme2Id || s.id === scheme3Id}>{s.name}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent" />
            Select Comparison Scheme
          </label>
          <select
            value={scheme2Id}
            onChange={(e) => handleSelectScheme2(e.target.value)}
            className="w-full h-11 px-4 rounded-xl border border-border/50 bg-background/50 text-sm font-semibold outline-none cursor-pointer focus:ring-2 focus:ring-primary/20"
          >
            {allSchemes.map(s => (
              <option key={s.id} value={s.id} disabled={s.id === scheme1Id || s.id === scheme3Id}>{s.name}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Tertiary Scheme (Optional)
          </label>
          <select
            value={scheme3Id}
            onChange={(e) => handleSelectScheme3(e.target.value)}
            className="w-full h-11 px-4 rounded-xl border border-border/50 bg-background/50 text-sm font-semibold outline-none cursor-pointer focus:ring-2 focus:ring-primary/20"
          >
            <option value="">None</option>
            {allSchemes.map(s => (
              <option key={s.id} value={s.id} disabled={s.id === scheme1Id || s.id === scheme2Id}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Comparison Grid */}
      {scheme1 && scheme2 ? (
        <div className="overflow-x-auto overflow-y-auto max-h-[75vh] rounded-2xl border border-border/45 bg-card/45 backdrop-blur-md shadow-md scrollbar-thin">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 bg-card/95 backdrop-blur-md z-15 shadow-sm">
              <tr className="border-b border-border/45 bg-muted/30">
                <th className="p-4 text-sm font-bold text-muted-foreground min-w-[200px]">Comparison Criteria</th>
                <th className="p-4 text-sm font-extrabold text-primary min-w-[300px] border-l border-border/30">{scheme1.name}</th>
                <th className="p-4 text-sm font-extrabold text-accent min-w-[300px] border-l border-border/30">{scheme2.name}</th>
                {scheme3 && (
                  <th className="p-4 text-sm font-extrabold text-emerald-600 dark:text-emerald-400 min-w-[300px] border-l border-border/30">{scheme3.name}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/25">
              {/* Category */}
              <tr className="hover:bg-muted/10 transition-colors">
                <td className="p-4 font-bold text-xs text-muted-foreground uppercase tracking-wider">Sector</td>
                <td className="p-4 border-l border-border/30">
                  <Badge variant="secondary">{scheme1.category}</Badge>
                </td>
                <td className="p-4 border-l border-border/30">
                  <Badge variant="secondary">{scheme2.category}</Badge>
                </td>
                {scheme3 && (
                  <td className="p-4 border-l border-border/30">
                    <Badge variant="secondary">{scheme3.category}</Badge>
                  </td>
                )}
              </tr>

              {/* Ministry */}
              <tr className="hover:bg-muted/10 transition-colors">
                <td className="p-4 font-bold text-xs text-muted-foreground uppercase tracking-wider">Ministry</td>
                <td className="p-4 text-sm font-medium border-l border-border/30 flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-primary shrink-0" />
                  {scheme1.ministry}
                </td>
                <td className="p-4 text-sm font-medium border-l border-border/30 flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-accent shrink-0" />
                  {scheme2.ministry}
                </td>
                {scheme3 && (
                  <td className="p-4 text-sm font-medium border-l border-border/30 flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    {scheme3.ministry}
                  </td>
                )}
              </tr>

              {/* Benefits */}
              <tr className="hover:bg-muted/10 transition-colors">
                <td className="p-4 font-bold text-xs text-muted-foreground uppercase tracking-wider">Key Benefits</td>
                <td className="p-4 border-l border-border/30 text-sm">
                  <ul className="space-y-1.5">
                    {scheme1.benefits.map((b, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-500 font-bold shrink-0 mt-0.5">✓</span>
                        <span className="text-xs font-semibold leading-relaxed">{b}</span>
                      </li>
                    ))}
                  </ul>
                </td>
                <td className="p-4 border-l border-border/30 text-sm">
                  <ul className="space-y-1.5">
                    {scheme2.benefits.map((b, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-500 font-bold shrink-0 mt-0.5">✓</span>
                        <span className="text-xs font-semibold leading-relaxed">{b}</span>
                      </li>
                    ))}
                  </ul>
                </td>
                {scheme3 && (
                  <td className="p-4 border-l border-border/30 text-sm">
                    <ul className="space-y-1.5">
                      {scheme3.benefits.map((b, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-emerald-500 font-bold shrink-0 mt-0.5">✓</span>
                          <span className="text-xs font-semibold leading-relaxed">{b}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                )}
              </tr>

              {/* Eligibility */}
              <tr className="hover:bg-muted/10 transition-colors">
                <td className="p-4 font-bold text-xs text-muted-foreground uppercase tracking-wider">Eligibility</td>
                <td className="p-4 border-l border-border/30 text-sm">
                  <ul className="space-y-1.5">
                    {scheme1.eligibility.map((e, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs font-semibold text-muted-foreground leading-relaxed">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary mt-2 shrink-0" />
                        {e}
                      </li>
                    ))}
                    {scheme1.maxIncome && (
                      <li className="flex items-start gap-2 text-xs font-semibold text-muted-foreground leading-relaxed">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary mt-2 shrink-0" />
                        Income Limit: ₹{scheme1.maxIncome.toLocaleString('en-IN')}
                      </li>
                    )}
                  </ul>
                </td>
                <td className="p-4 border-l border-border/30 text-sm">
                  <ul className="space-y-1.5">
                    {scheme2.eligibility.map((e, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs font-semibold text-muted-foreground leading-relaxed">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent mt-2 shrink-0" />
                        {e}
                      </li>
                    ))}
                    {scheme2.maxIncome && (
                      <li className="flex items-start gap-2 text-xs font-semibold text-muted-foreground leading-relaxed">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent mt-2 shrink-0" />
                        Income Limit: ₹{scheme2.maxIncome.toLocaleString('en-IN')}
                      </li>
                    )}
                  </ul>
                </td>
                {scheme3 && (
                  <td className="p-4 border-l border-border/30 text-sm">
                    <ul className="space-y-1.5">
                      {scheme3.eligibility.map((e, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs font-semibold text-muted-foreground leading-relaxed">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                          {e}
                        </li>
                      ))}
                      {scheme3.maxIncome && (
                        <li className="flex items-start gap-2 text-xs font-semibold text-muted-foreground leading-relaxed">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                          Income Limit: ₹{scheme3.maxIncome.toLocaleString('en-IN')}
                        </li>
                      )}
                    </ul>
                  </td>
                )}
              </tr>

              {/* Documents */}
              <tr className="hover:bg-muted/10 transition-colors">
                <td className="p-4 font-bold text-xs text-muted-foreground uppercase tracking-wider">Required Documents</td>
                <td className="p-4 border-l border-border/30 text-sm">
                  <div className="flex flex-wrap gap-1.5">
                    {scheme1.documents.map((d, i) => (
                      <Badge key={i} variant="outline" className="text-[10px] font-semibold">{d}</Badge>
                    ))}
                  </div>
                </td>
                <td className="p-4 border-l border-border/30 text-sm">
                  <div className="flex flex-wrap gap-1.5">
                    {scheme2.documents.map((d, i) => (
                      <Badge key={i} variant="outline" className="text-[10px] font-semibold">{d}</Badge>
                    ))}
                  </div>
                </td>
                {scheme3 && (
                  <td className="p-4 border-l border-border/30 text-sm">
                    <div className="flex flex-wrap gap-1.5">
                      {scheme3.documents.map((d, i) => (
                        <Badge key={i} variant="outline" className="text-[10px] font-semibold">{d}</Badge>
                      ))}
                    </div>
                  </td>
                )}
              </tr>

              {/* Additional details */}
              <tr className="hover:bg-muted/10 transition-colors">
                <td className="p-4 font-bold text-xs text-muted-foreground uppercase tracking-wider">Quick Details</td>
                <td className="p-4 border-l border-border/30 text-xs text-muted-foreground font-semibold space-y-2">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    Launch: {scheme1.launchYear || 'N/A'}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 text-primary" />
                    Mode: {scheme1.applicationMode || 'Online'}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    Scope: {scheme1.states?.join(', ') || 'All India'}
                  </div>
                </td>
                <td className="p-4 border-l border-border/30 text-xs text-muted-foreground font-semibold space-y-2">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-accent" />
                    Launch: {scheme2.launchYear || 'N/A'}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 text-accent" />
                    Mode: {scheme2.applicationMode || 'Online'}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-accent" />
                    Scope: {scheme2.states?.join(', ') || 'All India'}
                  </div>
                </td>
                {scheme3 && (
                  <td className="p-4 border-l border-border/30 text-xs text-muted-foreground font-semibold space-y-2">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-emerald-500" />
                      Launch: {scheme3.launchYear || 'N/A'}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-emerald-500" />
                      Mode: {scheme3.applicationMode || 'Online'}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                      Scope: {scheme3.states?.join(', ') || 'All India'}
                    </div>
                  </td>
                )}
              </tr>

              {/* Official Link */}
              <tr className="hover:bg-muted/10 transition-colors">
                <td className="p-4 font-bold text-xs text-muted-foreground uppercase tracking-wider">Official Portal</td>
                <td className="p-4 border-l border-border/30">
                  {scheme1.officialUrl && scheme1.officialUrl !== "#" ? (
                    <Button variant="outline" size="sm" className="gap-2" asChild>
                      <a href={scheme1.officialUrl} target="_blank" rel="noopener noreferrer">
                        Official Portal <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  ) : (
                    <span className="text-xs font-semibold text-muted-foreground">Not Available</span>
                  )}
                </td>
                <td className="p-4 border-l border-border/30">
                  {scheme2.officialUrl && scheme2.officialUrl !== "#" ? (
                    <Button variant="outline" size="sm" className="gap-2" asChild>
                      <a href={scheme2.officialUrl} target="_blank" rel="noopener noreferrer">
                        Official Portal <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  ) : (
                    <span className="text-xs font-semibold text-muted-foreground">Not Available</span>
                  )}
                </td>
                {scheme3 && (
                  <td className="p-4 border-l border-border/30">
                    {scheme3.officialUrl && scheme3.officialUrl !== "#" ? (
                      <Button variant="outline" size="sm" className="gap-2" asChild>
                        <a href={scheme3.officialUrl} target="_blank" rel="noopener noreferrer">
                          Official Portal <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    ) : (
                      <span className="text-xs font-semibold text-muted-foreground">Not Available</span>
                    )}
                  </td>
                )}
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-12">Select schemes above to compare.</div>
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
        <section className="border-b border-border bg-gradient-to-b from-primary/5 via-primary/[0.02] to-transparent py-12 md:py-16">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="secondary" className="mb-4 bg-primary/10 text-primary border border-primary/25 rounded-full px-3 py-1 font-semibold">
                <GitCompare className="mr-1.5 h-3.5 w-3.5" />
                Scheme Comparer
              </Badge>
              <h1 className="mb-4 text-3xl font-extrabold md:text-4xl tracking-tight bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
                Compare Welfare Schemes
              </h1>
              <p className="text-muted-foreground text-sm md:text-base max-w-lg mx-auto">
                Select any two schemes to evaluate their benefits, eligibility parameters, 
                and documentation requirements side-by-side.
              </p>
            </div>
          </div>
        </section>

        {/* Comparison Content */}
        <div className="container mx-auto px-4 py-10 max-w-5xl">
          <Suspense fallback={<div className="text-center py-12">Loading Comparer...</div>}>
            <ComparePageContent />
          </Suspense>
        </div>
      </main>

      <Footer />
    </div>
  )
}
