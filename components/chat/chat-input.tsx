"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Send, Square } from "lucide-react"
import VoiceControl from "./VoiceControl"
import { cn } from "@/lib/utils"

type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: any) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike
    webkitSpeechRecognition?: new () => SpeechRecognitionLike
  }
}

interface ChatInputProps {
  onSend: (message: string) => void | Promise<void>
  onStop?: () => void
  isLoading?: boolean
  isGenerating?: boolean
  disabled?: boolean
}

export function ChatInput({ onSend, onStop, isLoading, isGenerating, disabled }: ChatInputProps) {
  const [message, setMessage] = useState("")
  const [isListening, setIsListening] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const finalTranscriptRef = useRef("")

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`
    }
  }, [message])

  const handleSubmit = (overrideMessage?: string) => {
    const outgoingMessage = (overrideMessage ?? message).trim()
    // Allow submit even while generating — page.tsx will abort the current request and start a new one
    if (outgoingMessage && !disabled) {
      onSend(outgoingMessage)
      setMessage("")
      finalTranscriptRef.current = ""
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto"
      }
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      // If generating and Stop is wired, Enter does not submit (use Send button or wait)
      if (!isGenerating) {
        handleSubmit()
      }
    }
  }

  const getSpeechLang = () => {
    if (typeof window === "undefined") return "en-IN"
    const preferredLanguage = localStorage.getItem("preferredLanguage") || "en"
    const languageMap: Record<string, string> = {
      en: "en-IN",
      hi: "hi-IN",
      te: "te-IN",
      ta: "ta-IN",
      kn: "kn-IN",
      ml: "ml-IN",
      bn: "bn-IN",
      mr: "mr-IN",
    }
    return languageMap[preferredLanguage] || "en-IN"
  }

  const stopVoice = () => {
    recognitionRef.current?.stop()
    setIsListening(false)
  }

  const toggleVoice = () => {
    if (isListening) {
      stopVoice()
      return
    }

    const Recognition = typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : undefined

    if (!Recognition || disabled || isLoading) {
      return
    }

    const recognition = new Recognition()
    recognition.lang = getSpeechLang()
    recognition.continuous = true
    recognition.interimResults = true
    finalTranscriptRef.current = ""
    recognitionRef.current = recognition

    recognition.onresult = (event: any) => {
      let interimTranscript = ""
      let finalTranscript = finalTranscriptRef.current

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalTranscript += `${transcript} `
        } else {
          interimTranscript += transcript
        }
      }

      finalTranscriptRef.current = finalTranscript
      setMessage(`${finalTranscript}${interimTranscript}`.trim())
    }

    recognition.onerror = () => {
      setIsListening(false)
      recognitionRef.current = null
    }

    recognition.onend = async () => {
      const finalMessage = finalTranscriptRef.current.trim()
      setIsListening(false)
      recognitionRef.current = null
      if (finalMessage) {
        setIsProcessing(true)
        try {
          const result = onSend(finalMessage)
          if (result && typeof (result as any).then === 'function') await result
        } finally {
          // brief processing minimum to show spinner
          setTimeout(() => setIsProcessing(false), 300)
        }
      }
    }

    setIsListening(true)
    recognition.start()
  }

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    // monitor speechSynthesis speaking state
    let id: number | null = null
    const poll = () => {
      const speaking = typeof window !== 'undefined' && !!(window.speechSynthesis && window.speechSynthesis.speaking)
      setIsSpeaking(speaking)
      id = window.setTimeout(poll, 200)
    }
    poll()
    return () => { if (id) clearTimeout(id) }
  }, [])

  return (
    <div className="border-t border-border bg-background p-4">
      <div className="mx-auto max-w-3xl">
        <div className="relative flex items-end gap-2 rounded-xl border border-border bg-card p-2 shadow-sm focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isGenerating ? "Generating response… type your next question" : "Ask about government schemes..."}
            disabled={disabled}
            className="min-h-[44px] max-h-[200px] flex-1 resize-none border-0 bg-transparent p-2 text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
            rows={1}
          />
          
          <div className="flex shrink-0 items-center gap-1">
            <VoiceControl isListening={isListening} onToggle={toggleVoice} isProcessing={isProcessing} isSpeaking={isSpeaking} />

            {isGenerating ? (
              <Button
                type="button"
                size="icon"
                onClick={onStop}
                className="h-9 w-9 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                title="Stop generating"
              >
                <Square className="h-4 w-4 fill-current" />
                <span className="sr-only">Stop generating</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="icon"
                onClick={() => handleSubmit()}
                disabled={!message.trim() || disabled}
                className="h-9 w-9"
              >
                <Send className="h-4 w-4" />
                <span className="sr-only">Send message</span>
              </Button>
            )}
          </div>
        </div>

        <p className="mt-2 text-center text-xs text-muted-foreground">
          GovGuide AI may produce inaccurate information. Always verify with official sources.
        </p>
      </div>
    </div>
  )
}
