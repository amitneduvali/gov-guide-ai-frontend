import json
import re

class IntentService:
    @staticmethod
    def detect_intent_with_llm(gemini_service, query):
        """
        Uses LLM to understand intent (e.g. category search, scheme query, etc.).
        Returns a dict e.g. {"intent": "category_search", "category": "Students", "confidence": 0.95} or None.
        """
        categories = ["Pension", "Students", "Farmers", "Women", "Skill Training", "Healthcare", "Insurance", "MSME", "Housing", "Loans"]
        
        prompt = f"""
Analyze the following user query and classify its intent.

Query: "{query}"

Possible Intents:
- "category_search": The user is looking for a category/group of schemes (e.g. scholarships, education loans, senior pensions, medical help, farming subsidies, startups, housing).
  If category_search, you MUST map it to one of these exact categories: {categories}.
  Mapping Rules:
  - "scholarships", "student benefits", "education loan", "scholars" -> category: "Students"
  - "medical help", "hospital schemes", "healthcare", "ayushman", "health insurance", "hospital help", "medical assistance" -> category: "Healthcare"
  - "farmer support", "kisan", "agriculture", "crop subsidy", "farming schemes" -> category: "Farmers"
  - "business loans", "startup support", "msme loan", "mudra loan", "business" -> category: "MSME"
  - "pension", "old age benefits", "elderly" -> category: "Pension"
  - "insurance", "bima" -> category: "Insurance"
  - "housing", "pmay" -> category: "Housing"
  - "skills training", "employment" -> category: "Skill Training"
  - "loans", "financial aid" -> category: "Loans"
  - "women empowerment", "maternity", "women entrepreneur", "self-help group" -> category: "Women"

- "scheme_lookup": The user is asking about details/documents/benefits of a specific named scheme (e.g. "what is PM Kisan", "documents for Pragati").
- "eligibility_check": The user is asking to check their own personal eligibility (e.g. "Am I eligible", "check if I qualify").
- "profile_update": The user is providing profile details (e.g. "I am 19 years old", "my income is 50000").
- "greeting": Friendly hello (e.g. "hi", "hello").
- "general_question": Other general questions or chat.
- "comparison": Comparing schemes.
- "application_help": How to apply.

Return ONLY a valid JSON object matching this schema, with no markdown formatting or explanation:
{{
    "intent": "category_search" | "scheme_lookup" | "eligibility_check" | "profile_update" | "greeting" | "general_question" | "comparison" | "application_help",
    "category": "<CategoryName>" | null,
    "confidence": <float_between_0_and_1>
}}
"""
        try:
            response_text = gemini_service.ask_gemini(prompt) or gemini_service.ask_groq_fallback(prompt)
            if response_text:
                clean_text = response_text.replace("```json", "").replace("```", "").strip()
                result = json.loads(clean_text)
                # Normalize category if category_search
                if result.get("intent") == "category_search":
                    cat = result.get("category")
                    if cat:
                        # simple mapping corrections
                        if cat.lower() in ["student", "students"]:
                            cat = "Students"
                        elif cat.lower() in ["farmer", "farmers"]:
                            cat = "Farmers"
                        elif cat.lower() in ["healthcare", "health"]:
                            cat = "Healthcare"
                        elif cat.lower() in ["msme", "business"]:
                            cat = "MSME"
                        elif cat.lower() in ["pension", "senior citizen", "senior citizens"]:
                            cat = "Pension"
                            
                        for c in categories:
                            if cat.lower() == c.lower():
                                result["category"] = c
                                break
                    if result.get("category") not in categories:
                        result["intent"] = "general_question"
                        result["category"] = None
                return result
        except Exception as e:
            print(f"[IntentService LLM Error]: {e}")
        return None

    @staticmethod
    def detect_intent_fallback(query, categories_config):
        """
        Fallback keyword/phrase density intent detector when LLM is offline/fails.
        """
        clean_query = re.sub(r'[^\w\s]', '', query.lower()).strip()
        
        # Check greetings
        greetings = {"hi", "hello", "hey", "hi there", "hello there", "hey there", "good morning", "good afternoon", "good evening"}
        if clean_query in greetings:
            return {"intent": "greeting", "category": None, "confidence": 1.0}
            
        # Check personal eligibility check triggers
        personal_triggers = ["am i", "can i", "check my", "check if i", "eligible for me", "qualify for me"]
        if any(re.search(r'\b' + re.escape(t) + r'\b', clean_query) for t in personal_triggers) or re.search(r'\bmy\b', clean_query) is not None:
            return {"intent": "eligibility_check", "category": None, "confidence": 0.85}

        # Check for category matches based on phrases and keywords
        best_match = None
        max_matches = 0
        for cat_name, cat_data in categories_config.items():
            matches = 0
            # Check exact phrases
            for phrase in cat_data["phrases"]:
                if phrase.lower() in clean_query:
                    matches += 5
            # Check individual keywords
            for kw in cat_data["keywords"]:
                if kw.lower() in clean_query:
                    matches += 2
            if matches > max_matches:
                max_matches = matches
                best_match = cat_name
                
        if max_matches >= 2:
            return {
                "intent": "category_search",
                "category": best_match,
                "confidence": min(0.5 + (max_matches * 0.05), 0.95)
            }
            
        return {"intent": "general_question", "category": None, "confidence": 0.5}
