"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import { ThemeToggle } from "@/components/theme-toggle"
import { useTheme } from "next-themes"
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import { 
  Menu, 
  Home, 
  MessageSquare, 
  CheckSquare, 
  LayoutDashboard,
  Settings,
  LogIn,
  LogOut,
  Bookmark,
  GitCompare,
  BookOpen,
  Moon,
  Sun,
  ShieldCheck
} from "lucide-react"
import { cn } from "@/lib/utils"
import { onUserLogout } from "@/lib/userStorage"
import { useTranslation } from "@/lib/i18n"
import { GovGuideLogo } from "@/components/govguide-logo"
import { getUserProfile } from "@/lib/utils"
import WhatIfModal from "@/components/what-if-modal"
import { apiService } from "@/services/api"

const navItems = [
  { href: "/", labelKey: "nav.home", icon: Home },
  { href: "/schemes", labelKey: "nav.schemes", icon: BookOpen },
  { href: "/eligibility", labelKey: "nav.eligibility", icon: CheckSquare },
  { href: "/compare", labelKey: "nav.compare", icon: GitCompare },
  { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
]

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useTranslation()
  const { setTheme, theme } = useTheme()
  const [isOpen, setIsOpen] = useState(false)
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    const checkAuth = () => {
      const storedUser = localStorage.getItem("user")
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser))
        } catch (e) {
          setUser(null)
        }
      } else {
        setUser(null)
      }
    }

    checkAuth()
    apiService.warmupBackend()
    window.addEventListener("authUpdated", checkAuth)
    return () => {
      window.removeEventListener("authUpdated", checkAuth)
    }
  }, [])

  const handleSignOut = () => {
    onUserLogout()
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    
    // Dispatch event to sync state across navbar instances
    window.dispatchEvent(new Event("authUpdated"))
    
    router.push("/login")
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 transition-opacity hover:opacity-80">
          <GovGuideLogo size={28} />
          <span className="font-bold text-xl tracking-tight text-foreground hidden sm:inline-block">GovGuide AI</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
                  size="sm"
                  className={cn(
                    "gap-2 transition-all duration-300 hover:scale-[1.08] active:scale-[0.96] hover:shadow-sm",
                    isActive && "bg-secondary"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {t(item.labelKey)}
                </Button>
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <WhatIfModal profile={getUserProfile()} />
          </div>
          {user ? (
            <div className="hidden sm:block">
              <DropdownMenu>
                <DropdownMenuTrigger className="focus:outline-none cursor-pointer">
                  <Avatar className="h-9 w-9 border border-border/80 transition-all hover:scale-105">
                    <AvatarImage src={user.photoURL} alt={user.name} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs uppercase">
                      {user.name ? user.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2) : "U"}
                    </AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 mt-2 rounded-xl" align="end">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user.name}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push("/dashboard")} className="cursor-pointer">
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    <span>Dashboard</span>
                  </DropdownMenuItem>
                  {user.email === "amitneduvali@gmail.com" && (
                    <DropdownMenuItem onClick={() => router.push("/admin")} className="cursor-pointer">
                      <ShieldCheck className="mr-2 h-4 w-4" />
                      <span>Admin Panel</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => router.push("/dashboard#saved")} className="cursor-pointer">
                    <Bookmark className="mr-2 h-4 w-4" />
                    <span>Saved Schemes</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/settings")} className="cursor-pointer">
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTheme(theme === "light" ? "dark" : "light")} className="cursor-pointer">
                    {theme === "light" ? <Moon className="mr-2 h-4 w-4" /> : <Sun className="mr-2 h-4 w-4" />}
                    <span>Toggle Theme</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="text-destructive cursor-pointer focus:bg-destructive/10 dark:focus:bg-destructive/20 focus:text-destructive">
                    <LogOut className="mr-2 h-4 w-4 text-destructive" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <Link href="/login" className="hidden sm:block">
              <Button size="sm" className="gap-2 transition-all duration-300 hover:scale-[1.08] active:scale-[0.96] hover:shadow-md">
                <LogIn className="h-4 w-4" />
                {t("nav.signIn")}
              </Button>
            </Link>
          )}

          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              <div className="flex flex-col gap-4 pt-8">
                <Link href="/" className="flex items-center gap-3 px-2" onClick={() => setIsOpen(false)}>
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-background shadow-sm border border-border/60">
                    <GovGuideLogo size={32} />
                  </div>
                  <span className="font-semibold">GovGuide AI</span>
                </Link>
                <nav className="flex flex-col gap-1 pt-4">
                  {navItems.map((item) => {
                    const Icon = item.icon
                    const isActive = pathname === item.href
                    return (
                      <Link key={item.href} href={item.href} onClick={() => setIsOpen(false)}>
                        <Button
                          variant={isActive ? "secondary" : "ghost"}
                          className="w-full justify-start gap-3 transition-all duration-300 hover:scale-[1.05] active:scale-[0.97]"
                        >
                          <Icon className="h-4 w-4" />
                          {t(item.labelKey)}
                        </Button>
                      </Link>
                    )
                  })}
                </nav>
                <div className="mt-auto pt-4">
                  {user ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 px-2 py-1.5 rounded-lg bg-muted/40">
                        <Avatar className="h-10 w-10 border border-border/80">
                          <AvatarImage src={user.photoURL} alt={user.name} />
                          <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs uppercase">
                            {user.name ? user.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2) : "U"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col min-w-0">
                          <p className="text-sm font-medium leading-tight truncate">{user.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                        </div>
                      </div>
                      
                      <div className="flex flex-col gap-2 pt-2 pb-2">
                        <Link href="/dashboard#saved" onClick={() => setIsOpen(false)}>
                          <Button variant="ghost" className="w-full justify-start gap-3">
                            <Bookmark className="h-4 w-4" />
                            Saved Schemes
                          </Button>
                        </Link>
                        {user.email === "amitneduvali@gmail.com" && (
                          <Link href="/admin" onClick={() => setIsOpen(false)}>
                            <Button variant="ghost" className="w-full justify-start gap-3">
                              <ShieldCheck className="h-4 w-4" />
                              Admin Panel
                            </Button>
                          </Link>
                        )}
                        <Link href="/settings" onClick={() => setIsOpen(false)}>
                          <Button variant="ghost" className="w-full justify-start gap-3">
                            <Settings className="h-4 w-4" />
                            Settings
                          </Button>
                        </Link>
                        <Button variant="ghost" className="w-full justify-start gap-3" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
                          {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                          Toggle Theme
                        </Button>
                      </div>

                      <Button onClick={() => { handleSignOut(); setIsOpen(false); }} variant="destructive" className="w-full gap-2 transition-all duration-300">
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </Button>
                    </div>
                  ) : (
                    <Link href="/login" onClick={() => setIsOpen(false)}>
                      <Button className="w-full gap-2 transition-all duration-300 hover:scale-[1.05] active:scale-[0.97]">
                        <LogIn className="h-4 w-4" />
                        Sign In
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
