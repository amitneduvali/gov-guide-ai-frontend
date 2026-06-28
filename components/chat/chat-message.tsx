"use client"

import { cn } from "@/lib/utils"
import { GovGuideLogo } from "@/components/govguide-logo"
import { User, Copy, Check, ArrowRight, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState, useEffect } from "react"
import { AssistantAvatar } from "@/components/assistant-avatar"
import { SchemeRecommendationList } from "@/components/scheme-recommendation-list"
import { getUserProfile } from "@/lib/utils"

interface ChatMessageProps {
  role: "user" | "assistant"
  content: string
  timestamp?: Date
  isTyping?: boolean
  loadingText?: string
  isStreaming?: boolean
  onAction?: (action: string) => void
}

export function ChatMessage({ role, content, timestamp, isTyping, loadingText, isStreaming, onAction }: ChatMessageProps) {
  const [copied, setCopied] = useState(false)
  const [profile, setProfile] = useState<any>(null)

  useEffect(() => {
    if (role === 'user' && typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("user")
        if (stored) {
          setProfile(JSON.parse(stored))
        }
      } catch(e) {}
    }
  }, [role])

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const userName = profile?.name?.trim() || "You"
  const userInitial = userName !== "You" ? userName.charAt(0).toUpperCase() : null

  let parsedData = null
  let textContent = content

  if (role === "assistant" && !isTyping && !isStreaming) {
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
      "group flex gap-4 transition-all duration-300 animate-chat-message-in",
      role === "user" 
        ? "bg-transparent px-4 py-6" 
        : "glass bg-muted/20 dark:bg-muted/5 border border-border/40 dark:border-white/5 rounded-2xl p-5 my-3 shadow-sm"
    )}>
      <div className={cn(
        "flex shrink-0 items-center justify-center",
        role === "user"
          ? "h-8 w-8 rounded-lg bg-primary"
          : "h-auto w-auto"
      )}>
        {role === "user" ? (
          userInitial ? (
            <span className="text-sm font-bold text-primary-foreground">{userInitial}</span>
          ) : (
            <User className="h-4 w-4 text-primary-foreground" />
          )
        ) : (
          <AssistantAvatar size={34} isTyping={isTyping} />
        )}
      </div>

      <div className="flex-1 space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">
            {role === "user" ? (userName === "You" ? "You" : userName.split(" ")[0]) : "GovGuide AI"}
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
                  {isStreaming && <span className="typing-cursor ml-0.5">|</span>}
                </p>
              </div>
            )}
            
            {parsedData && parsedData.schemes && Array.isArray(parsedData.schemes) && (
              <div className="mt-4">
                <SchemeRecommendationList 
                  schemes={parsedData.schemes.map((s: any, idx: number) => ({
                    ...s,
                    // Give it a stable ID if missing so React keys work in SchemeCard without causing re-mount loops
                    id: s.id || s.name || s.title || `chat-scheme-${idx}`
                  }))} 
                  onViewDetails={onAction ? (scheme) => onAction(`Tell me about ${scheme.name}`) : undefined}
                />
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
