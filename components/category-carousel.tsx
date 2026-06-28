"use client"

import React, { useCallback, useEffect, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import useEmblaCarousel from "embla-carousel-react"
import Autoplay from "embla-carousel-autoplay"
import { motion } from "framer-motion"
import { 
  Sprout, 
  GraduationCap, 
  Users2, 
  Activity, 
  Briefcase, 
  Building2, 
  Heart, 
  TrendingUp,
  ChevronLeft,
  ChevronRight
} from "lucide-react"

const CATEGORIES = [
  {
    id: "farmer",
    title: "Agriculture & Farmers",
    description: "PM Kisan, crop insurance, and rural development.",
    image: "/images/categories/farmer.webp",
    icon: Sprout,
    query: "farmer schemes agriculture"
  },
  {
    id: "student",
    title: "Education & Scholarships",
    description: "National scholarships and educational subsidies.",
    image: "/images/categories/students.webp",
    icon: GraduationCap,
    query: "student scholarships education"
  },
  {
    id: "women",
    title: "Women & Child Welfare",
    description: "Maternity benefits and women empowerment.",
    image: "/images/categories/women.webp",
    icon: Users2,
    query: "women empowerment maternity"
  },
  {
    id: "healthcare",
    title: "Healthcare & Wellness",
    description: "Ayushman Bharat and cashless medical facilities.",
    image: "/images/categories/healthcare.webp",
    icon: Activity,
    query: "health ayushman medical"
  },
  {
    id: "business",
    title: "MSME & Business",
    description: "Startup loans and small business support.",
    image: "/images/categories/entrepreneur.webp",
    icon: Briefcase,
    query: "business startup loan msme"
  },
  {
    id: "housing",
    title: "Housing & Urban",
    description: "Affordable housing and PMAY subsidies.",
    image: "/images/categories/housing.webp",
    icon: Building2,
    query: "housing pmay affordable"
  },
  {
    id: "senior",
    title: "Senior Citizens",
    description: "Pensions and old age social welfare.",
    image: "/images/categories/elderly.webp",
    icon: Heart,
    query: "senior citizen pension"
  },
  {
    id: "skill",
    title: "Skill Development",
    description: "Vocational training and youth employment.",
    image: "/images/categories/skill.webp",
    icon: TrendingUp,
    query: "skill development training"
  },
]

export function CategoryCarousel() {
  const router = useRouter()
  
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, align: "center", skipSnaps: false },
    [Autoplay({ delay: 4800, stopOnInteraction: false, stopOnMouseEnter: true })]
  )

  const [selectedIndex, setSelectedIndex] = useState(0)
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([])

  const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi])
  const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi])
  const scrollTo = useCallback((index: number) => emblaApi && emblaApi.scrollTo(index), [emblaApi])

  const onInit = useCallback((emblaApi: any) => {
    setScrollSnaps(emblaApi.scrollSnapList())
  }, [])

  const onSelect = useCallback((emblaApi: any) => {
    setSelectedIndex(emblaApi.selectedScrollSnap())
  }, [])

  useEffect(() => {
    if (!emblaApi) return
    onInit(emblaApi)
    onSelect(emblaApi)
    emblaApi.on("reInit", onInit)
    emblaApi.on("reInit", onSelect)
    emblaApi.on("select", onSelect)
  }, [emblaApi, onInit, onSelect])

  const handleCardClick = (query: string, index: number) => {
    if (selectedIndex === index) {
      router.push(`/chat?q=${encodeURIComponent(query)}`)
    } else {
      scrollTo(index)
    }
  }

  return (
    <div className="relative w-full h-full max-w-full overflow-visible py-4">
      <div className="overflow-hidden h-full rounded-3xl" ref={emblaRef}>
        <div className="flex touch-pan-y items-center h-[400px]">
          {CATEGORIES.map((category, index) => {
            const diff = Math.abs(selectedIndex - index)
            const isCenter = diff === 0
            const isSide = diff === 1 || diff === CATEGORIES.length - 1
            const isFar = !isCenter && !isSide

            let scale = 1
            let opacity = 1
            let zIndex = 30

            if (isCenter) {
              scale = 1
              opacity = 1
              zIndex = 30
            } else if (isSide) {
              scale = 0.92
              opacity = 0.75
              zIndex = 20
            } else {
              scale = 0.86
              opacity = 0.45
              zIndex = 10
            }

            const Icon = category.icon

            return (
              <div 
                key={category.id} 
                className="relative flex-[0_0_100%] min-w-0 px-0 sm:flex-[0_0_80%] cursor-pointer"
                onClick={() => handleCardClick(category.query, index)}
                aria-label={`Select ${category.title} category`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    handleCardClick(category.query, index)
                  }
                }}
              >
                <motion.div
                  initial={false}
                  animate={{ scale, opacity, zIndex }}
                  transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
                  className="relative w-full h-[380px] rounded-[24px] overflow-hidden shadow-2xl group mx-auto"
                >
                  <Image
                    src={category.image}
                    alt={category.title}
                    fill
                    priority={index < 2} // Preload first 2 slides
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, 50vw"
                  />
                  {/* Dark gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none transition-opacity duration-300 group-hover:opacity-90" />
                  
                  {/* Glassmorphism Info Panel */}
                  <div className="absolute bottom-0 left-0 right-0 p-6 flex flex-col justify-end pointer-events-none">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-lg">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-xl font-bold text-white drop-shadow-md">
                        {category.title}
                      </h3>
                    </div>
                    <p className="text-sm font-medium text-white/90 drop-shadow line-clamp-1 mb-2">
                      {category.description}
                    </p>
                    {isCenter && (
                      <span className="text-xs font-semibold text-primary-foreground/80 uppercase tracking-wider mt-1 opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0 duration-300">
                        Explore Schemes →
                      </span>
                    )}
                  </div>
                  
                  {/* Active Border Glow */}
                  {isCenter && (
                    <div className="absolute inset-0 rounded-[24px] border-2 border-primary/50 pointer-events-none" />
                  )}
                </motion.div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center justify-center mt-4 gap-4">
        <button
          onClick={(e) => { e.stopPropagation(); scrollPrev(); }}
          className="h-8 w-8 rounded-full border border-border/50 bg-background/50 backdrop-blur-sm flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          aria-label="Previous slide"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex gap-2">
          {scrollSnaps.map((_, index) => (
            <button
              key={index}
              className={`h-2 rounded-full transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                index === selectedIndex ? "w-6 bg-primary" : "w-2 bg-primary/20 hover:bg-primary/40"
              }`}
              onClick={(e) => { e.stopPropagation(); scrollTo(index); }}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); scrollNext(); }}
          className="h-8 w-8 rounded-full border border-border/50 bg-background/50 backdrop-blur-sm flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          aria-label="Next slide"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
