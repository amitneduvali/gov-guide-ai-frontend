"use client"

import { useState, useEffect } from "react"
import { useTheme } from "next-themes"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Settings,
  Sun,
  Moon,
  Monitor,
  Globe,
  Mic,
  Bell,
  Shield,
  User,
  LogOut,
  Trash2,
  Save,
  CheckCircle2
} from "lucide-react"
import { onUserLogout } from "@/lib/userStorage"

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const router = useRouter()
  
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [successMessage, setSuccessMessage] = useState("")
  const [settings, setSettings] = useState({
    language: "en",
    voiceAssistant: false,
    notifications: false,
    emailNotifications: false,
    schemeAlerts: false,
    twoFactorAuth: false,
  })

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/login")
    } else {
      setIsCheckingAuth(false)
      const savedLanguage = localStorage.getItem("preferredLanguage") || "en"
      const savedVoiceAssistant = localStorage.getItem("voiceAssistant") === "true"
      setSettings(prev => ({ ...prev, language: savedLanguage, voiceAssistant: savedVoiceAssistant }))
    }
  }, [router])

  const handleSave = () => {
    localStorage.setItem("preferredLanguage", settings.language)
    localStorage.setItem("voiceAssistant", String(settings.voiceAssistant))
    // Dispatch a custom event in case other components need to know about settings changes
    window.dispatchEvent(new Event("settingsUpdated"))
    setSuccessMessage("Settings saved successfully!")
    setTimeout(() => {
      setSuccessMessage("")
    }, 3000)
  }

  const handleSignOut = () => {
    onUserLogout()
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    window.dispatchEvent(new Event("authUpdated"))
    router.push("/login")
  }

  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading settings...</p>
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
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Settings className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Settings</h1>
                <p className="text-muted-foreground">
                  Manage your account preferences and settings
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 py-8">
          <div className="mx-auto max-w-3xl space-y-6">
            {successMessage && (
              <Alert className="border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                <AlertDescription>{successMessage}</AlertDescription>
              </Alert>
            )}

            {/* Appearance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sun className="h-5 w-5" />
                  Appearance
                </CardTitle>
                <CardDescription>
                  Customize how GovGuide AI looks on your device
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <Label>Theme</Label>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      onClick={() => setTheme("light")}
                      className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-colors ${
                        theme === "light" 
                          ? "border-primary bg-primary/5" 
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <Sun className="h-6 w-6" />
                      <span className="text-sm font-medium">Light</span>
                    </button>
                    <button
                      onClick={() => setTheme("dark")}
                      className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-colors ${
                        theme === "dark" 
                          ? "border-primary bg-primary/5" 
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <Moon className="h-6 w-6" />
                      <span className="text-sm font-medium">Dark</span>
                    </button>
                    <button
                      onClick={() => setTheme("system")}
                      className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-colors ${
                        theme === "system" 
                          ? "border-primary bg-primary/5" 
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <Monitor className="h-6 w-6" />
                      <span className="text-sm font-medium">System</span>
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Language & Accessibility */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  Language & Accessibility
                </CardTitle>
                <CardDescription>
                  Configure language and accessibility options
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="language">Language</Label>
                    <p className="text-sm text-muted-foreground">
                      Select your preferred language
                    </p>
                  </div>
                  <Select
                    value={settings.language}
                    onValueChange={(value) => setSettings({ ...settings, language: value })}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="hi">Hindi</SelectItem>
                      <SelectItem value="ta">Tamil</SelectItem>
                      <SelectItem value="te">Telugu</SelectItem>
                      <SelectItem value="bn">Bengali</SelectItem>
                      <SelectItem value="mr">Marathi</SelectItem>
                      <SelectItem value="gu">Gujarati</SelectItem>
                      <SelectItem value="kn">Kannada</SelectItem>
                      <SelectItem value="ml">Malayalam</SelectItem>
                      <SelectItem value="pa">Punjabi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="voice">Voice Assistant</Label>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Read chatbot responses aloud when supported
                    </p>
                  </div>
                  <Switch
                    id="voice"
                    checked={settings.voiceAssistant}
                    onCheckedChange={(checked) => setSettings({ ...settings, voiceAssistant: checked })}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Notifications */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Notifications
                </CardTitle>
                <CardDescription>
                  Manage how you receive updates and alerts
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1 opacity-70">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="push" className="text-muted-foreground">Push Notifications</Label>
                      <Badge variant="outline" className="text-xs bg-muted text-muted-foreground border-muted-foreground/30">Coming Soon</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Receive push notifications on this device
                    </p>
                  </div>
                  <Switch
                    id="push"
                    checked={false}
                    disabled
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-1 opacity-70">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="email-notif" className="text-muted-foreground">Email Notifications</Label>
                      <Badge variant="outline" className="text-xs bg-muted text-muted-foreground border-muted-foreground/30">Coming Soon</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Receive updates via email
                    </p>
                  </div>
                  <Switch
                    id="email-notif"
                    checked={false}
                    disabled
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-1 opacity-70">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="alerts" className="text-muted-foreground">Scheme Alerts</Label>
                      <Badge variant="outline" className="text-xs bg-muted text-muted-foreground border-muted-foreground/30">Coming Soon</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Get notified about new matching schemes
                    </p>
                  </div>
                  <Switch
                    id="alerts"
                    checked={false}
                    disabled
                  />
                </div>
              </CardContent>
            </Card>

            {/* Security */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Security
                </CardTitle>
                <CardDescription>
                  Manage your account security settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1 opacity-70">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="2fa" className="text-muted-foreground">Two-Factor Authentication</Label>
                      <Badge variant="outline" className="text-xs bg-muted text-muted-foreground border-muted-foreground/30">Coming Soon</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Add an extra layer of security
                    </p>
                  </div>
                  <Switch
                    id="2fa"
                    checked={false}
                    disabled
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-1 opacity-75">
                    <div className="flex items-center gap-2">
                      <Label className="text-muted-foreground">Change Password</Label>
                      <Badge variant="outline" className="text-xs bg-muted text-muted-foreground border-muted-foreground/30">Coming Soon</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Update your account password
                    </p>
                  </div>
                  <Button variant="outline" size="sm" disabled>
                    Change
                  </Button>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-1 opacity-75">
                    <div className="flex items-center gap-2">
                      <Label className="text-muted-foreground">Active Sessions</Label>
                      <Badge variant="outline" className="text-xs bg-muted text-muted-foreground border-muted-foreground/30">Coming Soon</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Manage your logged-in devices
                    </p>
                  </div>
                  <Button variant="outline" size="sm" disabled>
                    View All
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Account */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Account
                </CardTitle>
                <CardDescription>
                  Manage your account and data
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1 opacity-75">
                    <div className="flex items-center gap-2">
                      <Label className="text-muted-foreground">Export Data</Label>
                      <Badge variant="outline" className="text-xs bg-muted text-muted-foreground border-muted-foreground/30">Coming Soon</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Download a copy of your data
                    </p>
                  </div>
                  <Button variant="outline" size="sm" disabled>
                    Export
                  </Button>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-1 opacity-75">
                    <div className="flex items-center gap-2">
                      <Label className="text-destructive/70">Delete Account</Label>
                      <Badge variant="outline" className="text-xs bg-muted text-muted-foreground border-muted-foreground/30">Coming Soon</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Permanently delete your account and data
                    </p>
                  </div>
                  <Button variant="destructive" size="sm" className="gap-2 opacity-50 cursor-not-allowed" disabled>
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Save Button */}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={handleSignOut} className="gap-2">
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
              <Button onClick={handleSave} className="gap-2">
                <Save className="h-4 w-4" />
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
