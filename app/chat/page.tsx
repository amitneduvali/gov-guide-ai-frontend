"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import { ChatSidebar } from "@/components/chat/chat-sidebar"
import { ChatMessage } from "@/components/chat/chat-message"
import { ChatInput } from "@/components/chat/chat-input"
import { ChatWelcome } from "@/components/chat/chat-welcome"
import { ThemeToggle } from "@/components/theme-toggle"
import { GovGuideLogo } from "@/components/govguide-logo"
import { Menu, Trash2, ChevronDown } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { getScopedItem, setScopedItem, removeScopedItem, STORAGE_KEYS } from "@/lib/userStorage"
import { saveUserProfile, getUserProfile, clearUserProfile } from "@/lib/utils"
import { apiService } from "@/services/api"
import { ChatSession } from "@/lib/data"
import schemes from "@/data/schemes.json"
import { useToast } from "@/hooks/use-toast"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
  isTyping?: boolean
  isStreaming?: boolean
  loadingText?: string
  metadata?: any
}

// Removed hardcoded aiResponses

function getLevenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          Math.min(
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          )
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

function getSimilarityRatio(a: string, b: string): number {
  const maxLength = Math.max(a.length, b.length);
  if (maxLength === 0) return 1.0;
  return 1.0 - getLevenshteinDistance(a, b) / maxLength;
}

function isGreetingMessage(message: string): boolean {
  const clean = message.toLowerCase().replace(/[^\w\s]/g, '').trim();
  const greetings = ["hi", "hello", "hey", "hi there", "hello there", "hey there", "good morning", "good afternoon", "good evening", "good day", "yo"];
  return greetings.includes(clean);
}

function extractSpeakableText(content: string): string {
  try {
    const parsed = JSON.parse(content)
    if (typeof parsed?.message === "string") {
      return parsed.message
    }
  } catch {
    // Plain text response.
  }
  return content
}

function speakAssistantResponse(content: string) {
  if (typeof window === "undefined") return
  if (localStorage.getItem("voiceAssistant") !== "true") return
  if (!("speechSynthesis" in window)) return

  const text = extractSpeakableText(content).replace(/[*_`#>-]/g, " ").trim()
  if (!text) return

  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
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
  utterance.lang = languageMap[preferredLanguage] || "en-IN"
  window.speechSynthesis.speak(utterance)
}

function wait(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function buildStreamFrames(content: string): string[] {
  const text = extractSpeakableText(content).trim()
  if (!text) return [content]

  const words = text.split(/(\s+)/)
  const frames: string[] = []
  let current = ""

  for (const word of words) {
    current += word
    if (word.trim()) {
      frames.push(current)
    }
  }

  return frames.length > 0 ? frames : [text]
}

function reconstructSessionsFromHistory(history: any[]): ChatSession[] {
  if (!history || history.length === 0) return []

  // Group by session_id
  const sessionMap = new Map<string, any[]>()
  
  // Some old history might not have session_id. Let's fall back to grouping by 30-min gap for legacy ones.
  for (const item of history) {
    const sId = item.session_id || 'legacy_group';
    if (!sessionMap.has(sId)) {
      sessionMap.set(sId, []);
    }
    sessionMap.get(sId)!.push(item);
  }

  const sessionsList: ChatSession[] = []

  // For each group, we can sort by timestamp
  for (const [sId, items] of sessionMap.entries()) {
    if (sId === 'legacy_group') {
      // do the 30 min gap logic for legacy group
      let currentLegacySession: ChatSession | null = null;
      const sortedItems = [...items].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      
      for (const item of sortedItems) {
        const itemTime = new Date(item.timestamp);
        const startNewSession = !currentLegacySession || (itemTime.getTime() - currentLegacySession.updatedAt.getTime() > 30 * 60 * 1000);
        
        if (startNewSession) {
          const sessionId = item._id || itemTime.getTime().toString();
          const title = isGreetingMessage(item.user_message)
            ? "New Chat"
            : item.user_message.slice(0, 30) + (item.user_message.length > 30 ? '...' : '');
          currentLegacySession = {
            id: sessionId,
            title: title,
            messages: [
              {
                id: "welcome_" + sessionId,
                role: "assistant",
                content: "Hello! I am GovGuide AI. Ask me about government schemes, eligibility, loans, subsidies, scholarships, or benefits.",
                timestamp: new Date(itemTime.getTime() - 1000)
              }
            ],
            createdAt: new Date(itemTime.getTime() - 1000),
            updatedAt: itemTime
          }
          sessionsList.push(currentLegacySession)
        }
        
        if (currentLegacySession) {
          currentLegacySession.messages.push({
            id: (item._id || Date.now().toString()) + "_user",
            role: "user",
            content: item.user_message,
            timestamp: itemTime
          })
          currentLegacySession.messages.push({
            id: (item._id || Date.now().toString()) + "_assistant",
            role: "assistant",
            content: item.ai_response,
            timestamp: itemTime
          })
          if (currentLegacySession.title === "New Chat" && !isGreetingMessage(item.user_message)) {
            currentLegacySession.title = item.user_message.slice(0, 30) + (item.user_message.length > 30 ? '...' : '');
          }
          currentLegacySession.updatedAt = itemTime
        }
      }
    } else {
      // Normal session_id grouping
      const sortedItems = [...items].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      const firstItem = sortedItems[0];
      const itemTime = new Date(firstItem.timestamp);
      
      let title = "New Chat";
      for (const item of sortedItems) {
        if (!isGreetingMessage(item.user_message)) {
          title = item.user_message.slice(0, 30) + (item.user_message.length > 30 ? '...' : '');
          break;
        }
      }

      const currentSession: ChatSession = {
        id: sId,
        title: title,
        messages: [
          {
            id: "welcome_" + sId,
            role: "assistant",
            content: "Hello! I am GovGuide AI. Ask me about government schemes, eligibility, loans, subsidies, scholarships, or benefits.",
            timestamp: new Date(itemTime.getTime() - 1000)
          }
        ],
        createdAt: new Date(itemTime.getTime() - 1000),
        updatedAt: itemTime
      };
      
      for (const item of sortedItems) {
        const iTime = new Date(item.timestamp);
        currentSession.messages.push({
          id: (item._id || Date.now().toString()) + "_user",
          role: "user",
          content: item.user_message,
          timestamp: iTime
        });
        currentSession.messages.push({
          id: (item._id || Date.now().toString()) + "_assistant",
          role: "assistant",
          content: item.ai_response,
          timestamp: iTime
        });
        currentSession.updatedAt = iTime;
      }
      sessionsList.push(currentSession);
    }
  }

  // Final sort of all sessions by updatedAt descending
  sessionsList.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  return sessionsList;
}

export default function ChatPage() {
  const router = useRouter()
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [loadingText, setLoadingText] = useState("Thinking...")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const activeRequestIdRef = useRef<string | null>(null)
  const [isNearBottom, setIsNearBottom] = useState(true)
  const [showJumpToLatest, setShowJumpToLatest] = useState(false)

  const activeMessages = activeSessionId
    ? sessions.find(s => s.id === activeSessionId)?.messages || []
    : []

  useEffect(() => {
    // Stage 12: Record destination page ready and usable if navigated from auth flow
    import("@/lib/authProfiler").then(({ authProfiler }) => {
      authProfiler.markDestinationReady();
    }).catch(() => {});

    const token = typeof window !== 'undefined' ? localStorage.getItem("token") : null

    const loadLocalStorageSessions = () => {
      const saved = getScopedItem(STORAGE_KEYS.chatSessions)
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          const parsedSessions = parsed.map((s: any) => ({
            ...s,
            createdAt: new Date(s.createdAt),
            updatedAt: new Date(s.updatedAt),
            messages: s.messages.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }))
          })).filter((s: any) => s.messages.filter((m: any) => m.role === "user").length > 0)
          setSessions(parsedSessions)
          
          // Dynamic opening of sessions via URL search param
          const params = new URLSearchParams(window.location.search)
          const sessionParam = params.get("session")
          if (sessionParam && parsedSessions.some((s: any) => s.id === sessionParam)) {
            setActiveSessionId(sessionParam)
          } else {
            setActiveSessionId(null)
          }
        } catch (e) {
          console.error("Failed to parse sessions", e)
        }
      }
    }

    const fetchHistory = async () => {
      if (!token) {
        loadLocalStorageSessions()
        return
      }

      try {
        const historyData = await apiService.getChatHistory()
        if (historyData && historyData.length > 0) {
          const loadedSessions = reconstructSessionsFromHistory(historyData).filter(s => s.messages.filter(m => m.role === "user").length > 0)
          setSessions(loadedSessions)
          
          // Dynamic opening of sessions via URL search param
          const params = new URLSearchParams(window.location.search)
          const sessionParam = params.get("session")
          if (sessionParam && loadedSessions.some((s: any) => s.id === sessionParam)) {
            setActiveSessionId(sessionParam)
          } else if (loadedSessions.length > 0) {
            setActiveSessionId(loadedSessions[0].id)
          }
          return
        }
      } catch (err) {
        console.error("Failed to fetch history from backend, falling back to localStorage:", err)
      }

      loadLocalStorageSessions()
    }

    fetchHistory()
  }, [router])

  // Auto-open search from ?q= query param (e.g. from homepage category cards)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const q = params.get('q')
    const cat = params.get('cat')
    if (!q) return
    window.history.replaceState({}, '', '/chat')
    const timer = setTimeout(() => {
      handleSend(decodeURIComponent(q), cat ? { action: "category_search", category: cat } : undefined)
    }, 400)
    return () => clearTimeout(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Save sessions to localStorage whenever they change
  useEffect(() => {
    if (sessions.length > 0) {
      setScopedItem(STORAGE_KEYS.chatSessions, JSON.stringify(sessions))
    } else {
      removeScopedItem(STORAGE_KEYS.chatSessions)
    }
  }, [sessions])

  const handleResetProfile = async () => {
    clearUserProfile()
    removeScopedItem(STORAGE_KEYS.profile)
    localStorage.removeItem("eligibility_cache")
    localStorage.removeItem("extracted_profile")
    localStorage.removeItem("recommendation_cache")
    localStorage.removeItem("active_scopes")
    localStorage.removeItem("active_scope")
    window.dispatchEvent(new Event("profileUpdated"))

    // 2. Clear eligibility memory by sending reset to backend
    setIsLoading(true)
    try {
      await apiService.sendMessage("reset")
      
      const systemMsg: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: "Profile has been reset successfully.",
        timestamp: new Date()
      }

      let currentSessionId = activeSessionId
      if (!currentSessionId) {
        currentSessionId = Date.now().toString()
        const newSession: ChatSession = {
          id: currentSessionId,
          title: "Profile Reset",
          messages: [
            {
              id: "welcome",
              role: "assistant",
              content: "Hello! I am GovGuide AI. Ask me about government schemes, eligibility, loans, subsidies, scholarships, or benefits.",
              timestamp: new Date()
            },
            systemMsg
          ],
          createdAt: new Date(),
          updatedAt: new Date()
        }
        setSessions(prev => [newSession, ...prev])
        setActiveSessionId(currentSessionId)
      } else {
        setSessions(prev => prev.map(s => {
          if (s.id === currentSessionId) {
            return {
              ...s,
              messages: [...s.messages, systemMsg],
              updatedAt: new Date()
            }
          }
          return s
        }))
      }
    } catch (err) {
      console.error("Failed to reset eligibility memory on backend:", err)
      alert("Profile cleared locally, but failed to reset eligibility memory on the server.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    // Smart auto-scroll: only scroll when user is near bottom
    if (isNearBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }
  }, [activeMessages, isLoading, isNearBottom])

  // Scroll-event listener: detect near-bottom vs scrolled-up
  useEffect(() => {
    const el = scrollAreaRef.current
    if (!el) return

    const onScroll = () => {
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
      const nearBottom = distanceFromBottom < 120
      setIsNearBottom(nearBottom)
      setShowJumpToLatest(!nearBottom)
    }

    el.addEventListener("scroll", onScroll, { passive: true })
    return () => el.removeEventListener("scroll", onScroll)
  }, [])

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior })
    setIsNearBottom(true)
    setShowJumpToLatest(false)
  }

  const handleNewChat = () => {
    setSessions(prev => prev.filter(s => s.messages.filter(m => m.role === "user").length > 0))
    setActiveSessionId(null)
    setSidebarOpen(false)
  }

  const handleSelectChat = (id: string) => {
    setSessions(prev => prev.filter(s => s.messages.filter(m => m.role === "user").length > 0 || s.id === id))
    setActiveSessionId(id)
    setSidebarOpen(false)
  }

  const { toast } = useToast()

  const isAuthenticated = () => {
    if (typeof window === 'undefined') return false
    return Boolean(localStorage.getItem('token'))
  }

  const handleDeleteChat = async (id: string) => {
    setSessions(prev => {
      const next = prev.filter(s => s.id !== id)
      if (activeSessionId === id) {
        setActiveSessionId(next.length > 0 ? next[0].id : null)
      }
      return next
    })

    if (!isAuthenticated()) {
      return
    }

    try {
      const success = await apiService.deleteChatSession(id)
      if (!success) {
        toast({ title: "Conversation could not be deleted. Please try again.", variant: 'destructive' })
      }
    } catch (err) {
      console.error('Failed to delete chat history from backend:', err)
      toast({ title: "Conversation could not be deleted. Please try again.", variant: 'destructive' })
    }
  }

  const updateAssistantMessage = (sessionId: string, messageId: string, updates: Partial<Message>) => {
    setSessions(prev => prev.map(session => {
      if (session.id !== sessionId) return session
      return {
        ...session,
        messages: session.messages.map(message =>
          message.id === messageId ? { ...message, ...updates } : message
        ),
        updatedAt: new Date()
      }
    }))
  }

  const streamAssistantMessage = async (sessionId: string, messageId: string, finalContent: string, responseMetadata?: any, requestId?: string) => {
    const frames = buildStreamFrames(finalContent)
    updateAssistantMessage(sessionId, messageId, {
      content: "",
      isTyping: false,
      isStreaming: true,
      loadingText: undefined,
      metadata: responseMetadata,
    })

    for (let index = 0; index < frames.length; index++) {
      // Stop streaming if this request was superseded or cancelled
      if (requestId && activeRequestIdRef.current !== requestId) return
      updateAssistantMessage(sessionId, messageId, { content: frames[index] })
      await wait(index < 8 ? 24 : 14)
    }

    // Final check before writing the completed state
    if (requestId && activeRequestIdRef.current !== requestId) return

    updateAssistantMessage(sessionId, messageId, {
      content: finalContent,
      isStreaming: false,
      metadata: responseMetadata,
    })
    speakAssistantResponse(finalContent)
  }

  const handleStop = () => {
    // Abort the in-flight network request
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
    // Invalidate the active request so streaming frames stop
    activeRequestIdRef.current = null
    setIsGenerating(false)
    setIsLoading(false)
  }

  const handleSend = async (content: string, metadata?: any) => {
    // --- Abort any in-flight request before starting a new one ---
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    // Create a new unique request ID and AbortController for this submission
    const requestId = `${Date.now()}_${Math.random().toString(36).slice(2)}`
    activeRequestIdRef.current = requestId
    const controller = new AbortController()
    abortControllerRef.current = controller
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
        title: isGreetingMessage(content) ? "New Chat" : content.slice(0, 30) + (content.length > 30 ? '...' : ''),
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
      setSessions(prev => [newSession, ...prev.filter(s => s.messages.filter(m => m.role === "user").length > 0)])
      setActiveSessionId(currentSessionId)

      // Auto-generate title asynchronously
      if (!isGreetingMessage(content)) {
        apiService.generateTitle(content).then(newTitle => {
          setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, title: newTitle } : s))
        }).catch(e => console.error(e))
      }

    } else {
      // Add user message to existing session
      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
          let updatedTitle = s.title;
          if (s.title === "New Chat" && !isGreetingMessage(content)) {
            updatedTitle = content.slice(0, 30) + (content.length > 30 ? '...' : '');
            // Also generate asynchronously if it was just "New Chat"
            apiService.generateTitle(content).then(newTitle => {
              setSessions(innerPrev => innerPrev.map(innerS => innerS.id === currentSessionId ? { ...innerS, title: newTitle } : innerS))
            }).catch(e => console.error(e))
          }
          return { ...s, title: updatedTitle, messages: [...s.messages, userMessage], updatedAt: new Date() }
        }
        return s
      }))
    }

    const userMessageLower = content.toLowerCase().trim();

    // Detect intent to set loader text
    const isGreeting = isGreetingMessage(userMessageLower);
    const loaderIsDocQuery = ["documents", "required documents", "what documents", "papers needed", "papers", "documents required"].some(t => userMessageLower.includes(t));
    const loaderIsBenefitsQuery = ["benefits of", "benefits", "what will i get", "benefit", "advantages", "what does it offer", "what are the benefits", "amount", "scholarship amount", "sum", "grant", "financial assistance", "how much", "money"].some(t => userMessageLower.includes(t));
    const loaderIsSearchQuery = (
      userMessageLower.includes("scheme") || 
      userMessageLower.includes("yojana") || 
      userMessageLower.includes("scholarship") || 
      userMessageLower.includes("search") || 
      userMessageLower.includes("find")
    ) && !userMessageLower.includes("eligible") && !userMessageLower.includes("eligibility") && !userMessageLower.includes("qualify");
    const loaderIsEligibilityQuery = ["eligibility criteria", "eligibility", "eligible", "criteria", "requirements", "who can apply", "who is eligible", "qualify", "who can", "am i", "can i", "my", "check my", "check if i", "eligible for me", "qualify for me"].some(t => userMessageLower.includes(t));

    let loadingMsg = "Thinking...";
    if (isGreeting) {
      loadingMsg = "Thinking...";
    } else if (loaderIsEligibilityQuery) {
      loadingMsg = "Checking your eligibility...";
    } else if (loaderIsDocQuery) {
      loadingMsg = "Fetching required documents...";
    } else if (loaderIsBenefitsQuery) {
      loadingMsg = "Verifying scheme details...";
    } else if (loaderIsSearchQuery) {
      loadingMsg = "Finding matching schemes...";
    }

    setLoadingText(loadingMsg)
    setIsLoading(true)
    setIsGenerating(true)
    // Always jump to bottom when user submits a new message
    setIsNearBottom(true)
    setShowJumpToLatest(false)
    const sessionId = currentSessionId
    const assistantMessageId = `${Date.now()}_assistant_pending`
    const pendingAssistantMessage: Message = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      timestamp: new Date(),
      isTyping: true,
      loadingText: loadingMsg,
    }

    setSessions(prev => prev.map(session => {
      if (session.id !== sessionId) return session
      return {
        ...session,
        messages: [...session.messages, pendingAssistantMessage],
        updatedAt: new Date()
      }
    }))

    // Detect personal eligibility check vs general info check
    const personalTriggers = ["am i", "can i", "my", "check my", "check if i", "eligible for me", "qualify for me"];
    const isPersonalCheck = personalTriggers.some(t => {
      const regex = new RegExp(`\\b${t.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'i');
      return regex.test(userMessageLower);
    });

    const docTriggers = ["documents", "required documents", "what documents", "papers needed", "papers"];
    const isDocQuery = docTriggers.some(t => {
      const regex = new RegExp(`\\b${t.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'i');
      return regex.test(userMessageLower);
    });

    // Clean query: strip document, eligibility, and general info triggers
    const infoWords = [
      "required documents", "what documents", "papers needed", "documents required", "documents", "papers",
      "eligibility criteria", "eligibility", "eligible", "criteria", "requirements", "who can apply", "who is eligible", "qualify",
      "who can"
    ];
    let cleanQuery = userMessageLower;
    for (const w of infoWords) {
      const regex = new RegExp(`\\b${w.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'gi');
      cleanQuery = cleanQuery.replace(regex, ' ');
    }
    cleanQuery = cleanQuery.trim();

    // Find matching scheme
    const findMatchingSchemeLocal = (query: string, schemesList: any[]) => {
      if (!query || !schemesList) return null;

      let q = query.toLowerCase().trim();
      q = q.replace(/[^\w\s\-]/g, ' ');

      const prefixes = [
        "what is the", "what is", "tell me about the", "tell me about", 
        "explain the", "explain", "details on", "info about", "show me", "about"
      ];
      for (const p of prefixes) {
        if (q.startsWith(p + " ") || q === p) {
          q = q.slice(p.length).trim();
          break;
        }
      }

      if (q.endsWith(" scheme")) {
        q = q.slice(0, -7).trim();
      } else if (q === "scheme") {
        q = "";
      }
      if (q.endsWith(" yojana")) {
        q = q.slice(0, -7).trim();
      } else if (q === "yojana") {
        q = "";
      }

      const normalize = (text: string) => {
        if (!text) return "";
        let t = text.toLowerCase().trim();
        t = t.replace("pradhan mantri", "pm");
        t = t.replace(/[^a-z0-9]+/g, ' ');
        return t.split(/\s+/).filter(Boolean).join(' ');
      };

      const qNorm = normalize(q);
      if (!qNorm) return null;

      const qNoSpace = qNorm.replace(/\s+/g, '');
      const qWords = qNorm.split(' ');
      const candidates: { scheme: any; score: number }[] = [];

      for (const s of schemesList) {
        const nameVal = s.scheme_name || s.title || "";
        const nameNorm = normalize(nameVal);
        const abbrVal = s.abbreviation || "";
        const abbrNorm = normalize(abbrVal);
        const aliases = s.aliases || [];
        const keywords = s.keywords || [];
        const tags = s.tags || [];

        // 1. Exact Name Match
        if (qNorm === nameNorm) {
          candidates.push({ scheme: s, score: 100 });
          continue;
        }

        // 2. Exact Abbr Match
        if (abbrNorm && qNorm === abbrNorm) {
          candidates.push({ scheme: s, score: 95 });
          continue;
        }

        // 3. Exact Alias Match
        let aliasMatched = false;
        for (const alias of aliases) {
          if (qNorm === normalize(alias)) {
            candidates.push({ scheme: s, score: 90 });
            aliasMatched = true;
            break;
          }
        }
        if (aliasMatched) continue;

        // 4. Space-removed exact matching
        if (qNoSpace === nameNorm.replace(/\s+/g, '')) {
          candidates.push({ scheme: s, score: 85 });
          continue;
        }
        if (abbrNorm && qNoSpace === abbrNorm.replace(/\s+/g, '')) {
          candidates.push({ scheme: s, score: 80 });
          continue;
        }
        let aliasNoSpaceMatched = false;
        for (const alias of aliases) {
          if (qNoSpace === normalize(alias).replace(/\s+/g, '')) {
            candidates.push({ scheme: s, score: 75 });
            aliasNoSpaceMatched = true;
            break;
          }
        }
        if (aliasNoSpaceMatched) continue;

        // 5. Fuzzy string similarity matching
        let bestRatio = getSimilarityRatio(qNorm, nameNorm);
        bestRatio = Math.max(bestRatio, getSimilarityRatio(qNoSpace, nameNorm.replace(/\s+/g, '')));
        
        if (abbrNorm) {
          bestRatio = Math.max(bestRatio, getSimilarityRatio(qNorm, abbrNorm), getSimilarityRatio(qNoSpace, abbrNorm.replace(/\s+/g, '')));
        }
        
        for (const alias of aliases) {
          const aliasNorm = normalize(alias);
          bestRatio = Math.max(bestRatio, getSimilarityRatio(qNorm, aliasNorm), getSimilarityRatio(qNoSpace, aliasNorm.replace(/\s+/g, '')));
        }

        if (bestRatio >= 0.75) {
          candidates.push({ scheme: s, score: bestRatio * 70 });
          continue;
        }

        // 6. Fuzzy word subset matching
        const nameWords = nameNorm.split(' ');
        let matchedWordsCount = 0;
        for (const qw of qWords) {
          let wordMatched = false;
          for (const nw of nameWords) {
            if (qw === nw || getSimilarityRatio(qw, nw) >= 0.70) {
              wordMatched = true;
              break;
            }
          }
          if (!wordMatched) {
            for (const alias of aliases) {
              const aliasWords = normalize(alias).split(' ');
              for (const aw of aliasWords) {
                if (qw === aw || getSimilarityRatio(qw, aw) >= 0.70) {
                  wordMatched = true;
                  break;
                }
              }
              if (wordMatched) break;
            }
          }
          if (wordMatched) {
            matchedWordsCount++;
          }
        }

        if (matchedWordsCount === qWords.length) {
          const ratio = qWords.length / Math.max(nameWords.length, 1);
          candidates.push({ scheme: s, score: 40 + ratio * 20 });
          continue;
        }
      }

      if (candidates.length === 0) return null;
      candidates.sort((a, b) => {
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        return (b.scheme.priority_score || 0) - (a.scheme.priority_score || 0);
      });
      return candidates[0].scheme;
    };

    const matchedScheme = findMatchingSchemeLocal(cleanQuery, schemes);

    const categoryPhrases = [
      "pension", "scholarship", "scholarships", "farmer", "farmers", "agriculture", "health", "healthcare",
      "medical", "hospital", "ayushman", "insurance", "women", "msme", "housing", "loan",
      "teacher", "teachers", "teaching", "student", "students", "education", "business", "entrepreneur"
    ];
    let isCategoryQuery = false;
    for (const phrase of categoryPhrases) {
      const regex = new RegExp(`\\b${phrase}\\b`, 'i');
      if (regex.test(userMessageLower)) {
        isCategoryQuery = true;
        break;
      }
    }

    // We only intercept client-side if a specific known scheme is matched AND it is NOT a personal check AND NOT a category query
    if (matchedScheme && !isPersonalCheck && !isCategoryQuery) {
      // Format benefits list
      let benefitsText = "Available as per scheme rules.";
      if (Array.isArray(matchedScheme.benefits)) {
        benefitsText = matchedScheme.benefits
          .map((b: any) => {
            if (typeof b === 'string') return "- " + b;
            if (b && typeof b === 'object') {
              const title = b.title || b.course_type || b.category || b.name || '';
              const desc = b.description || b.desc || (b.total_amount ? `Total: ₹${b.total_amount}` : '') || '';
              if (title && desc) return `- ${title}: ${desc}`;
              if (title) return `- ${title}`;
              if (desc) return `- ${desc}`;
              return "- " + JSON.stringify(b);
            }
            return "";
          })
          .filter(Boolean)
          .join("\n");
      } else if (typeof matchedScheme.benefits === 'string') {
        benefitsText = "- " + matchedScheme.benefits;
      }

      // Format eligibility list
      let eligibilityText = "Standard eligibility rules apply.";
      if (Array.isArray(matchedScheme.eligibility)) {
        eligibilityText = matchedScheme.eligibility.map((e: any) => typeof e === 'string' ? "- " + e : "- " + JSON.stringify(e)).join("\n");
      } else if (typeof matchedScheme.eligibility === 'string') {
        eligibilityText = "- " + matchedScheme.eligibility;
      }

      // Format documents required
      let docsText = "Aadhaar Card, Identity Proof, Address Proof";
      const docsVal = matchedScheme.documents_required || matchedScheme.documents || matchedScheme.required_documents;
      if (Array.isArray(docsVal)) {
        docsText = docsVal.join(", ");
      } else if (typeof docsVal === 'string') {
        docsText = docsVal;
      }

      let responseText = "";
      if (isDocQuery) {
        responseText = `Here are the required documents for **${matchedScheme.scheme_name || matchedScheme.title}**:

${docsText}

To apply, you will typically need these documents ready.`;
      } else {
        responseText = `Here are the details for **${matchedScheme.scheme_name || matchedScheme.title}**:

${matchedScheme.description || matchedScheme.overview || ""}

**Key Benefits:**
${benefitsText}

**Eligibility Criteria:**
${eligibilityText}

**Required Documents:** ${docsText}`;
      }

      await streamAssistantMessage(sessionId, assistantMessageId, responseText.trim(), undefined, requestId)
      setIsLoading(false)
      setIsGenerating(false)
      return;
    }

    try {
      const responseData = await apiService.sendMessage(content, metadata, controller.signal)

      // If this request was superseded by a newer one, discard the response
      if (activeRequestIdRef.current !== requestId) return

      const responseText = responseData.response

      if (responseData.profile) {
        try {
          const localProfile = getUserProfile() || {}
          
          const keyMap: Record<string, string> = {
            "age": "age",
            "gender": "gender",
            "state": "state",
            "occupation": "occupation",
            "income": "income",
            "category": "category",
            "education_level": "education",
            "land_required": "land_required"
          }

          const mergedProfile: Record<string, unknown> = { ...localProfile }
          for (const [bk, bv] of Object.entries(responseData.profile)) {
            const fk = keyMap[bk] || bk
            if (bv !== undefined && bv !== null && String(bv).trim() !== "" && String(bv).trim().toUpperCase() !== "N/A") {
              mergedProfile[fk] = bv
            }
          }

          saveUserProfile(mergedProfile)
        } catch (e) {
          console.error("Error updating user profile in chat page:", e)
        }
      }

      await streamAssistantMessage(sessionId, assistantMessageId, responseText, responseData.metadata, requestId)
    } catch (error) {
      // AbortError means the user clicked Stop (or submitted a new question) — not a real error
      if (error instanceof DOMException && error.name === 'AbortError') {
        // The partial typing indicator message remains; mark it as not streaming
        updateAssistantMessage(sessionId, assistantMessageId, {
          isTyping: false,
          isStreaming: false,
        })
        return
      }
      // Guard: don't overwrite a newer response with an error from an old request
      if (activeRequestIdRef.current !== requestId) return
      await streamAssistantMessage(sessionId, assistantMessageId, "Sorry, I am having trouble connecting to my servers. Please try again later.", undefined, requestId)
    } finally {
      // Only clear loading state if this is still the active request
      if (activeRequestIdRef.current === requestId) {
        setIsLoading(false)
        setIsGenerating(false)
        abortControllerRef.current = null
      }
    }
  }

  // Abort any in-flight request on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  const handleClearChat = () => {
    if (activeSessionId) {
      handleDeleteChat(activeSessionId)
    }
  }

  const handlePinChat = (id: string) => {
    setSessions(prev => prev.map(s => {
      if (s.id === id) {
        return { ...s, isPinned: !s.isPinned }
      }
      return s
    }))
  }

  const handleRenameChat = (id: string, newTitle: string) => {
    setSessions(prev => prev.map(s => {
      if (s.id === id) {
        return { ...s, title: newTitle }
      }
      return s
    }))
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden h-full lg:block">
        <ChatSidebar
          onNewChat={handleNewChat}
          onSelectChat={handleSelectChat}
          onDeleteChat={handleDeleteChat}
          onPinChat={handlePinChat}
          onRenameChat={handleRenameChat}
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
            onPinChat={handlePinChat}
            onRenameChat={handleRenameChat}
            sessions={sessions}
            activeChatId={activeSessionId || undefined}
          />
        </SheetContent>
      </Sheet>

      {/* Main Chat Area */}
      <div className="flex h-full flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-14 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-3 shrink-0">
            <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
              <SheetTrigger asChild className="lg:hidden shrink-0">
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
            </Sheet>
            <Link href="/" className="flex items-center gap-2 lg:hidden shrink-0">
              <GovGuideLogo size={32} />
              <span className="font-semibold hidden sm:inline-block">GovGuide AI</span>
            </Link>
            <div className="hidden lg:block">
              <h1 className="font-medium">Chat Assistant</h1>
              <p className="text-xs text-muted-foreground">Ask about government schemes</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetProfile}
              className="gap-2 text-muted-foreground hover:text-foreground"
            >
              <span className="h-4 w-4 flex items-center justify-center">🔄</span>
              <span className="hidden sm:inline">Reset Profile</span>
            </Button>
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
        <div
          ref={scrollAreaRef}
          className="flex-1 overflow-y-auto px-3 sm:px-6 py-6 pb-12 scrollbar-thin scrollbar-thumb-muted-foreground/30 scrollbar-track-transparent"
        >
          {activeMessages.length === 0 ? (
            <ChatWelcome onSuggestionClick={handleSend} />
          ) : (
            <div className="mx-auto max-w-4xl xl:max-w-5xl">
              {activeMessages.map((message, index) => (
                <ChatMessage
                  key={message.id}
                  role={message.role}
                  content={message.content}
                  timestamp={message.timestamp}
                  isTyping={message.isTyping}
                  isStreaming={message.isStreaming}
                  loadingText={message.loadingText}
                  query={message.role === "assistant" && index > 0 && activeMessages[index - 1].role === "user" ? activeMessages[index - 1].content : ""}
                  onAction={handleSend}
                  metadata={message.metadata}
                />
              ))}
              <div ref={messagesEndRef} className="h-10" />
            </div>
          )}
        </div>
 
        {/* Input Area */}
        <ChatInput onSend={handleSend} onStop={handleStop} isLoading={isLoading} isGenerating={isGenerating} />
      </div>

      {/* Jump to Latest button */}
      {showJumpToLatest && (
        <div className="fixed bottom-28 right-6 z-50">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => scrollToBottom("smooth")}
            className="flex items-center gap-1.5 shadow-lg rounded-full px-3 py-2 text-xs font-medium border border-border"
          >
            <ChevronDown className="h-3.5 w-3.5" />
            Jump to latest
          </Button>
        </div>
      )}

      {/* Floating Hamburger for Mobile */}
      <div className="fixed bottom-28 left-4 z-40 lg:hidden">
        <Button
          onClick={() => setSidebarOpen(true)}
          size="icon"
          className="h-12 w-12 rounded-full shadow-xl bg-primary text-primary-foreground hover:bg-primary/95 transition-transform duration-200 active:scale-95 border border-primary/20"
        >
          <Menu className="h-6 w-6" />
        </Button>
      </div>
    </div>
  )
}
