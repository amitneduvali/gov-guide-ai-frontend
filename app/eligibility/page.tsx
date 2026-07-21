"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Badge } from "@/components/ui/badge"
import { SchemeCard } from "@/components/scheme-card"
import { Scheme } from "@/types/scheme"
import { schemeService } from "@/services/schemeService"
import { Sparkles, CheckCircle2, AlertCircle, Star } from "lucide-react"
import { EligibilityAnalyzer } from "@/components/eligibility/EligibilityAnalyzer"
import { DynamicWizard, WizardData } from "@/components/eligibility/DynamicWizard"
import { saveUserProfile, getUserProfile } from "@/lib/utils"
import { logActivity, addNotification } from "@/lib/activity"

export default function EligibilityPage() {
  const router = useRouter()
  const [formData, setFormData] = useState<Partial<WizardData>>({})
  const [showResults, setShowResults] = useState(false)
  const [allSchemes, setAllSchemes] = useState<Scheme[]>([])
  const [filteredSchemes, setFilteredSchemes] = useState<Scheme[]>([])

  const relatedSchemes = useMemo(() => {
    if (!formData || allSchemes.length === 0) return []

    const profileOccupation = formData.occupation?.toString().toLowerCase().trim() || ""
    const profileCategory = formData.category?.toString().toLowerCase().trim() || ""
    const profileState = formData.state?.toString().toLowerCase().trim() || ""
    const eligibleIds = new Set(filteredSchemes.map((scheme) => scheme.id))

    const scored = allSchemes
      .filter((scheme) => !eligibleIds.has(scheme.id))
      .map((scheme) => {
        const lowerTargetGroup = (scheme.targetGroup || []).map((group) => group.toLowerCase())
        let score = 0

        if (profileCategory && scheme.category.toLowerCase() === profileCategory) {
          score += 4
        }

        if (profileOccupation && lowerTargetGroup.some((group) => group.includes(profileOccupation))) {
          score += 3
        }

        if (profileCategory && lowerTargetGroup.some((group) => group.includes(profileCategory))) {
          score += 2
        }

        if (profileState && Array.isArray(scheme.states) && scheme.states.some((state) => state.toLowerCase() === profileState)) {
          score += 1
        }

        return { scheme, score }
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((item) => item.scheme)

    return scored
  }, [allSchemes, filteredSchemes, formData])

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/login")
    }
    
    // Load schemes
    schemeService.getAllSchemes().then(setAllSchemes)
  }, [router])

  const handleWizardComplete = async (data: WizardData) => {
    setFormData(data)
    try {
      saveUserProfile(data)
      const filtered = await schemeService.checkEligibility(data)
      setFilteredSchemes(filtered)
      setShowResults(true)
      logActivity("eligibility_checked", "Profile eligibility check")
      
      if (filtered.length > 0) {
        addNotification({
          type: "eligible_scheme",
          title: "Eligible Schemes Found",
          description: `${filtered.length} scheme${filtered.length === 1 ? "" : "s"} match your profile.`,
        })
      }
    } catch (err) {
      console.error("Failed to query eligibility check API:", err)
    }
  }

  const handleReset = () => {
    setFormData({})
    saveUserProfile(null)
    setShowResults(false)
    setFilteredSchemes(allSchemes)
    localStorage.removeItem("wizard_progress")
    window.location.reload()
  }

  // Identify missing fields for "Missing Information" prompt
  const identifyMissingInfo = () => {
    const missing = []
    if (!formData.disability) missing.push("disability status")
    if (!formData.minority) missing.push("minority status")
    if (!formData.income && !formData.familyIncome && !formData.annualIncome) missing.push("income details")
    
    if (missing.length === 0) return null
    return `If you provide your ${missing[0]}, we can check more schemes for you.`
  }

  const missingInfoText = identifyMissingInfo()

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-border bg-gradient-to-b from-primary/5 to-background">
          <div className="container mx-auto px-4 py-12 md:py-16">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="secondary" className="mb-4">
                <Sparkles className="mr-2 h-3 w-3" />
                AI-Powered Eligibility Check
              </Badge>
              <h1 className="mb-4 text-3xl font-bold md:text-4xl">
                Find Schemes You Qualify For
              </h1>
              <p className="text-muted-foreground">
                Answer a few quick questions and our AI will find government schemes 
                that match your eligibility criteria.
              </p>
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 py-12">
          {!showResults ? (
            <div className="max-w-2xl mx-auto">
              <DynamicWizard onComplete={handleWizardComplete} />
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex justify-between items-center bg-primary/5 p-6 rounded-xl border border-primary/20">
                <div>
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <CheckCircle2 className="text-green-500 h-6 w-6" />
                    You qualify for {filteredSchemes.length} schemes
                  </h2>
                  <p className="text-muted-foreground mt-1">Based on the details you provided.</p>
                </div>
                <button onClick={handleReset} className="text-sm font-medium text-primary hover:underline">
                  Start Over
                </button>
              </div>

              {missingInfoText && (
                <div className="flex items-start gap-3 bg-amber-500/10 text-amber-600 p-4 rounded-lg border border-amber-500/20">
                  <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold">Missing Information</h4>
                    <p className="text-sm mt-1">{missingInfoText}</p>
                  </div>
                </div>
              )}

              <EligibilityAnalyzer formData={formData as any} totalSchemesFound={filteredSchemes.length} />

              {filteredSchemes.length > 0 ? (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-bold mb-4">Eligible Schemes</h3>
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                      {filteredSchemes.map((scheme) => (
                        <SchemeCard key={scheme.id} scheme={scheme} />
                      ))}
                    </div>
                  </div>

                  {relatedSchemes.length > 0 && (
                    <div className="pt-6">
                      <h3 className="text-xl font-bold mb-4 text-muted-foreground">Related Schemes</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        These schemes are related to your profile or interest area, but may require additional eligibility checks.
                      </p>
                      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {relatedSchemes.map((scheme) => (
                          <SchemeCard key={scheme.id} scheme={scheme} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-border/40 bg-card/50 p-8 text-center">
                  <h3 className="text-xl font-semibold">No eligible schemes found yet</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    We couldn&apos;t find any schemes that strictly match your profile at the moment. You can still review related schemes that may be relevant.
                  </p>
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
