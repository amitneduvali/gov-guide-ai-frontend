export interface FAQ {
  question: string
  answer: string
}

export interface ApplyStep {
  step: number
  title: string
  description: string
}

export interface Scheme {
  id: string
  slug: string
  name: string
  shortDescription: string
  overview: string
  // Backwards-compatible / convenience fields used across the UI
  scheme_name?: string
  scheme_id?: string
  aliases?: string[]
  title?: string
  description?: string
  desc?: string
  tags?: string[]
  eligibility: string[]
  benefits: string[]
  category: string
  ministry: string
  targetGroup: string[]
  applicationDeadline?: string
  maxIncome?: number
  minAge?: number
  maxAge?: number
  states?: string[]
  documents: string[]
  faq: FAQ[]
  officialUrl: string
  lastVerified: string
  schemeType: "Central Government" | "State Government" | "Joint Initiative"
  launchYear: string
  applicationMode: "Online" | "Offline" | "Hybrid"
  applyProcess: ApplyStep[]
  matchPercent?: number
  whyBest?: string[]
  shortReason?: string
  semantic_similarity?: number
  compatibility_score?: number
  compatibility_label?: string
  confidence?: number
  explainability_sources?: {
    title: string
    section?: string
    score?: number
  }[]
  reasoning?: {
    matched_on: string[]
    missing_fields: string[]
    rejection_reasons?: string[]
  }
}

