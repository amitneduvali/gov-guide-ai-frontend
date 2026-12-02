"use client"

import React, { useState, useEffect } from "react"
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem as RadixSelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { saveUserProfile, getUserProfile } from "@/lib/utils"
import { API_BASE_URL } from "@/services/api"
import { User, Users, Sparkles, AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react"

interface WhatIfModalProps {
  profile?: any
}

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi", "Jammu & Kashmir"
]

export default function WhatIfModal({ profile: propProfile }: WhatIfModalProps) {
  const [open, setOpen] = useState(false)
  const [targetType, setTargetType] = useState<"myself" | "someone_else">("myself")

  // Logged-in / current user profile
  const [currentProfile, setCurrentProfile] = useState<any>({})

  // "Myself" simulation state
  const [income, setIncome] = useState<string>("")
  const [age, setAge] = useState<string>("")
  const [stateVal, setStateVal] = useState<string>("")
  const [gender, setGender] = useState<string>("")
  const [education, setEducation] = useState<string>("")
  const [occupation, setOccupation] = useState<string>("")
  const [socialCategory, setSocialCategory] = useState<string>("")
  const [disability, setDisability] = useState<boolean>(false)
  const [selectedField, setSelectedField] = useState<string | null>(null)

  // "Someone else" temporary scenario state
  const [otherRelation, setOtherRelation] = useState<string>("Family Member")
  const [otherAge, setOtherAge] = useState<string>("")
  const [otherGender, setOtherGender] = useState<string>("Male")
  const [otherState, setOtherState] = useState<string>("Andhra Pradesh")
  const [otherOccupation, setOtherOccupation] = useState<string>("Farmer")
  const [otherIncome, setOtherIncome] = useState<string>("100000")
  const [otherCategory, setOtherCategory] = useState<string>("General")
  const [otherEducation, setOtherEducation] = useState<string>("Graduate")
  const [otherDisability, setOtherDisability] = useState<boolean>(false)

  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any | null>(null)

  useEffect(() => {
    if (open) {
      const active = propProfile || getUserProfile() || {}
      setCurrentProfile(active)
      setIncome(active.income ? String(active.income) : "")
      setAge(active.age ? String(active.age) : "")
      setStateVal(active.state ? String(active.state) : "")
      setGender(active.gender ? String(active.gender) : "")
      setEducation(active.education ? String(active.education) : "")
      setOccupation(active.occupation ? String(active.occupation) : "")
      setSocialCategory(active.category || active.social_category || "")
      setDisability(Boolean(active.disability))
      setSelectedField(null)
      setResult(null)
    }
  }, [open, propProfile])

  const fields = ["income", "age", "education", "state", "gender", "occupation", "category", "disability"]

  const buildChangesForMyself = () => {
    const changes: any = {}
    if (selectedField === "income" && String(income || "") !== String(currentProfile.income || "")) {
      changes.income = Number(income) || income
    }
    if (selectedField === "age" && String(age || "") !== String(currentProfile.age || "")) {
      changes.age = Number(age) || age
    }
    if (selectedField === "state" && String(stateVal || "") !== String(currentProfile.state || "")) {
      changes.state = stateVal
    }
    if (selectedField === "gender" && String(gender || "") !== String(currentProfile.gender || "")) {
      changes.gender = gender
    }
    if (selectedField === "education" && String(education || "") !== String(currentProfile.education || "")) {
      changes.education = education
    }
    if (selectedField === "occupation" && String(occupation || "") !== String(currentProfile.occupation || "")) {
      changes.occupation = occupation
    }
    if (selectedField === "category" && String(socialCategory || "") !== String(currentProfile.category || currentProfile.social_category || "")) {
      changes.category = socialCategory
    }
    if (selectedField === "disability" && Boolean(disability) !== Boolean(currentProfile.disability)) {
      changes.disability = disability
    }
    return changes
  }

  const runSimulation = async (overrideChanges?: any) => {
    setLoading(true)
    setResult(null)

    try {
      let reqProfile: any = {}
      let reqChanges: any = {}

      if (targetType === "myself") {
        reqProfile = currentProfile
        reqChanges = overrideChanges ?? buildChangesForMyself()
        if (!reqChanges || Object.keys(reqChanges).length === 0) {
          setLoading(false)
          return
        }
      } else {
        // Someone else: temporary blank base, changes contains the person's complete attributes
        reqProfile = {}
        reqChanges = {
          age: Number(otherAge) || (otherAge ? otherAge : 45),
          gender: otherGender,
          state: otherState,
          occupation: otherOccupation,
          income: Number(otherIncome) || 0,
          category: otherCategory,
          education: otherEducation,
          disability: otherDisability,
        }
      }

      const resp = await fetch(`${API_BASE_URL}/schemes/what-if`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: reqProfile, changes: reqChanges }),
      })

      if (!resp.ok) {
        throw new Error(`Simulation failed with status: ${resp.status}`)
      }

      const data = await resp.json()
      setResult(data)
    } catch (err: any) {
      console.error("Simulation error:", err)
      setResult({ status: "error", message: err?.message || "Simulation failed. Please try again." })
    } finally {
      setLoading(false)
    }
  }

  const applyChangeToProfile = () => {
    if (targetType !== "myself" || !result) return
    const confirmed = window.confirm("Apply these simulated changes to your saved profile? This will update your profile.")
    if (!confirmed) return
    const hypothetical = result.data?.hypothetical_profile || buildChangesForMyself()
    saveUserProfile(hypothetical)
    window.dispatchEvent(new Event("profileUpdated"))
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          className="rounded-lg font-semibold"
          onClick={(e) => {
            e.stopPropagation()
          }}
        >
          Explore Your Options
        </Button>
      </DialogTrigger>

      <DialogContent
        className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto p-5 sm:max-w-[min(94vw,74rem)] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary">
            <Sparkles className="h-5 w-5" />
            <DialogTitle className="text-xl font-bold">Explore Your Options</DialogTitle>
          </div>
          <DialogDescription>
            Simulate hypothetical scenarios to see how different profiles qualify for government schemes. Deterministic evaluation by Python EligibilityService.
          </DialogDescription>
        </DialogHeader>

        {/* Step 1: Who are you checking? Choice Selector */}
        <div className="mt-2 rounded-xl border border-border/50 bg-muted/20 p-4">
          <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Who are you checking?
          </Label>
          <div className="mt-2.5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setTargetType("myself")
                setResult(null)
              }}
              className={`flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-all ${
                targetType === "myself"
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border/60 bg-background hover:bg-muted"
              }`}
            >
              <User className="h-4 w-4" />
              Myself (Current Profile)
            </button>
            <button
              type="button"
              onClick={() => {
                setTargetType("someone_else")
                setResult(null)
              }}
              className={`flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-all ${
                targetType === "someone_else"
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border/60 bg-background hover:bg-muted"
              }`}
            >
              <Users className="h-4 w-4" />
              Someone Else (Temporary Scenario)
            </button>
          </div>
        </div>

        {/* CONTENT FOR "MYSELF" */}
        {targetType === "myself" && (
          <div className="mt-4 grid grid-cols-1 gap-5 py-2 md:grid-cols-[minmax(0,1fr)_minmax(17rem,1.15fr)_minmax(0,1fr)]">
            {/* Left: Current profile summary */}
            <div className="col-span-1 rounded-lg border border-border/30 bg-background/60 p-4">
              <div className="flex items-center justify-between border-b border-border/30 pb-2">
                <span className="text-sm font-semibold">Your Current Profile</span>
                <Badge variant="outline" className="text-xs">Saved</Badge>
              </div>
              <dl className="mt-3 grid grid-cols-1 gap-2.5 text-sm text-muted-foreground">
                <div className="flex items-start justify-between gap-4">
                  <dt>Income</dt>
                  <dd className="max-w-[65%] text-right font-medium text-foreground">
                    {currentProfile.income ? `₹${new Intl.NumberFormat("en-IN").format(Number(currentProfile.income))}` : "—"}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt>Age</dt>
                  <dd className="max-w-[65%] text-right font-medium text-foreground">{currentProfile.age ?? "—"}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt>Gender</dt>
                  <dd className="max-w-[65%] text-right font-medium text-foreground">{currentProfile.gender ?? "—"}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt>Education</dt>
                  <dd className="max-w-[65%] text-right font-medium text-foreground">{currentProfile.education ?? "—"}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt>State</dt>
                  <dd className="max-w-[65%] text-right font-medium text-foreground">{currentProfile.state ?? "—"}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt>Occupation</dt>
                  <dd className="max-w-[65%] text-right font-medium text-foreground">{currentProfile.occupation ?? "—"}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt>Category</dt>
                  <dd className="max-w-[65%] text-right font-medium text-foreground">
                    {currentProfile.category ?? currentProfile.social_category ?? "—"}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt>Disability</dt>
                  <dd className="max-w-[65%] text-right font-medium text-foreground">{currentProfile.disability ? "Yes" : "No"}</dd>
                </div>
              </dl>
            </div>

            {/* Middle: Controls */}
            <div className="rounded-lg border border-border/30 bg-background/60 p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">Change a Field</div>
                  <div className="text-xs text-muted-foreground">Select a single field to simulate a hypothetical change</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedField(null)}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Reset
                </button>
              </div>

              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {fields.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSelectedField(selectedField === f ? null : f)}
                      className={`min-h-9 rounded-md border px-2 py-1.5 text-xs font-semibold capitalize transition-colors ${
                        selectedField === f ? "bg-primary text-primary-foreground" : "bg-background/60 hover:bg-muted"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                {/* Selected field control */}
                <div className="mt-4 pt-2">
                  {selectedField === null && (
                    <div className="rounded-lg border border-dashed border-border/50 p-4 text-center text-xs text-muted-foreground">
                      Select a field above, or click a quick scenario below.
                    </div>
                  )}

                  {selectedField === "income" && (
                    <div className="space-y-2">
                      <Label>Simulated Annual Income (₹)</Label>
                      <Input
                        type="number"
                        placeholder="e.g. 250000"
                        value={income}
                        onChange={(e) => setIncome(e.target.value)}
                      />
                    </div>
                  )}

                  {selectedField === "age" && (
                    <div className="space-y-2">
                      <Label>Simulated Age</Label>
                      <Input
                        type="number"
                        placeholder="e.g. 21"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                      />
                    </div>
                  )}

                  {selectedField === "state" && (
                    <div className="space-y-2">
                      <Label>Simulated State</Label>
                      <Select value={stateVal || undefined} onValueChange={(val) => setStateVal(val)}>
                        <SelectTrigger className="w-full"><SelectValue placeholder="Select state" /></SelectTrigger>
                        <SelectContent>
                          {INDIAN_STATES.map((s) => (
                            <RadixSelectItem key={s} value={s}>{s}</RadixSelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {selectedField === "gender" && (
                    <div className="space-y-2">
                      <Label>Simulated Gender</Label>
                      <Select value={gender || undefined} onValueChange={(val) => setGender(val)}>
                        <SelectTrigger className="w-full"><SelectValue placeholder="Select gender" /></SelectTrigger>
                        <SelectContent>
                          <RadixSelectItem value="Male">Male</RadixSelectItem>
                          <RadixSelectItem value="Female">Female</RadixSelectItem>
                          <RadixSelectItem value="Other">Other</RadixSelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {selectedField === "education" && (
                    <div className="space-y-2">
                      <Label>Simulated Education</Label>
                      <Select value={education || undefined} onValueChange={(val) => setEducation(val)}>
                        <SelectTrigger className="w-full"><SelectValue placeholder="Select education" /></SelectTrigger>
                        <SelectContent>
                          <RadixSelectItem value="10th">10th Pass</RadixSelectItem>
                          <RadixSelectItem value="12th">12th Pass</RadixSelectItem>
                          <RadixSelectItem value="Graduate">Graduate</RadixSelectItem>
                          <RadixSelectItem value="Postgraduate">Postgraduate</RadixSelectItem>
                          <RadixSelectItem value="Diploma">Diploma</RadixSelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {selectedField === "occupation" && (
                    <div className="space-y-2">
                      <Label>Simulated Occupation</Label>
                      <Select value={occupation || undefined} onValueChange={(val) => setOccupation(val)}>
                        <SelectTrigger className="w-full"><SelectValue placeholder="Select occupation" /></SelectTrigger>
                        <SelectContent>
                          <RadixSelectItem value="Farmer">Farmer</RadixSelectItem>
                          <RadixSelectItem value="Student">Student</RadixSelectItem>
                          <RadixSelectItem value="Business">Business</RadixSelectItem>
                          <RadixSelectItem value="Salaried">Salaried</RadixSelectItem>
                          <RadixSelectItem value="Unemployed">Unemployed</RadixSelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {selectedField === "category" && (
                    <div className="space-y-2">
                      <Label>Simulated Social Category</Label>
                      <Select value={socialCategory || undefined} onValueChange={(val) => setSocialCategory(val)}>
                        <SelectTrigger className="w-full"><SelectValue placeholder="Select category" /></SelectTrigger>
                        <SelectContent>
                          <RadixSelectItem value="General">General</RadixSelectItem>
                          <RadixSelectItem value="OBC">OBC</RadixSelectItem>
                          <RadixSelectItem value="SC">SC</RadixSelectItem>
                          <RadixSelectItem value="ST">ST</RadixSelectItem>
                          <RadixSelectItem value="EWS">EWS</RadixSelectItem>
                          <RadixSelectItem value="Minority">Minority</RadixSelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {selectedField === "disability" && (
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <Label>Person with Disability (PwD)</Label>
                        <p className="text-xs text-muted-foreground">Simulate eligibility for disability welfare schemes</p>
                      </div>
                      <Switch checked={disability} onCheckedChange={(v) => setDisability(Boolean(v))} />
                    </div>
                  )}
                </div>

                {/* Scenario shortcuts */}
                <div className="mt-4 pt-3 border-t border-border/30">
                  <div className="text-xs font-semibold text-muted-foreground mb-2">Quick Scenarios:</div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="px-2.5 py-1 rounded-md border bg-muted/20 text-xs hover:bg-muted"
                      onClick={() => {
                        setSelectedField("income")
                        setIncome("150000")
                        runSimulation({ income: 150000 })
                      }}
                    >
                      Income drops to ₹1.5 Lakh
                    </button>
                    <button
                      type="button"
                      className="px-2.5 py-1 rounded-md border bg-muted/20 text-xs hover:bg-muted"
                      onClick={() => {
                        setSelectedField("occupation")
                        setOccupation("Farmer")
                        runSimulation({ occupation: "Farmer" })
                      }}
                    >
                      Change to Farmer
                    </button>
                    <button
                      type="button"
                      className="px-2.5 py-1 rounded-md border bg-muted/20 text-xs hover:bg-muted"
                      onClick={() => {
                        setSelectedField("education")
                        setEducation("Graduate")
                        runSimulation({ education: "Graduate" })
                      }}
                    >
                      Complete Graduation
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Simulation Results */}
            <div className="rounded-lg border border-border/30 bg-background/60 p-4 sm:p-5 flex flex-col justify-between">
              <div>
                <div className="text-sm font-semibold">Simulation Output</div>
                <p className="text-xs text-muted-foreground mt-0.5">Eligibility changes based on your hypothetical parameter.</p>

                <div className="mt-4">
                  <Button
                    onClick={() => runSimulation()}
                    disabled={loading || selectedField === null}
                    className="w-full gap-2 font-semibold"
                  >
                    {loading ? "Evaluating Schemes..." : "Run Simulation"}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>

                {result && (
                  <div className="mt-4">
                    {result.status !== "success" ? (
                      <div className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
                        {result.message || "Simulation failed."}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                          <div className="text-xs font-semibold uppercase text-muted-foreground">Eligible Schemes</div>
                          <div className="mt-1 text-2xl font-bold text-foreground">
                            {result.data.before.eligible_count} →{" "}
                            <span className="text-primary">{result.data.after.eligible_count}</span>
                          </div>
                        </div>

                        {result.data.newly_eligible?.length > 0 && (
                          <div className="space-y-2">
                            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                              +{result.data.newly_eligible.length} Newly Unlocked Schemes:
                            </div>
                            <ul className="max-h-40 space-y-1.5 overflow-y-auto pr-1 text-xs">
                              {result.data.newly_eligible.map((item: any) => (
                                <li key={item.key} className="rounded border bg-card p-2">
                                  <div className="font-semibold text-foreground">
                                    {item.scheme?.scheme_name || item.scheme?.title || item.key}
                                  </div>
                                  <div className="text-[11px] text-muted-foreground mt-0.5">
                                    {item.previous_rejection_reasons?.[0] || "Eligibility satisfied"}
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {result && result.status === "success" && (
                <div className="mt-4 pt-3 border-t border-border/30">
                  <Button variant="outline" size="sm" onClick={applyChangeToProfile} className="w-full text-xs">
                    Apply this change to my permanent profile
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* CONTENT FOR "SOMEONE ELSE" */}
        {targetType === "someone_else" && (
          <div className="mt-4 space-y-5">
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                <strong>Temporary Scenario Mode:</strong> You are checking eligibility for someone else (e.g. parent, spouse, child). This will <strong>not</strong> modify or overwrite your personal profile.
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
              <div>
                <Label className="text-xs">Checking For</Label>
                <Select value={otherRelation} onValueChange={setOtherRelation}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <RadixSelectItem value="Father">Father</RadixSelectItem>
                    <RadixSelectItem value="Mother">Mother</RadixSelectItem>
                    <RadixSelectItem value="Spouse">Spouse</RadixSelectItem>
                    <RadixSelectItem value="Child">Child / Student</RadixSelectItem>
                    <RadixSelectItem value="Friend">Friend / Other</RadixSelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Age</Label>
                <Input
                  type="number"
                  placeholder="e.g. 58"
                  value={otherAge}
                  onChange={(e) => setOtherAge(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label className="text-xs">Gender</Label>
                <Select value={otherGender} onValueChange={setOtherGender}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <RadixSelectItem value="Male">Male</RadixSelectItem>
                    <RadixSelectItem value="Female">Female</RadixSelectItem>
                    <RadixSelectItem value="Other">Other</RadixSelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">State</Label>
                <Select value={otherState} onValueChange={setOtherState}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {INDIAN_STATES.map((s) => (
                      <RadixSelectItem key={s} value={s}>{s}</RadixSelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Occupation</Label>
                <Select value={otherOccupation} onValueChange={setOtherOccupation}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <RadixSelectItem value="Farmer">Farmer</RadixSelectItem>
                    <RadixSelectItem value="Student">Student</RadixSelectItem>
                    <RadixSelectItem value="Business">Business</RadixSelectItem>
                    <RadixSelectItem value="Salaried">Salaried</RadixSelectItem>
                    <RadixSelectItem value="Unemployed">Unemployed</RadixSelectItem>
                    <RadixSelectItem value="Retired">Retired</RadixSelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Annual Family Income (₹)</Label>
                <Input
                  type="number"
                  placeholder="e.g. 150000"
                  value={otherIncome}
                  onChange={(e) => setOtherIncome(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label className="text-xs">Social Category</Label>
                <Select value={otherCategory} onValueChange={setOtherCategory}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <RadixSelectItem value="General">General</RadixSelectItem>
                    <RadixSelectItem value="OBC">OBC</RadixSelectItem>
                    <RadixSelectItem value="SC">SC</RadixSelectItem>
                    <RadixSelectItem value="ST">ST</RadixSelectItem>
                    <RadixSelectItem value="EWS">EWS</RadixSelectItem>
                    <RadixSelectItem value="Minority">Minority</RadixSelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Education</Label>
                <Select value={otherEducation} onValueChange={setOtherEducation}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <RadixSelectItem value="No formal education">No formal</RadixSelectItem>
                    <RadixSelectItem value="10th">10th Pass</RadixSelectItem>
                    <RadixSelectItem value="12th">12th Pass</RadixSelectItem>
                    <RadixSelectItem value="Graduate">Graduate</RadixSelectItem>
                    <RadixSelectItem value="Postgraduate">Postgraduate</RadixSelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/40 bg-muted/10 p-3">
              <div>
                <Label className="text-sm font-semibold">Person with Disability (PwD)?</Label>
                <p className="text-xs text-muted-foreground">Does this person hold a disability certificate?</p>
              </div>
              <Switch checked={otherDisability} onCheckedChange={(v) => setOtherDisability(Boolean(v))} />
            </div>

            <div className="flex justify-end gap-3">
              <Button onClick={() => runSimulation()} disabled={loading} className="gap-2 font-semibold">
                {loading ? "Evaluating Schemes..." : `Check Schemes for ${otherRelation}`}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            {/* Someone else Results */}
            {result && (
              <div className="mt-4 rounded-xl border border-border/50 bg-background/80 p-5">
                {result.status !== "success" ? (
                  <div className="text-sm text-destructive">{result.message || "Evaluation failed."}</div>
                ) : (
                  <div>
                    <div className="flex items-center gap-2 text-base font-bold text-foreground">
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      Results for {otherRelation} ({otherOccupation}, {otherState}, Age {otherAge || "45"})
                    </div>
                    <div className="mt-2 text-sm text-muted-foreground">
                      Found <strong className="text-foreground">{result.data.after.eligible_count}</strong> matching schemes under deterministic criteria.
                    </div>

                    {result.data.newly_eligible?.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Top Qualifying Schemes:</div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {result.data.newly_eligible.slice(0, 6).map((item: any) => (
                            <div key={item.key} className="rounded-lg border border-border/40 bg-card p-3 shadow-sm">
                              <p className="font-semibold text-sm text-foreground">
                                {item.scheme?.scheme_name || item.scheme?.title || item.key}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                {item.scheme?.shortDescription || item.scheme?.description || "Government welfare assistance."}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
