import { Sprout, Heart, GraduationCap, Activity, Briefcase, Users2 } from "lucide-react"
import { LucideIcon } from "lucide-react"

export interface WelfareCategory {
  id: string
  emoji: string
  titleKey: string
  descriptionKey: string
  query: string
  gradient: string
  icon: LucideIcon
}

export const welfareCategories: WelfareCategory[] = [
  {
    id: "farmers",
    emoji: "🌾",
    titleKey: "categories.farmers.title",
    descriptionKey: "categories.farmers.description",
    query: "Farmer schemes",
    gradient: "from-emerald-600/90 to-green-500/80",
    icon: Sprout,
  },
  {
    id: "women",
    emoji: "👩",
    titleKey: "categories.women.title",
    descriptionKey: "categories.women.description",
    query: "Women schemes",
    gradient: "from-purple-600/90 to-fuchsia-500/80",
    icon: Heart,
  },
  {
    id: "students",
    emoji: "🎓",
    titleKey: "categories.students.title",
    descriptionKey: "categories.students.description",
    query: "Scholarships for students",
    gradient: "from-blue-600/90 to-indigo-500/80",
    icon: GraduationCap,
  },
  {
    id: "healthcare",
    emoji: "🏥",
    titleKey: "categories.healthcare.title",
    descriptionKey: "categories.healthcare.description",
    query: "Healthcare schemes",
    gradient: "from-rose-600/90 to-red-500/80",
    icon: Activity,
  },
  {
    id: "business",
    emoji: "💼",
    titleKey: "categories.business.title",
    descriptionKey: "categories.business.description",
    query: "Business loan schemes",
    gradient: "from-amber-600/90 to-orange-500/80",
    icon: Briefcase,
  },
  {
    id: "seniors",
    emoji: "👴",
    titleKey: "categories.seniors.title",
    descriptionKey: "categories.seniors.description",
    query: "Pension schemes",
    gradient: "from-slate-600/90 to-zinc-500/80",
    icon: Users2,
  },
]
