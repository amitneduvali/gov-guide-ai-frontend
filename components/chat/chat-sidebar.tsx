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
  Trash2,
  Pin,
  Edit2,
  ArrowRight,
  FileText,
  Search,
  MessageSquarePlus,
  Briefcase
} from "lucide-react"
import { GovGuideLogo } from "@/components/govguide-logo"
import { AssistantAvatar } from "@/components/assistant-avatar"

function getSessionMetadata(session: ChatSession) {
  const text = (session.title + " " + (session.messages || []).map(m => m.content).join(" ")).toLowerCase();
  
  if (text.includes("farm") || text.includes("agricult") || text.includes("kisan") || text.includes("crop")) {
    return { name: "Farmer", image: "/images/categories/farmer.webp", icon: "🌾" };
  }
  if (text.includes("scholar") || text.includes("student") || text.includes("education")) {
    return { name: "Scholarship", image: "/images/categories/students.webp", icon: "🎓" };
  }
  if (text.includes("women") || text.includes("girl") || text.includes("mahila")) {
    return { name: "Women", image: "/images/categories/women.webp", icon: "👩" };
  }
  if (text.includes("business") || text.includes("msme") || text.includes("startup")) {
    return { name: "Business", image: "/images/categories/entrepreneur.webp", icon: "🏢" };
  }
  if (text.includes("health") || text.includes("medic") || text.includes("hospital")) {
    return { name: "Health", image: "/images/categories/healthcare.webp", icon: "🏥" };
  }
  if (text.includes("insur") || text.includes("bima")) {
    return { name: "Insurance", image: "/images/categories/healthcare.webp", icon: "🛡️" };
  }
  if (text.includes("pension") || text.includes("old age")) {
    return { name: "Pension", image: "/images/categories/elderly.webp", icon: "🧓" };
  }
  if (text.includes("hous") || text.includes("awas")) {
    return { name: "Housing", image: "/images/categories/housing.webp", icon: "🏠" };
  }
  if (text.includes("skill") || text.includes("train")) {
    return { name: "Skill Dev", image: "/images/categories/skill.webp", icon: "🛠️" };
  }
  return { name: "General Gov", image: "/images/categories/housing.webp", icon: "🏛️" };
}

function formatTime(date: Date) {
  if (!date) return "";
  const now = new Date();
  const d = new Date(date);
  const isToday = d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  if (isToday) return "Today";
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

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
  onPinChat?: (id: string) => void
  onRenameChat?: (id: string, newTitle: string) => void
}

export function ChatSidebar({ onNewChat, onSelectChat, activeChatId, sessions = [], onDeleteChat, onPinChat, onRenameChat }: ChatSidebarProps) {
  const pathname = usePathname()
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null)
  const [editingChatId, setEditingChatId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState("")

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
          <div className="flex items-center justify-center">
            <GovGuideLogo size={24} />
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
        <div className="space-y-3 pb-6">
          {sessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-4 text-center text-sidebar-foreground/60 h-40 border border-dashed border-sidebar-border rounded-xl mx-2">
              <GovGuideLogo size={32} className="mb-2 opacity-50 grayscale" />
              <p className="text-sm font-medium mb-1">No conversations yet</p>
              <Button onClick={onNewChat} size="sm" variant="outline" className="mt-3 text-xs w-full">
                Start New Chat
              </Button>
            </div>
          ) : (
            [...sessions]
              .sort((a, b) => (b.isPinned === a.isPinned) ? 0 : b.isPinned ? 1 : -1)
              .map((chat) => {
              const meta = getSessionMetadata(chat);
              const isPinned = chat.isPinned;
              const msgCount = chat.messages ? chat.messages.length : 0;
              let lastMsg = "No messages yet";
              if (msgCount > 0) {
                const text = chat.messages[msgCount - 1].content;
                lastMsg = typeof text === 'string' ? text.replace(/[#_*\[\]]/g, '').slice(0, 45) + "..." : "Attachment/Data";
              }
              const isEditing = editingChatId === chat.id;

              return (
              <div
                key={chat.id}
                onClick={() => !isEditing && onSelectChat?.(chat.id)}
                className={cn(
                  "group relative mx-2 flex flex-col overflow-hidden rounded-lg p-2 transition-all duration-300 cursor-pointer",
                  activeChatId === chat.id ? "bg-sidebar-accent/80 shadow-sm" : "hover:bg-sidebar-accent"
                )}
              >
                <div className="flex-1 min-w-0">
                   <div className="flex items-start justify-between mb-1">
                      <div className="flex items-center gap-1 min-w-0">
                         {isEditing ? (
                            <input 
                               autoFocus
                               value={editTitle}
                               onChange={(e) => setEditTitle(e.target.value)}
                               onBlur={() => {
                                  if (editTitle.trim() && onRenameChat) onRenameChat(chat.id, editTitle.trim());
                                  setEditingChatId(null);
                               }}
                               onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                     if (editTitle.trim() && onRenameChat) onRenameChat(chat.id, editTitle.trim());
                                     setEditingChatId(null);
                                  }
                               }}
                               className="w-full text-xs font-semibold bg-background border border-primary/50 rounded px-1 py-0.5 outline-none truncate"
                            />
                         ) : (
                            <h4 className="text-xs font-semibold truncate text-sidebar-foreground pr-4">{chat.title}</h4>
                         )}
                      </div>
                      <span className="text-[9px] text-sidebar-foreground/50 whitespace-nowrap shrink-0 ml-2 mt-0.5">{formatTime(chat.updatedAt)}</span>
                   </div>

                   <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                         <span className="text-[9px] font-medium text-sidebar-foreground/70 bg-sidebar-foreground/10 px-1.5 py-0.5 rounded-sm flex items-center gap-1 whitespace-nowrap">
                            {meta.icon} {meta.name}
                         </span>
                      </div>
                      
                      {/* Hover Actions */}
                      <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity -mr-1">
                         <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5 rounded-full hover:bg-background/80"
                            title={isPinned ? "Unpin" : "Pin"}
                            onClick={(e) => {
                               e.stopPropagation();
                               if (onPinChat) onPinChat(chat.id);
                            }}
                         >
                            <Star className={cn("h-3 w-3", isPinned ? "text-yellow-500 fill-yellow-500" : "text-muted-foreground")} />
                         </Button>
                         <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5 rounded-full hover:bg-background/80"
                            title="Rename"
                            onClick={(e) => {
                               e.stopPropagation();
                               setEditTitle(chat.title);
                               setEditingChatId(chat.id);
                            }}
                         >
                            <Edit2 className="h-3 w-3 text-muted-foreground" />
                         </Button>
                         <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5 rounded-full hover:bg-destructive/10 hover:text-destructive"
                            title="Delete"
                            onClick={(e) => {
                               e.stopPropagation();
                               if (onDeleteChat) onDeleteChat(chat.id);
                            }}
                         >
                            <Trash2 className="h-3 w-3" />
                         </Button>
                      </div>
                   </div>
                </div>
                
                {/* Persistent Pin Icon for Pinned Chats when not hovering */}
                {isPinned && (
                   <div className="absolute top-2 right-2 group-hover:hidden">
                      <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
                   </div>
                )}
              </div>
            )})
          )}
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
