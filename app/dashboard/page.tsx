"use client"

import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { SchemeCard } from "@/components/scheme-card"
import { schemes } from "@/lib/data"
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

const stats = [
  {
    title: "Total Schemes",
    value: "547",
    change: "+12 this month",
    icon: FileText,
    trend: "up"
  },
  {
    title: "Recommended",
    value: "24",
    change: "Based on profile",
    icon: Sparkles,
    trend: "neutral"
  },
  {
    title: "Recently Viewed",
    value: "8",
    change: "Last 7 days",
    icon: Clock,
    trend: "neutral"
  },
  {
    title: "Saved Schemes",
    value: "5",
    change: "2 new applications",
    icon: BookmarkCheck,
    trend: "up"
  }
]

const recentActivity = [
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
                        AI Recommendations
                      </CardTitle>
                      <CardDescription>
                        Schemes matching your profile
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
                    {schemes.slice(0, 4).map((scheme) => (
                      <SchemeCard key={scheme.id} scheme={scheme} variant="compact" />
                    ))}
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
                    <span className="text-sm font-medium">65% Complete</span>
                    <span className="text-sm text-muted-foreground">6 of 10 fields</span>
                  </div>
                  <Progress value={65} className="h-2" />
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">Basic Info</Badge>
                    <Badge variant="secondary">Income Details</Badge>
                    <Badge variant="outline">Documents</Badge>
                    <Badge variant="outline">Bank Details</Badge>
                    <Badge variant="outline">Address Proof</Badge>
                  </div>
                  <Button variant="outline" className="w-full">
                    Complete Profile
                  </Button>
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
                    {recentActivity.map((activity, index) => {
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
