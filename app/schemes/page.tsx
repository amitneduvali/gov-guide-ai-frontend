"use client"

import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Badge } from "@/components/ui/badge"
import SchemeList from "@/components/SchemeList"
import { Star } from "lucide-react"

export default function SchemesPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      
      <main className="flex-1 bg-gradient-to-b from-background via-background to-background/95">
        {/* Hero Section */}
        <section className="border-b border-border bg-gradient-to-b from-primary/5 via-primary/[0.02] to-transparent py-12 md:py-16">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="secondary" className="mb-4 bg-primary/10 text-primary border border-primary/25 rounded-full px-3 py-1 font-semibold">
                <Star className="mr-1.5 h-3.5 w-3.5 fill-primary text-primary" />
                Browse All Schemes
              </Badge>
              <h1 className="mb-4 text-3xl font-extrabold md:text-4xl tracking-tight bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
                Popular Government Schemes
              </h1>
              <p className="text-muted-foreground text-sm md:text-base max-w-lg mx-auto">
                Explore hundreds of government welfare programs, subsidies, 
                and benefits available to Indian citizens.
              </p>
            </div>
          </div>
        </section>

        {/* Schemes Content Area */}
        <div className="container mx-auto px-4 py-10 max-w-6xl">
          <SchemeList />
        </div>
      </main>

      <Footer />
    </div>
  )
}
