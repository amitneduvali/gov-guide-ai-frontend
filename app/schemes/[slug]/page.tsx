import { notFound } from "next/navigation"
import { schemeService } from "@/services/schemeService"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { SchemeHeader } from "@/components/schemes/SchemeHeader"
import { DocumentChecklist } from "@/components/schemes/DocumentChecklist"
import { SchemeFAQ } from "@/components/schemes/SchemeFAQ"
import { SchemeCard } from "@/components/scheme-card"
import { 
  ExternalLink, 
  CheckCircle2, 
  Calendar, 
  Laptop, 
  Building2, 
  ShieldCheck, 
  CalendarCheck, 
  CheckCircle,
  ArrowRight,
  HelpCircle,
  FileText,
  HeartHandshake
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface SchemeDetailsProps {
  params: Promise<{
    slug: string
  }>
}

export default async function SchemeDetailsPage({ params }: SchemeDetailsProps) {
  const resolvedParams = await params
  const scheme = await schemeService.getSchemeBySlug(resolvedParams.slug)
  
  if (!scheme) {
    notFound()
  }

  const relatedSchemes = await schemeService.getRelatedSchemes(scheme, 2)

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      
      <main className="flex-1">
        {/* Dynamic header section with smooth gradient */}
        <section className="bg-gradient-to-b from-primary/[0.08] via-background/40 to-background pt-16 pb-8 border-b border-border/40">
          <div className="container mx-auto px-4 max-w-5xl">
            <SchemeHeader scheme={scheme} />
          </div>
        </section>

        <div className="container mx-auto px-4 py-10 max-w-5xl">
          <div className="grid gap-8 lg:grid-cols-12">
            
            {/* Left Side: Rich Scheme Information (8 cols on desktop) */}
            <div className="lg:col-span-8 space-y-10">
              
              {/* Overview Section */}
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <HeartHandshake className="h-5 w-5 text-primary shrink-0" />
                  <h2 className="text-xl font-bold tracking-tight">Scheme Overview</h2>
                </div>
                <div className="p-5 rounded-2xl border border-border/40 bg-card/45 backdrop-blur-sm text-sm text-muted-foreground leading-relaxed shadow-sm">
                  {scheme.overview}
                </div>
              </section>

              {/* Scheme Metadata Panel */}
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary shrink-0" />
                  <h2 className="text-xl font-bold tracking-tight">Scheme Details & Metadata</h2>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                  
                  <div className="p-4 rounded-xl border border-border/40 bg-card/30">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Scheme Type</p>
                    <p className="font-semibold text-sm mt-1">{scheme.schemeType}</p>
                  </div>

                  <div className="p-4 rounded-xl border border-border/40 bg-card/30">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Ministry</p>
                    <p className="font-semibold text-sm mt-1 truncate">{scheme.ministry}</p>
                  </div>

                  <div className="p-4 rounded-xl border border-border/40 bg-card/30">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Launch Year</p>
                    <p className="font-semibold text-sm mt-1">{scheme.launchYear || "N/A"}</p>
                  </div>

                  <div className="p-4 rounded-xl border border-border/40 bg-card/30">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Application Mode</p>
                    <p className="font-semibold text-sm mt-1">{scheme.applicationMode || "Online"}</p>
                  </div>

                  <div className="p-4 rounded-xl border border-border/40 bg-card/30">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Last Verified</p>
                    <p className="font-semibold text-sm mt-1">{scheme.lastVerified}</p>
                  </div>

                  <div className="p-4 rounded-xl border border-border/40 bg-card/30">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Official Portal</p>
                    {scheme.officialUrl && scheme.officialUrl !== "#" ? (
                      <a 
                        href={scheme.officialUrl} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="inline-flex items-center gap-1 font-semibold text-sm mt-1 text-primary hover:underline"
                      >
                        {scheme.officialUrl.includes("http") ? new URL(scheme.officialUrl).hostname : "Official Link"}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="font-semibold text-sm mt-1 text-muted-foreground">Not Available</span>
                    )}
                  </div>

                </div>
              </section>

              {/* Benefits Section */}
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                  <h2 className="text-xl font-bold tracking-tight">Key Benefits</h2>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {scheme.benefits.map((benefit, idx) => (
                    <div 
                      key={idx} 
                      className="flex items-start gap-3 p-4 rounded-xl bg-card/50 border border-border/40 shadow-sm transition-all duration-300 hover:scale-[1.01] hover:border-primary/20 hover:shadow"
                    >
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span className="text-xs font-semibold leading-relaxed text-foreground/80">{benefit}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Eligibility Section */}
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary shrink-0" />
                  <h2 className="text-xl font-bold tracking-tight">Eligibility Criteria</h2>
                </div>
                <div className="p-5 rounded-2xl border border-border/40 bg-card/30 space-y-4">
                  <ul className="space-y-3">
                    {scheme.eligibility.map((criterion, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary mt-2 shrink-0" />
                        <span className="text-sm text-muted-foreground leading-relaxed">{criterion}</span>
                      </li>
                    ))}
                    
                    {/* Derived constraints */}
                    {scheme.minAge !== undefined && (
                      <li className="flex items-start gap-3">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary mt-2 shrink-0" />
                        <span className="text-sm text-muted-foreground">
                          Minimum Age: <span className="font-semibold text-foreground">{scheme.minAge} years</span>
                        </span>
                      </li>
                    )}
                    {scheme.maxIncome && (
                      <li className="flex items-start gap-3">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary mt-2 shrink-0" />
                        <span className="text-sm text-muted-foreground">
                          Maximum Income limit: <span className="font-semibold text-foreground">₹{scheme.maxIncome.toLocaleString('en-IN')}</span>
                        </span>
                      </li>
                    )}
                  </ul>
                </div>
              </section>

              {/* Documents Checklist Section */}
              {scheme.documents && scheme.documents.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary shrink-0" />
                    <h2 className="text-xl font-bold tracking-tight">Required Documents</h2>
                  </div>
                  <DocumentChecklist documents={scheme.documents} />
                </section>
              )}

              {/* Apply Process Timeline / Vertical Stepper */}
              <section id="how-to-apply" className="space-y-4">
                <div className="flex items-center gap-2">
                  <Laptop className="h-5 w-5 text-primary shrink-0" />
                  <h2 className="text-xl font-bold tracking-tight">How to Apply (Process Flow)</h2>
                </div>
                <div className="relative border-l border-border/50 pl-6 ml-4 space-y-6">
                  {scheme.applyProcess.map((stepObj) => (
                    <div key={stepObj.step} className="relative group">
                      {/* Step Circle Indicator */}
                      <span className="absolute -left-[38px] top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground border-2 border-background ring-4 ring-primary/10 transition-transform duration-300 group-hover:scale-110">
                        {stepObj.step}
                      </span>
                      <div className="space-y-1">
                        <h4 className="font-bold text-sm text-foreground/90">{stepObj.title}</h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {stepObj.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* FAQs Section */}
              <section className="space-y-4">
                <SchemeFAQ faqs={scheme.faq} />
              </section>

            </div>

            {/* Right Side: Sticky CTA Apply Section (4 cols on desktop) */}
            <div className="lg:col-span-4 space-y-6">
              <div className="sticky top-24 rounded-2xl border border-border/40 bg-card/65 backdrop-blur-md p-6 shadow-md shadow-primary/[0.02]">
                
                {/* Trust Badge */}
                <div className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-500 px-2.5 py-1 rounded-full border border-emerald-500/20 text-xs font-semibold mb-4">
                  <CheckCircle className="h-3.5 w-3.5" />
                  Official Source Verified
                </div>

                <h3 className="text-lg font-bold mb-2">Apply Online</h3>
                <p className="text-xs text-muted-foreground leading-relaxed mb-6">
                  Verify your eligibility dashboard metrics, collect the checked documents checklist on the left, and submit your request at the official portal.
                </p>

                <div className="space-y-3">
                  {scheme.officialUrl && scheme.officialUrl !== "#" ? (
                    <Button className="w-full gap-2 text-sm h-11 font-semibold group hover:shadow transition-all duration-300" asChild>
                      <a href={scheme.officialUrl} target="_blank" rel="noreferrer">
                        Apply on Official Website 
                        <ExternalLink className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </a>
                    </Button>
                  ) : (
                    <Button className="w-full gap-2 text-sm h-11 font-semibold cursor-not-allowed opacity-50" disabled>
                      Official Link Not Available
                    </Button>
                  )}
                  <Button variant="outline" className="w-full text-xs h-10 font-semibold" asChild>
                    <a href="#how-to-apply">
                      View Walkthrough Guide
                    </a>
                  </Button>
                </div>

                <div className="border-t border-border/40 mt-6 pt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Verification status:</span>
                    <span className="font-medium text-emerald-500 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Secure Source
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Host jurisdiction:</span>
                    <span className="font-medium">{scheme.schemeType}</span>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>

        {/* Related Schemes Section */}
        {relatedSchemes.length > 0 && (
          <section className="bg-muted/15 py-12 border-t border-border/40">
            <div className="container mx-auto px-4 max-w-5xl">
              <h2 className="text-xl font-bold mb-6">You may also qualify for</h2>
              <div className="grid gap-6 md:grid-cols-2">
                {relatedSchemes.map((relatedScheme) => (
                  <SchemeCard key={relatedScheme.id} scheme={relatedScheme} />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  )
}
