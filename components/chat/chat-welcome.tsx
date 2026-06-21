"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Bot, Sprout, GraduationCap, Sparkles, HeartPulse, Award } from "lucide-react"

const suggestions = [
  {
    icon: Sprout,
    title: "Farmer Schemes",
    description: "Welfare benefits, crop insurance, and direct cash support.",
    prompt: "Farmer schemes",
    colorClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:border-emerald-500/40 hover:bg-emerald-500/15"
  },
  {
    icon: GraduationCap,
    title: "Student Scholarships",
    description: "Educational fellowships, tuition aids, and skill training.",
    prompt: "Scholarships for students",
    colorClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 hover:border-blue-500/40 hover:bg-blue-500/15"
  },
  {
    icon: Sparkles,
    title: "Women Empowerment",
    description: "Business loans, leadership support, and health programs.",
    prompt: "Women schemes",
    colorClass: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 hover:border-purple-500/40 hover:bg-purple-500/15"
  },
  {
    icon: HeartPulse,
    title: "Healthcare Programs",
    description: "Free medical treatment and comprehensive family health insurance.",
    prompt: "Healthcare schemes",
    colorClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 hover:border-rose-500/40 hover:bg-rose-500/15"
  },
  {
    icon: Award,
    title: "Pension Schemes",
    description: "Retirement benefits and monthly social security pensions.",
    prompt: "Pension schemes",
    colorClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 hover:border-amber-500/40 hover:bg-amber-500/15"
  }
]

interface ChatWelcomeProps {
  onSuggestionClick: (prompt: string) => void
}

export function ChatWelcome({ onSuggestionClick }: ChatWelcomeProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6 md:p-8">
      <div className="mx-auto max-w-5xl w-full text-center">
        {/* Animated Bot Avatar */}
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 shadow-sm animate-bounce duration-1000">
          <Bot className="h-8 w-8 text-primary" />
        </div>
        
        <h1 className="mb-3 text-3xl font-extrabold tracking-tight bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
          Welcome to GovGuide AI
        </h1>
        <p className="mb-10 text-muted-foreground text-sm md:text-base max-w-xl mx-auto leading-relaxed">
          Your intelligent assistant for discovering government schemes, checking eligibility criteria, 
          identifying benefits, and understanding required documentation.
        </p>

        <div className="text-left mb-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 mb-2">
            Explore Welfare Segments
          </h2>
          <div className="h-px bg-border/40 w-full" />
        </div>

        {/* Welfare Segments Cards Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {suggestions.map((suggestion) => {
            const Icon = suggestion.icon
            return (
              <Card
                key={suggestion.title}
                className={`cursor-pointer border bg-card transition-all duration-300 hover:scale-[1.03] hover:shadow-lg flex flex-col justify-between ${suggestion.colorClass}`}
                onClick={() => onSuggestionClick(suggestion.prompt)}
              >
                <CardContent className="flex flex-col items-start gap-4 p-5 text-left h-full">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-background shadow-sm border border-border/40 shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground mb-1">
                      {suggestion.title}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                      {suggestion.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
