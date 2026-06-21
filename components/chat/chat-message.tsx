"use client"

import { cn } from "@/lib/utils"
import { Bot, User, Copy, Check, ArrowRight, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState } from "react"

interface ChatMessageProps {
  role: "user" | "assistant"
  content: string
  timestamp?: Date
  isTyping?: boolean
  loadingText?: string
}

export function ChatMessage({ role, content, timestamp, isTyping, loadingText }: ChatMessageProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  let parsedData = null
  let textContent = content

  if (role === "assistant" && !isTyping) {
    try {
      let cleanContent = content
      if (cleanContent.startsWith("```json")) {
        cleanContent = cleanContent.replace(/```json\n?/, "").replace(/```$/, "").trim()
      } else if (cleanContent.startsWith("```")) {
         cleanContent = cleanContent.replace(/```\n?/, "").replace(/```$/, "").trim()
      }
      
      const parsed = JSON.parse(cleanContent)
      if (parsed && typeof parsed === "object") {
         parsedData = parsed
         textContent = parsed.message || ""
      }
    } catch (e) {
      // Fallback to normal text rendering
      parsedData = null
      textContent = content
    }
  }

  return (
    <div className={cn(
      "group flex gap-4 transition-all duration-300",
      role === "user" 
        ? "bg-transparent px-4 py-6" 
        : "glass bg-muted/20 dark:bg-muted/5 border border-border/40 dark:border-white/5 rounded-2xl p-5 my-3 shadow-md"
    )}>
      <div className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
        role === "user" ? "bg-primary" : "bg-accent"
      )}>
        {role === "user" ? (
          <User className="h-4 w-4 text-primary-foreground" />
        ) : (
          <Bot className="h-4 w-4 text-accent-foreground" />
        )}
      </div>

      <div className="flex-1 space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">
            {role === "user" ? "You" : "GovGuide AI"}
          </span>
          {typeof window !== "undefined" && timestamp && (
            <span className="text-xs text-muted-foreground">
              {new Date(timestamp).toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
              })}
            </span>
          )}
        </div>

        {isTyping ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <div className="typing-dot h-2 w-2 rounded-full bg-foreground/40" />
              <div className="typing-dot h-2 w-2 rounded-full bg-foreground/40" />
              <div className="typing-dot h-2 w-2 rounded-full bg-foreground/40" />
            </div>
            <span className="text-xs font-medium text-muted-foreground animate-pulse">{loadingText || "Thinking..."}</span>
          </div>
        ) : (
          <div className="space-y-4">
            {textContent && (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <p className="whitespace-pre-wrap text-foreground dark:text-slate-100 leading-relaxed text-sm">
                  {textContent}
                </p>
              </div>
            )}
            
            {parsedData && parsedData.schemes && Array.isArray(parsedData.schemes) && (
              <div className="grid gap-3 sm:grid-cols-2 mt-4">
                {parsedData.schemes.map((scheme: any, idx: number) => (
                  <div key={idx} className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-sm relative overflow-hidden group hover:border-primary/30 transition-colors">
                     {/* Match Label */}
                     <div className="absolute top-0 right-0 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-bl-lg flex items-center gap-1">
                       <ShieldCheck className="h-3 w-3" />
                       {scheme.match_label || "Highly Eligible"}
                     </div>
                     <div>
                       <h4 className="font-semibold text-sm pr-20 leading-tight mb-2 text-foreground">{scheme.name}</h4>
                       
                       <div className="text-xs text-muted-foreground space-y-1.5">
                          <p>
                            <span className="font-medium text-foreground">Benefits:</span>{" "}
                            {(() => {
                              if (typeof scheme.benefits === 'string') return scheme.benefits;
                              if (Array.isArray(scheme.benefits)) {
                                return scheme.benefits.map((b: any) => {
                                  if (typeof b === 'string') return b;
                                  if (b && typeof b === 'object') {
                                    const title = b.title || b.course_type || b.category || b.name || '';
                                    const desc = b.description || b.desc || (b.total_amount ? `Total: ₹${b.total_amount}` : '') || '';
                                    if (title && desc) return `${title} (${desc})`;
                                    if (title) return title;
                                    if (desc) return desc;
                                    return JSON.stringify(b);
                                  }
                                  return '';
                                }).filter(Boolean).join(', ');
                              }
                              if (scheme.benefits && typeof scheme.benefits === 'object') {
                                return Object.entries(scheme.benefits).map(([k, v]: [string, any]) => {
                                  if (typeof v === 'string') return `${k}: ${v}`;
                                  if (v && typeof v === 'object') {
                                    return `${k}: ${v.amount_per_annum || v.amount || JSON.stringify(v)}`;
                                  }
                                  return k;
                                }).join(', ');
                              }
                              return "Available as per scheme rules.";
                            })()}
                          </p>
                          {scheme.state && <p><span className="font-medium text-foreground">Region:</span> {scheme.state}</p>}
                        </div>
                     </div>
                     
                     {scheme.link && (
                       <a href={scheme.link} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center text-xs font-semibold text-primary hover:underline w-fit bg-primary/5 px-2.5 py-1.5 rounded-md transition-colors hover:bg-primary/10">
                         Verify on Official Portal <ArrowRight className="ml-1.5 h-3 w-3" />
                       </a>
                     )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {!isTyping && role === "assistant" && (
          <div className="flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
