"use client"

import { useState, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { SchemeCard } from "@/components/scheme-card"
import { 
  Bookmark, 
  Search, 
  FolderOpen, 
  MessageSquare, 
  History, 
  Trash2,
  ExternalLink,
  Sparkles
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { 
  getBookmarkedIds, 
  getRecentSearches, 
  clearRecentSearches, 
  toggleBookmark 
} from "@/lib/utils"
import { normalizeScheme, Scheme } from "@/services/schemeService"
import rawSchemes from "@/data/schemes.json"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function SavedSchemesPage() {
  const router = useRouter()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [activeTab, setActiveTab] = useState("bookmarks")
  const [savedSchemes, setSavedSchemes] = useState<Scheme[]>([])
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const [chatSessions, setChatSessions] = useState<any[]>([])

  const loadData = () => {
    // Load Bookmarks
    const bookmarkIds = getBookmarkedIds()
    const allNormalized = rawSchemes.map(normalizeScheme)
    const filtered = allNormalized.filter(s => bookmarkIds.includes(s.id))
    setSavedSchemes(filtered)

    // Load Searches
    setRecentSearches(getRecentSearches())

    // Load Chat Sessions
    const savedChats = localStorage.getItem("chat_sessions")
    if (savedChats) {
      try {
        const parsed = JSON.parse(savedChats)
        setChatSessions(parsed)
      } catch (e) {
        console.error("Failed to parse saved chats", e)
      }
    } else {
      setChatSessions([])
    }
  }

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/login")
      return
    }
    setIsCheckingAuth(false)
    loadData()

    // Listen to changes in localStorage
    const handleUpdate = () => loadData()
    window.addEventListener("bookmarksUpdated", handleUpdate)
    window.addEventListener("recentSearchesUpdated", handleUpdate)

    return () => {
      window.removeEventListener("bookmarksUpdated", handleUpdate)
      window.removeEventListener("recentSearchesUpdated", handleUpdate)
    }
  }, [router])

  const handleClearAllBookmarks = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("saved_schemes")
      window.dispatchEvent(new Event("bookmarksUpdated"))
    }
  }

  const handleClearChats = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("chat_sessions")
      loadData()
    }
  }

  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading saved collection...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      
      <main className="flex-1 bg-gradient-to-b from-background via-background/98 to-background/95">
        {/* Hero Section */}
        <section className="border-b border-border bg-gradient-to-b from-primary/5 via-primary/[0.01] to-transparent py-12 md:py-16">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="secondary" className="mb-4 bg-primary/10 text-primary border border-primary/25 rounded-full px-3 py-1 font-semibold">
                <Bookmark className="mr-1.5 h-3.5 w-3.5 fill-primary text-primary animate-pulse" />
                Citizen Portal Portfolio
              </Badge>
              <h1 className="mb-4 text-3xl font-extrabold md:text-4xl tracking-tight bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
                Your Saved Collection
              </h1>
              <p className="text-muted-foreground text-sm md:text-base max-w-lg mx-auto">
                Access your bookmarked welfare schemes, past search queries, and 
                archived conversation histories in one unified dashboard.
              </p>
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 py-10 max-w-5xl">
          <Tabs defaultValue="bookmarks" value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <div className="flex items-center justify-between border-b border-border/40 pb-4">
              <TabsList className="bg-muted/50 p-1 rounded-xl border border-border/40">
                <TabsTrigger value="bookmarks" className="rounded-lg font-semibold text-xs transition-all px-4 py-2">
                  Bookmarks ({savedSchemes.length})
                </TabsTrigger>
                <TabsTrigger value="searches" className="rounded-lg font-semibold text-xs transition-all px-4 py-2">
                  Recent Searches ({recentSearches.length})
                </TabsTrigger>
                <TabsTrigger value="chats" className="rounded-lg font-semibold text-xs transition-all px-4 py-2">
                  Chat Archives ({chatSessions.length})
                </TabsTrigger>
              </TabsList>

              {activeTab === "bookmarks" && savedSchemes.length > 0 && (
                <Button variant="ghost" size="sm" onClick={handleClearAllBookmarks} className="text-xs font-bold text-destructive hover:text-destructive/80 flex items-center gap-1.5">
                  <Trash2 className="h-4 w-4" />
                  Clear Bookmarks
                </Button>
              )}

              {activeTab === "chats" && chatSessions.length > 0 && (
                <Button variant="ghost" size="sm" onClick={handleClearChats} className="text-xs font-bold text-destructive hover:text-destructive/80 flex items-center gap-1.5">
                  <Trash2 className="h-4 w-4" />
                  Clear Archives
                </Button>
              )}
            </div>

            {/* Bookmarks Tab Content */}
            <TabsContent value="bookmarks" className="outline-none">
              {savedSchemes.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {savedSchemes.map((scheme) => (
                    <SchemeCard key={scheme.id} scheme={scheme} />
                  ))}
                </div>
              ) : (
                <Card className="mx-auto max-w-md border-border/50 bg-card/40 backdrop-blur shadow-sm">
                  <CardContent className="flex flex-col items-center py-12 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/65 text-muted-foreground">
                      <FolderOpen className="h-7 w-7" />
                    </div>
                    <h3 className="mb-2 text-lg font-bold">No Bookmarked Schemes</h3>
                    <p className="mb-6 text-xs text-muted-foreground max-w-xs leading-relaxed">
                      You haven&apos;t saved any schemes yet. Browse the schemes catalog and click the bookmark icon to save them.
                    </p>
                    <Link href="/schemes">
                      <Button size="sm" className="gap-2 rounded-xl">
                        <Search className="h-4 w-4" />
                        Browse Schemes
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Recent Searches Tab Content */}
            <TabsContent value="searches" className="outline-none">
              {recentSearches.length > 0 ? (
                <Card className="border-border/50 bg-card/30 backdrop-blur-md p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <History className="h-4.5 w-4.5 text-primary" />
                    <h3 className="font-bold text-sm">Recent Queries</h3>
                  </div>
                  <CardDescription className="text-xs mb-6">
                    Click any badge below to instantly run a search for that keyword in the primary schemes directory.
                  </CardDescription>
                  <div className="flex flex-wrap gap-2.5">
                    {recentSearches.map((term, index) => (
                      <Badge 
                        key={index} 
                        variant="outline" 
                        className="text-xs font-semibold px-3.5 py-1.5 rounded-full cursor-pointer bg-background hover:bg-muted border-border/60 hover:scale-[1.03] transition-all flex items-center gap-2"
                        asChild
                      >
                        <Link href={`/schemes?search=${encodeURIComponent(term)}`}>
                          {term}
                          <Search className="h-3 w-3 text-muted-foreground" />
                        </Link>
                      </Badge>
                    ))}
                  </div>
                  <div className="mt-8 border-t border-border/20 pt-4 flex justify-end">
                    <Button variant="outline" size="sm" onClick={clearRecentSearches} className="text-xs rounded-lg text-muted-foreground hover:text-foreground">
                      Clear Search History
                    </Button>
                  </div>
                </Card>
              ) : (
                <Card className="mx-auto max-w-md border-border/50 bg-card/40 backdrop-blur shadow-sm">
                  <CardContent className="flex flex-col items-center py-12 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/65 text-muted-foreground">
                      <History className="h-7 w-7" />
                    </div>
                    <h3 className="mb-2 text-lg font-bold">No Search History</h3>
                    <p className="mb-6 text-xs text-muted-foreground max-w-xs leading-relaxed">
                      Your search history is empty. Searches made in the directory page will appear here for easy access.
                    </p>
                    <Link href="/schemes">
                      <Button size="sm" className="gap-2 rounded-xl">
                        <Search className="h-4 w-4" />
                        Explore Directory
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Chat Archives Tab Content */}
            <TabsContent value="chats" className="outline-none">
              {chatSessions.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {chatSessions.map((session) => (
                    <Card key={session.id} className="border-border/50 bg-card/40 backdrop-blur hover:border-primary/20 transition-all duration-300 group hover:shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <Badge variant="outline" className="text-[10px] font-semibold bg-primary/5 text-primary border-primary/10">
                            {session.messages.length} messages
                          </Badge>
                          <span className="text-[10px] text-muted-foreground font-semibold">
                            {new Date(session.updatedAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric"
                            })}
                          </span>
                        </div>
                        <CardTitle className="text-sm font-bold mt-2 truncate line-clamp-1">
                          {session.title || "Farmer Welfare Schemes Query"}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pb-4">
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-4">
                          {session.messages && session.messages.length > 1 
                            ? session.messages[session.messages.length - 1].content 
                            : "Click to resume conversation with our AI government welfare advisor."}
                        </p>
                        <Button size="sm" variant="outline" className="w-full gap-1.5 text-xs font-semibold group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300" asChild>
                          <Link href={`/chat?session=${session.id}`}>
                            Resume Session
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="mx-auto max-w-md border-border/50 bg-card/40 backdrop-blur shadow-sm">
                  <CardContent className="flex flex-col items-center py-12 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/65 text-muted-foreground">
                      <MessageSquare className="h-7 w-7" />
                    </div>
                    <h3 className="mb-2 text-lg font-bold">No Chat Archives</h3>
                    <p className="mb-6 text-xs text-muted-foreground max-w-xs leading-relaxed">
                      You haven&apos;t started any chat sessions yet. Ask our AI Assistant for personalized scheme recommendations.
                    </p>
                    <Link href="/chat">
                      <Button size="sm" className="gap-2 rounded-xl">
                        <Sparkles className="h-4 w-4" />
                        Start AI Chat
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  )
}
