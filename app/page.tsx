"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion"
import CountUp from "react-countup"
import { TypeAnimation } from "react-type-animation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Input } from "@/components/ui/input"
import { useTranslation } from "@/lib/i18n/provider"
import { 
  Bot, FileSearch, MessageSquare, Sparkles, Sprout, GraduationCap, 
  Heart, Users2, Shield, Activity, Briefcase, Globe,
  Search, CheckCircle2, ArrowRight, Zap, RefreshCw, Smartphone, 
  ChevronRight, ChevronLeft, Mic
} from "lucide-react"
import { useState, useEffect, useRef } from "react"
import { apiService } from "@/services/api"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

// Floating Cards Data
const floatingCards = [
  { id: "student", icon: GraduationCap, title: "Student", scheme: "Post Matric Scholarship", amount: "₹50,000 Assistance", tag: "95% Match", color: "blue", pos: "top-4 right-10", delay: 0 },
  { id: "farmer", icon: Sprout, title: "Farmer", scheme: "PM-KISAN", amount: "₹6,000/year", tag: "Eligible", color: "emerald", pos: "top-1/4 -left-8", delay: 1 },
  { id: "woman", icon: Heart, title: "Women", scheme: "PMMVY", amount: "₹5,000", tag: "Available", color: "rose", pos: "bottom-1/4 -right-4", delay: 2 },
  { id: "senior", icon: Users2, title: "Senior Citizen", scheme: "IGNOAPS Pension", amount: "₹1,000/month", tag: "Eligible", color: "slate", pos: "bottom-8 left-10", delay: 3 },
  { id: "disability", icon: Activity, title: "Disability", scheme: "Niramaya Health", amount: "₹1 Lakh Cover", tag: "Available", color: "purple", pos: "-top-8 left-1/4", delay: 1.5 },
]

// Categories Data
const categories = [
  { name: "Education", icon: GraduationCap, gradient: "from-blue-500/20 to-blue-500/5", border: "border-blue-500/20", color: "text-blue-500" },
  { name: "Agriculture", icon: Sprout, gradient: "from-emerald-500/20 to-emerald-500/5", border: "border-emerald-500/20", color: "text-emerald-500" },
  { name: "Healthcare", icon: Activity, gradient: "from-cyan-500/20 to-cyan-500/5", border: "border-cyan-500/20", color: "text-cyan-500" },
  { name: "Women", icon: Heart, gradient: "from-rose-500/20 to-rose-500/5", border: "border-rose-500/20", color: "text-rose-500" },
  { name: "Business", icon: Briefcase, gradient: "from-amber-500/20 to-amber-500/5", border: "border-amber-500/20", color: "text-amber-500" },
  { name: "Housing", icon: Globe, gradient: "from-indigo-500/20 to-indigo-500/5", border: "border-indigo-500/20", color: "text-indigo-500" },
  { name: "Pension", icon: Users2, gradient: "from-slate-500/20 to-slate-500/5", border: "border-slate-500/20", color: "text-slate-500" },
  { name: "Disability", icon: Shield, gradient: "from-purple-500/20 to-purple-500/5", border: "border-purple-500/20", color: "text-purple-500" },
]

const testimonials = [
  { initials: "RK", name: "Ramesh K.", role: "Farmer, Punjab", text: "GovGuide AI helped me find the PM Kisan subsidy in seconds. The voice feature in Hindi made it so easy!" },
  { initials: "SP", name: "Sneha P.", role: "Student, Kerala", text: "I found a scholarship I didn't even know I was eligible for. The AI explained the required documents clearly." },
  { initials: "AM", name: "Anjali M.", role: "Small Business Owner", text: "Applying for MSME loans used to be confusing. The chatbot guided me step-by-step through the Mudra Yojana." }
]

const faqs = [
  { q: "Is GovGuide AI free to use?", a: "Yes, our platform is completely free for all citizens." },
  { q: "Are the scheme details accurate?", a: "We sync directly with official government portals to ensure all eligibility criteria and benefits are up-to-date." },
  { q: "Does the voice assistant support local languages?", a: "Yes, we currently support English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, and Marathi." },
  { q: "Do I need to create an account?", a: "You can chat with the AI without an account, but saving schemes and checking detailed eligibility requires a quick sign-up." }
]

const popularSchemes = [
  { title: "PM-KISAN", desc: "Financial support of ₹6000/year to landholding farmer families.", tags: ["Farmers", "₹6,000/yr"] },
  { title: "PMAY (Housing)", desc: "Affordable housing for all with interest subsidies on home loans.", tags: ["Housing", "Subsidy"] },
  { title: "Ayushman Bharat", desc: "Health insurance cover of ₹5 Lakhs per family per year.", tags: ["Health", "₹5 Lakhs"] },
  { title: "Mudra Loan", desc: "Loans up to ₹10 Lakhs for non-corporate, non-farm small/micro enterprises.", tags: ["Business", "Up to 10L"] },
  { title: "PM Vishwakarma", desc: "End-to-end support to artisans and craftspeople.", tags: ["Artisans", "Skill Training"] }
]

export default function HomePage() {
  const router = useRouter()
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState("")
  
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/chat?q=${encodeURIComponent(searchQuery)}`)
    }
  }

  const handleCategoryClick = (category: string) => {
    router.push(`/schemes?category=${encodeURIComponent(category)}`)
  }

  return (
    <div className="flex min-h-screen flex-col bg-background selection:bg-primary/20 overflow-x-hidden">
      <Navbar />
      
      <main className="flex-1">
        {/* PREMIUM HERO SECTION */}
        <section className="relative min-h-[95vh] flex items-center justify-center overflow-hidden pt-24 pb-16">
          {/* Background Elements */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>
          <div className="absolute inset-0 bg-background/50 [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)] pointer-events-none" />
          
          <motion.div 
            animate={{ opacity: [0.3, 0.5, 0.3] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-1/4 left-1/4 h-[500px] w-[500px] rounded-full bg-blue-500/20 blur-[120px] mix-blend-screen pointer-events-none"
          />
          <motion.div 
            animate={{ opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute bottom-1/4 right-1/4 h-[600px] w-[600px] rounded-full bg-emerald-500/10 blur-[150px] mix-blend-screen pointer-events-none"
          />

          <div className="container relative z-10 mx-auto px-4">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-16 w-full max-w-7xl mx-auto">
              
              {/* LEFT SIDE: Content */}
              <div className="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left space-y-8 max-w-2xl">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                >
                  <Badge variant="outline" className="px-4 py-2 border-primary/20 bg-primary/5 backdrop-blur-md rounded-full shadow-sm">
                    <Sparkles className="mr-2 h-4 w-4 text-primary animate-pulse" />
                    <span className="font-medium text-primary">India's AI Assistant for Government Schemes</span>
                  </Badge>
                </motion.div>

                <motion.h1 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                  className="text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.1]"
                >
                  Find Every Government Scheme You're Eligible For
                </motion.h1>

                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="text-lg md:text-xl text-muted-foreground h-[60px]"
                >
                  AI-powered assistant helping you discover{" "}
                  <TypeAnimation
                    sequence={[
                      "Scholarships", 2000,
                      "Healthcare", 2000,
                      "Farmer Benefits", 2000,
                      "Business Loans", 2000,
                      "Women Welfare", 2000,
                      "Pension Schemes", 2000,
                      "Disability Benefits", 2000,
                    ]}
                    wrapper="span"
                    speed={50}
                    className="font-semibold text-foreground"
                    repeat={Infinity}
                  />
                  {" "}in seconds.
                </motion.div>

                {/* Search Bar */}
                <motion.form 
                  onSubmit={handleSearchSubmit}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                  className="w-full relative group"
                >
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  </div>
                  <Input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ask about any government scheme... (e.g. Scholarship, PM Kisan)"
                    className="h-16 pl-12 pr-32 text-lg rounded-2xl border-2 border-border/50 bg-background/50 backdrop-blur-xl shadow-lg focus-visible:ring-primary/20 focus-visible:border-primary transition-all placeholder:text-muted-foreground/60"
                  />
                  <Button type="submit" size="sm" className="absolute right-2 top-2 bottom-2 h-12 rounded-xl px-6 font-medium shadow-md hover:shadow-lg transition-all">
                    Ask GovGuide
                  </Button>
                </motion.form>

                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.4 }}
                  className="flex flex-col sm:flex-row gap-4 pt-2 w-full"
                >
                  <Link href="/chat" className="flex-1">
                    <Button size="lg" className="w-full h-14 text-base rounded-2xl shadow-lg hover:shadow-primary/25 transition-all hover:-translate-y-1">
                      Ask GovGuide AI
                    </Button>
                  </Link>
                  <Link href="/eligibility" className="flex-1">
                    <Button size="lg" variant="outline" className="w-full h-14 text-base rounded-2xl backdrop-blur-md bg-background/50 border-2 border-border hover:bg-accent transition-all hover:-translate-y-1">
                      Find My Eligible Schemes
                    </Button>
                  </Link>
                </motion.div>

                {/* Trust Row */}
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.6 }}
                  className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-3 pt-6 text-sm font-medium text-muted-foreground"
                >
                  <div className="flex items-center gap-1.5"><Bot className="h-4 w-4" /> AI Powered</div>
                  <div className="flex items-center gap-1.5"><FileSearch className="h-4 w-4" /> 72+ Government Schemes</div>
                  <div className="flex items-center gap-1.5"><Globe className="h-4 w-4" /> Multilingual</div>
                  <div className="flex items-center gap-1.5"><Shield className="h-4 w-4" /> Secure Login</div>
                </motion.div>
              </div>

              {/* RIGHT SIDE: Floating Centerpiece */}
              <div className="flex-1 relative h-[600px] w-full max-w-lg hidden lg:block">
                
                {/* Center Glowing Bot */}
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
                  <motion.div
                    animate={{ scale: [1, 1.03, 1] }}
                    transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                    className="relative"
                  >
                    <div className="absolute inset-0 bg-primary/40 blur-3xl rounded-full"></div>
                    <div className="bg-background/80 backdrop-blur-xl p-8 rounded-full border-2 border-primary/30 shadow-2xl relative z-10">
                      <Bot className="h-24 w-24 text-primary drop-shadow-lg" />
                    </div>
                    {/* Orbiting ring */}
                    <motion.div 
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 20, ease: "linear" }}
                      className="absolute inset-[-40px] rounded-full border border-primary/20 border-dashed"
                    >
                      <div className="absolute top-0 left-1/2 w-3 h-3 bg-primary rounded-full transform -translate-x-1/2 -translate-y-1/2 shadow-[0_0_10px_rgba(var(--primary),0.8)]"></div>
                      <div className="absolute bottom-0 left-1/2 w-2 h-2 bg-primary/60 rounded-full transform -translate-x-1/2 translate-y-1/2"></div>
                    </motion.div>
                  </motion.div>
                </div>

                {/* Floating Cards */}
                {floatingCards.map((card, i) => {
                  const Icon = card.icon;
                  return (
                    <motion.div
                      key={card.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1, y: [0, -15, 0] }}
                      transition={{ 
                        opacity: { delay: 0.5 + i * 0.1, duration: 0.5 },
                        scale: { delay: 0.5 + i * 0.1, duration: 0.5 },
                        y: { repeat: Infinity, duration: 6, ease: "easeInOut", delay: card.delay }
                      }}
                      className={`absolute ${card.pos} glass p-3.5 rounded-2xl shadow-xl border border-border/50 bg-background/80 backdrop-blur-xl flex flex-col gap-2 min-w-[200px] z-30 hover:scale-105 transition-transform cursor-default group`}
                    >
                      <div className="flex items-center gap-3 border-b border-border/50 pb-2">
                        <div className={`bg-${card.color}-500/10 p-2 rounded-xl group-hover:bg-${card.color}-500/20 transition-colors`}>
                          <Icon className={`h-5 w-5 text-${card.color}-500`} />
                        </div>
                        <p className="font-bold text-sm">{card.title}</p>
                      </div>
                      <div className="flex flex-col gap-1">
                        <p className="text-xs text-muted-foreground truncate">{card.scheme}</p>
                        <div className="flex items-center justify-between mt-1">
                          <p className="text-sm font-semibold text-foreground">{card.amount}</p>
                          <Badge variant="secondary" className={`bg-${card.color}-500/10 text-${card.color}-500 text-[10px] px-1.5 py-0`}>
                            {card.tag}
                          </Badge>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </div>

              {/* Mobile Swipe Carousel for Floating Cards (Visible only on small screens) */}
              <div className="w-full flex lg:hidden overflow-x-auto pb-6 snap-x snap-mandatory hide-scrollbar gap-4">
                {floatingCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div key={card.id} className="snap-center shrink-0 w-[240px] glass p-4 rounded-2xl shadow-lg border border-border/50 bg-background/80">
                      <div className="flex items-center gap-3 border-b border-border/50 pb-2 mb-2">
                        <div className={`bg-${card.color}-500/10 p-2 rounded-xl`}>
                          <Icon className={`h-5 w-5 text-${card.color}-500`} />
                        </div>
                        <p className="font-bold">{card.title}</p>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{card.scheme}</p>
                      <div className="flex items-center justify-between mt-2">
                        <p className="font-semibold">{card.amount}</p>
                        <Badge variant="secondary">{card.tag}</Badge>
                      </div>
                    </div>
                  )
                })}
              </div>

            </div>
          </div>
        </section>

        {/* LIVE STATISTICS */}
        <section className="py-12 border-y border-border bg-muted/20 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-primary/5"></div>
          <div className="container mx-auto px-4 relative z-10">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {[
                { label: "Government Schemes", value: 72, suffix: "+" },
                { label: "Categories", value: 15, suffix: "+" },
                { label: "AI Assistant", value: 24, suffix: "×7" },
                { label: "Free Access", value: 100, suffix: "%" },
              ].map((stat, i) => (
                <div key={i} className="flex flex-col items-center justify-center space-y-2 p-6 rounded-3xl bg-background/50 border border-border/50 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow">
                  <h3 className="text-4xl md:text-5xl font-black text-primary">
                    <CountUp end={stat.value} duration={2.5} enableScrollSpy scrollSpyOnce />
                    {stat.suffix}
                  </h3>
                  <p className="text-sm md:text-base font-medium text-muted-foreground uppercase tracking-wider text-center">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="py-24 bg-background">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <Badge variant="outline" className="mb-4">Simple Process</Badge>
              <h2 className="text-3xl md:text-5xl font-bold mb-4">How GovGuide AI Works</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">Discovering your eligible government benefits is as simple as having a conversation.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto relative">
              {/* Connecting Line */}
              <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-border/50 -translate-y-1/2 z-0"></div>

              {[
                { step: "1", title: "Tell us about yourself", desc: "Chat in your local language or fill out a simple profile about your age, occupation, and income.", icon: MessageSquare },
                { step: "2", title: "AI checks eligibility", desc: "Our AI instantly cross-references your details with thousands of official government rules.", icon: Zap },
                { step: "3", title: "Get personalized schemes", desc: "Receive a tailored list of benefits you qualify for, complete with application links.", icon: Sparkles }
              ].map((item, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.5, delay: i * 0.2 }}
                  whileHover={{ y: -10 }}
                  className="relative z-10 flex flex-col items-center text-center p-8 rounded-3xl bg-card border shadow-sm hover:shadow-xl transition-all"
                >
                  <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-black text-2xl mb-6 shadow-lg shadow-primary/25">
                    {item.step}
                  </div>
                  <h3 className="text-xl font-bold mb-3">{item.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CATEGORIES GRID */}
        <section className="py-24 bg-muted/10 border-t border-border">
          <div className="container mx-auto px-4">
            <div className="flex flex-col md:flex-row items-end justify-between mb-12 gap-4">
              <div>
                <h2 className="text-3xl md:text-5xl font-bold mb-4">Explore by Category</h2>
                <p className="text-muted-foreground text-lg">Browse schemes tailored to specific sectors and communities.</p>
              </div>
              <Button variant="ghost" className="group" onClick={() => router.push('/schemes')}>
                View All Categories <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {categories.map((cat, i) => (
                <motion.div
                  key={cat.name}
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.05 }}
                  onClick={() => handleCategoryClick(cat.name)}
                  className={`group cursor-pointer relative overflow-hidden rounded-3xl border ${cat.border} bg-gradient-to-br ${cat.gradient} p-6 hover:shadow-lg transition-all hover:-translate-y-1`}
                >
                  <div className={`absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500`}></div>
                  <cat.icon className={`h-8 w-8 mb-4 ${cat.color}`} />
                  <h3 className="font-bold text-lg md:text-xl">{cat.name}</h3>
                  <div className="mt-4 flex items-center text-sm font-medium opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                    Explore Schemes <ArrowRight className="ml-1 h-4 w-4" />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* WHY GOVGUIDE AI */}
        <section className="py-24 bg-background border-t border-border overflow-hidden relative">
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px] pointer-events-none"></div>
          <div className="container mx-auto px-4 relative z-10">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-5xl font-bold mb-4">Why GovGuide AI?</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">Built with cutting-edge technology to make government services accessible to everyone.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
              {[
                { title: "AI Eligibility Engine", desc: "No more guessing. Our advanced rules engine accurately determines your eligibility based on complex government criteria.", icon: Zap },
                { title: "Multilingual Support", desc: "Access information in your native language. We support English, Hindi, Tamil, Telugu, and many more regional languages.", icon: Globe },
                { title: "Voice Assistant", desc: "Don't want to type? Just speak to our AI in your preferred language and get instant, spoken responses.", icon: Mic },
                { title: "Real-Time Scheme Updates", desc: "We constantly monitor official sources to ensure all financial limits, deadlines, and requirements are perfectly up-to-date.", icon: RefreshCw },
              ].map((feat, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, x: i % 2 === 0 ? -20 : 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5 }}
                  className="flex gap-4 p-6 rounded-3xl bg-card border shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="shrink-0 w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <feat.icon className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl mb-2">{feat.title}</h3>
                    <p className="text-muted-foreground">{feat.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* POPULAR SCHEMES CAROUSEL */}
        <section className="py-24 bg-background">
          <div className="container mx-auto px-4">
            <div className="flex flex-col md:flex-row items-end justify-between mb-12 gap-4">
              <div>
                <Badge variant="outline" className="mb-4">Most Searched</Badge>
                <h2 className="text-3xl md:text-5xl font-bold mb-4">Popular Schemes</h2>
                <p className="text-muted-foreground text-lg max-w-2xl">Discover the most frequently accessed government benefits by citizens like you.</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="icon" className="rounded-full h-12 w-12"><ChevronLeft className="h-5 w-5" /></Button>
                <Button variant="outline" size="icon" className="rounded-full h-12 w-12"><ChevronRight className="h-5 w-5" /></Button>
              </div>
            </div>

            <div className="flex overflow-x-auto pb-8 snap-x snap-mandatory hide-scrollbar gap-6">
              {popularSchemes.map((scheme: any, i) => (
                <Card key={i} className="snap-center shrink-0 w-[300px] md:w-[350px] bg-card border-border hover:shadow-lg transition-shadow rounded-3xl overflow-hidden cursor-pointer group">
                  <div className="h-2 bg-gradient-to-r from-primary to-primary/50 w-0 group-hover:w-full transition-all duration-500"></div>
                  <CardContent className="p-6">
                    <h3 className="text-2xl font-bold mb-2 group-hover:text-primary transition-colors">{scheme.title || scheme.scheme_name || 'Unknown Scheme'}</h3>
                    <p className="text-muted-foreground mb-6 line-clamp-3 h-[72px]">{scheme.desc}</p>
                    <div className="flex flex-wrap gap-2 mb-6">
                      {scheme.tags.map((tag: string) => (
                        <Badge key={tag} variant="secondary" className="bg-primary/5 text-primary">{tag}</Badge>
                      ))}
                    </div>
                    <Button variant="ghost" className="w-full justify-between group/btn">
                      View Details <ArrowRight className="h-4 w-4 group-hover/btn:translate-x-1 transition-transform" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* TESTIMONIALS */}
        <section className="py-24 bg-muted/20 border-y border-border">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <Badge variant="outline" className="mb-4 bg-background">Sample Testimonials</Badge>
              <h2 className="text-3xl md:text-5xl font-bold mb-4">Loved by Citizens</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">See how GovGuide AI is helping people discover life-changing benefits.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {testimonials.map((t, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                >
                  <Card className="h-full bg-background border-border shadow-sm hover:shadow-md transition-shadow rounded-3xl overflow-hidden relative">
                    <div className="absolute top-0 right-8 text-8xl text-primary/5 font-serif leading-none">"</div>
                    <CardContent className="p-8 pt-10">
                      <p className="text-lg italic text-muted-foreground mb-8 relative z-10">"{t.text}"</p>
                      <div className="flex items-center gap-4 mt-auto">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                          {t.initials}
                        </div>
                        <div>
                          <p className="font-bold">{t.name}</p>
                          <p className="text-sm text-muted-foreground">{t.role}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section className="py-24 bg-background">
          <div className="container mx-auto px-4 max-w-3xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-5xl font-bold mb-4">Frequently Asked Questions</h2>
            </div>
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((faq, i) => (
                <AccordionItem key={i} value={`item-${i}`} className="border-border">
                  <AccordionTrigger className="text-left text-lg font-medium hover:text-primary transition-colors py-6">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-6">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
        
        {/* LATEST UPDATES (Coming Soon) */}
        <section className="py-16 bg-primary text-primary-foreground">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-2xl md:text-4xl font-bold mb-4">Latest Government Updates</h2>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto mb-8">Stay informed about new schemes, deadline extensions, and policy changes directly from official sources.</p>
            <Badge variant="secondary" className="px-6 py-2 text-lg rounded-full bg-white text-primary hover:bg-white/90">
              Coming Soon
            </Badge>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  )
}
