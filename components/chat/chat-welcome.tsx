"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Bot, MessageSquare, FileSearch, Lightbulb, HelpCircle } from "lucide-react"

const suggestions = [
  {
    icon: FileSearch,
    title: "OBC Scholarships",
    prompt: "Scholarships for OBC students"
  },
  {
    icon: Lightbulb,
    title: "Farmer Schemes",
    prompt: "Schemes for farmers"
  },
  {
    icon: MessageSquare,
    title: "Women Entrepreneurs",
    prompt: "Women startup loans"
  },
  {
    icon: HelpCircle,
    title: "Skill Training",
    prompt: "Skill development programs"
  },
]

interface ChatWelcomeProps {
  onSuggestionClick: (prompt: string) => void
}

export function ChatWelcome({ onSuggestionClick }: ChatWelcomeProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center p-8">
      <div className="mx-auto max-w-2xl text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 glow">
          <Bot className="h-8 w-8 text-primary" />
        </div>
        
        <h1 className="mb-3 text-2xl font-bold">
          Welcome to GovGuide AI
        </h1>
        <p className="mb-8 text-muted-foreground">
          I can help you discover government schemes, check eligibility, understand benefits, 
          and guide you through the application process.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {suggestions.map((suggestion) => {
            const Icon = suggestion.icon
            return (
              <Card
                key={suggestion.title}
                className="cursor-pointer border-border/50 bg-card transition-all duration-200 hover:border-primary/30 hover:bg-muted/50 hover:shadow-md"
                onClick={() => onSuggestionClick(suggestion.prompt)}
              >
                <CardContent className="flex items-start gap-3 p-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-sm font-medium">{suggestion.title}</h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {suggestion.prompt}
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
