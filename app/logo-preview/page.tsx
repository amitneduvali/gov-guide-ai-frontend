"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

function LogoShield({ size = 120 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="shield-grad" x1="50" y1="5" x2="50" y2="95" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1d4ed8" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
      </defs>
      {/* Rounded Shield */}
      <path d="M50 5 C20 15 10 30 10 50 C10 75 30 90 50 95 C70 90 90 75 90 50 C90 30 80 15 50 5 Z" fill="url(#shield-grad)" />
      <path d="M50 5 C20 15 10 30 10 50 C10 75 30 90 50 95 C70 90 90 75 90 50 C90 30 80 15 50 5 Z" stroke="white" strokeWidth="2" strokeOpacity="0.3" />
      {/* GG */}
      <path d="M48 60 V40 H60 C65 40 68 43 68 48 C68 53 65 56 60 56 H54 V60 H48 Z" fill="none" stroke="white" strokeWidth="6" strokeLinejoin="round" />
      <path d="M35 60 V40 H45 C50 40 53 43 53 48 C53 53 50 56 45 56 H40 V60 H35 Z" fill="none" stroke="white" strokeWidth="6" strokeLinejoin="round" />
      {/* Abstract overlapping Gs */}
      <path d="M42 35 C32 35 25 42 25 50 C25 58 32 65 42 65 H46 V53 H38 V47 H52 V65 C62 65 70 58 70 50 C70 42 62 35 52 35" fill="none" stroke="white" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function LogoCheckmark({ size = 120 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="check-grad" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1d4ed8" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="45" fill="url(#check-grad)" />
      <path d="M45 40 C38 40 32 45 32 52 C32 59 38 64 45 64 H48 V55 H42 V50 H53 V64" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      {/* 2nd G turns into checkmark */}
      <path d="M68 40 C60 40 55 45 55 52 C55 59 60 64 68 64 L75 64 L85 45" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M65 55 H68" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}

function LogoBuilding({ size = 120 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="build-grad" x1="50" y1="10" x2="50" y2="90" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1d4ed8" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
      </defs>
      <rect x="5" y="5" width="90" height="90" rx="20" fill="url(#build-grad)" />
      {/* Pillars / Building */}
      <path d="M20 30 L50 15 L80 30 V35 H20 V30 Z" fill="white" />
      <rect x="30" y="40" width="8" height="35" fill="white" />
      <rect x="46" y="40" width="8" height="35" fill="white" />
      <rect x="62" y="40" width="8" height="35" fill="white" />
      <path d="M20 75 H80 V85 H20 V75 Z" fill="white" />
      {/* GG inside pillars */}
      <path d="M35 55 C33 55 31 57 31 60 C31 63 33 65 35 65 H37 V61 H35" fill="none" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M65 55 C63 55 61 57 61 60 C61 63 63 65 65 65 H67 V61 H65" fill="none" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M49 55 C47 55 45 57 45 60 C45 63 47 65 49 65 H51 V61 H49" fill="none" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function LogoPreview() {
  return (
    <div className="container mx-auto py-12 px-4 space-y-8">
      <div className="text-center space-y-4">
        <Badge>Logo Concepts</Badge>
        <h1 className="text-4xl font-bold">Choose Your Logo</h1>
        <p className="text-muted-foreground max-w-lg mx-auto">
          Please review the three concepts below and let the AI agent know which one you prefer (A, B, or C). 
          Once approved, it will be applied globally across the application.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
        <Card className="text-center p-8 bg-card/50 hover:bg-card hover:shadow-lg transition-all border-primary/20">
          <CardContent className="space-y-6 flex flex-col items-center pt-6">
            <div className="p-4 bg-background rounded-2xl shadow-sm border border-border">
              <LogoShield />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Option A</h2>
              <p className="text-sm text-muted-foreground font-medium mt-2">GG Shield</p>
            </div>
            <p className="text-sm text-muted-foreground">
              A modern, rounded shield emblem enclosing a sleek "GG", representing security, authority, and trust.
            </p>
          </CardContent>
        </Card>

        <Card className="text-center p-8 bg-card/50 hover:bg-card hover:shadow-lg transition-all border-primary/20">
          <CardContent className="space-y-6 flex flex-col items-center pt-6">
            <div className="p-4 bg-background rounded-2xl shadow-sm border border-border">
              <LogoCheckmark />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Option B</h2>
              <p className="text-sm text-muted-foreground font-medium mt-2">GG Checkmark</p>
            </div>
            <p className="text-sm text-muted-foreground">
              A dynamic "GG" where the tail forms a subtle checkmark, emphasizing eligibility, action, and success.
            </p>
          </CardContent>
        </Card>

        <Card className="text-center p-8 bg-card/50 hover:bg-card hover:shadow-lg transition-all border-primary/20">
          <CardContent className="space-y-6 flex flex-col items-center pt-6">
            <div className="p-4 bg-background rounded-2xl shadow-sm border border-border">
              <LogoBuilding />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Option C</h2>
              <p className="text-sm text-muted-foreground font-medium mt-2">GG Gov Building</p>
            </div>
            <p className="text-sm text-muted-foreground">
              A "GG" stylized to incorporate a minimalistic silhouette of a government pillar/building.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
