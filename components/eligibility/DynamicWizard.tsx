"use client"

import { AnimatePresence, motion } from "framer-motion"
import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, HelpCircle, RotateCcw, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { categories, educationLevels, occupations, states } from "@/lib/data"
import { getUserProfile } from "@/lib/utils"

export type WizardData = {
  goal?: string
  goalText?: string
  intent?: string
  fieldOfInterest?: string
  requested_category?: string
  age?: string
  gender?: string
  state?: string
  occupation?: string
  education?: string
  course?: string
  currentYear?: string
  familyIncome?: string
  category?: string
  ownLand?: string
  farmSize?: string
  irrigationType?: string
  crop?: string
  annualIncome?: string
  income?: string
  businessRegistered?: string
  msme?: string
  turnover?: string
  startup?: string
  pensionStatus?: string
  school?: string
  studentClass?: string
  girlChild?: string
  disability?: string
  minority?: string
  guardianIncome?: string
}

type Question = {
  id: keyof WizardData
  label: string
  type: "number" | "select" | "text" | "goal"
  isOptional?: boolean
  optionalReason?: string
  options?: { label: string; value: string }[]
  placeholder?: string
}

const QUESTIONS: Record<string, Question> = {
  goal: { id: "goal", label: "What are you looking for today?", type: "goal" },
  age: { id: "age", label: "What is your age?", type: "number", placeholder: "e.g. 25" },
  gender: {
    id: "gender",
    label: "What is your gender?",
    type: "select",
    options: [
      { label: "Male", value: "male" },
      { label: "Female", value: "female" },
      { label: "Other", value: "other" }
    ]
  },
  state: {
    id: "state",
    label: "Which state do you live in?",
    type: "select",
    options: states.map((s) => ({ label: s, value: s }))
  },
  occupation: {
    id: "occupation",
    label: "What is your current occupation?",
    type: "select",
    options: [
      ...occupations.map((o) => ({ label: o, value: o })),
      { label: "Homemaker", value: "homemaker" },
      { label: "Other", value: "other" }
    ]
  },
  education: {
    id: "education",
    label: "What is your current education level?",
    type: "select",
    isOptional: true,
    optionalReason: "Optional unless required by the selected scheme/category.",
    options: educationLevels.map((e) => ({ label: e, value: e }))
  },
  course: {
    id: "course",
    label: "What is your course or field of study?",
    type: "text",
    isOptional: true,
    optionalReason: "Optional — helps match course-specific scholarships.",
    placeholder: "e.g. Engineering, Arts, Medicine"
  },
  currentYear: {
    id: "currentYear",
    label: "Which year are you currently in?",
    type: "text",
    isOptional: true,
    optionalReason: "Optional — helps match year-specific benefits.",
    placeholder: "e.g. 2nd year"
  },
  familyIncome: {
    id: "familyIncome",
    label: "What is your annual family income?",
    type: "number",
    isOptional: true,
    optionalReason: "Optional — helps identify income-based schemes.",
    placeholder: "e.g. 250000"
  },
  annualIncome: {
    id: "annualIncome",
    label: "What is your annual household income?",
    type: "number",
    isOptional: true,
    optionalReason: "Optional — helps identify income-based schemes.",
    placeholder: "e.g. 200000"
  },
  category: {
    id: "category",
    label: "Which social category do you belong to?",
    type: "select",
    isOptional: true,
    optionalReason: "Optional — may affect eligibility for category-specific schemes.",
    options: categories.map((c) => ({ label: c, value: c }))
  },
  ownLand: {
    id: "ownLand",
    label: "Do you own agricultural land?",
    type: "select",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  farmSize: {
    id: "farmSize",
    label: "What is your farm size (in acres)?",
    type: "number",
    isOptional: true,
    optionalReason: "Optional — helps determine landholding-based support.",
    placeholder: "e.g. 2.5"
  },
  irrigationType: {
    id: "irrigationType",
    label: "What is your irrigation type?",
    type: "select",
    isOptional: true,
    optionalReason: "Optional — used for agriculture schemes tied to water access.",
    options: [
      { label: "Rainfed", value: "rainfed" },
      { label: "Irrigated", value: "irrigated" },
      { label: "Mixed", value: "mixed" }
    ]
  },
  crop: {
    id: "crop",
    label: "What is your primary crop?",
    type: "text",
    isOptional: true,
    optionalReason: "Optional — helps match crop-specific support and insurance.",
    placeholder: "e.g. Wheat, Rice, Cotton"
  },
  businessRegistered: {
    id: "businessRegistered",
    label: "Is your business registered?",
    type: "select",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  startup: {
    id: "startup",
    label: "Is this a startup or new business?",
    type: "select",
    isOptional: true,
    optionalReason: "Optional — helps identify startup incubation and seed funding.",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  msme: {
    id: "msme",
    label: "Are you registered as an MSME (Udyam)?",
    type: "select",
    isOptional: true,
    optionalReason: "Optional — unlocks dedicated MSME credit support and subsidies.",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  turnover: {
    id: "turnover",
    label: "What is your annual business turnover?",
    type: "number",
    isOptional: true,
    optionalReason: "Optional — helps identify turnover-based loan schemes.",
    placeholder: "e.g. 1500000"
  },
  pensionStatus: {
    id: "pensionStatus",
    label: "Do you currently receive a pension?",
    type: "select",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  school: { id: "school", label: "Name of your school / college?", type: "text", placeholder: "e.g. Government High School" },
  studentClass: { id: "studentClass", label: "Which class are you studying in?", type: "text", placeholder: "e.g. 10th or 12th" },
  girlChild: {
    id: "girlChild",
    label: "Are you applying for a girl child benefit?",
    type: "select",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  disability: {
    id: "disability",
    label: "Do you have any disability?",
    type: "select",
    isOptional: true,
    optionalReason: "Optional — helps identify disability-specific schemes.",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  minority: {
    id: "minority",
    label: "Do you belong to a minority community?",
    type: "select",
    isOptional: true,
    optionalReason: "Optional — may affect eligibility for category-specific schemes.",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  guardianIncome: {
    id: "guardianIncome",
    label: "What is your guardian's annual income?",
    type: "number",
    isOptional: true,
    optionalReason: "Optional — needed to assess family support eligibility for minors.",
    placeholder: "e.g. 300000"
  }
}

interface DynamicWizardProps {
  onComplete: (data: WizardData) => void
  initialValues?: Partial<WizardData>
}

const GOAL_OPTIONS = [
  { id: "healthcare", label: "🏥 Healthcare", category: "Healthcare" },
  { id: "education", label: "🎓 Scholarships / Education", category: "Education" },
  { id: "agriculture", label: "🚜 Agriculture Support", category: "Agriculture" },
  { id: "business", label: "💼 Business / Startup", category: "Business" },
  { id: "pension", label: "👵 Pension / Senior Citizen", category: "Pension" },
  { id: "housing", label: "🏠 Housing", category: "Housing" },
  { id: "disability", label: "♿ Disability Support", category: "Disability" },
  { id: "profile", label: "🤖 Recommend based on my profile", category: "" }
]

const QUESTION_EXPLANATIONS: Record<string, string> = {
  goal: "Describe what you need today so we can adapt the questionnaire to your situation.",
  age: "Required because many government schemes impose strict age-based eligibility limits.",
  gender: "Used to verify eligibility for gender-specific welfare programs.",
  state: "Needed because several benefits are only available in specific states.",
  occupation: "Used as an eligibility attribute for occupation-specific schemes.",
  education: "Optional unless required by the selected scheme/category.",
  course: "Optional — helps match course-specific scholarships.",
  currentYear: "Optional — used to match stage-specific scholarships.",
  familyIncome: "Optional — helps identify income-based schemes.",
  annualIncome: "Optional — helps identify income-based schemes.",
  income: "Optional — helps identify income-based schemes.",
  category: "Optional — may affect eligibility for category-specific schemes.",
  ownLand: "Needed for landholding-based agriculture and rural support schemes.",
  farmSize: "Optional — helps determine landholding-based support.",
  irrigationType: "Optional — used for agriculture schemes tied to water access.",
  crop: "Optional — helps match crop-specific support and insurance.",
  businessRegistered: "Needed to validate formal business eligibility.",
  startup: "Optional — helps identify startup incubation and seed funding.",
  msme: "Optional — unlocks dedicated MSME credit support and subsidies.",
  turnover: "Optional — helps identify turnover-based loan schemes.",
  pensionStatus: "Needed to verify access to senior citizen and pension-linked benefits.",
  disability: "Optional — helps identify disability-specific schemes.",
  minority: "Optional — may affect eligibility for category-specific schemes.",
  guardianIncome: "Optional — needed to assess family support eligibility for minors."
}

export function DynamicWizard({ onComplete, initialValues }: DynamicWizardProps) {
  const [formData, setFormData] = useState<Partial<WizardData>>(() => {
    if (initialValues && Object.keys(initialValues).length > 0) {
      return initialValues
    }
    if (typeof window !== "undefined") {
      const saved = getUserProfile()
      if (saved && typeof saved === "object") {
        return saved as Partial<WizardData>
      }
    }
    return {}
  })

  type QuestionId = keyof WizardData
  const [history, setHistory] = useState<QuestionId[]>([])
  const [currentId, setCurrentId] = useState<QuestionId>("goal")
  const [isLoaded, setIsLoaded] = useState(false)
  const [isProcessingGoal, setIsProcessingGoal] = useState(false)
  const [isReviewStage, setIsReviewStage] = useState(false)

  // ADAPTIVE QUESTION PATH DETERMINATION
  // Strictly respects explicit requested goal/category precedence
  const questionPath = useMemo(() => {
    const goalText = (formData.goal || formData.goalText || "").toLowerCase()
    const isHealthcare = /\b(health|healthcare|medical|hospital|medicine|doctor|ayushman)\b/.test(goalText)
    const isEducation = /\b(student|scholarship|college|school|education|degree|btech|diploma|study)\b/.test(goalText)
    const isFarmer = /\b(farmer|agri|agriculture|kisan|cultivator|crop|land|farm|irrigation)\b/.test(goalText)
    const isBusiness = /\b(business|startup|msme|entrepreneur|enterprise|shop|trade|self-employed)\b/.test(goalText)
    const isPension = /\b(pension|senior|retire|elderly|old age)\b/.test(goalText)
    const isHousing = /\b(housing|house|home|awas)\b/.test(goalText)
    const isDisability = /\b(disability|disabled|divyang|handicap|pwd)\b/.test(goalText)

    const path: Array<keyof WizardData> = ["goal", "age", "gender", "state"]
    const age = parseInt(formData.age || "0", 10)
    const isMinor = age > 0 && age < 18

    // If adult, ask occupation as an eligibility attribute
    if (!isMinor) {
      path.push("occupation")
    }

    if (isMinor) {
      path.push("school", "studentClass")
      if (formData.gender?.toString().toLowerCase() === "female") {
        path.push("girlChild")
      }
      path.push("guardianIncome", "disability", "minority")
      return path
    }

    // Adaptive paths based on explicit category/goal:
    if (isHealthcare) {
      path.push("annualIncome", "disability", "category")
      return path
    }

    if (isEducation) {
      path.push("education", "course", "currentYear", "familyIncome", "category", "disability")
      return path
    }

    if (isFarmer) {
      path.push("ownLand", "farmSize", "crop", "annualIncome", "category", "disability")
      return path
    }

    if (isBusiness) {
      path.push("businessRegistered", "startup", "msme", "turnover", "annualIncome", "category")
      return path
    }

    if (isHousing) {
      path.push("annualIncome", "category", "disability")
      return path
    }

    if (isPension) {
      path.push("pensionStatus", "annualIncome", "disability", "category")
      return path
    }

    if (isDisability) {
      path.push("disability", "annualIncome", "education", "category")
      return path
    }

    // Broad / General profile recommendations
    path.push("education", "annualIncome", "category", "disability")
    return path
  }, [formData.goal, formData.goalText, formData.age, formData.gender, formData.occupation])

  const answeredFieldCount = useMemo(() => {
    const relevantKeys = ["goal", "age", "gender", "state", "occupation", "education", "course", "currentYear", "familyIncome", "annualIncome", "category", "ownLand", "farmSize", "crop", "businessRegistered", "startup", "msme", "turnover", "pensionStatus", "disability", "minority", "guardianIncome", "school", "studentClass", "girlChild"]
    return relevantKeys.reduce((count, key) => {
      const value = formData[key as keyof WizardData]
      return count + (value !== undefined && value !== null && String(value).trim() !== "" ? 1 : 0)
    }, 0)
  }, [formData])

  const completionPercentage = Math.min(100, Math.round(((questionPath.indexOf(currentId) + 1) / Math.max(questionPath.length, 1)) * 100))
  const currentQuestionNumber = Math.max(1, questionPath.indexOf(currentId) + 1)
  const totalQuestions = questionPath.length

  const profileSnapshot = useMemo(() => {
    const entries = [
      { label: "Goal", value: formData.goal || formData.goalText || "Pending" },
      { label: "Age", value: formData.age || "Pending" },
      { label: "Gender", value: formData.gender || "Pending" },
      { label: "State", value: formData.state || "Pending" },
      { label: "Occupation", value: formData.occupation || "Pending" },
      { label: "Education", value: formData.education || "Pending" },
      { label: "Income", value: formData.familyIncome || formData.annualIncome || formData.income || "Pending" },
      { label: "Category", value: formData.category || "Pending" },
      { label: "Disability", value: formData.disability || "Pending" }
    ]
    return entries.filter((entry) => entry.value !== "" && entry.value !== "Pending")
  }, [formData])

  // Missing optional fields detection
  const missingOptionalDetails = useMemo(() => {
    const missing: { label: string; field: keyof WizardData; reason: string }[] = []
    const incomeVal = formData.annualIncome || formData.familyIncome || formData.income
    if (!incomeVal) missing.push({ label: "Income", field: "annualIncome", reason: "Optional — helps identify income-based schemes." })
    if (!formData.disability) missing.push({ label: "Disability", field: "disability", reason: "Optional — helps identify disability-specific schemes." })
    if (!formData.category) missing.push({ label: "Social category", field: "category", reason: "Optional — may affect eligibility for category-specific schemes." })
    if (!formData.education && questionPath.includes("education")) missing.push({ label: "Education", field: "education", reason: "Optional unless required by the selected scheme/category." })
    return missing
  }, [formData, questionPath])

  // Live Recommendation Preview (respects goal precedence over occupation)
  const recommendationPreview = useMemo(() => {
    const goalText = (formData.goal || formData.goalText || "").toLowerCase()
    if (/\b(health|medical|hospital|ayushman)\b/.test(goalText)) {
      return [
        { title: "Ayushman Bharat PM-JAY", score: "★★★★★" },
        { title: "Universal Health Insurance", score: "★★★★☆" },
        { title: "Specialized Healthcare Grants", score: "★★★★☆" }
      ]
    }
    if (/\b(student|scholarship|education|study|college)\b/.test(goalText)) {
      return [
        { title: "Education scholarships", score: "★★★★★" },
        { title: "Merit-based support", score: "★★★★☆" },
        { title: "Higher education subsidies", score: "★★★★☆" }
      ]
    }
    if (/\b(farmer|agri|agriculture|kisan|crop)\b/.test(goalText)) {
      return [
        { title: "PM-KISAN Income Support", score: "★★★★★" },
        { title: "Crop Insurance Subsidies", score: "★★★★☆" },
        { title: "Agricultural Equipment Support", score: "★★★★☆" }
      ]
    }
    if (/\b(business|msme|startup|entrepreneur)\b/.test(goalText)) {
      return [
        { title: "Mudra Loan Assistance", score: "★★★★★" },
        { title: "MSME Credit Guarantee", score: "★★★★☆" },
        { title: "Startup Seed Fund", score: "★★★★☆" }
      ]
    }
    if (/\b(pension|senior|elderly)\b/.test(goalText)) {
      return [
        { title: "National Old Age Pension (IGNOAPS)", score: "★★★★★" },
        { title: "Senior Citizen Welfare Support", score: "★★★★☆" }
      ]
    }
    if (/\b(disability|disabled|divyang)\b/.test(goalText)) {
      return [
        { title: "ADIP Assistive Devices Scheme", score: "★★★★★" },
        { title: "Divyangjan Welfare Support", score: "★★★★☆" }
      ]
    }

    const occ = (formData.occupation || "").toLowerCase()
    if (occ.includes("student")) return [{ title: "Education scholarships", score: "★★★★★" }, { title: "Student welfare", score: "★★★★☆" }]
    if (occ.includes("farmer")) return [{ title: "PM-KISAN", score: "★★★★★" }, { title: "Agriculture support", score: "★★★★☆" }]
    if (occ.includes("business")) return [{ title: "Mudra Loan", score: "★★★★★" }, { title: "MSME schemes", score: "★★★★☆" }]
    return [
      { title: "Central Welfare Benefits", score: "★★★★★" },
      { title: "State-specific Assistance", score: "★★★★☆" }
    ]
  }, [formData.goal, formData.goalText, formData.occupation])

  useEffect(() => {
    if (initialValues && Object.keys(initialValues).length > 0) {
      setFormData((prev) => ({ ...prev, ...initialValues }))
    }
  }, [initialValues])

  useEffect(() => {
    const saved = localStorage.getItem("wizard_progress")
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        if (parsed.formData) setFormData((prev) => ({ ...prev, ...parsed.formData }))
        if (parsed.history && Array.isArray(parsed.history)) setHistory(parsed.history as QuestionId[])
        if (parsed.currentId && typeof parsed.currentId === "string") setCurrentId(parsed.currentId as QuestionId)
      } catch (error) {
        console.error("Failed to parse wizard progress", error)
      }
    }
    setIsLoaded(true)
  }, [])

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("wizard_progress", JSON.stringify({ formData, history, currentId }))
    }
  }, [formData, history, currentId, isLoaded])

  useEffect(() => {
    if (!isLoaded) return
    if (!questionPath.includes(currentId)) {
      const nextId = questionPath[0] || ("goal" as QuestionId)
      setCurrentId(nextId)
      setHistory((prev) => prev.filter((id) => questionPath.includes(id)))
    }
  }, [questionPath, currentId, isLoaded])

  const handleSelectGoal = (option: (typeof GOAL_OPTIONS)[number]) => {
    setFormData((prev) => ({
      ...prev,
      goal: option.label,
      goalText: option.label,
      requested_category: option.category || "",
      intent: "recommendation"
    }))
  }

  const handleChange = (val: string) => {
    setFormData((prev) => {
      const next: any = { ...prev, [currentId]: val }
      if (currentId === "goal") {
        next.goalText = val
        next.goal = val
      }
      return next
    })
  }

  const handleNext = () => {
    const currentIndex = questionPath.indexOf(currentId)
    if (currentIndex === -1) return

    const nextRaw = questionPath[currentIndex + 1]
    if (typeof nextRaw === "undefined") {
      setIsReviewStage(true)
    } else {
      setHistory([...history, currentId])
      setCurrentId(nextRaw as QuestionId)
    }
  }

  const handleSkip = () => {
    const currentIndex = questionPath.indexOf(currentId)
    if (currentIndex === -1) return

    const nextRaw = questionPath[currentIndex + 1]
    if (typeof nextRaw === "undefined") {
      setIsReviewStage(true)
    } else {
      setHistory([...history, currentId])
      setCurrentId(nextRaw as QuestionId)
    }
  }

  const handleBack = () => {
    if (isReviewStage) {
      setIsReviewStage(false)
      return
    }
    if (history.length > 0) {
      const newHistory = [...history]
      const prevId = newHistory.pop()!
      setHistory(newHistory)
      setCurrentId(prevId)
    }
  }

  const handleFinalSubmit = () => {
    const submissionData: WizardData = {
      ...formData,
      income: formData.annualIncome || formData.familyIncome || formData.income || ""
    }
    localStorage.removeItem("wizard_progress")
    onComplete(submissionData)
  }

  if (!isLoaded) return null

  // REVIEW & COMPLETION STATE SCREEN
  if (isReviewStage) {
    return (
      <Card className="mx-auto w-full max-w-2xl overflow-hidden border-primary/20 bg-gradient-to-br from-background via-background to-primary/[0.04] shadow-[0_20px_60px_-30px_rgba(15,23,42,0.3)]">
        <CardHeader className="border-b border-border/40 bg-background/80 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">Profile setup complete</h2>
              <p className="text-xs text-muted-foreground">Your core eligibility profile has been assembled.</p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 px-6 py-6">
          <div className="rounded-2xl border border-primary/10 bg-primary/5 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-primary">Captured Details</h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {profileSnapshot.map((entry) => (
                <div key={entry.label} className="flex items-center justify-between rounded-xl bg-background/80 px-3 py-2 text-sm border border-border/40">
                  <span className="text-muted-foreground font-medium">{entry.label}</span>
                  <span className="font-semibold text-foreground">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>

          {missingOptionalDetails.length > 0 && (
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-4">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                <HelpCircle className="h-4 w-4 shrink-0" />
                <h3 className="text-sm font-semibold">Optional details you can still provide</h3>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Providing these details can help us identify more schemes and apply more eligibility conditions:
              </p>
              <div className="mt-3 space-y-2">
                {missingOptionalDetails.map((item) => (
                  <div key={item.label} className="flex items-start justify-between rounded-xl bg-background/80 p-3 border border-border/40">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.reason}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-primary"
                      onClick={() => {
                        setIsReviewStage(false)
                        setCurrentId(item.field)
                      }}
                    >
                      Add
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col gap-3 border-t border-border/40 bg-muted/10 px-6 py-4">
          <Button className="h-12 w-full gap-2 text-base font-semibold" onClick={handleFinalSubmit}>
            View Recommendations <ArrowRight className="h-4 w-4" />
          </Button>
          {missingOptionalDetails.length > 0 && (
            <Button
              variant="outline"
              className="h-10 w-full text-sm font-medium"
              onClick={() => {
                setIsReviewStage(false)
                setCurrentId(missingOptionalDetails[0].field)
              }}
            >
              Complete Optional Details
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={handleBack} className="self-start text-xs text-muted-foreground">
            <ArrowLeft className="mr-1 h-3.5 w-3.5" /> Back to questions
          </Button>
        </CardFooter>
      </Card>
    )
  }

  const question = QUESTIONS[currentId as string]
  if (!question) return null

  const isOptional = question.isOptional || false
  const optionalReason = question.optionalReason || QUESTION_EXPLANATIONS[currentId as string]
  const hasValue = Boolean(formData[currentId as keyof WizardData])

  return (
    <Card className="mx-auto w-full max-w-2xl overflow-hidden border-primary/10 bg-gradient-to-br from-background to-primary/[0.03] shadow-[0_20px_60px_-30px_rgba(15,23,42,0.3)]">
      <CardHeader className="border-b border-border/40 bg-background/70 px-6 pb-4 pt-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Question {currentQuestionNumber} of {totalQuestions}
              </span>
              {isOptional ? (
                <span className="rounded-full bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                  Optional
                </span>
              ) : (
                <span className="rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  Required
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock3 className="h-3.5 w-3.5" />
              <span>{completionPercentage}% complete</span>
            </div>
          </div>
          <Progress value={completionPercentage} className="h-1.5" />
        </div>
      </CardHeader>

      <CardContent className="px-6 pb-4 pt-6">
        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentId}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <div>
                <h2 className="text-2xl font-bold leading-tight text-foreground">{question.label}</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {optionalReason || "This helps us identify schemes you may qualify for."}
                </p>
              </div>

              {currentId === "goal" ? (
                <div className="space-y-4">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {GOAL_OPTIONS.map((option) => {
                      const selected = formData.goal === option.label
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => handleSelectGoal(option)}
                          className={`rounded-xl border p-3.5 text-left transition ${
                            selected
                              ? "border-primary bg-primary/10 shadow-sm"
                              : "border-border bg-card hover:border-primary/30 hover:bg-primary/[0.03]"
                          }`}
                        >
                          <span className="block text-sm font-semibold text-foreground">{option.label}</span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="space-y-1.5 pt-2">
                    <Input
                      placeholder="Or describe in your own words, e.g. 'I need healthcare schemes'"
                      value={(formData.goalText as string) || ""}
                      onChange={(e) => handleChange(e.target.value)}
                      className="h-11 text-sm"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          handleNext()
                        }
                      }}
                    />
                    <p className="text-xs text-muted-foreground">Type any specific category or requirement.</p>
                  </div>
                </div>
              ) : question.type === "select" ? (
                <Select value={(formData[currentId as keyof WizardData] as string) || ""} onValueChange={handleChange}>
                  <SelectTrigger className="h-12 text-base">
                    <SelectValue placeholder="Select an option" />
                  </SelectTrigger>
                  <SelectContent>
                    {question.options?.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value} className="py-2.5">
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  type={question.type}
                  placeholder={question.placeholder}
                  value={(formData[currentId as keyof WizardData] as string) || ""}
                  onChange={(e) => handleChange(e.target.value)}
                  className="h-12 text-base"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      if (hasValue || isOptional) handleNext()
                    }
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Right Column: Live Context & Preview */}
          <div className="space-y-3">
            <div className="rounded-2xl border border-border/40 bg-background/80 p-4 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Known Profile</p>
              <div className="mt-3 space-y-1.5">
                {profileSnapshot.length > 0 ? (
                  profileSnapshot.map((entry) => (
                    <div key={entry.label} className="flex items-center justify-between text-xs py-1 border-b border-border/20 last:border-0">
                      <span className="text-muted-foreground font-medium">{entry.label}</span>
                      <span className="font-semibold text-foreground">{entry.value}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">Details will appear here as you answer.</p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-primary/10 bg-gradient-to-br from-primary/[0.04] to-accent/[0.02] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Potential Matches</p>
              <div className="mt-3 space-y-2">
                {recommendationPreview.map((item) => (
                  <div key={item.title} className="rounded-xl border border-border/40 bg-background/80 px-3 py-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">{item.title}</span>
                    <span className="font-medium text-primary">{item.score}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-6 py-4">
        {history.length > 0 ? (
          <Button variant="ghost" size="sm" onClick={handleBack} className="gap-1 text-sm">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-2">
          {isOptional && (
            <Button variant="outline" size="sm" onClick={handleSkip} className="h-10 px-4 text-sm font-medium">
              Skip
            </Button>
          )}
          <Button
            size="sm"
            onClick={handleNext}
            disabled={!isOptional && currentId !== "goal" && !hasValue}
            className="h-10 px-5 gap-1.5 text-sm font-semibold"
          >
            Continue <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}
