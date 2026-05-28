"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import { ChatSidebar } from "@/components/chat/chat-sidebar"
import { ChatMessage } from "@/components/chat/chat-message"
import { ChatInput } from "@/components/chat/chat-input"
import { ChatWelcome } from "@/components/chat/chat-welcome"
import { ThemeToggle } from "@/components/theme-toggle"
import { Menu, Trash2, Bot } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { apiService } from "@/services/api"
import { ChatSession } from "@/lib/data"
import schemes from "@/data/schemes.json"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

// Removed hardcoded aiResponses

export default function ChatPage() {
  const router = useRouter()
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const activeMessages = activeSessionId
    ? sessions.find(s => s.id === activeSessionId)?.messages || []
    : []

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/login")
    }

    // Load sessions from localStorage
    const saved = localStorage.getItem("chat_sessions")
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        const parsedSessions = parsed.map((s: any) => ({
          ...s,
          createdAt: new Date(s.createdAt),
          updatedAt: new Date(s.updatedAt),
          messages: s.messages.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }))
        }))
        setSessions(parsedSessions)
        if (parsedSessions.length > 0) {
          setActiveSessionId(parsedSessions[0].id)
        }
      } catch (e) {
        console.error("Failed to parse sessions", e)
      }
    }
  }, [router])

  // Save sessions to localStorage whenever they change
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem("chat_sessions", JSON.stringify(sessions))
    } else {
      localStorage.removeItem("chat_sessions")
    }
  }, [sessions])

  useEffect(() => {
    // Smooth scroll to the bottom of the message viewport
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [activeMessages, isLoading])

  const handleNewChat = () => {
    setActiveSessionId(null)
    setSidebarOpen(false)
  }

  const handleSelectChat = (id: string) => {
    setActiveSessionId(id)
    setSidebarOpen(false)
  }

  const handleDeleteChat = (id: string) => {
    setSessions(prev => {
      const next = prev.filter(s => s.id !== id)
      if (activeSessionId === id) {
        setActiveSessionId(next.length > 0 ? next[0].id : null)
      }
      return next
    })
  }

  const handleSend = async (content: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content,
      timestamp: new Date(),
    }

    let currentSessionId = activeSessionId

    // If no active session, create one
    if (!currentSessionId) {
      currentSessionId = Date.now().toString()
      const newSession: ChatSession = {
        id: currentSessionId,
        title: content.slice(0, 30) + (content.length > 30 ? '...' : ''),
        messages: [
          {
            id: "welcome",
            role: "assistant",
            content: "Hello! I am GovGuide AI. Ask me about government schemes, eligibility, loans, subsidies, scholarships, or benefits.",
            timestamp: new Date()
          },
          userMessage
        ],
        createdAt: new Date(),
        updatedAt: new Date()
      }
      setSessions(prev => [newSession, ...prev])
      setActiveSessionId(currentSessionId)
    } else {
      // Add user message to existing session
      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
          return { ...s, messages: [...s.messages, userMessage], updatedAt: new Date() }
        }
        return s
      }))
    }

    setIsLoading(true)

    // Step 6 & 8: Connect Chatbot to schemes.json (Local retrieval check)
    const userMessageLower = content.toLowerCase().trim();

    // We clean common introductory phrases to get the core query
    const cleanedMessage = userMessageLower
      .replace(/tell me about|what is|explain|details on|info about|show me/gi, "")
      .trim();

    /// Improved multi-level scheme matching
    let matchedScheme = null;

    // 1. Exact scheme_name match
    matchedScheme = schemes.find((s: any) =>
      (s.scheme_name || s.title || "")
        .toLowerCase()
        .trim() === cleanedMessage
    );



    // 2. Abbreviation match
    if (!matchedScheme) {
      matchedScheme = schemes.find((s: any) =>
        (s.abbreviation || "")
          .toLowerCase()
          .trim() === cleanedMessage
      );
    }



    // 3. Alias match
    if (!matchedScheme) {
      matchedScheme = schemes.find((s: any) =>
        (s.aliases || []).some(
          (alias: string) =>
            alias.toLowerCase().trim() === cleanedMessage
        )
      );
    }



    // 4. Keyword match
    if (!matchedScheme) {
      matchedScheme = schemes.find((s: any) =>
        (s.keywords || []).some(
          (keyword: string) =>
            cleanedMessage.includes(keyword.toLowerCase()) ||
            keyword.toLowerCase().includes(cleanedMessage)
        )
      );
    }



    // 5. Partial scheme name match
    if (!matchedScheme) {
      matchedScheme = schemes.find((s: any) =>
      (
        (s.scheme_name || "").toLowerCase().includes(cleanedMessage) ||
        (s.title || "").toLowerCase().includes(cleanedMessage)
      )
      );
    }

    // Check if user is explicitly asking about a scheme
    const isExplicitRequest =
      userMessageLower.includes("tell me about") ||
      userMessageLower.includes("what is") ||
      userMessageLower.includes("explain") ||
      userMessageLower.includes("yojana") ||
      userMessageLower.includes("scheme");

    if (isExplicitRequest) {
      if (matchedScheme) {
        // Step 6: If found, return scheme.description
        const responseText = `
${matchedScheme.scheme_name || matchedScheme.title}

${matchedScheme.description || matchedScheme.overview || ""}

Benefits:
${Array.isArray(matchedScheme.benefits)
            ? matchedScheme.benefits
              .map((b: any) => "- " + (b.title || b.description))
              .join("\n")
            : "Available as per scheme rules."
          }

Documents Required:
${matchedScheme.documents_required
            ? matchedScheme.documents_required.join(", ")
            : "Not specified"
          }
`;

        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: responseText,
          timestamp: new Date(),
        }

        setSessions(prev => prev.map(s => {
          if (s.id === currentSessionId) {
            return { ...s, messages: [...s.messages, aiMessage], updatedAt: new Date() }
          }
          return s
        }))
        setIsLoading(false)
        return;
      } else {
        // Step 6: Otherwise, return "Scheme not found"
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "Scheme not found",
          timestamp: new Date(),
        }

        setSessions(prev => prev.map(s => {
          if (s.id === currentSessionId) {
            return { ...s, messages: [...s.messages, aiMessage], updatedAt: new Date() }
          }
          return s
        }))
        setIsLoading(false)
        return;
      }
    }

    try {
      const responseText = await apiService.sendMessage(content)
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: responseText,
        timestamp: new Date(),
      }
      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
          return { ...s, messages: [...s.messages, aiMessage], updatedAt: new Date() }
        }
        return s
      }))
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "Sorry, I am having trouble connecting to my servers. Please try again later.",
        timestamp: new Date(),
      }
      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
          return { ...s, messages: [...s.messages, errorMessage], updatedAt: new Date() }
        }
        return s
      }))
    } finally {
      setIsLoading(false)
    }
  }

  const handleClearChat = () => {
    if (activeSessionId) {
      handleDeleteChat(activeSessionId)
    }
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden h-full lg:block">
        <ChatSidebar
          onNewChat={handleNewChat}
          onSelectChat={handleSelectChat}
          onDeleteChat={handleDeleteChat}
          sessions={sessions}
          activeChatId={activeSessionId || undefined}
        />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">Chat History Sidebar</SheetTitle>
          <ChatSidebar
            onNewChat={handleNewChat}
            onSelectChat={handleSelectChat}
            onDeleteChat={handleDeleteChat}
            sessions={sessions}
            activeChatId={activeSessionId || undefined}
          />
        </SheetContent>
      </Sheet>

      {/* Main Chat Area */}
      <div className="flex h-full flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-14 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-3">
            <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
            </Sheet>
            <Link href="/" className="flex items-center gap-2 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Bot className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-semibold">GovGuide AI</span>
            </Link>
            <div className="hidden lg:block">
              <h1 className="font-medium">Chat Assistant</h1>
              <p className="text-xs text-muted-foreground">Ask about government schemes</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeMessages.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearChat}
                className="gap-2 text-muted-foreground hover:text-foreground"
              >
                <Trash2 className="h-4 w-4" />
                <span className="hidden sm:inline">Clear</span>
              </Button>
            )}
            <ThemeToggle />
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-4 py-6 scroll-smooth scrollbar-thin scrollbar-thumb-muted-foreground/30 scrollbar-track-transparent">
          {activeMessages.length === 0 ? (
            <ChatWelcome onSuggestionClick={handleSend} />
          ) : (
            <div className="mx-auto max-w-3xl">
              {activeMessages.map((message) => (
                <ChatMessage
                  key={message.id}
                  role={message.role}
                  content={message.content}
                  timestamp={message.timestamp}
                />
              ))}
              {isLoading && (
                <ChatMessage
                  role="assistant"
                  content=""
                  isTyping
                />
              )}
              <div ref={messagesEndRef} className="h-4" />
            </div>
          )}
        </div>

        {/* Input Area */}
        <ChatInput onSend={handleSend} isLoading={isLoading} />
      </div>
    </div>
  )
}
