"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { states, categories, occupations, educationLevels } from "@/lib/data"

export type WizardData = {
  age: string
  gender: string
  state: string
  occupation: string
  
  // Student
  education: string
  familyIncome: string
  category: string
  
  // Farmer
  ownLand: string
  farmSize: string
  crop: string
  annualIncome: string
  
  // Business
  businessRegistered: string
  msme: string
  turnover: string
  
  // Minor
  school: string
  studentClass: string
  girlChild: string
  disability: string
  minority: string
  guardianIncome: string
}

type Question = {
  id: keyof WizardData
  label: string
  type: "number" | "select" | "text"
  options?: { label: string; value: string }[]
  placeholder?: string
}

const QUESTIONS: Record<string, Question> = {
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
    options: states.map(s => ({ label: s, value: s }))
  },
  occupation: {
    id: "occupation",
    label: "What is your occupation?",
    type: "select",
    options: [
      ...occupations.map(o => ({ label: o, value: o })),
      { label: "Homemaker", value: "homemaker" },
      { label: "Other", value: "other" }
    ]
  },
  
  // Student specific
  education: {
    id: "education",
    label: "What is your current education level?",
    type: "select",
    options: educationLevels.map(e => ({ label: e, value: e }))
  },
  familyIncome: { id: "familyIncome", label: "What is your annual family income?", type: "number", placeholder: "e.g. 500000" },
  category: {
    id: "category",
    label: "Which social category do you belong to?",
    type: "select",
    options: categories.map(c => ({ label: c, value: c }))
  },
  
  // Farmer specific
  ownLand: {
    id: "ownLand",
    label: "Do you own agricultural land?",
    type: "select",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  farmSize: { id: "farmSize", label: "What is your farm size (in acres)?", type: "number", placeholder: "e.g. 2.5" },
  crop: { id: "crop", label: "What is your primary crop?", type: "text", placeholder: "e.g. Wheat" },
  annualIncome: { id: "annualIncome", label: "What is your annual income?", type: "number", placeholder: "e.g. 300000" },
  
  // Business specific
  businessRegistered: {
    id: "businessRegistered",
    label: "Is your business registered?",
    type: "select",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  msme: {
    id: "msme",
    label: "Are you registered as an MSME?",
    type: "select",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  turnover: { id: "turnover", label: "What is your annual turnover?", type: "number", placeholder: "e.g. 1500000" },
  
  // Minor specific
  school: { id: "school", label: "Name of your school?", type: "text", placeholder: "e.g. XYZ Public School" },
  studentClass: { id: "studentClass", label: "Which class are you studying in?", type: "text", placeholder: "e.g. 10th" },
  girlChild: {
    id: "girlChild",
    label: "Are you applying for a girl child benefit?",
    type: "select",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  disability: {
    id: "disability",
    label: "Are you a person with a disability?",
    type: "select",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  minority: {
    id: "minority",
    label: "Do you belong to a minority community?",
    type: "select",
    options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }]
  },
  guardianIncome: { id: "guardianIncome", label: "What is your guardian's annual income?", type: "number", placeholder: "e.g. 400000" },
}

interface DynamicWizardProps {
  onComplete: (data: any) => void
}

export function DynamicWizard({ onComplete }: DynamicWizardProps) {
  const [formData, setFormData] = useState<Partial<WizardData>>({})
  const [history, setHistory] = useState<string[]>([])
  const [currentId, setCurrentId] = useState<string>("age")
  const [isLoaded, setIsLoaded] = useState(false)

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("wizard_progress")
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        if (parsed.formData) setFormData(parsed.formData)
        if (parsed.history) setHistory(parsed.history)
        if (parsed.currentId) setCurrentId(parsed.currentId)
      } catch (e) {
        console.error("Failed to parse wizard progress", e)
      }
    }
    setIsLoaded(true)
  }, [])

  // Save to localStorage
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("wizard_progress", JSON.stringify({ formData, history, currentId }))
    }
  }, [formData, history, currentId, isLoaded])

  const handleNext = () => {
    // Basic validation
    if (!formData[currentId as keyof WizardData]) return

    let nextId: string | null = null
    const age = parseInt(formData.age || "0")
    const isMinor = age < 18
    const occ = formData.occupation?.toLowerCase() || ""

    // Flow Logic
    if (currentId === "age") nextId = "gender"
    else if (currentId === "gender") nextId = "state"
    else if (currentId === "state") {
      if (isMinor) nextId = "school"
      else nextId = "occupation"
    }
    
    // Minor flow
    else if (currentId === "school") nextId = "studentClass"
    else if (currentId === "studentClass") {
      if (formData.gender === "female") nextId = "girlChild"
      else nextId = "disability"
    }
    else if (currentId === "girlChild") nextId = "disability"
    else if (currentId === "disability") nextId = "minority"
    else if (currentId === "minority") nextId = "guardianIncome"
    else if (currentId === "guardianIncome") nextId = "DONE"
    
    // Adult Flow
    else if (currentId === "occupation") {
      if (occ === "student") nextId = "education"
      else if (occ === "farmer") nextId = "ownLand"
      else if (occ === "business" || occ === "entrepreneur") nextId = "businessRegistered"
      else if (occ === "homemaker") nextId = "DONE"
      else nextId = "category"
    }
    
    // Student flow
    else if (currentId === "education") nextId = "familyIncome"
    else if (currentId === "familyIncome") nextId = "category"
    
    // Farmer flow
    else if (currentId === "ownLand") nextId = "farmSize"
    else if (currentId === "farmSize") nextId = "crop"
    else if (currentId === "crop") nextId = "annualIncome"
    else if (currentId === "annualIncome") nextId = "category"
    
    // Business flow
    else if (currentId === "businessRegistered") nextId = "msme"
    else if (currentId === "msme") nextId = "turnover"
    else if (currentId === "turnover") nextId = "category"
    
    // Final generic step for adults
    else if (currentId === "category") nextId = "DONE"

    if (nextId === "DONE") {
      onComplete(formData)
      localStorage.removeItem("wizard_progress") // Clear on complete
    } else if (nextId) {
      setHistory([...history, currentId])
      setCurrentId(nextId)
    }
  }

  const handleBack = () => {
    if (history.length > 0) {
      const newHistory = [...history]
      const prevId = newHistory.pop()!
      setHistory(newHistory)
      setCurrentId(prevId)
    }
  }

  const handleChange = (val: string) => {
    setFormData(prev => ({ ...prev, [currentId]: val }))
  }

  if (!isLoaded) return null // Avoid hydration mismatch

  const question = QUESTIONS[currentId]
  if (!question) return null

  // Progress calculation (heuristic based on history length)
  const totalEstimatedSteps = 8
  const currentStepNum = history.length + 1
  let progressText = `Step ${currentStepNum} of ${totalEstimatedSteps}`
  if (currentStepNum >= totalEstimatedSteps - 1) {
    progressText = "Almost done!"
  } else if (currentStepNum === totalEstimatedSteps - 2) {
    progressText = "2 questions left"
  }

  return (
    <Card className="w-full max-w-lg mx-auto shadow-lg border-primary/10">
      <CardHeader className="pb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-muted-foreground bg-secondary px-3 py-1 rounded-full">
            {progressText}
          </span>
          {history.length > 0 && (
            <Button variant="ghost" size="sm" onClick={handleBack} className="h-8 gap-1">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </Button>
          )}
        </div>
        <CardTitle className="text-2xl leading-tight">{question.label}</CardTitle>
        <CardDescription>We ask this to find the most relevant schemes for you.</CardDescription>
      </CardHeader>
      
      <CardContent className="pt-2">
        <div className="space-y-4">
          {question.type === "select" ? (
            <Select 
              value={(formData[currentId as keyof WizardData] as string) || ""} 
              onValueChange={handleChange}
            >
              <SelectTrigger className="h-12 text-base">
                <SelectValue placeholder="Select an option" />
              </SelectTrigger>
              <SelectContent>
                {question.options?.map(opt => (
                  <SelectItem key={opt.value} value={opt.value} className="py-3">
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
                  handleNext()
                }
              }}
            />
          )}
        </div>
      </CardContent>
      
      <CardFooter className="pt-4 pb-6">
        <Button 
          className="w-full h-12 text-base font-semibold gap-2" 
          onClick={handleNext}
          disabled={!formData[currentId as keyof WizardData]}
        >
          Continue <ArrowRight className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  )
}
