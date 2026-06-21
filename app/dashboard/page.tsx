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
import { SchemeCard } from "@/components/scheme-card"
import { getBookmarkedIds, getRecentSearches, getUserProfile } from "@/lib/utils"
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
  AlertCircle,
  Bell,
  Calendar
} from "lucide-react"

const recentActivityMock = [
  {
    type: "viewed",
    scheme: "PM Kisan Samman Nidhi",
    time: "2 hours ago",
    icon: Clock
  },
  {
    type: "saved",
    scheme: "Ayushman Bharat Yojana",
    time: "Yesterday",
    icon: BookmarkCheck
  },
  {
    type: "applied",
    scheme: "PM Awas Yojana",
    time: "3 days ago",
    icon: CheckCircle2
  },
  {
    type: "reminder",
    scheme: "Sukanya Samriddhi Yojana",
    time: "Deadline in 5 days",
    icon: AlertCircle
  }
]

const notifications = [
  {
    title: "New Scheme Available",
    description: "A new education scholarship matching your profile",
    time: "1 hour ago",
    unread: true
  },
  {
    title: "Application Status Update",
    description: "Your PM Awas Yojana application is under review",
    time: "2 days ago",
    unread: true
  },
  {
    title: "Deadline Reminder",
    description: "Sukanya Samriddhi enrollment closes in 5 days",
    time: "3 days ago",
    unread: false
  }
]

export default function DashboardPage() {
  const router = useRouter()
  const [stats, setStats] = useState([
    {
      title: "Total Schemes",
      value: "...",
      change: "Loading catalog...",
      icon: FileText,
      trend: "up"
    },
    {
      title: "Recommended",
      value: "...",
      change: "Based on profile",
      icon: Sparkles,
      trend: "neutral"
    },
    {
      title: "Recently Viewed",
      value: "...",
      change: "Last 7 days",
      icon: Clock,
      trend: "neutral"
    },
    {
      title: "Saved Schemes",
      value: "...",
      change: "Saved catalog",
      icon: BookmarkCheck,
      trend: "up"
    }
  ])

  const [recommendedSchemes, setRecommendedSchemes] = useState<Scheme[]>([])
  const [profile, setProfile] = useState<any>(null)
  const [profileExists, setProfileExists] = useState(false)
  const [loading, setLoading] = useState(true)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const token = localStorage.getItem("token")
        if (!token) {
          router.push("/login")
          return
        }
        setIsCheckingAuth(false)

        const allNormalized = await schemeService.getAllSchemes()
        const savedIds = getBookmarkedIds()
        const recentQueries = getRecentSearches()
        const userProfile = getUserProfile()

        setProfile(userProfile)
        const hasProfile = userProfile && Object.values(userProfile).some(v => v !== undefined && v !== null && v !== "")
        setProfileExists(!!hasProfile)

        let recommended: Scheme[] = []
        if (hasProfile) {
          recommended = await schemeService.checkEligibility(userProfile)
        } else {
          // fallback to first 4 schemes as popular schemes
          recommended = allNormalized.slice(0, 4)
        }
        setRecommendedSchemes(recommended)

        setStats([
          {
            title: "Total Schemes",
            value: allNormalized.length.toString(),
            change: "Active catalog",
            icon: FileText,
            trend: "up"
          },
          {
            title: "Recommended",
            value: hasProfile ? recommended.length.toString() : "0",
            change: hasProfile ? "Matching your profile" : "Set up profile",
            icon: Sparkles,
            trend: "neutral"
          },
          {
            title: "Recently Viewed",
            value: recentQueries.length.toString(),
            change: "Recent searches",
            icon: Clock,
            trend: "neutral"
          },
          {
            title: "Saved Schemes",
            value: savedIds.length.toString(),
            change: "Bookmarked schemes",
            icon: BookmarkCheck,
            trend: "up"
          }
        ])
      } catch (err) {
        console.error("Error loading dashboard metrics:", err)
      } finally {
        setLoading(false)
      }
    }

    loadDashboardData()
  }, [])

  // Calculate profile completion metrics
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
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      
      <main className="flex-1 bg-muted/30">
        {/* Header */}
        <section className="border-b border-border bg-background">
          <div className="container mx-auto px-4 py-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <LayoutDashboard className="h-6 w-6 text-primary" />
                  <h1 className="text-2xl font-bold">Dashboard</h1>
                </div>
                <p className="mt-1 text-muted-foreground">
                  Welcome back! Here&apos;s your scheme discovery overview.
                </p>
              </div>
              <div className="flex gap-3">
                <Link href="/eligibility">
                  <Button variant="outline" className="gap-2">
                    <Sparkles className="h-4 w-4" />
                    Check Eligibility
                  </Button>
                </Link>
                <Link href="/chat">
                  <Button className="gap-2">
                    Ask AI Assistant
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 py-8">
          {/* Stats Grid */}
          <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon
              return (
                <Card key={stat.title}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      {stat.trend === "up" && (
                        <TrendingUp className="h-4 w-4 text-green-500" />
                      )}
                    </div>
                    <div className="mt-4">
                      <p className="text-2xl font-bold">{stat.value}</p>
                      <p className="text-sm text-muted-foreground">{stat.title}</p>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">{stat.change}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Main Content */}
            <div className="space-y-8 lg:col-span-2">
              {/* AI Recommendations */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-primary" />
                        {profileExists ? "AI Recommendations" : "Popular Schemes"}
                      </CardTitle>
                      <CardDescription>
                        {profileExists ? "Schemes matching your profile" : "Explore popular government welfare schemes"}
                      </CardDescription>
                    </div>
                    <Link href="/eligibility">
                      <Button variant="ghost" size="sm" className="gap-1">
                        View All
                        <ArrowRight className="h-3 w-3" />
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    {recommendedSchemes.slice(0, 4).map((scheme) => (
                      <SchemeCard key={scheme.id} scheme={scheme} variant="compact" />
                    ))}
                    {recommendedSchemes.length === 0 && !loading && (
                      <div className="col-span-2 py-8 text-center text-muted-foreground text-sm">
                        No schemes found matching your criteria. Try updating your profile details.
                      </div>
                    )}
                    {loading && (
                      <div className="col-span-2 py-8 text-center text-muted-foreground text-sm">
                        Loading recommendations...
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Profile Completion */}
              <Card>
                <CardHeader>
                  <CardTitle>Profile Completion</CardTitle>
                  <CardDescription>
                    Complete your profile for better recommendations
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{completionPercent}% Complete</span>
                    <span className="text-sm text-muted-foreground">{filledFields} of 7 fields</span>
                  </div>
                  <Progress value={completionPercent} className="h-2" />
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={profile?.age && profile?.gender ? "secondary" : "outline"}>Basic Info</Badge>
                    <Badge variant={profile?.income !== undefined && profile?.income !== "" ? "secondary" : "outline"}>Income Details</Badge>
                    <Badge variant={profile?.state ? "secondary" : "outline"}>State</Badge>
                    <Badge variant={profile?.occupation ? "secondary" : "outline"}>Occupation</Badge>
                    <Badge variant={profile?.category ? "secondary" : "outline"}>Social Category</Badge>
                    <Badge variant={profile?.education ? "secondary" : "outline"}>Education</Badge>
                  </div>
                  <Link href="/eligibility" className="w-full block">
                    <Button variant="outline" className="w-full">
                      {profileExists ? "Update Profile" : "Complete Profile"}
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentActivityMock.map((activity, index) => {
                      const Icon = activity.icon
                      return (
                        <div key={index} className="flex items-center gap-4">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                            <Icon className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium">{activity.scheme}</p>
                            <p className="text-xs text-muted-foreground capitalize">
                              {activity.type} · {activity.time}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Notifications */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Bell className="h-5 w-5" />
                      Notifications
                    </CardTitle>
                    <Badge variant="secondary">
                      {notifications.filter(n => n.unread).length} New
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {notifications.map((notification, index) => (
                    <div
                      key={index}
                      className={`rounded-lg border p-3 ${
                        notification.unread ? "border-primary/20 bg-primary/5" : "border-border"
                      }`}
                    >
                      <p className="text-sm font-medium">{notification.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {notification.description}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {notification.time}
                      </p>
                    </div>
                  ))}
                  <Button variant="ghost" className="w-full text-sm">
                    View All Notifications
                  </Button>
                </CardContent>
              </Card>

              {/* Upcoming Deadlines */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    Upcoming Deadlines
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg bg-destructive/10 p-3">
                    <div>
                      <p className="text-sm font-medium">Sukanya Samriddhi</p>
                      <p className="text-xs text-muted-foreground">Enrollment</p>
                    </div>
                    <Badge variant="destructive">5 days</Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                    <div>
                      <p className="text-sm font-medium">PM Scholarship</p>
                      <p className="text-xs text-muted-foreground">Application</p>
                    </div>
                    <Badge variant="secondary">2 weeks</Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                    <div>
                      <p className="text-sm font-medium">Mudra Loan</p>
                      <p className="text-xs text-muted-foreground">Document Update</p>
                    </div>
                    <Badge variant="secondary">1 month</Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-2">
                  <Link href="/chat">
                    <Button variant="outline" className="w-full justify-start gap-2">
                      <Sparkles className="h-4 w-4" />
                      Ask AI for Help
                    </Button>
                  </Link>
                  <Link href="/eligibility">
                    <Button variant="outline" className="w-full justify-start gap-2">
                      <CheckCircle2 className="h-4 w-4" />
                      Check Eligibility
                    </Button>
                  </Link>
                  <Link href="/schemes">
                    <Button variant="outline" className="w-full justify-start gap-2">
                      <FileText className="h-4 w-4" />
                      Browse Schemes
                    </Button>
                  </Link>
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
