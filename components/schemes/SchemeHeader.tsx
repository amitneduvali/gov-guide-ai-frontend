import { Badge } from "@/components/ui/badge"
import { Building2, CalendarCheck, ShieldCheck } from "lucide-react"
import { Scheme } from "@/types/scheme"

interface SchemeHeaderProps {
  scheme: Scheme
}

export function SchemeHeader({ scheme }: SchemeHeaderProps) {
  return (
    <div className="space-y-6">
      <div>
        <Badge variant="secondary" className="mb-4 bg-primary/10 text-primary hover:bg-primary/20">
          {scheme.category}
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl lg:text-5xl">
          {scheme.name}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground leading-relaxed">
          {scheme.shortDescription}
        </p>
      </div>

      <div className="flex flex-wrap gap-4 border-y border-border py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Building2 className="h-4 w-4" />
          </div>
          <div className="text-sm">
            <p className="text-muted-foreground text-xs">Ministry/Department</p>
            <p className="font-medium">{scheme.ministry}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 border-l border-border pl-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="text-sm">
            <p className="text-muted-foreground text-xs">Scheme Type</p>
            <p className="font-medium">{scheme.schemeType}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 border-l border-border pl-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <CalendarCheck className="h-4 w-4" />
          </div>
          <div className="text-sm">
            <p className="text-muted-foreground text-xs">Last Verified</p>
            <p className="font-medium">{scheme.lastVerified}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
