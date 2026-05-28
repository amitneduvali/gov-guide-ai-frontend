import { CheckCircle2, FileText, Upload } from "lucide-react"

interface DocumentChecklistProps {
  documents: string[]
}

export function DocumentChecklist({ documents }: DocumentChecklistProps) {
  if (!documents || documents.length === 0) return null

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-muted/30 px-6 py-4 border-b border-border flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <FileText className="h-4 w-4" />
        </div>
        <h3 className="font-semibold text-lg">Required Documents</h3>
      </div>
      <div className="p-2">
        <ul className="space-y-1">
          {documents.map((doc, index) => (
            <li key={index} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                <span className="text-sm font-medium">{doc}</span>
              </div>
              <div className="hidden sm:flex items-center text-xs text-muted-foreground gap-1.5 opacity-50">
                <Upload className="h-3 w-3" />
                Ready for upload
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
