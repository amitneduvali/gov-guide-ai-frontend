"use client"

import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { SchemeCard } from "@/components/scheme-card"
import { schemes } from "@/lib/data"
import { Bookmark, Search, FolderOpen } from "lucide-react"
import Link from "next/link"

export default function SavedSchemesPage() {
  // Simulating saved schemes (first 3 schemes)
  const savedSchemes = schemes.slice(0, 3)

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-border bg-gradient-to-b from-primary/5 to-background">
          <div className="container mx-auto px-4 py-12 md:py-16">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="secondary" className="mb-4">
                <Bookmark className="mr-2 h-3 w-3" />
                Your Collection
              </Badge>
              <h1 className="mb-4 text-3xl font-bold md:text-4xl">
                Saved Schemes
              </h1>
              <p className="text-muted-foreground">
                Quick access to schemes you&apos;ve bookmarked for later review or application.
              </p>
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 py-12">
          {savedSchemes.length > 0 ? (
            <>
              <div className="mb-6 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {savedSchemes.length} saved schemes
                </p>
                <Button variant="outline" size="sm">
                  Clear All
                </Button>
              </div>

              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {savedSchemes.map((scheme) => (
                  <SchemeCard key={scheme.id} scheme={scheme} />
                ))}
              </div>
            </>
          ) : (
            <Card className="mx-auto max-w-md">
              <CardContent className="flex flex-col items-center py-12 text-center">
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
                  <FolderOpen className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="mb-2 text-xl font-semibold">No Saved Schemes</h3>
                <p className="mb-6 max-w-sm text-muted-foreground">
                  You haven&apos;t saved any schemes yet. Browse available schemes and 
                  click the bookmark icon to save them here.
                </p>
                <Link href="/schemes">
                  <Button className="gap-2">
                    <Search className="h-4 w-4" />
                    Browse Schemes
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
