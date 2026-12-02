"use client"

import { AnimatePresence, motion } from "framer-motion"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
  PencilLine,
  ShieldCheck,
  Sparkles,
  XCircle
} from "lucide-react"
import { Footer } from "@/components/footer"
import { Navbar } from "@/components/navbar"
import { DynamicWizard, WizardData } from "@/components/eligibility/DynamicWizard"
import { SchemeCard } from "@/components/scheme-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { addNotification, logActivity } from "@/lib/activity"
import { isBookmarked, saveUserProfile, toggleBookmark } from "@/lib/utils"
import { schemeService } from "@/services/schemeService"
import { Scheme } from "@/types/scheme"

export default function EligibilityPage() {
  const router = useRouter()
  const [formData, setFormData] = useState<Partial<WizardData>>({})
  const [showResults, setShowResults] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisStage, setAnalysisStage] = useState(0)
  const [allSchemes, setAllSchemes] = useState<Scheme[]>([])
  const [filteredSchemes, setFilteredSchemes] = useState<Scheme[]>([])
  const [rejectedSchemes, setRejectedSchemes] = useState<Scheme[]>([])
  const [bestMatch, setBestMatch] = useState<Scheme | null>(null)
  const [alternatives, setAlternatives] = useState<Scheme[]>([])
  const [profileGaps, setProfileGaps] = useState<string[]>([])
  const [showVerificationDetails, setShowVerificationDetails] = useState(false)
  const [eligibilitySummary, setEligibilitySummary] = useState<{
    schemesInDatabase: number
    retrievedByAi: number
    passedEligibility: number
    rejected: number
    finalRecommendations: number
  } | null>(null)

  const relatedSchemes = useMemo(() => {
    if (!formData || allSchemes.length === 0) return []

    const profileOccupation = formData.occupation?.toString().toLowerCase().trim() || ""
    const profileCategory = formData.category?.toString().toLowerCase().trim() || ""
    const profileState = formData.state?.toString().toLowerCase().trim() || ""
    const eligibleIds = new Set(filteredSchemes.map((scheme) => scheme.id))

    return allSchemes
      .filter((scheme) => !eligibleIds.has(scheme.id))
      .map((scheme) => {
        const lowerTargetGroup = (scheme.targetGroup || []).map((group) => group.toLowerCase())
        let score = 0
        if (profileCategory && scheme.category.toLowerCase() === profileCategory) score += 4
        if (profileOccupation && lowerTargetGroup.some((group) => group.includes(profileOccupation))) score += 3
        if (profileCategory && lowerTargetGroup.some((group) => group.includes(profileCategory))) score += 2
        if (profileState && Array.isArray(scheme.states) && scheme.states.some((state) => state.toLowerCase() === profileState)) score += 1
        return { scheme, score }
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((item) => item.scheme)
  }, [allSchemes, filteredSchemes, formData])

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/login")
    }
    schemeService.getAllSchemes().then(setAllSchemes)
  }, [router])

  const analysisLabels = [
    "Validating profile",
    "Filtering schemes by requested category",
    "Running deterministic rule engine",
    "Ranking best match and alternatives",
    "Preparing explainability summary"
  ]

  const animateAnalysis = (): Promise<void> => {
    return new Promise((resolve) => {
      let index = 0
      setAnalysisStage(0)

      const nextStep = () => {
        if (index >= analysisLabels.length) {
          resolve()
          return
        }

        setAnalysisStage(index)
        index += 1
        window.setTimeout(nextStep, 350)
      }

      nextStep()
    })
  }

  const handleWizardComplete = async (data: WizardData) => {
    const normalizedData = {
      ...data,
      income: data.annualIncome || data.familyIncome || data.income || ""
    }

    setFormData(normalizedData)
    setShowResults(false)
    setIsAnalyzing(true)
    setAnalysisStage(0)

    try {
      saveUserProfile(normalizedData)
      const [evaluation] = await Promise.all([
        schemeService.checkEligibilityDetailed(normalizedData),
        animateAnalysis()
      ])

      setFilteredSchemes(evaluation.eligibleSchemes)
      setRejectedSchemes(evaluation.rejectedSchemes)
      setEligibilitySummary(evaluation.summary)

      const primaryMatch = evaluation.bestMatch || (evaluation.eligibleSchemes.length > 0 ? evaluation.eligibleSchemes[0] : null)
      setBestMatch(primaryMatch)

      const rawAlternatives = evaluation.alternatives && evaluation.alternatives.length > 0
        ? evaluation.alternatives
        : evaluation.eligibleSchemes.filter((s) => s.id !== primaryMatch?.id)

      // Deduplicate by id and exclude the bestMatch to avoid duplicate React keys
      const seenIds = new Set<string>(primaryMatch?.id ? [primaryMatch.id] : [])
      const otherMatches = rawAlternatives.filter((s) => {
        if (!s.id || seenIds.has(s.id)) return false
        seenIds.add(s.id)
        return true
      })
      setAlternatives(otherMatches)

      setProfileGaps(evaluation.profileGaps || [])
      logActivity("eligibility_checked", "Profile eligibility check")

      if (evaluation.eligibleSchemes.length > 0) {
        addNotification({
          type: "eligible_scheme",
          title: "Eligible schemes found",
          description: `${evaluation.eligibleSchemes.length} scheme${evaluation.eligibleSchemes.length === 1 ? "" : "s"} matched your profile.`
        })
      }
    } catch (error) {
      console.error("Failed to query eligibility check API:", error)
    } finally {
      setIsAnalyzing(false)
      setShowResults(true)
    }
  }

  const handleReset = () => {
    setFormData({})
    saveUserProfile(null)
    setShowResults(false)
    setFilteredSchemes([])
    setRejectedSchemes([])
    setBestMatch(null)
    setAlternatives([])
    setProfileGaps([])
    setEligibilitySummary(null)
    localStorage.removeItem("wizard_progress")
  }

  const handleEditProfile = () => {
    setShowResults(false)
    setIsAnalyzing(false)
    setAnalysisStage(0)
  }

  // Identify missing optional fields with precise guidance per Section 3
  const missingOptionalFields = useMemo(() => {
    const items: { label: string; explanation: string }[] = []
    const hasIncome = Boolean(formData.income || formData.annualIncome || formData.familyIncome)
    if (!hasIncome) {
      items.push({
        label: "Income",
        explanation: "Optional — helps identify income-based schemes."
      })
    }
    if (!formData.disability) {
      items.push({
        label: "Disability",
        explanation: "Optional — helps identify disability-specific schemes."
      })
    }
    if (!formData.category) {
      items.push({
        label: "Social category",
        explanation: "Optional — may affect eligibility for category-specific schemes."
      })
    }
    if (!formData.education && formData.occupation?.toString().toLowerCase() === "student") {
      items.push({
        label: "Education",
        explanation: "Optional unless required by the selected scheme/category."
      })
    }
    return items
  }, [formData])

  const summaryRows = [
    { label: "Goal / Category", value: formData.goal || "All applicable schemes" },
    { label: "Age", value: formData.age || "Not provided" },
    { label: "Gender", value: formData.gender || "Not provided" },
    { label: "State", value: formData.state || "Not provided" },
    { label: "Occupation", value: formData.occupation || "Not provided" },
    { label: "Income", value: formData.income || formData.annualIncome || formData.familyIncome || "Not provided" },
    { label: "Social Category", value: formData.category || "Not provided" },
    { label: "Disability", value: formData.disability || "Not provided" }
  ]

  const handleDownloadReport = () => {
    const report = [
      "GovGuide AI - Eligibility Assessment Report",
      "============================================",
      "",
      `Requested Goal: ${formData.goal || "All eligible schemes"}`,
      `State: ${formData.state || "Not provided"}`,
      `Occupation: ${formData.occupation || "Not provided"}`,
      `Age: ${formData.age || "Not provided"}`,
      `Gender: ${formData.gender || "Not provided"}`,
      `Income: ${formData.income || formData.annualIncome || formData.familyIncome || "Not provided"}`,
      `Social Category: ${formData.category || "Not provided"}`,
      "",
      "BEST MATCH:",
      bestMatch ? `- ${bestMatch.name} (${bestMatch.matchPercent || 90}% match)` : "None",
      "",
      "OTHER ELIGIBLE SCHEMES:",
      ...alternatives.map((scheme, idx) => `${idx + 1}. ${scheme.name} - ${scheme.shortReason || scheme.category}`),
      "",
      "ADDITIONAL NOTES:",
      ...missingOptionalFields.map((f) => `- ${f.label}: ${f.explanation}`)
    ].join("\n")

    const blob = new Blob([report], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "govguide-eligibility-report.txt"
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-border/40 bg-gradient-to-b from-primary/[0.04] to-background py-8 md:py-12">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-3xl text-center">
              <Badge variant="secondary" className="mb-3 px-3 py-1 font-medium">
                <Sparkles className="mr-1.5 h-3.5 w-3.5 text-primary" />
                Deterministic Eligibility Service
              </Badge>
              <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
                Government Scheme Eligibility
              </h1>
              <p className="mt-2 text-sm md:text-base text-muted-foreground">
                Authoritative legal verification ensuring you discover genuine government benefits tailored to your requested goal.
              </p>
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 py-8 md:py-12">
          {!showResults ? (
            <div className="mx-auto max-w-2xl">
              <DynamicWizard onComplete={handleWizardComplete} initialValues={formData} />
            </div>
          ) : isAnalyzing ? (
            <div className="mx-auto max-w-xl rounded-3xl border border-border/50 bg-card/60 p-8 shadow-xl backdrop-blur-md">
              <div className="flex items-center justify-center text-primary">
                <BrainCircuit className="h-12 w-12 animate-pulse" />
              </div>
              <h2 className="mt-5 text-center text-xl font-bold text-foreground">
                Verifying Eligibility
              </h2>
              <p className="mt-1 text-center text-xs md:text-sm text-muted-foreground">
                Evaluating criteria against official government rules and requested category...
              </p>
              <div className="mt-6 space-y-2.5">
                {analysisLabels.map((label, index) => {
                  const isComplete = index < analysisStage
                  const isActive = index === analysisStage
                  return (
                    <motion.div
                      key={label}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 text-xs md:text-sm font-medium transition-colors ${
                        isComplete
                          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : isActive
                          ? "border-primary/30 bg-primary/10 text-primary"
                          : "border-border/40 bg-background/50 text-muted-foreground"
                      }`}
                    >
                      <div
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          isComplete ? "bg-emerald-500/20" : isActive ? "bg-primary/20" : "bg-muted/40"
                        }`}
                      >
                        {isComplete ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                      </div>
                      <span>{label}</span>
                    </motion.div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-4xl space-y-6">
              {/* Header Action Bar */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-border/60 bg-card/60 p-5 shadow-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Assessment Complete
                    </span>
                  </div>
                  <h2 className="mt-1 text-xl font-bold tracking-tight text-foreground">
                    Your Eligible Schemes
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Goal: <span className="font-semibold text-foreground">{formData.goal || "All applicable"}</span>
                    {formData.occupation && (
                      <> • Occupation: <span className="font-medium text-foreground">{formData.occupation}</span></>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={handleDownloadReport} variant="outline" size="sm" className="rounded-full gap-1.5 text-xs">
                    <Download className="h-3.5 w-3.5" /> Export Report
                  </Button>
                  <Button onClick={handleEditProfile} variant="outline" size="sm" className="rounded-full gap-1.5 text-xs">
                    <PencilLine className="h-3.5 w-3.5" /> Edit Profile
                  </Button>
                  <Button onClick={handleReset} variant="ghost" size="sm" className="rounded-full text-xs text-muted-foreground hover:text-foreground">
                    Start Over
                  </Button>
                </div>
              </div>

              {/* Partial Profile Notification (Sections 2 & 3) */}
              {missingOptionalFields.length > 0 && (
                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.05] p-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold text-sm">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                        <span>Your profile is partially complete. We can still check your current eligibility.</span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Providing these details can help us identify more schemes and apply more eligibility conditions:
                      </p>
                      <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                        {missingOptionalFields.map((field) => (
                          <div key={field.label} className="rounded-xl border border-border/40 bg-background/60 px-3 py-1.5 text-xs">
                            <span className="font-semibold text-foreground">{field.label}:</span>{" "}
                            <span className="text-muted-foreground">{field.explanation}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <Button
                      onClick={handleEditProfile}
                      variant="outline"
                      size="sm"
                      className="shrink-0 rounded-full border-amber-500/30 text-amber-900 dark:text-amber-200 hover:bg-amber-500/10 text-xs"
                    >
                      Complete Optional Details
                    </Button>
                  </div>
                </div>
              )}

              {/* PROMINENT BEST MATCH (Section 6) */}
              {bestMatch ? (
                <div className="relative overflow-hidden rounded-3xl border-2 border-primary/30 bg-gradient-to-br from-primary/[0.06] via-card to-card p-6 md:p-8 shadow-md">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <Badge className="bg-primary text-primary-foreground font-semibold px-3 py-1 text-xs uppercase tracking-wider">
                      <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Best Match
                    </Badge>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-2.5 py-0.5 text-xs">
                        {bestMatch.matchPercent || 95}% Match
                      </Badge>
                      <Badge variant="secondary" className="px-2.5 py-0.5 text-xs font-medium">
                        {bestMatch.category}
                      </Badge>
                    </div>
                  </div>

                  <h3 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
                    {bestMatch.name}
                  </h3>
                  <p className="mt-2 text-sm md:text-base text-muted-foreground leading-relaxed">
                    {bestMatch.shortDescription || bestMatch.overview}
                  </p>

                  {/* Why this matches */}
                  <div className="mt-5 rounded-2xl border border-primary/20 bg-background/80 p-4 md:p-5 backdrop-blur-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-primary mb-2.5">
                      Why this matches:
                    </p>
                    <ul className="space-y-2">
                      {(bestMatch.whyBest && bestMatch.whyBest.length > 0
                        ? bestMatch.whyBest
                        : (bestMatch.reasoning?.matched_on && bestMatch.reasoning.matched_on.length > 0
                            ? bestMatch.reasoning.matched_on.map((m) => `Eligible based on ${m}`)
                            : ["Matches your requested goal and fulfills core profile criteria"]
                          )
                      ).map((reason, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs md:text-sm text-foreground/90 font-medium">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Button
                      onClick={() => router.push(bestMatch.slug ? `/schemes/${bestMatch.slug}` : `/schemes/${bestMatch.id}`)}
                      className="rounded-full px-6 font-semibold shadow-sm"
                    >
                      View Details <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                    {bestMatch.officialUrl && bestMatch.officialUrl !== "#" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(bestMatch.officialUrl, "_blank")}
                        className="rounded-full text-xs"
                      >
                        Official Portal <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-border/50 bg-card/60 p-8 text-center">
                  <AlertCircle className="mx-auto h-8 w-8 text-muted-foreground" />
                  <h3 className="mt-3 text-lg font-semibold">No direct matches found</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Try editing your profile or updating optional fields to broaden eligibility.
                  </p>
                  <Button onClick={handleEditProfile} className="mt-4 rounded-full text-xs">
                    Edit Profile Criteria
                  </Button>
                </div>
              )}

              {/* OTHER MATCHES (Compact List - Section 6) */}
              {alternatives.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-base font-bold tracking-tight text-foreground">
                        Other Eligible Matches ({alternatives.length})
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        Additional government schemes matching your profile and criteria
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-2.5">
                    {alternatives.map((scheme, idx) => (
                      <div
                        key={scheme.id || idx}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border/50 bg-card/50 p-4 transition-colors hover:border-primary/30 hover:bg-card/80"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-muted-foreground">{idx + 1}.</span>
                            <h5 className="font-semibold text-sm text-foreground truncate">
                              {scheme.name}
                            </h5>
                            <Badge variant="secondary" className="text-[10px] px-2 py-0 font-medium">
                              {scheme.category}
                            </Badge>
                            {scheme.matchPercent && (
                              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                {scheme.matchPercent}% Match
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {scheme.shortReason || scheme.shortDescription || "Matches your profile criteria"}
                          </p>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(scheme.slug ? `/schemes/${scheme.slug}` : `/schemes/${scheme.id}`)}
                          className="rounded-full shrink-0 text-xs font-medium self-end sm:self-center"
                        >
                          View Details
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Profile Details & Verification Transparency (Collapsible) */}
              <div className="rounded-2xl border border-border/40 bg-card/40 p-4">
                <button
                  type="button"
                  onClick={() => setShowVerificationDetails(!showVerificationDetails)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Profile & Deterministic Verification Details
                    </span>
                  </div>
                  {showVerificationDetails ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  )}
                </button>

                {showVerificationDetails && (
                  <div className="mt-4 space-y-4 pt-3 border-t border-border/30">
                    <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
                      {summaryRows.map((row) => (
                        <div key={row.label} className="rounded-xl border border-border/30 bg-background/50 p-2.5">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {row.label}
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-foreground truncate">{row.value}</p>
                        </div>
                      ))}
                    </div>

                    {eligibilitySummary && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-center text-xs">
                        <div className="rounded-xl border border-border/30 bg-background/40 p-2">
                          <p className="text-muted-foreground text-[10px] uppercase">Retrieved Candidates</p>
                          <p className="font-bold text-foreground text-sm">{eligibilitySummary.retrievedByAi}</p>
                        </div>
                        <div className="rounded-xl border border-border/30 bg-background/40 p-2">
                          <p className="text-muted-foreground text-[10px] uppercase">Passed Legal Rules</p>
                          <p className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">{eligibilitySummary.passedEligibility}</p>
                        </div>
                        <div className="rounded-xl border border-border/30 bg-background/40 p-2">
                          <p className="text-muted-foreground text-[10px] uppercase">Filtered Out</p>
                          <p className="font-bold text-muted-foreground text-sm">{eligibilitySummary.rejected}</p>
                        </div>
                        <div className="rounded-xl border border-border/30 bg-background/40 p-2">
                          <p className="text-muted-foreground text-[10px] uppercase">Final Recommended</p>
                          <p className="font-bold text-primary text-sm">{eligibilitySummary.finalRecommendations}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Ineligible Schemes Transparency */}
              {rejectedSchemes.length > 0 && (
                <div className="rounded-2xl border border-border/40 bg-card/30 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    Why other schemes were filtered out ({rejectedSchemes.length})
                  </h4>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {rejectedSchemes.slice(0, 4).map((scheme) => (
                      <div key={scheme.id} className="rounded-xl border border-border/30 bg-background/40 p-3 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-foreground truncate">{scheme.name}</span>
                          <span className="shrink-0 text-rose-500 font-medium text-[11px]">Not eligible</span>
                        </div>
                        <p className="mt-1 text-muted-foreground text-[11px] line-clamp-2">
                          {(scheme.reasoning?.rejection_reasons && scheme.reasoning.rejection_reasons.length > 0)
                            ? scheme.reasoning.rejection_reasons[0]
                            : "Profile does not meet specific legal criteria for this scheme."}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Related Schemes */}
              {relatedSchemes.length > 0 && (
                <div className="pt-4 space-y-3">
                  <h4 className="text-sm font-bold tracking-tight text-muted-foreground">
                    Other Potentially Related Schemes
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {relatedSchemes.map((scheme) => (
                      <SchemeCard key={scheme.id} scheme={scheme} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
