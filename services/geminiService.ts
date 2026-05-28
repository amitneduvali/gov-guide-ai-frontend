import rawSchemes from "@/data/schemes.json"
import { normalizeScheme, Scheme } from "@/services/schemeService"

// Gemini API Key from backend env configuration (hardcoded fallback for seamless instant client-side execution)
const GEMINI_API_KEY = process.env.NEXT_PUBLIC_GEMINI_API_KEY || "AIzaSyAQXn3jbr6zqZQK12PY-Wr3pXNYvv_OfpI";

/**
 * Searches the schemes database to find one or more relevant schemes matching the user's query.
 * Supports multi-scheme matching for comparisons.
 */
export function findMatchingSchemes(query: string): Scheme[] {
  const normalizedQuery = query.toLowerCase().trim();
  const allSchemes = rawSchemes.map(normalizeScheme);
  const matched: Scheme[] = [];

  // Keywords that signal a comparison request
  const isComparisonQuery = 
    normalizedQuery.includes("compare") || 
    normalizedQuery.includes("comparison") || 
    normalizedQuery.includes("difference") || 
    normalizedQuery.includes("vs") || 
    normalizedQuery.includes("versus") || 
    normalizedQuery.includes("between");

  for (const scheme of allSchemes) {
    const name = scheme.name.toLowerCase();
    const abbreviation = (scheme.id || "").toLowerCase().replace(/_/g, '-');
    const slug = scheme.slug.toLowerCase();
    
    // Check if the query mentions the scheme name, abbreviation, or slug
    const isMentioned = 
      normalizedQuery.includes(name) ||
      name.includes(normalizedQuery) ||
      normalizedQuery.includes(slug) ||
      (abbreviation && (normalizedQuery.includes(abbreviation) || abbreviation.includes(normalizedQuery)));

    // Or check if a keyword matches
    const hasKeywordMatch = scheme.targetGroup.some(group => 
      normalizedQuery.includes(group.toLowerCase())
    ) || scheme.category.toLowerCase().includes(normalizedQuery);

    if (isMentioned || (hasKeywordMatch && normalizedQuery.length > 5)) {
      matched.push(scheme);
    }
  }

  // If it's not a comparison query and we matched multiple, just return the best direct match
  if (!isComparisonQuery && matched.length > 1) {
    // Return the one with the highest string similarity / direct name match in the query
    return [
      matched.sort((a, b) => {
        const aInQuery = normalizedQuery.includes(a.name.toLowerCase()) ? 1 : 0;
        const bInQuery = normalizedQuery.includes(b.name.toLowerCase()) ? 1 : 0;
        return bInQuery - aInQuery;
      })[0]
    ];
  }

  return matched;
}

/**
 * Formats a list of schemes into a beautifully formatted local JSON fallback response text.
 */
function buildJSONFallbackResponse(matchedSchemes: Scheme[]): string {
  let fallbackText = "⚠️ *I couldn't connect to my AI server right now, but I found the verified details directly in our database:*\n\n";

  matchedSchemes.forEach((scheme, idx) => {
    fallbackText += `### ${idx + 1}. ${scheme.name} (${scheme.schemeType})\n`;
    fallbackText += `* **Ministry:** ${scheme.ministry}\n`;
    fallbackText += `* **Overview:** ${scheme.shortDescription || scheme.overview}\n`;
    
    if (scheme.eligibility && scheme.eligibility.length > 0) {
      fallbackText += `* **Eligibility:**\n`;
      scheme.eligibility.slice(0, 3).forEach(el => {
        fallbackText += `  - ${el}\n`;
      });
    }
    
    if (scheme.benefits && scheme.benefits.length > 0) {
      fallbackText += `* **Benefits:**\n`;
      scheme.benefits.slice(0, 3).forEach(ben => {
        fallbackText += `  - ${ben}\n`;
      });
    }

    if (scheme.documents && scheme.documents.length > 0) {
      fallbackText += `* **Documents Required:** ${scheme.documents.slice(0, 4).join(", ")}\n`;
    }

    fallbackText += `* [View Full Scheme Details & Application Guide](/scheme/${scheme.slug})\n\n`;
  });

  return fallbackText;
}

/**
 * Main RAG Service to orchestrate the retrieval and generation phases.
 */
export const geminiService = {
  /**
   * Evaluates user query, performs local RAG lookup on schemes.json,
   * constructs the prompt, queries Gemini 1.5 Flash, and returns response.
   */
  async generateRAGResponse(userQuestion: string): Promise<string> {
    // 1. Retrieve scheme data first
    const matchedSchemes = findMatchingSchemes(userQuestion);

    // 2. Fallback to direct JSON format if no matched schemes and no API key available
    if (matchedSchemes.length === 0) {
      // General question response
      return await this.queryGeneralAI(userQuestion);
    }

    try {
      // 3. Build context-limited RAG prompts containing ONLY matched scheme data
      let schemeContext = "";
      matchedSchemes.forEach((scheme, index) => {
        schemeContext += `
=== SCHEME ${index + 1}: ${scheme.name} ===
Name: ${scheme.name}
Ministry: ${scheme.ministry}
Scheme Type: ${scheme.schemeType}
Launch Year: ${scheme.launchYear}
Application Mode: ${scheme.applicationMode}
Official Website: ${scheme.officialUrl}
Overview: ${scheme.overview}

Eligibility Criteria:
${scheme.eligibility.map(e => `- ${e}`).join("\n")}

Key Benefits:
${scheme.benefits.map(b => `- ${b}`).join("\n")}

Required Documents:
${scheme.documents.map(d => `- ${d}`).join("\n")}

Application Process:
${scheme.applyProcess.map(p => `Step ${p.step}: ${p.title} - ${p.description}`).join("\n")}
`;
      });

      const prompt = `
You are GovGuide AI, an extremely helpful, professional, and empathetic government scheme assistant.

Your task is to answer the user's question using ONLY the verified scheme information provided below.
Do not make up facts or extrapolate beyond what is explicitly written in the scheme database.

=== SCHEME DATABASE ===
${schemeContext}

=== USER QUESTION ===
${userQuestion}

=== INSTRUCTIONS ===
1. Be extremely clear, concise, and helpful. Use bullet points and bold styling where appropriate.
2. If comparing schemes, build a comparative summary or table highlighting differences in eligibility, benefits, and application processes.
3. Keep the tone friendly and conversational, guiding the user toward how they qualify or apply.
4. Do not mention "based on the provided context" or "according to the database" in your answer. Speak as a knowledgeable expert.
5. If the scheme has an application guide, remind the user of the key documents and link they need.
`;

      const responseText = await this.callGeminiAPI(prompt);
      
      // 4. Source attribution (Requirement 6)
      return `${responseText}\n\n*Source: GovGuide Scheme Database*`;

    } catch (error) {
      console.error("Gemini API call failed. Activating local JSON fallback...", error);
      
      // 5. Offline Fallback (Requirement 4)
      const fallbackResponse = buildJSONFallbackResponse(matchedSchemes);
      return `${fallbackResponse}\n*Source: GovGuide Scheme Database (Offline Fallback)*`;
    }
  },

  /**
   * Helper to query Gemini with general knowledge if no local schemes are matched,
   * while encouraging the user to ask about local schemes.
   */
  async queryGeneralAI(userQuestion: string): Promise<string> {
    try {
      const prompt = `
You are GovGuide AI, a helpful virtual assistant.
The user is asking a general question: "${userQuestion}"

Answer the question politely in a few sentences. 
At the end of your answer, kindly remind the user that your primary expertise is helping them explore and qualify for the 13 verified government schemes in our local database (such as Sukanya Samriddhi Yojana, Ayushman Bharat, PM Kisan, Mudra Loan, Stand Up India, etc.) and invite them to check their eligibility.
`;
      const responseText = await this.callGeminiAPI(prompt);
      return `${responseText}`;
    } catch (error) {
      return `Hello! I couldn't connect to my AI brains right now, but I am GovGuide AI, your dedicated government welfare assistant.\n\nPlease feel free to search our comprehensive list of verified schemes or head over to the **Eligibility Check** tab to see which programs you qualify for!`;
    }
  },

  /**
   * Zero-dependency REST fetch call to standard Gemini API endpoint
   */
  async callGeminiAPI(prompt: string): Promise<string> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;
    
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API HTTP Error: status ${response.status}`);
    }

    const data = await response.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!candidateText) {
      throw new Error("Empty or invalid candidate response structure from Gemini API");
    }

    return candidateText.trim();
  }
};
