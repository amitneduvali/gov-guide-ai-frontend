"use client"

import { useState, useMemo } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SchemeCard } from "@/components/scheme-card"
import { Search, SlidersHorizontal, BookOpen, Star, RefreshCw } from "lucide-react"
import { normalizeScheme } from "@/services/schemeService"
import { motion, AnimatePresence } from "framer-motion"

// Step 3: Import JSON from single source of truth
import rawSchemes from "@/data/schemes.json"

export default function SchemeList() {
  const [search, setSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [sortBy, setSortBy] = useState("popular")

  // Log to browser console as requested in Step 3
  useMemo(() => {
    console.log("Loaded schemes from JSON successfully:", rawSchemes);
  }, []);

  // Step 4: Normalize and display
  const normalizedSchemes = useMemo(() => {
    return rawSchemes.map(normalizeScheme);
  }, []);

  // Extract all unique categories for filtering
  const categories = useMemo(() => {
    const cats = new Set<string>();
    normalizedSchemes.forEach(s => {
      if (s.category) cats.add(s.category);
    });
    return ["All", ...Array.from(cats)];
  }, [normalizedSchemes]);

  // Step 5: Filter schemes
  const filteredSchemes = useMemo(() => {
    let result = normalizedSchemes.filter((scheme) => {
      const matchesSearch = 
        scheme.name.toLowerCase().includes(search.toLowerCase()) ||
        scheme.shortDescription.toLowerCase().includes(search.toLowerCase()) ||
        scheme.ministry.toLowerCase().includes(search.toLowerCase());
      
      const matchesCategory = 
        selectedCategory === "All" || 
        scheme.category.toLowerCase() === selectedCategory.toLowerCase();

      return matchesSearch && matchesCategory;
    });

    // Sorting
    if (sortBy === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "popular") {
      // Sort by launchYear desc as proxy for popularity / recency
      result.sort((a, b) => b.launchYear.localeCompare(a.launchYear));
    }

    return result;
  }, [normalizedSchemes, search, selectedCategory, sortBy]);

  const handleResetFilters = () => {
    setSearch("");
    setSelectedCategory("All");
    setSortBy("popular");
  };

  return (
    <div className="space-y-8">
      {/* Search and Sort Section */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between p-6 rounded-2xl border border-border/45 bg-card/65 backdrop-blur-md shadow-sm">
        <div className="relative flex-1 max-w-lg">
          <Search className="absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search schemes by name, keyword or ministry..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-11 pr-4 h-11 bg-background/50 border-border/50 rounded-xl focus-visible:ring-primary"
            id="scheme-search-input"
          />
        </div>
        
        <div className="flex items-center gap-3">
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value)}
            className="h-11 px-4 rounded-xl border border-border/50 bg-background/50 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
          >
            <option value="popular">Recent & Popular</option>
            <option value="name">Name (A-Z)</option>
          </select>

          {(search || selectedCategory !== "All") && (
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

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 pb-1 overflow-x-auto scrollbar-none">
        {categories.map((category) => (
          <Button
            key={category}
            variant={selectedCategory === category ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(category)}
            className="rounded-full px-4 py-1.5 h-auto text-xs font-semibold shadow-sm transition-all"
          >
            {category}
          </Button>
        ))}
      </div>

      {/* Dynamic Count Indicator */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">
          Showing {filteredSchemes.length} of {normalizedSchemes.length} schemes
        </p>
      </div>

      {/* Scheme Cards Layout with framer-motion animations */}
      <motion.div 
        layout
        className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
      >
        <AnimatePresence mode="popLayout">
          {filteredSchemes.map((scheme) => (
            <motion.div
              layout
              key={scheme.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25 }}
            >
              <SchemeCard scheme={scheme} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>

      {/* Empty State */}
      {filteredSchemes.length === 0 && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-border/80 rounded-2xl bg-card/30 backdrop-blur-sm"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted/60 mb-4 text-muted-foreground">
            <BookOpen className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-foreground">No schemes match your criteria</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            Try adjusting your search keywords, exploring other category tags, or clearing your active filters.
          </p>
          <Button variant="outline" className="mt-6 rounded-xl" onClick={handleResetFilters}>
            Reset Filters
          </Button>
        </motion.div>
      )}
    </div>
  );
}
