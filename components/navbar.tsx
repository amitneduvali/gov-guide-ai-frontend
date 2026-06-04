"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import { ThemeToggle } from "@/components/theme-toggle"
import { 
  Menu, 
  Bot, 
  Home, 
  MessageSquare, 
  CheckSquare, 
  LayoutDashboard,
  Settings,
  LogIn,
  Bookmark,
  GitCompare,
  BookOpen
} from "lucide-react"
import { cn } from "@/lib/utils"

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/schemes", label: "Popular Schemes", icon: BookOpen },
  { href: "/eligibility", label: "Eligibility", icon: CheckSquare },
  { href: "/compare", label: "Compare", icon: GitCompare },
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/settings", label: "Settings", icon: Settings },
]

export function Navbar() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-background p-1 shadow-sm border border-border/60">
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/5/55/Emblem_of_India.svg"
              alt="National Emblem of India"
              className="h-full w-auto object-contain dark:invert"
            />
          </div>
          <span className="hidden font-semibold sm:inline-block">
            GovGuide AI
          </span>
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
                  {item.label}
                </Button>
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="hidden sm:block">
            <Button size="sm" className="gap-2 transition-all duration-300 hover:scale-[1.08] active:scale-[0.96] hover:shadow-md">
              <LogIn className="h-4 w-4" />
              Sign In
            </Button>
          </Link>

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
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-background p-1 shadow-sm border border-border/60">
                    <img
                      src="https://upload.wikimedia.org/wikipedia/commons/5/55/Emblem_of_India.svg"
                      alt="National Emblem of India"
                      className="h-full w-auto object-contain dark:invert"
                    />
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
                          {item.label}
                        </Button>
                      </Link>
                    )
                  })}
                </nav>
                <div className="mt-auto pt-4">
                  <Link href="/login" onClick={() => setIsOpen(false)}>
                    <Button className="w-full gap-2 transition-all duration-300 hover:scale-[1.05] active:scale-[0.97]">
                      <LogIn className="h-4 w-4" />
                      Sign In
                    </Button>
                  </Link>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
