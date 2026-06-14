"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ChatSession } from "@/lib/data"
import {
  Bot,
  Home,
  MessageSquare,
  CheckSquare,
  Star,
  Bookmark,
  Settings,
  Plus,
  History,
  Trash2
} from "lucide-react"

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/chat", label: "Chat Assistant", icon: MessageSquare },
  { href: "/eligibility", label: "Eligibility Checker", icon: CheckSquare },
  { href: "/schemes", label: "Popular Schemes", icon: Star },
  { href: "/saved", label: "Saved Schemes", icon: Bookmark },
  { href: "/settings", label: "Settings", icon: Settings },
]

interface ChatSidebarProps {
  onNewChat?: () => void
  onSelectChat?: (id: string) => void
  activeChatId?: string
  sessions?: ChatSession[]
  onDeleteChat?: (id: string) => void
}

export function ChatSidebar({ onNewChat, onSelectChat, activeChatId, sessions = [], onDeleteChat }: ChatSidebarProps) {
  const pathname = usePathname()
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("user")
      if (stored) {
        try {
          setUser(JSON.parse(stored))
        } catch (e) {
          console.error("Failed to parse user details from local storage", e)
        }
      }
    }
  }, [])

  return (
    <div className="flex h-full w-64 flex-col border-r border-border bg-sidebar">
      {/* Header */}
      <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-primary">
            <Bot className="h-4 w-4 text-sidebar-primary-foreground" />
          </div>
          <span className="font-semibold text-sidebar-foreground">GovGuide AI</span>
        </Link>
      </div>

      {/* New Chat Button */}
      <div className="p-3">
        <Button 
          onClick={onNewChat} 
          className="w-full justify-start gap-2"
          variant="outline"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
      </div>

      {/* Navigation */}
      <div className="px-3 pb-2">
        <p className="mb-2 px-2 text-xs font-medium uppercase tracking-wider text-sidebar-foreground/50">
          Navigation
        </p>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "w-full justify-start gap-2 text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    isActive && "bg-sidebar-accent text-sidebar-accent-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Button>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Chat History */}
      <div className="flex-1 overflow-y-auto px-3 pb-4">
        <div className="mb-2 flex items-center gap-2 px-2 sticky top-0 bg-sidebar py-2 z-10">
          <History className="h-3 w-3 text-sidebar-foreground/50" />
          <p className="text-xs font-medium uppercase tracking-wider text-sidebar-foreground/50">
            Recent Chats
          </p>
        </div>
        <div className="space-y-1">
          {sessions.length === 0 ? (
            <p className="px-2 text-xs text-sidebar-foreground/40">No recent chats</p>
          ) : (
            sessions.map((chat) => (
            <div
              key={chat.id}
              onClick={() => onSelectChat?.(chat.id)}
              className={cn(
                "group flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-sidebar-accent cursor-pointer",
                activeChatId === chat.id && "bg-sidebar-accent"
              )}
            >
              <div className="flex items-center gap-2 truncate">
                <MessageSquare className="h-4 w-4 shrink-0 text-sidebar-foreground/50" />
                <span className="truncate text-sidebar-foreground/70">{chat.title}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation()
                  if (onDeleteChat) onDeleteChat(chat.id)
                }}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          )))}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2 rounded-lg bg-sidebar-accent/50 px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
            <span className="text-sm font-medium text-primary">
              {user?.name ? user.name.charAt(0).toUpperCase() : "G"}
            </span>
          </div>
          <div className="flex-1 truncate">
            <p className="truncate text-sm font-medium text-sidebar-foreground">
              {user?.name || "Guest User"}
            </p>
            {user ? (
              <p className="truncate text-xs text-sidebar-foreground/50">Free Plan</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
