"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { SchemeCard } from "@/components/scheme-card"
import { states, categories, occupations, educationLevels } from "@/lib/data"
import { Scheme } from "@/types/scheme"
import { schemeService } from "@/services/schemeService"
import { Search, Filter, Sparkles } from "lucide-react"
import { EligibilityAnalyzer } from "@/components/eligibility/EligibilityAnalyzer"

import { saveUserProfile, getUserProfile } from "@/lib/utils"
import { logActivity, addNotification } from "@/lib/activity"

export default function EligibilityPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    age: "",
    gender: "",
    state: "",
    occupation: "",
    income: "",
    category: "",
    education: "",
  })
  const [showResults, setShowResults] = useState(false)
  const [allSchemes, setAllSchemes] = useState<Scheme[]>([])
  const [filteredSchemes, setFilteredSchemes] = useState<Scheme[]>([])

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/login")
    }
    
    // Load schemes
    schemeService.getAllSchemes().then(setAllSchemes)

    const loadProfile = () => {
      const parsed = getUserProfile()
      if (parsed) {
            setFormData(prev => ({
              ...prev,
              age: parsed.age !== undefined && parsed.age !== null ? String(parsed.age) : "",
              gender: parsed.gender || "",
              state: parsed.state || "",
              occupation: parsed.occupation || "",
              income: parsed.income !== undefined && parsed.income !== null ? String(parsed.income) : "",
              category: parsed.category || "",
            education: parsed.education || "",
          }))
        }
    }

    loadProfile()

    const handleProfileUpdate = () => {
      loadProfile()
    }
    window.addEventListener("profileUpdated", handleProfileUpdate)
    return () => {
      window.removeEventListener("profileUpdated", handleProfileUpdate)
    }
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      // Save profile to localStorage for use in explains/recommends
      saveUserProfile(formData)
      const filtered = await schemeService.checkEligibility(formData)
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
      const filled = Object.values(formData).filter((v) => v !== "").length
      if (filled < 7) {
        addNotification({
          type: "profile_completion",
          title: "Profile Completion Reminder",
          description: `Your profile is ${Math.round((filled / 7) * 100)}% complete. Add more details for better matches.`,
        })
      }
    } catch (err) {
      console.error("Failed to query eligibility check API:", err)
    }
  }

  const handleReset = () => {
    const cleared = {
      age: "",
      gender: "",
      state: "",
      occupation: "",
      income: "",
      category: "",
      education: "",
    }
    setFormData(cleared)
    saveUserProfile(null)
    setShowResults(false)
    setFilteredSchemes(allSchemes)
  }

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
                Enter your details below and our AI will find government schemes 
                that match your eligibility criteria.
              </p>
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 py-12">
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Form Section */}
            <div className="lg:col-span-1">
              <Card className="sticky top-20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Filter className="h-5 w-5" />
                    Your Details
                  </CardTitle>
                  <CardDescription>
                    Fill in your information to check eligibility
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="age">Age</Label>
                      <Input
                        id="age"
                        type="number"
                        placeholder="Enter your age"
                        value={formData.age}
                        onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="gender">Gender</Label>
                      <Select
                        value={formData.gender}
                        onValueChange={(value) => setFormData({ ...formData, gender: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="state">State</Label>
                      <Select
                        value={formData.state}
                        onValueChange={(value) => setFormData({ ...formData, state: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select state" />
                        </SelectTrigger>
                        <SelectContent>
                          {states.map((state) => (
                            <SelectItem key={state} value={state}>
                              {state}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="occupation">Occupation</Label>
                      <Select
                        value={formData.occupation}
                        onValueChange={(value) => setFormData({ ...formData, occupation: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select occupation" />
                        </SelectTrigger>
                        <SelectContent>
                          {occupations.map((occupation) => (
                            <SelectItem key={occupation} value={occupation}>
                              {occupation}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="income">Annual Income (Rs.)</Label>
                      <Input
                        id="income"
                        type="number"
                        placeholder="Enter annual income"
                        value={formData.income}
                        onChange={(e) => setFormData({ ...formData, income: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="category">Category</Label>
                      <Select
                        value={formData.category}
                        onValueChange={(value) => setFormData({ ...formData, category: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="education">Education Level</Label>
                      <Select
                        value={formData.education}
                        onValueChange={(value) => setFormData({ ...formData, education: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select education" />
                        </SelectTrigger>
                        <SelectContent>
                          {educationLevels.map((level) => (
                            <SelectItem key={level} value={level}>
                              {level}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex gap-2 pt-4">
                      <Button type="submit" className="flex-1 gap-2">
                        <Search className="h-4 w-4" />
                        Check Eligibility
                      </Button>
                      <Button type="button" variant="outline" onClick={handleReset}>
                        Reset
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-2">
              {showResults ? (
                <div className="space-y-8">
                  {/* Dashboard Analyzer */}
                  <EligibilityAnalyzer formData={formData} totalSchemesFound={filteredSchemes.length} />

                  {/* Scheme Cards */}
                  <div className="grid gap-6 md:grid-cols-2">
                    {filteredSchemes.map((scheme) => (
                      <SchemeCard key={scheme.id} scheme={scheme} />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-muted">
                    <Search className="h-10 w-10 text-muted-foreground" />
                  </div>
                  <h3 className="mb-2 text-xl font-semibold">Enter Your Details</h3>
                  <p className="max-w-md text-muted-foreground">
                    Fill out the form on the left to discover government schemes 
                    that match your eligibility criteria.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
