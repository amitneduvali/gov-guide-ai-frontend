"use client"

import { Card, CardContent } from "@/components/ui/card"
import { GovGuideLogo } from "@/components/govguide-logo"
import { useTranslation } from "@/lib/i18n"
import Image from "next/image"
import {
  Sprout,
  GraduationCap,
  Sparkles,
  HeartPulse,
  Award,
  Briefcase,
  Users2,
  Heart,
} from "lucide-react"

const suggestions = [
  {
    icon: Sprout,
    emoji: "🌾",
    title: "Farmer Schemes",
    description: "Welfare benefits, crop insurance, and direct cash support.",
    prompt: "Farmer schemes",
    colorClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:border-emerald-500/40 hover:bg-emerald-500/15",
    gradient: "from-emerald-500/20 to-green-600/5",
    image: "/images/categories/farmer.webp",
  },
  {
    icon: GraduationCap,
    emoji: "🎓",
    title: "Student Scholarships",
    description: "Educational fellowships, tuition aids, and skill training.",
    prompt: "Scholarships for students",
    colorClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 hover:border-blue-500/40 hover:bg-blue-500/15",
    gradient: "from-blue-500/20 to-indigo-600/5",
    image: "/images/categories/students.webp",
  },
  {
    icon: Heart,
    emoji: "👩",
    title: "Women Empowerment",
    description: "Business loans, leadership support, and health programs.",
    prompt: "Women schemes",
    colorClass: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 hover:border-purple-500/40 hover:bg-purple-500/15",
    gradient: "from-purple-500/20 to-fuchsia-600/5",
    image: "/images/categories/women.webp",
  },
  {
    icon: HeartPulse,
    emoji: "🏥",
    title: "Healthcare Programs",
    description: "Free medical treatment and comprehensive family health insurance.",
    prompt: "Healthcare schemes",
    colorClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 hover:border-rose-500/40 hover:bg-rose-500/15",
    gradient: "from-rose-500/20 to-red-600/5",
    image: "/images/categories/healthcare.webp",
  },
  {
    icon: Briefcase,
    emoji: "💼",
    title: "Business & Loans",
    description: "Mudra loans, startup support, and Stand-Up India schemes.",
    prompt: "Business loan schemes",
    colorClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 hover:border-amber-500/40 hover:bg-amber-500/15",
    gradient: "from-amber-500/20 to-orange-600/5",
    image: "/images/categories/entrepreneur.webp",
  },
  {
    icon: Users2,
    emoji: "👴",
    title: "Senior Citizens",
    description: "Old-age pensions, social security and retirement benefits.",
    prompt: "Pension schemes",
    colorClass: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20 hover:border-slate-500/40 hover:bg-slate-500/15",
    gradient: "from-slate-500/20 to-zinc-600/5",
    image: "/images/categories/elderly_new.png",
  },
]

interface ChatWelcomeProps {
  onSuggestionClick: (prompt: string) => void
}

export function ChatWelcome({ onSuggestionClick }: ChatWelcomeProps) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6 md:p-10">
      <div className="mx-auto max-w-5xl w-full text-center">
        <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-primary/15 to-accent/10 border border-primary/20 shadow-lg animate-pulse">
          <GovGuideLogo size={52} />
        </div>

        <h1 className="mb-4 text-3xl md:text-4xl font-extrabold tracking-tight">
          {t("chat.welcome")}
        </h1>
        <p className="mb-12 text-muted-foreground text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
          {t("chat.subtitle")}
        </p>

        <div className="text-left mb-6 max-w-4xl mx-auto">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 mb-2">
            {t("chat.exploreSegments")}
          </h2>
          <div className="h-px bg-border/40 w-full" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-4xl mx-auto">
          {suggestions.map((suggestion) => {
            return (
              <Card
                key={suggestion.title}
                className="group cursor-pointer overflow-hidden border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl flex flex-col h-[280px] shadow-sm"
                onClick={() => onSuggestionClick(suggestion.prompt)}
              >
                {/* Image Section */}
                <div className="relative h-44 w-full overflow-hidden shrink-0 bg-muted/30">
                  <Image 
                    src={suggestion.image} 
                    alt={suggestion.title} 
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105" 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-40" />
                </div>

                {/* Text Content */}
                <CardContent className="flex flex-col items-start justify-center p-4 pt-3 text-left flex-1 bg-card">
                  <div className="flex items-center gap-2 mb-1 w-full">
                    <span className="text-lg leading-none">{suggestion.emoji}</span>
                    <h3 className="text-sm font-bold text-foreground leading-tight">{suggestion.title}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                    {suggestion.description}
                  </p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
