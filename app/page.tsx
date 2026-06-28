"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import CountUp from "react-countup"
import { TypeAnimation } from "react-type-animation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { SchemeCard } from "@/components/scheme-card"
import { CategoryCarousel } from "@/components/category-carousel"
import { schemes } from "@/lib/data"
import { useTranslation } from "@/lib/i18n/provider"
import { 
  ArrowRight, 
  Bot, 
  CheckCircle2, 
  FileSearch, 
  Lightbulb, 
  MessageSquare, 
  Shield, 
  Sparkles,
  Users,
  Zap,
  TrendingUp,
  Award,
  Sprout,
  GraduationCap,
  Activity,
  Coins,
  Heart,
  Briefcase,
  Users2
} from "lucide-react"

import { welfareCategories } from "@/lib/content/categories"

const features = [
  {
    icon: MessageSquare,
    title: "AI Chat Assistant",
    description: "Get instant answers about government schemes through natural conversation with our AI."
  },
  {
    icon: FileSearch,
    title: "Eligibility Checker",
    description: "Find schemes you qualify for by answering a few simple questions about yourself."
  },
  {
    icon: Lightbulb,
    title: "Smart Recommendations",
    description: "AI-powered suggestions based on your profile, location, and specific needs."
  },
  {
    icon: Shield,
    title: "Verified Information",
    description: "All scheme details are sourced from official government portals and regularly updated."
  },
]

const stats = [
  { value: "500+", label: "Government Schemes", icon: Award },
  { value: "10M+", label: "Citizens Helped", icon: Users },
  { value: "98%", label: "Accuracy Rate", icon: TrendingUp },
  { value: "24/7", label: "AI Assistance", icon: Zap },
]

export default function HomePage() {
  const router = useRouter()
  const { t } = useTranslation()

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden lg:bg-transparent">
          {/* Mobile Background Image & Overlay */}
          <div 
            className="absolute inset-0 bg-cover bg-center lg:hidden"
            style={{ backgroundImage: "url('/national_welfare_banner.png')" }}
          />
          <div className="absolute inset-0 bg-black/60 lg:hidden" />
          
          {/* Desktop background gradients */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/10 hidden lg:block" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent hidden lg:block" />
          
          <div className="container relative mx-auto px-4 py-16 md:py-24 lg:py-28">
            <div className="grid lg:grid-cols-12 gap-12 items-center">
              {/* Left Column: Text & Stats */}
              <div className="lg:col-span-7 flex flex-col text-left">
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white lg:bg-background p-1.5 shadow border border-white/20 lg:border-border/80 glow">
                    <img
                      src="https://upload.wikimedia.org/wikipedia/commons/5/55/Emblem_of_India.svg"
                      alt="National Emblem of India"
                      className="h-full w-auto object-contain dark:invert"
                    />
                  </div>
                  <Badge variant="secondary" className="px-3 py-1 bg-white/10 text-white border-white/20 lg:bg-secondary lg:text-secondary-foreground lg:border-transparent">
                    <Sparkles className="mr-2 h-3.5 w-3.5 text-amber-500 animate-pulse" />
                    Official AI Government Services
                  </Badge>
                </div>
                
                <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl text-left leading-[1.15] text-white lg:text-foreground">
                  National Portal for
                  <br />
                  <span className="gradient-text">AI Government Schemes</span>
                </h1>
                
                <div className="mb-8 text-left text-base text-slate-200 lg:text-muted-foreground md:text-lg max-w-xl leading-relaxed h-[60px] sm:h-[84px] md:h-[60px]">
                  One-stop AI eligibility checker and welfare advisor. Find{" "}
                  <TypeAnimation
                    sequence={[
                      "Scholarships", 2500,
                      "Farmer Subsidies", 2500,
                      "Startup Loans", 2500,
                      "Women Welfare", 2500,
                      "Student Benefits", 2500,
                    ]}
                    wrapper="span"
                    speed={50}
                    className="font-semibold text-white lg:text-foreground underline decoration-primary/30 underline-offset-4"
                    repeat={Infinity}
                  />
                  {" "}tailored directly to your profile.
                </div>
                
                <div className="flex flex-col sm:flex-row gap-4 mb-10 justify-start">
                  <Link href="/chat">
                    <Button size="lg" className="w-full sm:w-auto gap-2 px-8 py-6 text-base transition-all duration-300 hover:scale-[1.05] hover:shadow-lg active:scale-[0.97] hover:bg-primary/95">
                      <MessageSquare className="h-5 w-5 animate-bounce" />
                      Start Chat Assistant
                    </Button>
                  </Link>
                  <Link href="/eligibility">
                    <Button size="lg" variant="outline" className="w-full sm:w-auto gap-2 px-8 py-6 text-base transition-all duration-300 hover:scale-[1.05] hover:shadow-md active:scale-[0.97] bg-white/10 text-white border-white/20 lg:bg-background lg:text-foreground lg:border-border">
                      Check Eligibility
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>

                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5, duration: 0.8 }}
                  className="mb-10 flex flex-col gap-1 text-sm text-slate-300 lg:text-muted-foreground border-l-2 border-primary/50 pl-4"
                >
                  <p className="font-medium text-white lg:text-foreground">Trusted AI for Indian Welfare Discovery</p>
                  <p className="text-slate-300 lg:text-muted-foreground">Powered by AI + Government Data</p>
                </motion.div>

                {/* Left side stats - matching reference image */}
                <div className="flex flex-wrap items-center gap-8 border-t border-white/20 lg:border-border/60 pt-8 text-sm">
                  <div className="flex flex-col">
                    <span className="text-2xl font-bold text-white lg:text-foreground">
                      <CountUp end={500} duration={2.5} />+
                    </span>
                    <span className="text-[10px] text-slate-300 lg:text-muted-foreground uppercase tracking-wider font-semibold">Schemes Enrolled</span>
                  </div>
                  <div className="h-8 w-px bg-white/20 lg:bg-border/60 hidden sm:block" />
                  <div className="flex flex-col">
                    <span className="text-2xl font-bold text-white lg:text-foreground">
                      <CountUp end={28} duration={2.5} /> States
                    </span>
                    <span className="text-[10px] text-slate-300 lg:text-muted-foreground uppercase tracking-wider font-semibold">Regional Coverage</span>
                  </div>
                  <div className="h-8 w-px bg-white/20 lg:bg-border/60 hidden sm:block" />
                  <div className="flex flex-col">
                    <span className="text-2xl font-bold text-white lg:text-foreground">
                      <CountUp end={24} duration={2.5} />/7 Live
                    </span>
                    <span className="text-[10px] text-slate-300 lg:text-muted-foreground uppercase tracking-wider font-semibold">Instant AI Analysis</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Category Carousel */}
              <div className="lg:col-span-5 relative w-full mx-auto lg:max-w-none mt-8 lg:mt-0 h-[450px]">
                <CategoryCarousel />
              </div>
            </div>
          </div>
        </section>

        {/* Welfare Category Cards */}
        <section className="relative py-16 md:py-20 bg-gradient-to-b from-muted/40 via-background to-background">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <Badge variant="secondary" className="mb-4">Explore by Category</Badge>
              <h2 className="mb-3 text-3xl font-bold md:text-4xl">Find Schemes For You</h2>
              <p className="text-muted-foreground">
                Tap a category to instantly search welfare programs with our AI assistant.
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {welfareCategories.map((cat) => {
                const Icon = cat.icon
                return (
                  <motion.div
                    key={cat.id}
                    whileHover={{ y: -6, scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  >
                    <Card
                      className={`group cursor-pointer overflow-hidden border-0 bg-gradient-to-br ${cat.gradient} text-white shadow-lg transition-shadow hover:shadow-2xl`}
                      onClick={() => router.push(`/chat?q=${encodeURIComponent(cat.query)}`)}
                    >
                      <CardContent className="relative p-6">
                        <div className="absolute -right-4 -top-4 text-7xl opacity-20 select-none">{cat.emoji}</div>
                        <div className="relative flex items-start gap-4">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                            <Icon className="h-6 w-6" />
                          </div>
                          <div>
                            <h3 className="text-lg font-bold">{t(cat.titleKey)}</h3>
                            <p className="mt-1 text-sm text-white/85 leading-relaxed">{t(cat.descriptionKey)}</p>
                            <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-white/70 group-hover:text-white transition-colors">
                              Search now →
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="border-y border-border bg-card/50">
          <div className="container mx-auto px-4 py-12">
            <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon
                return (
                  <div key={stat.label} className="text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <div className="text-3xl font-bold">
                       {stat.value.includes('+') && !stat.value.includes('M') ? (
                         <><CountUp end={parseInt(stat.value)} duration={2.5} />+</>
                       ) : stat.value.includes('%') ? (
                         <><CountUp end={parseInt(stat.value)} duration={2.5} />%</>
                       ) : stat.value.includes('M') ? (
                         <><CountUp end={parseInt(stat.value)} duration={2.5} />M+</>
                       ) : stat.value}
                    </div>
                    <div className="text-sm text-muted-foreground">{stat.label}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 md:py-28">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <Badge variant="secondary" className="mb-4">Features</Badge>
              <h2 className="mb-4 text-3xl font-bold md:text-4xl">
                Everything You Need to Find Benefits
              </h2>
              <p className="text-muted-foreground">
                Our AI-powered platform makes it easy to discover, understand, and apply for government schemes.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => {
                const Icon = feature.icon
                return (
                  <Card key={feature.title} className="group relative overflow-hidden border-border/50 bg-card transition-all duration-300 hover:border-primary/30 hover:shadow-lg">
                    <CardContent className="p-6">
                      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 transition-colors group-hover:bg-primary/20">
                        <Icon className="h-6 w-6 text-primary" />
                      </div>
                      <h3 className="mb-2 font-semibold">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground">{feature.description}</p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>

        {/* Government Sectors & Initiative Support */}
        <section className="border-t border-border bg-card/65 py-20 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-emerald-500/5 opacity-50" />
          <div className="container relative mx-auto px-4">
            <div className="mx-auto mb-16 max-w-2xl text-center">
              <Badge variant="secondary" className="mb-4">National Portals</Badge>
              <h2 className="mb-4 text-3xl font-bold md:text-4xl">
                Official Scheme Portals We Track
              </h2>
              <p className="text-muted-foreground">
                We synthesize, verify, and cross-reference welfare initiatives, benefits, and loans across key sectors.
              </p>
            </div>

            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col items-center text-center p-6 bg-background/90 backdrop-blur rounded-2xl border border-border shadow-sm transition-all duration-300 hover:border-amber-500/30 hover:-translate-y-1">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-500">
                  <Sprout className="h-8 w-8" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Agriculture & Farmers</h3>
                <p className="text-xs text-muted-foreground">PM Kisan installments, crop insurance subsidies, and rural development grants.</p>
              </div>

              <div className="flex flex-col items-center text-center p-6 bg-background/90 backdrop-blur rounded-2xl border border-border shadow-sm transition-all duration-300 hover:border-blue-500/30 hover:-translate-y-1">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-500">
                  <GraduationCap className="h-8 w-8" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Education & Scholarships</h3>
                <p className="text-xs text-muted-foreground">National scholarship portals, state fellowships, and educational subsidies.</p>
              </div>

              <div className="flex flex-col items-center text-center p-6 bg-background/90 backdrop-blur rounded-2xl border border-border shadow-sm transition-all duration-300 hover:border-rose-500/30 hover:-translate-y-1">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-500">
                  <Activity className="h-8 w-8" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Healthcare & Wellness</h3>
                <p className="text-xs text-muted-foreground">Ayushman Bharat insurance coverage, cashless facilities, and child welfares.</p>
              </div>

              <div className="flex flex-col items-center text-center p-6 bg-background/90 backdrop-blur rounded-2xl border border-border shadow-sm transition-all duration-300 hover:border-emerald-500/30 hover:-translate-y-1">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-500">
                  <Coins className="h-8 w-8" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Subsidies & Direct Benefits</h3>
                <p className="text-xs text-muted-foreground">LPG cooking gas reliefs, affordable housing PMAY subsidies, and DBT benefits.</p>
              </div>
            </div>
          </div>
        </section>



        {/* CTA Section */}
        <section className="py-20 md:py-28">
          <div className="container mx-auto px-4">
            <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-primary/90 to-primary">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-accent/30 via-transparent to-transparent" />
              <CardContent className="relative p-8 md:p-12 lg:p-16">
                <div className="mx-auto max-w-2xl text-center text-primary-foreground">
                  <h2 className="mb-4 text-3xl font-bold md:text-4xl">
                    Ready to Find Your Benefits?
                  </h2>
                  <p className="mb-8 text-primary-foreground/80">
                    Start a conversation with our AI assistant and discover government schemes 
                    you may be eligible for. It only takes a few minutes.
                  </p>
                  <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                    <Link href="/chat">
                      <Button size="lg" variant="secondary" className="gap-2 px-8 transition-all duration-300 hover:scale-[1.05] hover:shadow-lg active:scale-[0.97]">
                        <MessageSquare className="h-5 w-5" />
                        Chat with AI
                      </Button>
                    </Link>
                    <Link href="/eligibility">
                      <Button size="lg" variant="outline" className="gap-2 border-primary-foreground/30 bg-transparent px-8 text-primary-foreground hover:scale-[1.05] hover:bg-primary-foreground/10 hover:text-primary-foreground transition-all duration-300 active:scale-[0.97]">
                        Check Eligibility
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
