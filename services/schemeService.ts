import { Scheme, ApplyStep, FAQ } from "@/types/scheme"
import rawSchemes from "@/data/schemes.json"
import { API_BASE_URL } from "./api"

export type { Scheme }

export interface EligibilityEvaluationResult {
  eligibleSchemes: Scheme[]
  rejectedSchemes: Scheme[]
  bestMatch?: any
  alternatives?: any[]
  profileGaps?: any[]
  summary: {
    schemesInDatabase: number
    retrievedByAi: number
    passedEligibility: number
    rejected: number
    finalRecommendations: number
  }
}

export function ensureStringList(val: any, fallback: string[] = []): string[] {
  if (!val) return fallback;
  if (Array.isArray(val)) {
    const arr = val.map((x) => (typeof x === "string" ? x.trim() : String(x).trim())).filter(Boolean);
    return arr.length > 0 ? arr : fallback;
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return fallback;
    if (trimmed.includes(",")) {
      return trimmed.split(",").map((s) => s.trim()).filter(Boolean);
    }
    return [trimmed];
  }
  return fallback;
}

/**
 * Normalizes rich and diverse JSON scheme data from different files 
 * into a single unified TypeScript `Scheme` interface.
 */
export function normalizeScheme(raw: any): Scheme {
  if (!raw) return {} as Scheme;
  if (raw.scheme && typeof raw.scheme === "object") {
    raw = {
      ...raw.scheme,
      match_percent: raw.match_percent ?? raw.scheme.match_percent,
      why_best: raw.why_best ?? raw.scheme.why_best,
      why_match: raw.why_match ?? raw.scheme.why_match,
      short_reason: (raw.why_match && raw.why_match.length > 0) ? raw.why_match[0] : (raw.short_reason ?? raw.scheme.short_reason),
      reasoning: raw.reasoning ?? raw.scheme.reasoning,
      benefits: (raw.benefits && raw.benefits.length > 0) ? raw.benefits : raw.scheme.benefits
    };
  }
  const name = raw.scheme_name || raw.title || raw.name || "Unknown Scheme";
  const cleanNameSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const slug = raw.slug || raw.id || raw.scheme_id || cleanNameSlug;

  // Extract description and overview
  const shortDescription = raw.description || raw.overview || "";
  const overview = raw.overview || raw.description || "";

  // Normalize eligibility to string[]
  let eligibility: string[] = [];
  if (Array.isArray(raw.eligibility)) {
    eligibility = raw.eligibility.map((e: any) => typeof e === 'string' ? e : JSON.stringify(e));
  } else if (raw.eligibility && typeof raw.eligibility === 'object') {
    if (raw.eligibility.gender) eligibility.push(`Gender: ${raw.eligibility.gender}`);
    if (raw.eligibility.age_limit) {
      const age = raw.eligibility.age_limit;
      eligibility.push(`Age: ${age.minimum_age || 0} to ${age.maximum_age || 'N/A'} ${age.unit || 'Years'}`);
    }
    if (raw.eligibility.residential_status) eligibility.push(`Residential: ${raw.eligibility.residential_status}`);
    if (raw.eligibility.maximum_accounts_per_family) eligibility.push(`Max Accounts per Family: ${raw.eligibility.maximum_accounts_per_family}`);
  } else if (typeof raw.eligibility === 'string') {
    eligibility = [raw.eligibility];
  } else {
    eligibility = ["Eligible citizens of India"];
  }

  // Normalize benefits to string[]
  let benefits: string[] = [];
  if (Array.isArray(raw.benefits)) {
    benefits = raw.benefits.map((b: any) => {
      if (typeof b === 'string') return b;
      if (b && typeof b === 'object') {
        const title = b.title || b.course_type || b.category || b.name || '';
        const desc = b.description || b.desc || (b.total_amount ? `Total: ₹${b.total_amount}` : '') || '';
        if (title && desc) return `${title} (${desc})`;
        if (title) return title;
        if (desc) return desc;
        return JSON.stringify(b);
      }
      return '';
    }).filter(Boolean);
  } else if (typeof raw.benefits === 'string') {
    benefits = [raw.benefits];
  } else if (raw.benefits && typeof raw.benefits === 'object') {
    benefits = Object.entries(raw.benefits).map(([key, val]: [string, any]) => {
      if (typeof val === 'string') return `${key}: ${val}`;
      if (val && typeof val === 'object') {
        return `${key}: ${val.amount_per_annum || val.amount || JSON.stringify(val)}`;
      }
      return key;
    });
  }
  // Add tax_benefits/maturity_benefit if present
  if (raw.tax_benefits && raw.tax_benefits.tax_status) {
    benefits.push(`Tax Benefits: ${raw.tax_benefits.tax_status} under ${raw.tax_benefits.section || 'Section 80C'}`);
  }
  if (raw.maturity_benefit && raw.maturity_benefit.description) {
    benefits.push(`Maturity Benefit: ${raw.maturity_benefit.description}`);
  }
  if (benefits.length === 0) {
    benefits = ["Financial subsidies and welfare benefits"];
  }

  // Normalize category
  let category = "General";
  if (Array.isArray(raw.category) && raw.category.length > 0) {
    category = raw.category[0] || "General";
  } else if (typeof raw.category === 'string' && raw.category.trim()) {
    category = raw.category;
  } else if (Array.isArray(raw.scheme_type) && raw.scheme_type.length > 0) {
    category = raw.scheme_type[0] || "General";
  } else if (typeof raw.scheme_type === 'string' && raw.scheme_type.trim()) {
    category = raw.scheme_type;
  }

  // Normalize documents
  let documents: string[] = [];
  let docsFieldPresent = false;
  if (Array.isArray(raw.documents_required)) {
    documents = raw.documents_required;
    docsFieldPresent = true;
  } else if (Array.isArray(raw.documents)) {
    documents = raw.documents;
    docsFieldPresent = true;
  } else if (Array.isArray(raw.required_documents)) {
    // some files might have required_documents as a comma-separated string
    documents = raw.required_documents;
    docsFieldPresent = true;
  } else if (typeof raw.required_documents === 'string') {
    documents = raw.required_documents.split(',').map((d: string) => d.trim());
    docsFieldPresent = true;
  }
  if (documents.length === 0 && !docsFieldPresent) {
    documents = ["Aadhaar Card", "Identity Proof", "Address Proof"];
  }

  // Normalize FAQ
  let faq: FAQ[] = [];
  const rawFaq = raw.faq || raw.faqs;
  if (Array.isArray(rawFaq)) {
    faq = rawFaq.map((f: any) => ({
      question: f.question || "",
      answer: f.answer || ""
    }));
  }

  // Normalize applyProcess
  let applyProcess: ApplyStep[] = [];
  const rawProcess = raw.application_process || raw.applyProcess;
  if (rawProcess) {
    if (Array.isArray(rawProcess)) {
      applyProcess = rawProcess.map((p: any, idx: number) => ({
        step: p.step || idx + 1,
        title: p.title || `Step ${idx + 1}`,
        description: p.description || ""
      }));
    } else if (typeof rawProcess === 'object') {
      const processList = rawProcess.online || rawProcess.offline || rawProcess.steps;
      if (Array.isArray(processList)) {
        applyProcess = processList.map((p: any, idx: number) => ({
          step: p.step || idx + 1,
          title: p.title || `Step ${idx + 1}`,
          description: p.description || ""
        }));
      } else if (typeof processList === 'object') {
        applyProcess = Object.entries(processList).map(([key, val]: [string, any], idx: number) => ({
          step: idx + 1,
          title: key,
          description: typeof val === 'string' ? val : JSON.stringify(val)
        }));
      }
    }
  }

  return {
    id: raw.id || raw.scheme_id || raw._id || slug,
    slug,
    scheme_id: raw.scheme_id,
    aliases: ensureStringList(raw.aliases || raw.alias, []),
    name,
    shortDescription,
    overview,
    eligibility,
    benefits,
    category,
    ministry: raw.ministry || "Ministry of Welfare",
    targetGroup: ensureStringList(raw.target_beneficiaries || raw.targetGroup, ["All Citizens"]),
    maxIncome: raw.income_limit || raw.maxIncome,
    minAge: raw.eligibility?.age_limit?.minimum_age || raw.minAge,
    maxAge: raw.eligibility?.age_limit?.maximum_age || raw.maxAge,
    states: ensureStringList(raw.state || raw.states, ["All India"]),
    documents,
    faq,
    officialUrl: (() => {
      let url = raw.official_url || raw.officialUrl || "#";
      if (url !== "#" && url.trim() !== "") {
        url = url.trim();
        if (!/^https?:\/\//i.test(url)) {
          return `https://${url}`;
        }
        return url;
      }
      return "#";
    })(),
    lastVerified: raw.last_updated || raw.lastVerified || "May 2026",
    schemeType: raw.scheme_type || raw.schemeType || "Central Government",
    launchYear: raw.launch_date ? raw.launch_date.split('-')[0] : (String(raw.launch_year || raw.launchYear || "N/A")),
    applicationMode: raw.application_mode ? (Array.isArray(raw.application_mode) ? raw.application_mode[0] : raw.application_mode) : "Online",
    applyProcess,
    matchPercent: raw.match_percent,
    whyBest: raw.why_best,
    shortReason: raw.short_reason,
    reasoning: raw.reasoning
  };
}

/**
 * Service to handle fetching and filtering schemes.
 * Uses schemes.json from the single source of truth at the root data directory.
 */
export const schemeService = {
  /**
   * Fetches all available schemes
   */
  async getAllSchemes(): Promise<Scheme[]> {
    return rawSchemes.map(normalizeScheme);
  },

  async getSchemeBySlug(slug: string): Promise<Scheme | undefined> {
    const schemes = rawSchemes.map(normalizeScheme);
    const targetSlug = slug.toLowerCase().replace(/_/g, '-').replace(/(^-|-$)/g, '');
    return schemes.find((scheme) => {
      const sSlug = (scheme.slug || "").toLowerCase().replace(/_/g, '-').replace(/(^-|-$)/g, '');
      const sId = (scheme.id || "").toLowerCase().replace(/_/g, '-').replace(/(^-|-$)/g, '');
      const sSchemeId = ((scheme as any).scheme_id || "").toLowerCase().replace(/_/g, '-').replace(/(^-|-$)/g, '');
      const sNameSlug = (scheme.name || "").toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const aliasMatch = (scheme.aliases || []).some(
        (a) => a.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') === targetSlug
      );
      return sSlug === targetSlug || sId === targetSlug || sSchemeId === targetSlug || sNameSlug === targetSlug || aliasMatch;
    });
  },

  /**
   * Fetches related schemes based on category or target group
   */
  async getRelatedSchemes(currentScheme: Scheme, limit: number = 2): Promise<Scheme[]> {
    const schemes = rawSchemes.map(normalizeScheme);
    return schemes
      .filter((s) => s.id !== currentScheme.id && (s.category === currentScheme.category || s.ministry === currentScheme.ministry))
      .slice(0, limit);
  },

  /**
   * Evaluates compatibility scoring client-side using schemes.json (fallback or primary)
   * or matches backend rules exactly.
   */
  async checkEligibility(profileData: any): Promise<Scheme[]> {
    return (await this.checkEligibilityDetailed(profileData)).eligibleSchemes
  },

  async checkEligibilityDetailed(profileData: any): Promise<EligibilityEvaluationResult> {
    try {
      const response = await fetch(`${API_BASE_URL}/schemes/check-eligibility`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
        },
        body: JSON.stringify({
          age: profileData.age,
          gender: profileData.gender,
          state: profileData.state,
          occupation: profileData.occupation,
          income: profileData.income || profileData.annualIncome || profileData.familyIncome || "",
          category: profileData.category,
          education: profileData.education,
          disability: profileData.disability,
          minority: profileData.minority,
          goal: profileData.goal || profileData.goalText || "",
          requested_category: profileData.requested_category || profileData.goal || "",
          goalText: profileData.goalText || ""
        })
      });

      if (!response.ok) {
        throw new Error(`Server error: status ${response.status}`);
      }

      const result = await response.json();
      if (result.status === 'success' && result.data) {
        const localSchemes = rawSchemes.map(normalizeScheme);
        const backendSchemes = Array.isArray(result.data.schemes) ? result.data.schemes : [];
        const backendRejectedSchemes = Array.isArray(result.data.rejected_schemes) ? result.data.rejected_schemes : [];
        const mergeWithLocal = (item: any, isRejected: boolean = false): Scheme => {
          const normalizedItem = normalizeScheme(item);
          const localMatch = localSchemes.find(
            (m) =>
              m.id === normalizedItem.id ||
              m.slug === normalizedItem.slug ||
              (m as any).scheme_id === normalizedItem.id ||
              (m as any).scheme_id === (normalizedItem as any).scheme_id ||
              m.name.toLowerCase() === normalizedItem.name.toLowerCase()
          );
          const merged = {
            ...normalizedItem,
            ...(localMatch || {}),
            matchPercent: item.match_percent ?? item.matchPercent ?? item.compatibility_score ?? normalizedItem.matchPercent ?? 0,
            semantic_similarity: item.semantic_similarity ?? item.semanticSimilarity ?? item.semantic_match ?? item.semanticMatch ?? undefined,
            explainability_sources: item.explainability_sources ?? item.explainabilitySources ?? [],
            reasoning: item.reasoning ?? (isRejected ? { rejection_reasons: item.rejection_reasons ?? [] } : normalizedItem.reasoning ?? {}),
            confidence: item.confidence ?? item.compatibility_score ?? item.match_percent ?? normalizedItem.confidence ?? undefined
          };
          return {
            ...normalizedItem,
            ...merged,
            overview: localMatch?.overview || normalizedItem.overview || item.description,
            applyProcess: localMatch?.applyProcess || normalizedItem.applyProcess || [],
            faq: localMatch?.faq || normalizedItem.faq || []
          } as Scheme;
        };

        const deduplicateById = (arr: Scheme[]): Scheme[] => {
          const seen = new Set<string>();
          return arr.filter((item) => {
            if (!item.id || seen.has(item.id)) return false;
            seen.add(item.id);
            return true;
          });
        };

        const eligibleSchemes = deduplicateById(backendSchemes.map((item: any) => mergeWithLocal(item, false)));
        const rejectedSchemes = deduplicateById(backendRejectedSchemes.map((item: any) => mergeWithLocal(item, true)));
        const summary = {
          schemesInDatabase: rawSchemes.length,
          retrievedByAi: eligibleSchemes.length + rejectedSchemes.length,
          passedEligibility: eligibleSchemes.length,
          rejected: rejectedSchemes.length,
          finalRecommendations: eligibleSchemes.length
        };
        const bestMatch = result.data.best_match ? mergeWithLocal(result.data.best_match, false) : null;
        const alternatives = deduplicateById((result.data.alternatives || []).map((s: any) => mergeWithLocal(s, false)));
        const profileGaps = result.data.profile_gaps || [];
        return { eligibleSchemes, rejectedSchemes, bestMatch, alternatives, profileGaps, summary };
      }
    } catch (error: any) {
      if (error && error.message && error.message.includes("Server error")) {
        console.warn("Flask backend eligibility API returned an error:", error.message);
      } else {
        console.warn("Flask backend eligibility API offline. Computing via highly-accurate client-side logic...", error);
      }
    }

    // Client-side exact implementation of Eligibility Matching & Scoring (Step 7 and 8)
    const userAge = parseInt(profileData.age) || null;
    const userGender = profileData.gender ? profileData.gender.toLowerCase() : null;
    const userState = profileData.state ? profileData.state.toLowerCase() : null;
    const userOccupation = profileData.occupation ? profileData.occupation.toLowerCase() : null;
    const rawIncome = profileData.income ?? profileData.annualIncome ?? profileData.familyIncome
    const userIncome = parseInt(rawIncome) !== undefined && rawIncome !== "" ? parseInt(rawIncome) : null;
    const userCategory = profileData.category ? profileData.category.toUpperCase() : null;
    const userEducation = profileData.education ? profileData.education.toLowerCase() : null;

    const WEIGHTS = {
      gender: 15,
      state: 15,
      income: 20,
      occupation: 20,
      social_category: 15,
      education: 15
    };

    const OCCUPATION_ALIASES: Record<string, string[]> = {
      farmer: ["agriculture", "cultivator", "farming", "kisan", "agricultural worker", "husbandry"],
      student: ["studying", "scholar", "college", "school", "education", "degree", "class"],
      business: ["entrepreneur", "startup", "merchant", "trader", "self-employed", "owner", "business owner", "micro-enterprise"],
      unemployed: ["jobless", "dropout", "dropouts"]
    };

    const allSchemesRaw = rawSchemes;
    const matchedSchemes: Scheme[] = [];
    const rejectedSchemes: Scheme[] = [];

    for (const rawSchemeObj of allSchemesRaw) {
      const rawScheme = rawSchemeObj as any;
      const scheme = normalizeScheme(rawScheme);

      // Basic checks - status must be active or blank
      const status = rawScheme.status || "Active";
      if (status.toLowerCase() === "discontinued") {
        continue;
      }

      let score = 0;
      const matched_on: string[] = [];
      const missing_fields: string[] = [];
      let isRejected = false;

      // 1. Gender check (Step 7 basis: user.gender === scheme.eligibility.gender or Any)
      const schemeGenders = (rawScheme.gender || ["All"]).map((g: string) => g.toLowerCase());
      const isAllGender = schemeGenders.includes("all") || schemeGenders.includes("any");

      if (isAllGender) {
        score += WEIGHTS.gender;
        matched_on.push("Gender");
      } else if (userGender) {
        if (schemeGenders.includes(userGender)) {
          score += WEIGHTS.gender;
          matched_on.push("Gender");
        } else {
          isRejected = true; // Hard rejection
        }
      } else {
        score += WEIGHTS.gender * 0.5;
        missing_fields.push("Gender");
      }

      if (isRejected) continue;

      // 2. State check
      let schemeStates: string[] = [];

      const stateField = rawScheme.states ?? rawScheme.state;

      if (Array.isArray(stateField)) {
        schemeStates = stateField.map((s: string) => String(s).toLowerCase());
      } else if (typeof stateField === "string") {
        schemeStates = [stateField.toLowerCase()];
      } else {
        schemeStates = ["all india"];
      }

      const isAllState =
        schemeStates.includes("all") ||
        schemeStates.includes("all india") ||
        schemeStates.includes("any");

      if (isAllState) {
        score += WEIGHTS.state;
        matched_on.push("State");
      } else if (userState) {
        if (schemeStates.includes(userState.toLowerCase())) {
          score += WEIGHTS.state;
          matched_on.push("State");
        } else {
          isRejected = true; // Hard rejection
        }
      } else {
        score += WEIGHTS.state * 0.5;
        missing_fields.push("State");
      }

      if (isRejected) continue;
      // 3. Income check
      const incomeLimit = parseInt(String(rawScheme.income_limit || "")) || 99999999;
      if (incomeLimit >= 99999999) {
        score += WEIGHTS.income;
        matched_on.push("Annual Income");
      } else if (userIncome !== null) {
        if (userIncome <= incomeLimit) {
          score += WEIGHTS.income;
          matched_on.push("Annual Income");
        } else {
          isRejected = true; // Hard rejection
        }
      } else {
        score += WEIGHTS.income * 0.5;
        missing_fields.push("Annual Income");
      }

      if (isRejected) continue;

      // 4. Age limits check (if present)
      if (userAge !== null) {
        let ageMin = 0;
        let ageMax = 999;

        if (rawScheme.eligibility?.age_limit) {
          ageMin = parseInt(String(rawScheme.eligibility.age_limit.minimum_age || "")) || 0;
          ageMax = parseInt(String(rawScheme.eligibility.age_limit.maximum_age || "")) || 999;
        }

        if (userAge < ageMin || userAge > ageMax) {
          isRejected = true; // Hard rejection
        }
      }

      if (isRejected) continue;

      // 5. Occupation check
      const schemeCats = (rawScheme.category || ["All"]).map((c: string) => c.toLowerCase());
      const isAllOcc = schemeCats.includes("all") || schemeCats.includes("any") || schemeCats.includes("general");

      if (isAllOcc) {
        score += WEIGHTS.occupation;
        matched_on.push("Occupation");
      } else if (userOccupation) {
        const keywords = (rawScheme.keywords || []).map((k: string) => k.toLowerCase());
        const hasKeyword = keywords.includes(userOccupation);
        const hasDirectCat = schemeCats.includes(userOccupation);

        // check aliases
        let hasAlias = false;
        const aliases = OCCUPATION_ALIASES[userOccupation] || [];
        for (const alias of aliases) {
          if (schemeCats.includes(alias) || keywords.includes(alias)) {
            hasAlias = true;
            break;
          }
        }

        if (hasDirectCat || hasKeyword || hasAlias) {
          score += WEIGHTS.occupation;
          matched_on.push("Occupation");
        } else {
          isRejected = true; // Hard rejection
        }
      } else {
        score += WEIGHTS.occupation * 0.5;
        missing_fields.push("Occupation");
      }

      if (isRejected) continue;

      // 6. Social category check
      const socialCats = (rawScheme.social_categories || ["All"]).map((sc: string) => sc.toUpperCase());
      const isAllSocial = socialCats.includes("ALL") || socialCats.includes("ANY");

      if (isAllSocial) {
        score += WEIGHTS.social_category;
        matched_on.push("Social Category");
      } else if (userCategory) {
        if (socialCats.includes(userCategory)) {
          score += WEIGHTS.social_category;
          matched_on.push("Social Category");
        } else {
          isRejected = true; // Hard rejection
        }
      } else {
        score += WEIGHTS.social_category * 0.5;
        missing_fields.push("Social Category");
      }

      if (isRejected) continue;

      // 7. Education check
      const edus = (rawScheme.education_levels || ["All"]).map((e: string) => e.toLowerCase());
      const isAllEdu = edus.includes("all") || edus.includes("any") || edus.includes("not applicable");

      if (isAllEdu) {
        score += WEIGHTS.education;
        matched_on.push("Education Level");
      } else if (userEducation) {
        const userEduLower = userEducation.toLowerCase().trim();
        let hasEduMatch = false;

        for (const se of edus) {
          if (userEduLower === se) {
            hasEduMatch = true;
            break;
          }
          if (userEduLower === "primary school") {
            if (/\b(class|standard|std)\s+[1-5]\b/.test(se)) {
              hasEduMatch = true;
              break;
            }
          } else if (userEduLower === "middle school") {
            if (/\b(class|standard|std)\s+[6-8]\b/.test(se) || se.includes("8th")) {
              hasEduMatch = true;
              break;
            }
          } else if (userEduLower === "high school") {
            if (/\b(class|standard|std)\s+(9|10)\b/.test(se) || se.includes("9th") || se.includes("10th") || se.includes("secondary")) {
              hasEduMatch = true;
              break;
            }
          } else if (userEduLower === "higher secondary") {
            if (/\b(class|standard|std)\s+(11|12)\b/.test(se) || se.includes("11th") || se.includes("12th") ||
              ["intermediate", "diploma", "iti", "polytechnic"].some(w => se.includes(w))) {
              hasEduMatch = true;
              break;
            }
          } else if (userEduLower === "graduate") {
            if (["undergraduate", "degree", "graduate", "bachelor", "b.pharma", "engineering", "diploma", "polytechnic", "iti", "technical", "professional"].some(w => se.includes(w))) {
              hasEduMatch = true;
              break;
            }
          } else if (userEduLower === "post graduate") {
            if (["postgraduate", "master", "integrated", "professional", "post graduate"].some(w => se.includes(w))) {
              hasEduMatch = true;
              break;
            }
          } else if (userEduLower === "doctorate") {
            if (["phd", "doctorate", "doctor"].some(w => se.includes(w))) {
              hasEduMatch = true;
              break;
            }
          }
        }

        if (hasEduMatch) {
          score += WEIGHTS.education;
          matched_on.push("Education Level");
        } else {
          isRejected = true; // Hard rejection
        }
      } else {
        score += WEIGHTS.education * 0.5;
        missing_fields.push("Education Level");
      }

      if (isRejected) continue;

      // Final scoring
      const finalPercent = Math.round(score);
      if (finalPercent >= 50) {
        scheme.matchPercent = finalPercent;
        scheme.reasoning = {
          matched_on,
          missing_fields
        };
        matchedSchemes.push(scheme);
      }
    }

    // Sort by compatibility score
    matchedSchemes.sort((a, b) => (b.matchPercent || 0) - (a.matchPercent || 0));
    const eligibleSchemes = matchedSchemes;
    return {
      eligibleSchemes,
      rejectedSchemes,
      summary: {
        schemesInDatabase: rawSchemes.length,
        retrievedByAi: eligibleSchemes.length + rejectedSchemes.length,
        passedEligibility: eligibleSchemes.length,
        rejected: rejectedSchemes.length,
        finalRecommendations: eligibleSchemes.length
      }
    };
  }
}
