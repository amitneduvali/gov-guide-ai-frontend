"use client"

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Scheme } from "@/types/scheme"
import Link from "next/link"
import { ArrowRight, Bookmark, CheckCircle2, Gift } from "lucide-react"
import { cn } from "@/lib/utils"

interface SchemeCardProps {
  scheme: Scheme
  className?: string
  variant?: "default" | "compact"
}

export function SchemeCard({ scheme, className, variant = "default" }: SchemeCardProps) {
  return (
    <Card className={cn(
      "group relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-primary/5",
      "border-border/50 bg-card",
      className
    )}>
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      
      <CardHeader className="relative pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 items-center">
            <Badge variant="secondary" className="text-xs">
              {scheme.category}
            </Badge>
            {scheme.matchPercent !== undefined && (
              <Badge 
                variant="outline" 
                className={cn(
                  "text-xs font-bold border rounded-full px-2.5 py-0.5",
                  scheme.matchPercent >= 75
                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                    : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                )}
              >
                {scheme.matchPercent >= 75 ? "High Compatibility" : "Moderate Compatibility"} ({scheme.matchPercent}%)
              </Badge>
            )}
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
            <Bookmark className="h-4 w-4" />
            <span className="sr-only">Save scheme</span>
          </Button>
        </div>
        <CardTitle className="line-clamp-2 text-lg leading-tight">
          {scheme.name}
        </CardTitle>
        <CardDescription className="line-clamp-2">
          {scheme.shortDescription}
        </CardDescription>
      </CardHeader>

      <CardContent className="relative space-y-4">
        {variant === "default" && (
          <>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Eligibility
              </div>
              <ul className="space-y-1 pl-6 text-sm text-muted-foreground">
                {scheme.eligibility.slice(0, 2).map((item, index) => (
                  <li key={index} className="list-disc">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Gift className="h-4 w-4 text-accent" />
                Benefits
              </div>
              <ul className="space-y-1 pl-6 text-sm text-muted-foreground">
                {scheme.benefits.slice(0, 2).map((item, index) => (
                  <li key={index} className="list-disc">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {scheme.reasoning && scheme.reasoning.matched_on.length > 0 && (
          <div className="space-y-1.5 rounded-lg border border-border/40 bg-muted/20 p-2.5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Reasoning Breakdown</div>
            <div className="flex flex-wrap gap-1 items-center">
              {scheme.reasoning.matched_on.map((field) => (
                <span key={field} className="inline-flex items-center text-[10px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded-md border border-primary/20">
                  ✓ {field}
                </span>
              ))}
              {scheme.reasoning.missing_fields.map((field) => (
                <span key={field} className="inline-flex items-center text-[10px] font-semibold text-muted-foreground/80 bg-muted px-1.5 py-0.5 rounded-md border border-border/50">
                  ? {field}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {scheme.targetGroup.slice(0, 3).map((group) => (
            <Badge key={group} variant="outline" className="text-xs">
              {group}
            </Badge>
          ))}
        </div>
      </CardContent>

      <CardFooter className="relative flex gap-2 pt-0">
        <Button variant="outline" className="flex-1" size="sm" asChild>
          <Link href={`/schemes/${scheme.slug}`}>
            Learn More
          </Link>
        </Button>
        <Button className="flex-1 gap-2" size="sm" asChild>
          <Link href={`/schemes/${scheme.slug}`}>
            Apply Now
            <ArrowRight className="h-3 w-3" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
