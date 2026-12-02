"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { SchemeCard } from "@/components/scheme-card"
import { getBookmarkedIds, getRecentSearches, getUserProfile, getPinnedIds } from "@/lib/utils"
import {
  getRecentActivities,
  formatRelativeTime,
  ACTIVITY_LABELS,
  type ActivityEntry,
} from "@/lib/activity"
import { useTranslation } from "@/lib/i18n"
import { schemeService } from "@/services/schemeService"
import { Scheme } from "@/types/scheme"
import {
  LayoutDashboard,
  FileText,
  Sparkles,
  Clock,
  BookmarkCheck,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  Calendar,
  GitCompare,
  Eye,
  Bookmark,
  Pin,
  MessageSquare,
  History,
  ExternalLink,
} from "lucide-react"

const ACTIVITY_ICONS: Record<ActivityEntry["type"], typeof Clock> = {
  viewed: Eye,
  eligibility_checked: CheckCircle2,
  saved: BookmarkCheck,
  compared: GitCompare,
  applied: CheckCircle2,
}

export default function DashboardPage() {
  const router = useRouter()
  const { t } = useTranslation()
  const [loading, setLoading] = useState(true)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)

  const [profile, setProfile] = useState<Record<string, unknown> | null>(null)
  const [profileExists, setProfileExists] = useState(false)
  const [recommendedSchemes, setRecommendedSchemes] = useState<Scheme[]>([])
  const [trendingSchemes, setTrendingSchemes] = useState<Scheme[]>([])
  const [savedSchemes, setSavedSchemes] = useState<Scheme[]>([])
  const [pinnedSchemes, setPinnedSchemes] = useState<Scheme[]>([])
  const [chatSessions, setChatSessions] = useState<any[]>([])
  const [activities, setActivities] = useState<ActivityEntry[]>([])
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  
  // Stats
  const [totalChats, setTotalChats] = useState(0)
  const [totalEligibilityChecks, setTotalEligibilityChecks] = useState(0)

  const loadDashboardData = async () => {
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        router.push("/login")
        return
      }
      setIsCheckingAuth(false)

      const allNormalized = await schemeService.getAllSchemes()
      
      const userProfile = getUserProfile()
      setProfile(userProfile)
      const hasProfile = userProfile && Object.values(userProfile).some(
        (v) => v !== undefined && v !== null && v !== ""
      )
      setProfileExists(!!hasProfile)

      let recommended: Scheme[] = []
      if (hasProfile) {
        recommended = await schemeService.checkEligibility(userProfile)
      } else {
        recommended = allNormalized.slice(0, 4)
      }
      setRecommendedSchemes(recommended)

      // Trending Schemes (Top 3)
      setTrendingSchemes(allNormalized.slice(0, 3))

      // Bookmarks & Pins
      const savedIds = getBookmarkedIds()
      const pinIds = getPinnedIds()
      setSavedSchemes(allNormalized.filter(s => savedIds.includes(s.id)))
      setPinnedSchemes(allNormalized.filter(s => pinIds.includes(s.id)))

      // Chats
      const savedChats = localStorage.getItem("chat_sessions")
      let chats: any[] = []
      if (savedChats) {
        try {
          chats = JSON.parse(savedChats)
        } catch (e) {
          console.error("Failed to parse saved chats", e)
        }
      }
      setChatSessions(chats.slice(0, 2)) // Show top 2 recent chats
      setTotalChats(chats.length)

      // Activities
      const allActivities = getRecentActivities(20)
      const eligibilityChecks = allActivities.filter(a => a.type === 'eligibility_checked')
      setActivities(allActivities)
      setTotalEligibilityChecks(eligibilityChecks.length)

      // Recent Searches
      setRecentSearches(getRecentSearches().slice(0, 3))

    } catch (err) {
      console.error("Error loading dashboard metrics:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboardData()

    const onActivity = () => loadDashboardData()
    window.addEventListener("activityUpdated", onActivity)
    window.addEventListener("profileUpdated", loadDashboardData)
    window.addEventListener("bookmarksUpdated", loadDashboardData)
    window.addEventListener("pinnedUpdated", loadDashboardData)

    return () => {
      window.removeEventListener("activityUpdated", onActivity)
      window.removeEventListener("profileUpdated", loadDashboardData)
      window.removeEventListener("bookmarksUpdated", loadDashboardData)
      window.removeEventListener("pinnedUpdated", loadDashboardData)
    }
  }, [router])

  // Profile Completion logic
  let filledFields = 0
  const totalFields = 7
  if (profile) {
    if (profile.age) filledFields++
    if (profile.gender) filledFields++
    if (profile.state) filledFields++
    if (profile.occupation) filledFields++
    if (profile.income !== undefined && profile.income !== "") filledFields++
    if (profile.category) filledFields++
    if (profile.education) filledFields++
  }
  const completionPercent = profileExists ? Math.round((filledFields / totalFields) * 100) : 0

  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">{t("common.loading")}</p>
        </div>
      </div>
    )
  }

  const viewedActivities = activities.filter(a => a.type === 'viewed').slice(0, 3)
  const eligibilityActivities = activities.filter(a => a.type === 'eligibility_checked').slice(0, 3)

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1 bg-muted/20">
        
        {/* Welcome Section */}
        <section className="bg-background border-b border-border">
          <div className="container mx-auto px-4 py-8">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <LayoutDashboard className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">
                    Welcome, {typeof profile?.name === 'string' && profile.name ? profile.name : "Citizen"}
                  </h1>
                  <p className="text-muted-foreground">Here is your central workspace for government benefits.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Main Content */}
            <div className="lg:col-span-8 space-y-10 min-w-0">
              
              {/* Quick Actions */}
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-bold">Quick Actions</h2>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <Link href="/eligibility" className="group">
                    <Card className="h-full hover:border-primary/50 hover:bg-primary/5 transition-all">
                      <CardContent className="flex flex-col items-center justify-center p-6 text-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                          <CheckCircle2 className="h-5 w-5" />
                        </div>
                        <span className="text-sm font-semibold">Check Eligibility</span>
                      </CardContent>
                    </Card>
                  </Link>
                  <Link href="/chat" className="group">
                    <Card className="h-full hover:border-blue-500/50 hover:bg-blue-500/5 transition-all">
                      <CardContent className="flex flex-col items-center justify-center p-6 text-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform">
                          <MessageSquare className="h-5 w-5" />
                        </div>
                        <span className="text-sm font-semibold">Ask AI</span>
                      </CardContent>
                    </Card>
                  </Link>
                  <Link href="/schemes" className="group">
                    <Card className="h-full hover:border-amber-500/50 hover:bg-amber-500/5 transition-all">
                      <CardContent className="flex flex-col items-center justify-center p-6 text-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500 group-hover:scale-110 transition-transform">
                          <FileText className="h-5 w-5" />
                        </div>
                        <span className="text-sm font-semibold">Browse Schemes</span>
                      </CardContent>
                    </Card>
                  </Link>
                  <Link href="/compare" className="group">
                    <Card className="h-full hover:border-rose-500/50 hover:bg-rose-500/5 transition-all">
                      <CardContent className="flex flex-col items-center justify-center p-6 text-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-500 group-hover:scale-110 transition-transform">
                          <GitCompare className="h-5 w-5" />
                        </div>
                        <span className="text-sm font-semibold">Compare</span>
                      </CardContent>
                    </Card>
                  </Link>
                </div>
              </section>

              {/* Recommended Schemes */}
              <section>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-emerald-500" />
                    <h2 className="text-xl font-bold">Recommended for You</h2>
                  </div>
                  <Link href="/eligibility">
                    <Button variant="ghost" size="sm" className="text-primary gap-1">
                      View All Matches <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {loading ? (
                    Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />)
                  ) : recommendedSchemes.length > 0 ? (
                    recommendedSchemes.slice(0, 4).map(scheme => (
                      <SchemeCard key={scheme.id} scheme={scheme} variant="compact" />
                    ))
                  ) : (
                    <Card className="col-span-2 border-dashed">
                      <CardContent className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
                        <Sparkles className="h-8 w-8 mb-3 opacity-20" />
                        <p className="font-semibold text-foreground">No recommendations yet</p>
                        <p className="text-sm">Complete your profile to get personalized scheme matches.</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </section>

              {/* Trending Schemes */}
              <section>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-indigo-500" />
                    <h2 className="text-xl font-bold">Trending Schemes</h2>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {loading ? (
                    Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />)
                  ) : (
                    trendingSchemes.map(scheme => (
                      <SchemeCard key={scheme.id} scheme={scheme} variant="compact" />
                    ))
                  )}
                </div>
              </section>

              {/* Continue Your Journey (History) */}
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <History className="h-5 w-5 text-amber-500" />
                  <h2 className="text-xl font-bold">Continue Your Journey</h2>
                </div>
                
                <div className="grid md:grid-cols-3 gap-4">
                  {/* Recent Chat */}
                  <Card className="hover:border-primary/30 transition-all flex flex-col">
                    <CardHeader className="pb-3 border-b border-border/40 bg-muted/10">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <MessageSquare className="h-4 w-4 text-blue-500" />
                        Recent Chat
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 flex-1 flex flex-col justify-between gap-4">
                      {chatSessions.length > 0 ? (
                        <>
                          <div>
                            <p className="text-sm font-semibold line-clamp-1">{chatSessions[0].title || "Conversation"}</p>
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                              "{chatSessions[0].messages[chatSessions[0].messages.length - 1]?.content}"
                            </p>
                          </div>
                          <Button size="sm" variant="outline" className="w-full text-xs" asChild>
                            <Link href={`/chat?session=${chatSessions[0].id}`}>Continue</Link>
                          </Button>
                        </>
                      ) : (
                        <p className="text-xs text-muted-foreground text-center my-auto">No recent chats.</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Recent Eligibility */}
                  <Card className="hover:border-primary/30 transition-all flex flex-col">
                    <CardHeader className="pb-3 border-b border-border/40 bg-muted/10">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        Recent Eligibility
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 flex-1 flex flex-col justify-between gap-4">
                      {eligibilityActivities.length > 0 ? (
                        <>
                          <div className="space-y-3">
                            {eligibilityActivities.slice(0,2).map(act => (
                              <div key={act.id} className="flex justify-between items-start">
                                <span className="text-sm font-medium line-clamp-1 flex-1">{act.scheme}</span>
                                <span className="text-[10px] text-muted-foreground ml-2 whitespace-nowrap">
                                  {formatRelativeTime(act.timestamp)}
                                </span>
                              </div>
                            ))}
                          </div>
                          <Button size="sm" variant="outline" className="w-full text-xs" asChild>
                            <Link href="/eligibility">View Results</Link>
                          </Button>
                        </>
                      ) : (
                        <p className="text-xs text-muted-foreground text-center my-auto">No eligibility checks yet.</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Viewed Schemes */}
                  <Card className="hover:border-primary/30 transition-all flex flex-col">
                    <CardHeader className="pb-3 border-b border-border/40 bg-muted/10">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Eye className="h-4 w-4 text-primary" />
                        Recently Viewed
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 flex-1 flex flex-col justify-between gap-4">
                      {viewedActivities.length > 0 ? (
                        <>
                          <div className="space-y-3">
                            {viewedActivities.slice(0,2).map(act => (
                              <div key={act.id} className="flex justify-between items-start">
                                <span className="text-sm font-medium line-clamp-1 flex-1">{act.scheme}</span>
                              </div>
                            ))}
                          </div>
                          <Button size="sm" variant="outline" className="w-full text-xs" asChild>
                            <Link href="/schemes">Browse More</Link>
                          </Button>
                        </>
                      ) : (
                        <p className="text-xs text-muted-foreground text-center my-auto">No recently viewed schemes.</p>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </section>

              {/* Saved Schemes */}
              <section id="saved">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Bookmark className="h-5 w-5 text-primary fill-primary" />
                    <h2 className="text-xl font-bold">Saved Schemes</h2>
                  </div>
                </div>
                {savedSchemes.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {savedSchemes.map(scheme => (
                      <SchemeCard key={scheme.id} scheme={scheme} variant="compact" />
                    ))}
                  </div>
                ) : (
                  <Card className="border-dashed">
                    <CardContent className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
                      <Bookmark className="h-8 w-8 mb-3 opacity-20" />
                      <p className="font-semibold text-foreground">No saved schemes</p>
                      <p className="text-sm">Schemes you bookmark will appear here.</p>
                    </CardContent>
                  </Card>
                )}
              </section>
              
            </div>

            {/* Right Column: Sidebar */}
            <div className="lg:col-span-4 space-y-8 min-w-0">

              {/* Profile Summary & Small Stats */}
              <Card className="overflow-hidden border-border/60 shadow-sm">
                <div className="bg-gradient-to-r from-primary/10 to-transparent p-6 border-b border-border/40">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold">Profile Summary</h3>
                    <Badge variant="outline" className="bg-background">{completionPercent}%</Badge>
                  </div>
                  <Progress value={completionPercent} className="h-2 mb-4 bg-background" />
                  <Link href="/eligibility">
                    <Button size="sm" variant="secondary" className="w-full text-xs font-semibold">
                      Edit Profile
                    </Button>
                  </Link>
                </div>
                <CardContent className="p-0">
                  <div className="grid grid-cols-2 divide-x divide-y divide-border/40">
                    <div className="p-4 flex flex-col items-center justify-center text-center hover:bg-muted/30 transition-colors">
                      <span className="text-2xl font-bold text-primary">{completionPercent}%</span>
                      <span className="text-xs text-muted-foreground font-medium mt-1">Completion</span>
                    </div>
                    <div className="p-4 flex flex-col items-center justify-center text-center hover:bg-muted/30 transition-colors">
                      <span className="text-2xl font-bold text-primary">{savedSchemes.length}</span>
                      <span className="text-xs text-muted-foreground font-medium mt-1">Saved</span>
                    </div>
                    <div className="p-4 flex flex-col items-center justify-center text-center hover:bg-muted/30 transition-colors">
                      <span className="text-2xl font-bold text-primary">{totalEligibilityChecks}</span>
                      <span className="text-xs text-muted-foreground font-medium mt-1">Eligibility</span>
                    </div>
                    <div className="p-4 flex flex-col items-center justify-center text-center hover:bg-muted/30 transition-colors">
                      <span className="text-2xl font-bold text-primary">{totalChats}</span>
                      <span className="text-xs text-muted-foreground font-medium mt-1">Chats</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Pinned Schemes */}
              <Card className="border-border/60 shadow-sm">
                <CardHeader className="pb-3 border-b border-border/40">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Pin className="h-4 w-4 text-amber-500 fill-amber-500" />
                    Pinned Schemes
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 flex flex-col gap-3">
                  {pinnedSchemes.length > 0 ? (
                    pinnedSchemes.map(scheme => (
                      <div key={scheme.id} className="flex justify-between items-center p-3 rounded-lg border border-border/40 bg-muted/10 hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => router.push(`/scheme/${scheme.id}`)}>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold line-clamp-1">{scheme.scheme_name || scheme.title || scheme.name || 'Unknown Scheme'}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{scheme.description}</p>
                        </div>
                        <ExternalLink className="h-3 w-3 text-muted-foreground ml-3 shrink-0" />
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6">
                      <p className="text-xs text-muted-foreground">Pin important schemes to access them quickly.</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Application Deadlines (Future Mock) */}
              <Card className="border-border/60 shadow-sm bg-gradient-to-br from-rose-500/5 to-transparent">
                <CardHeader className="pb-3 border-b border-border/40">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-rose-500" />
                    Application Deadlines
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 flex flex-col gap-3">
                  <div className="flex justify-between items-center p-3 rounded-lg border border-border/40 bg-background hover:bg-muted/30 transition-colors">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-rose-500 flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                        Closing Soon
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-1">PM Kisan Samman Nidhi</p>
                    </div>
                    <Badge variant="outline" className="text-[10px] bg-rose-500/10 text-rose-600 border-rose-500/20">2 Days Left</Badge>
                  </div>
                  <div className="flex justify-between items-center p-3 rounded-lg border border-border/40 bg-background hover:bg-muted/30 transition-colors">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-emerald-500 flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                        Open Now
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-1">Post Matric Scholarship</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="w-full text-xs mt-2 text-muted-foreground">
                    Sync with Calendar (Coming Soon)
                  </Button>
                </CardContent>
              </Card>

            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
