import React, { useState } from "react"
import { ThumbsUp, ThumbsDown } from "lucide-react"
import { Button } from "@/components/ui/button"

interface RecommendationFeedbackProps {
  schemeId: string;
}

export function RecommendationFeedback({ schemeId }: RecommendationFeedbackProps) {
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null)

  const handleFeedback = (type: "up" | "down") => {
    setFeedback(type)
    // In a real app, send this to the backend
  }

  return (
    <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border/40">
      <span className="text-xs text-muted-foreground mr-2">Was this recommendation helpful?</span>
      
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={() => handleFeedback("up")}
        className={`h-7 px-2 rounded-md ${feedback === "up" ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 hover:text-emerald-700" : "text-muted-foreground hover:bg-muted"}`}
      >
        <ThumbsUp className="h-3.5 w-3.5 mr-1" />
        <span className="text-[11px]">Helpful</span>
      </Button>

      <Button 
        variant="ghost" 
        size="sm"
        onClick={() => handleFeedback("down")}
        className={`h-7 px-2 rounded-md ${feedback === "down" ? "bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive" : "text-muted-foreground hover:bg-muted"}`}
      >
        <ThumbsDown className="h-3.5 w-3.5 mr-1" />
        <span className="text-[11px]">Not Helpful</span>
      </Button>
    </div>
  )
}
