"use client"

import { cn, getDisplaySchemeName } from "@/lib/utils"
import { GovGuideLogo } from "@/components/govguide-logo"
import { User, Copy, Check, ArrowRight, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState, useEffect } from "react"
import { AssistantAvatar } from "@/components/assistant-avatar"
import { SchemeRecommendationList } from "@/components/scheme-recommendation-list"
import BestMatch from "@/components/best-match"
import { getUserProfile } from "@/lib/utils"
import { FeedbackModal } from "@/components/feedback-modal"
import { ThumbsDown, ThumbsUp, RefreshCw, Share2 } from "lucide-react"
import { apiService } from "@/services/api"
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { DeveloperDebugPanel } from "@/components/explainability/developer-debug-panel"
import { ProfileCompleteness } from "@/components/explainability/profile-completeness"

interface ChatMessageProps {
  role: "user" | "assistant"
  content: string
  timestamp?: Date
  isTyping?: boolean
  loadingText?: string
  isStreaming?: boolean
  query?: string
  onAction?: (action: string) => void
  metadata?: any
}

export function ChatMessage({ role, content, timestamp, isTyping, loadingText, isStreaming, query = "", onAction, metadata }: ChatMessageProps) {
  const [copied, setCopied] = useState(false)
  const [profile, setProfile] = useState<any>(null)
  const [showFeedback, setShowFeedback] = useState(false)
  const [feedbackSubmitted, setFeedbackSubmitted] = useState<boolean>(false)
  const [isDevMode, setIsDevMode] = useState<boolean>(false)

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const searchParams = new URLSearchParams(window.location.search)
        const debugParam = searchParams.get("debug") === "true" || searchParams.get("dev") === "true"
        const storageDebug = localStorage.getItem("govguide_debug_mode") === "true"
        const envDebug = process.env.NEXT_PUBLIC_DEV_DEBUG === "true"
        setIsDevMode(debugParam || storageDebug || envDebug)
      } catch (e) {}
    }
  }, [])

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

  const handlePositiveFeedback = async () => {
    if (feedbackSubmitted) return
    setFeedbackSubmitted(true)
    try {
      await apiService.submitFeedback({
        query,
        response: content,
        rating: 1,
        provider: "Unknown", // Can be dynamically injected later
        language: "en",
        voice: false
      })
    } catch (e) {
      console.error(e)
    }
  }

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'GovGuide AI Response',
          text: content,
        });
      } catch (e) {
        console.error('Error sharing', e)
      }
    } else {
      handleCopy();
    }
  }

  const userName = profile?.name?.trim() || "You"
  const userInitial = userName !== "You" ? userName.charAt(0).toUpperCase() : null

  let parsedData: any = null
  let textContent = content
  const effectiveMetadata = metadata || (parsedData?.metadata)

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
         // SAFETY: `message` must always be a displayable string.
         // Guard against backend accidentally returning a nested object or array.
         const rawMessage = parsed.message
         if (typeof rawMessage === "string") {
           textContent = rawMessage
         } else if (rawMessage !== null && rawMessage !== undefined && typeof rawMessage === "object") {
           // Extract human-readable text from common nested keys rather than stringifying
           const nested = rawMessage as Record<string, unknown>
           textContent = (
             (typeof nested.message === "string" ? nested.message : null) ??
             (typeof nested.summary === "string" ? nested.summary : null) ??
             (typeof nested.content === "string" ? nested.content : null) ??
             ""
           )
           // Last-resort: log a warning but never render raw JSON as chat text
           if (!textContent) {
             console.warn("[ChatMessage] received non-string message field; suppressing raw JSON display", rawMessage)
             textContent = "I found some results for you. Please see the scheme cards below."
           }
         } else {
           textContent = ""
         }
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
              <div className="prose prose-sm dark:prose-invert max-w-none text-foreground dark:text-slate-100 leading-relaxed text-sm">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {textContent + (isStreaming ? " |" : "")}
                </ReactMarkdown>
              </div>
            )}
            
            {((parsedData && parsedData.metadata?.nlu_payload) || (metadata && metadata?.nlu_payload)) && (
               <div className="mt-4 mb-4">
                 <ProfileCompleteness 
                   presentFields={Object.keys(((parsedData?.metadata?.nlu_payload || metadata?.nlu_payload || {}).entities || {})).filter(k => ((parsedData?.metadata?.nlu_payload || metadata?.nlu_payload || {}).entities || {})[k] !== null && k !== 'goal' && k !== 'field_of_interest')}
                   missingFields={((parsedData?.metadata?.nlu_payload || metadata?.nlu_payload || {}).missing_fields || [])}
                 />
               </div>
            )}
            
            {((parsedData && parsedData.metadata) || (metadata)) && (
              <div className="mt-4">
                {parsedData?.metadata?.best_match || metadata?.best_match ? (
                  <BestMatch
                    best_match={parsedData?.metadata?.best_match || metadata?.best_match}
                    alternatives={parsedData?.metadata?.alternatives || metadata?.alternatives}
                    profile_gaps={parsedData?.metadata?.profile_gaps || metadata?.profile_gaps}
                    onViewDetails={onAction ? (scheme: any) => onAction(`Tell me about ${getDisplaySchemeName(scheme)}`) : undefined}
                  />
                ) : null}

                {((parsedData && parsedData.metadata?.schemes) || (metadata && metadata?.schemes)) && Array.isArray(((parsedData?.metadata?.schemes || metadata?.schemes) || [])) && (
                  <div className="mt-4">
                    <SchemeRecommendationList 
                      schemes={((parsedData?.metadata?.schemes || metadata?.schemes) || []).map((s: any, idx: number) => ({
                        ...s,
                        id: s.id || s.scheme_name || s.title || `chat-scheme-${idx}`
                      }))} 
                      onViewDetails={onAction ? (scheme: any) => onAction(`Tell me about ${getDisplaySchemeName(scheme)}`) : undefined}
                      bestMatch={parsedData?.metadata?.best_match || metadata?.best_match}
                      alternatives={parsedData?.metadata?.alternatives || metadata?.alternatives}
                      profileGaps={parsedData?.metadata?.profile_gaps || metadata?.profile_gaps}
                    />
                  </div>
                )}
              </div>
            )}

            {isDevMode && ((parsedData && parsedData.metadata?.debug_info) || (metadata && metadata?.debug_info)) && (
              <div className="mt-6">
                <DeveloperDebugPanel debugInfo={((parsedData?.metadata?.debug_info || metadata?.debug_info) || {})} />
              </div>
            )}
          </div>
        )}

        {!isTyping && role === "assistant" && (
          <div className="flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100 mt-2">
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
            <Button
              variant="ghost"
              size="sm"
              onClick={handleShare}
              className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <Share2 className="h-3 w-3" />
            </Button>
            {onAction && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onAction(query)}
                className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="h-3 w-3" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handlePositiveFeedback}
              disabled={feedbackSubmitted}
              className={`h-7 gap-1.5 text-xs ${feedbackSubmitted ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <ThumbsUp className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowFeedback(true)}
              className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <ThumbsDown className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>
      {showFeedback && (
        <FeedbackModal 
          onClose={() => {
            setShowFeedback(false)
            setFeedbackSubmitted(true)
          }} 
          query={query} 
          response={content} 
        />
      )}
    </div>
  )
}
