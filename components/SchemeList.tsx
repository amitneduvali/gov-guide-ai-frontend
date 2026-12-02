"use client"

import { useState, useMemo, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SchemeCard } from "@/components/scheme-card"
import { Search, SlidersHorizontal, BookOpen, Star, RefreshCw, X } from "lucide-react"
import { normalizeScheme } from "@/services/schemeService"
import { motion, AnimatePresence } from "framer-motion"
import { SchemeRecommendationList } from "@/components/scheme-recommendation-list"
import { states, categories, occupations } from "@/lib/data"
import { 
  cn, 
  saveSearchQuery, 
  getRecentSearches, 
  clearRecentSearches 
} from "@/lib/utils"
import { apiService } from "@/services/api"

// Step 3: Import JSON from single source of truth
import rawSchemes from "@/data/schemes.json"

export default function SchemeList() {
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [sortBy, setSortBy] = useState("popular")
  const [visibleCount, setVisibleCount] = useState(12)
  
  // Advanced filters state
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [profileFilters, setProfileFilters] = useState({
    gender: "All",
    state: "All India",
    income: "",
    occupation: "All",
    category: "All",
  })

  // Recent Searches state
  const [recentSearches, setRecentSearches] = useState<string[]>([])

  useEffect(() => {
    setRecentSearches(getRecentSearches())
    
    const handleRecentSearchesUpdate = () => {
      setRecentSearches(getRecentSearches())
    }
    
    window.addEventListener("recentSearchesUpdated", handleRecentSearchesUpdate)
    return () => {
      window.removeEventListener("recentSearchesUpdated", handleRecentSearchesUpdate)
    }
  }, [])

  // Log to browser console as requested in Step 3
  useMemo(() => {
    console.log("Loaded schemes from JSON successfully:", rawSchemes);
  }, []);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search)
      setVisibleCount(12) // Reset visible count on search
    }, 300)
    return () => clearTimeout(handler)
  }, [search])

  useEffect(() => {
    setVisibleCount(12)
  }, [selectedCategory, sortBy, profileFilters])

  // Step 4: Normalize and display
  const normalizedSchemes = useMemo(() => {
    return rawSchemes.map(normalizeScheme);
  }, []);

  // Extract all unique categories for filtering
  const sectorCategories = useMemo(() => {
    const cats = new Set<string>();
    normalizedSchemes.forEach(s => {
      if (s.category) cats.add(s.category);
    });
    return ["All", ...Array.from(cats)];
  }, [normalizedSchemes]);

  // Step 5: Filter schemes with advanced profile matching
  const filteredSchemes = useMemo(() => {
    let result = normalizedSchemes.filter((scheme) => {
      // 1. Search text filter
      const matchesSearch = 
        (scheme.scheme_name || scheme.name || '').toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        scheme.shortDescription.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        scheme.ministry.toLowerCase().includes(debouncedSearch.toLowerCase());
      
      // 2. Sector Category filter
      const matchesCategory = 
        selectedCategory === "All" || 
        scheme.category.toLowerCase() === selectedCategory.toLowerCase();

      // 3. Advanced Demographic Profile Filters
      
      // A. Gender filter
      let matchesGender = true
      if (profileFilters.gender !== "All") {
        const pGen = profileFilters.gender.toLowerCase()
        const eligibilityText = scheme.eligibility.join(' ').toLowerCase()
        if (pGen === 'female' && eligibilityText.includes('male only')) matchesGender = false
        if (pGen === 'male' && (eligibilityText.includes('female only') || eligibilityText.includes('women only') || eligibilityText.includes('girl only'))) matchesGender = false
      }

      // B. State filter
      let matchesState = true
      if (profileFilters.state !== "All India") {
        const sLower = profileFilters.state.toLowerCase()
        const rawStates = Array.isArray(scheme.states) ? scheme.states : typeof scheme.states === 'string' ? [scheme.states] : []
        const schemeStates = rawStates.map(s => s.toLowerCase())
        const isAllState = schemeStates.includes("all") || schemeStates.includes("all india") || schemeStates.includes("any") || schemeStates.length === 0
        if (!isAllState && !schemeStates.includes(sLower)) {
          matchesState = false
        }
      }

      // C. Income filter
      let matchesIncome = true
      if (profileFilters.income !== "") {
        const userInc = parseInt(profileFilters.income)
        if (scheme.maxIncome && userInc > scheme.maxIncome) {
          matchesIncome = false
        }
      }

      // D. Occupation filter
      let matchesOcc = true
      if (profileFilters.occupation !== "All") {
        const occLower = profileFilters.occupation.toLowerCase()
        const targets = (scheme.targetGroup || []).map(t => t.toLowerCase())
        const keywords = (scheme.shortDescription + " " + scheme.overview + " " + scheme.eligibility.join(" ")).toLowerCase()
        
        const occWords: Record<string, string[]> = {
          farmer: ['farmer', 'kisan', 'agriculture', 'landowner', 'cultivator', 'husbandry'],
          student: ['student', 'scholarship', 'education', 'school', 'college', 'youth', 'degree'],
          employed: ['employed', 'salaried', 'worker', 'employee'],
          unemployed: ['unemployed', 'jobless', 'dropout', 'dropouts'],
          retired: ['retired', 'senior citizen', 'pension', 'old age'],
          homemaker: ['homemaker', 'housewife', 'women']
        }
        
        const wordsToCheck = occWords[occLower] || [occLower]
        const hasKeywordMatch = wordsToCheck.some(word => targets.some(t => t.includes(word)) || keywords.includes(word))
        if (!hasKeywordMatch && targets.length > 0) {
          matchesOcc = false
        }
      }

      // E. Social Category filter
      let matchesSocial = true
      if (profileFilters.category !== "All") {
        const scLower = profileFilters.category.toLowerCase()
        if (scLower !== 'general') {
          const targets = (scheme.targetGroup || []).map(t => t.toLowerCase())
          const eligibilityText = scheme.eligibility.join(' ').toLowerCase()
          const scMatch = targets.some(t => t.includes(scLower)) || eligibilityText.includes(scLower)
          if (!scMatch && (eligibilityText.includes('sc') || eligibilityText.includes('st') || eligibilityText.includes('obc') || eligibilityText.includes('ews') || eligibilityText.includes('minority'))) {
            matchesSocial = false
          }
        }
      }

      return matchesSearch && matchesCategory && matchesGender && matchesState && matchesIncome && matchesOcc && matchesSocial;
    });

    // Sorting
    if (sortBy === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "popular") {
      // Sort by launchYear desc as proxy for popularity / recency
      result.sort((a, b) => b.launchYear.localeCompare(a.launchYear));
    }

    return result;
  }, [normalizedSchemes, debouncedSearch, selectedCategory, sortBy, profileFilters]);

  const displayedSchemes = useMemo(() => {
    return filteredSchemes.slice(0, visibleCount)
  }, [filteredSchemes, visibleCount]);

  const handleResetFilters = () => {
    setSearch("");
    setSelectedCategory("All");
    setSortBy("popular");
    setProfileFilters({
      gender: "All",
      state: "All India",
      income: "",
      occupation: "All",
      category: "All",
    })
  };

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category)
  }

  const handleSearchBlurOrEnter = () => {
    if (search.trim()) {
      saveSearchQuery(search)
      apiService.logSearch(search, selectedCategory).catch(console.error)
    }
  }

  const isProfileFiltersActive = useMemo(() => {
    return profileFilters.gender !== "All" ||
           profileFilters.state !== "All India" ||
           profileFilters.income !== "" ||
           profileFilters.occupation !== "All" ||
           profileFilters.category !== "All";
  }, [profileFilters])

  return (
    <div className="space-y-8">
      {/* Search and Sort Section */}
      <div className="space-y-4 p-6 rounded-2xl border border-border/45 bg-card/65 backdrop-blur-md shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-lg">
            <Search className="absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search schemes by name, keyword or ministry..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSearchBlurOrEnter()
                }
              }}
              onBlur={handleSearchBlurOrEnter}
              className="pl-12 pr-4 h-11 bg-background/50 border-border/50 rounded-xl focus-visible:ring-primary"
              id="scheme-search-input"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            {/* Filter Toggle Button */}
            <Button 
              variant="outline" 
              onClick={() => setFiltersOpen(!filtersOpen)}
              className={cn("gap-2 h-11 rounded-xl transition-all duration-300", filtersOpen && "bg-primary/10 border-primary text-primary")}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Advanced Profile Filters
              {isProfileFiltersActive && (
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </Button>

            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
              className="h-11 px-4 rounded-xl border border-border/50 bg-background/50 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
            >
              <option value="popular">Recent & Popular</option>
              <option value="name">Name (A-Z)</option>
            </select>

            {(search || selectedCategory !== "All" || isProfileFiltersActive) && (
              <Button 
                variant="ghost" 
                onClick={handleResetFilters}
                className="gap-2 text-muted-foreground hover:text-foreground h-11 rounded-xl"
              >
                <RefreshCw className="h-4 w-4" />
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Collapsible Advanced Filters Panel */}
        <AnimatePresence>
          {filtersOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="overflow-hidden border-t border-border/30 pt-4 mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5"
            >
              {/* Gender Filter */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Gender</label>
                <select
                  value={profileFilters.gender}
                  onChange={(e) => setProfileFilters({ ...profileFilters, gender: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-border/50 bg-background/50 text-xs font-semibold outline-none cursor-pointer"
                >
                  <option value="All">Any Gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* State Filter */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">State</label>
                <select
                  value={profileFilters.state}
                  onChange={(e) => setProfileFilters({ ...profileFilters, state: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-border/50 bg-background/50 text-xs font-semibold outline-none cursor-pointer"
                >
                  {states.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Income Filter */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Max Annual Income</label>
                <Input
                  type="number"
                  placeholder="e.g. 200000"
                  value={profileFilters.income}
                  onChange={(e) => setProfileFilters({ ...profileFilters, income: e.target.value })}
                  className="h-9 bg-background/50 border-border/50 text-xs font-semibold rounded-lg"
                />
              </div>

              {/* Occupation Filter */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Occupation</label>
                <select
                  value={profileFilters.occupation}
                  onChange={(e) => setProfileFilters({ ...profileFilters, occupation: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-border/50 bg-background/50 text-xs font-semibold outline-none cursor-pointer"
                >
                  <option value="All">Any Occupation</option>
                  {occupations.map(o => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>

              {/* Social Category Filter */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Social Category</label>
                <select
                  value={profileFilters.category}
                  onChange={(e) => setProfileFilters({ ...profileFilters, category: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-border/50 bg-background/50 text-xs font-semibold outline-none cursor-pointer"
                >
                  <option value="All">Any Category</option>
                  {categories.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Recent Searches chips */}
        {recentSearches.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/20 text-xs">
            <span className="text-muted-foreground font-semibold">Recent:</span>
            {recentSearches.map((term, idx) => (
              <Badge 
                key={idx} 
                variant="secondary" 
                className="cursor-pointer hover:bg-muted font-semibold transition-all px-2 py-0.5 rounded-full border border-border/40 text-[10px] flex items-center gap-1 group"
                onClick={() => setSearch(term)}
              >
                {term}
              </Badge>
            ))}
            <Button 
              variant="ghost" 
              onClick={clearRecentSearches}
              className="text-[10px] font-bold text-destructive hover:text-destructive/80 p-0 h-auto inline-flex ml-2"
            >
              Clear History
            </Button>
          </div>
        )}
      </div>

      {/* Category Dropdown */}
      <div className="flex flex-col mb-4">
        <select
          value={selectedCategory}
          onChange={(e) => handleCategorySelect(e.target.value)}
          className="w-full sm:w-64 h-11 px-4 rounded-xl border border-border/50 bg-background/50 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
        >
          {sectorCategories.map((category) => (
            <option key={category} value={category}>
              {category === "All" ? "Browse Categories ▼" : category}
            </option>
          ))}
        </select>
      </div>

      {/* Dynamic Count Indicator */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-medium text-muted-foreground">
          Showing results ({filteredSchemes.length} schemes found)
        </p>
      </div>


      {filteredSchemes.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-border bg-card/30">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <BookOpen className="h-8 w-8 text-primary opacity-50" />
            </div>
            <h3 className="text-xl font-bold mb-2">No Schemes Found</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              We couldn't find any schemes matching your current filters. Try adjusting your search criteria or resetting filters.
            </p>
            <Button onClick={handleResetFilters} variant="outline" className="rounded-full">
              <RefreshCw className="mr-2 h-4 w-4" /> Reset Filters
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 2xl:grid-cols-3">
              <AnimatePresence>
                {displayedSchemes.map((scheme, index) => (
                  <motion.div
                    key={scheme.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.3) }}
                  >
                    <SchemeCard scheme={scheme} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            
            {visibleCount < filteredSchemes.length && (
              <div className="mt-12 flex justify-center">
                <Button 
                  onClick={() => setVisibleCount(prev => prev + 12)}
                  variant="outline" 
                  size="lg"
                  className="rounded-full px-8 shadow-sm hover:shadow-md transition-all"
                >
                  Load More Schemes
                </Button>
              </div>
            )}
          </>
        )}
    </div>
  );
}
