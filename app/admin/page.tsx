"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { apiService } from "@/services/api"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts'
import { LayoutDashboard, Users, MessageSquare, Search, Settings, Activity, BrainCircuit, ThumbsDown, ThumbsUp, MessageCircleWarning } from "lucide-react"

export default function AdminPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("overview")
  const [overview, setOverview] = useState<any>(null)
  const [aiUsage, setAiUsage] = useState<any>(null)
  const [searchAnalytics, setSearchAnalytics] = useState<any>(null)
  const [users, setUsers] = useState<any[]>([])
  const [features, setFeatures] = useState<Record<string, boolean>>({})
  const [feedback, setFeedback] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const initAdmin = async () => {
      try {
        const storedUser = localStorage.getItem("user")
        if (!storedUser) {
          router.push("/auth")
          return
        }
        
        const user = JSON.parse(storedUser)
        const ADMIN_EMAIL = "amitneduvali@gmail.com" // You can also fetch this from env or backend
        if (user.email !== ADMIN_EMAIL) {
          router.push("/")
          return
        }

        await fetchAllData()
      } catch (err: any) {
        console.error(err)
        setError("Unauthorized or failed to load data.")
      } finally {
        setLoading(false)
      }
    }
    
    initAdmin()
  }, [router])

  const fetchAllData = async () => {
    try {
      const [overviewData, aiData, searchData, usersData, featuresData, feedbackData] = await Promise.all([
        apiService.getAdminOverview(),
        apiService.getAdminAIUsage(),
        apiService.getAdminSearchAnalytics(),
        apiService.getAdminUsers(),
        apiService.getFeatures(),
        apiService.getAdminFeedback().catch(() => null)
      ])
      
      setOverview(overviewData)
      setAiUsage(aiData)
      setSearchAnalytics(searchData)
      setUsers(usersData)
      setFeatures(featuresData)
      setFeedback(feedbackData)
    } catch (err) {
      console.error("Failed to fetch admin data", err)
      setError("Failed to fetch admin data.")
    }
  }

  const handleFeatureToggle = async (key: string, value: boolean) => {
    const newFeatures = { ...features, [key]: value }
    setFeatures(newFeatures)
    try {
      await apiService.updateFeatures(newFeatures)
    } catch (e) {
      console.error("Failed to update features")
      setFeatures(features) // rollback
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading Admin Dashboard...</div>
  }

  if (error) {
    return <div className="min-h-screen flex items-center justify-center text-red-500">{error}</div>
  }

  // Sample chart data
  const aiChartData = [
    { name: 'Gemini', Requests: aiUsage?.Gemini?.Requests || 0, Tokens: aiUsage?.Gemini?.['Tokens Used'] || 0 },
    { name: 'Groq', Requests: aiUsage?.Groq?.Requests || 0, Tokens: aiUsage?.Groq?.['Tokens Used'] || 0 }
  ]

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Sidebar */}
      <div className="w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 p-4">
        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-blue-600" />
          Admin Panel
        </h2>
        <nav className="space-y-2">
          {[
            { id: "overview", label: "Overview", icon: LayoutDashboard },
            { id: "ai-usage", label: "AI Usage", icon: BrainCircuit },
            { id: "search", label: "Search Analytics", icon: Search },
            { id: "feedback", label: "Feedback", icon: MessageCircleWarning },
            { id: "users", label: "Users", icon: Users },
            { id: "features", label: "Features", icon: Settings },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id 
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-400" 
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-8 overflow-auto">
        {activeTab === "overview" && (
          <div className="space-y-6 animate-in fade-in">
            <h1 className="text-2xl font-bold">Dashboard Overview</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {overview && Object.entries(overview).map(([key, value]) => (
                <Card key={key}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-slate-500">{key}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">{String(value)}</div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === "ai-usage" && (
          <div className="space-y-6 animate-in fade-in">
            <h1 className="text-2xl font-bold">AI Provider Usage</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {['Gemini', 'Groq'].map(provider => (
                <Card key={provider}>
                  <CardHeader>
                    <CardTitle>{provider} Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Requests:</span>
                      <span className="font-semibold">{aiUsage?.[provider]?.Requests || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Tokens Used:</span>
                      <span className="font-semibold">{aiUsage?.[provider]?.['Tokens Used'] || 0}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            <Card className="col-span-2">
              <CardHeader>
                <CardTitle>Requests Comparison</CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={aiChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <RechartsTooltip />
                    <Bar dataKey="Requests" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "search" && (
          <div className="space-y-6 animate-in fade-in">
            <h1 className="text-2xl font-bold">Search Analytics</h1>
            <Card>
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="text-4xl font-bold text-blue-600 mb-2">
                    {searchAnalytics?.['Total Searches'] || 0}
                  </div>
                  <div className="text-slate-500">Total Searches Logged</div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "users" && (
          <div className="space-y-6 animate-in fade-in">
            <h1 className="text-2xl font-bold">User Management</h1>
            <Card>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 border-b">
                    <tr>
                      <th className="px-6 py-3 font-medium">Name</th>
                      <th className="px-6 py-3 font-medium">Email</th>
                      <th className="px-6 py-3 font-medium">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u, i) => (
                      <tr key={u.id || i} className="border-b last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-6 py-4">{u.name}</td>
                        <td className="px-6 py-4">{u.email}</td>
                        <td className="px-6 py-4">{new Date(u.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {activeTab === "features" && (
          <div className="space-y-6 animate-in fade-in">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">Feature Flags</h1>
              <Button variant="outline" onClick={fetchAllData}>Refresh Config</Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                "voice", "translation", "chat", "eligibility", "dashboard", 
                "compare", "search", "announcements", "maintenance", 
                "dark_mode", "analytics", "feedback", "registration", "google_login"
              ].map((key) => (
                <Card key={key} className={features[key] ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-900/10' : ''}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex flex-col">
                      <Label className="text-base font-semibold capitalize">{key.replace('_', ' ')}</Label>
                      <span className="text-xs text-slate-500">Toggle {key} feature</span>
                    </div>
                    <Switch 
                      checked={!!features[key]} 
                      onCheckedChange={(val) => handleFeatureToggle(key, val)}
                    />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === "feedback" && (
          <div className="space-y-6 animate-in fade-in">
            <h1 className="text-2xl font-bold">Feedback Analytics</h1>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-blue-600 mb-2">{feedback?.total || 0}</div>
                    <div className="text-slate-500">Total Feedback</div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="text-center flex flex-col items-center">
                    <ThumbsUp className="h-6 w-6 text-emerald-500 mb-2" />
                    <div className="text-3xl font-bold text-emerald-600 mb-1">{feedback?.positive || 0}</div>
                    <div className="text-xs text-slate-500">Helpful</div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="text-center flex flex-col items-center">
                    <ThumbsDown className="h-6 w-6 text-rose-500 mb-2" />
                    <div className="text-3xl font-bold text-rose-600 mb-1">{feedback?.negative || 0}</div>
                    <div className="text-xs text-slate-500">Not Helpful</div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="text-center">
                    <div className="text-lg font-bold text-amber-600 mb-2 mt-2 h-8 overflow-hidden text-ellipsis whitespace-nowrap">
                      {feedback?.most_common_complaint || "None"}
                    </div>
                    <div className="text-slate-500 text-sm">Most Common Issue</div>
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle>Recent Critical Feedback</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {feedback?.recent_feedback?.filter((f: any) => f.rating < 0).map((f: any, i: number) => (
                    <div key={i} className="p-4 border rounded-lg bg-slate-50 dark:bg-slate-900">
                      <div className="flex justify-between mb-2">
                        <Badge variant="destructive">{f.reason}</Badge>
                        <span className="text-xs text-slate-500">{new Date(f.timestamp).toLocaleString()}</span>
                      </div>
                      <div className="text-sm font-medium mb-1">Q: {f.query}</div>
                      <div className="text-sm text-slate-600 dark:text-slate-400 mb-2 bg-slate-100 dark:bg-slate-800 p-2 rounded line-clamp-2">A: {f.response}</div>
                      {f.comment && <div className="text-xs text-slate-500 italic">"{f.comment}"</div>}
                    </div>
                  ))}
                  {(!feedback?.recent_feedback || feedback.recent_feedback.filter((f: any) => f.rating < 0).length === 0) && (
                    <div className="text-center p-8 text-slate-500">No negative feedback recorded yet.</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

function ShieldCheck(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}
