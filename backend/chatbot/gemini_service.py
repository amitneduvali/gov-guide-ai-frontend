import google.generativeai as genai
import re
import json
from difflib import SequenceMatcher
from config import Config
from models.scheme_model import SchemeModel
from services.eligibility_service import EligibilityService
from services.missing_field_service import MissingFieldService
from services.response_builder import ResponseBuilder

# Initialize Gemini API
if Config.GEMINI_API_KEY:
    genai.configure(api_key=Config.GEMINI_API_KEY)

def similarity_ratio(a, b):
    return SequenceMatcher(None, a, b).ratio()

def find_matching_scheme(query, schemes):
    """
    Robust scheme matching with ranking and fuzzy spelling variations:
    1. Exact scheme name match (Normalized)
    2. Exact alias match
    3. Exact abbreviation match
    4. Space-removed exact matching (e.g. pmkisan -> pm kisan)
    5. Fuzzy similarity matching on name/abbr/aliases (SequenceMatcher ratio >= 0.80)
    6. Fuzzy token subset matching with spelling tolerance (SequenceMatcher ratio >= 0.75 per word)
    """
    if not query or not schemes:
        return None

    # Clean query: lowercase and remove punctuation
    q = query.lower().strip()
    q = re.sub(r'[^\w\s\-]', ' ', q)
    
    # Remove common prefixes/noises
    prefixes = [
        "what is the", "what is", "tell me about the", "tell me about", 
        "explain the", "explain", "details on", "info about", "show me", "about"
    ]
    for p in prefixes:
        if q.startswith(p + " ") or q == p:
            q = q[len(p):].strip()
            break
            
    # Remove suffix "scheme" or "yojana"
    if q.endswith(" scheme"):
        q = q[:-7].strip()
    elif q == "scheme":
        q = ""
    if q.endswith(" yojana"):
        q = q[:-7].strip()
    elif q == "yojana":
        q = ""

    def normalize(text):
        if not text:
            return ""
        t = text.lower().strip()
        t = t.replace("pradhan mantri", "pm")
        t = re.sub(r'[^a-z0-9]+', ' ', t)
        return " ".join(t.split())

    q_norm = normalize(q)
    if not q_norm:
        return None

    q_words = q_norm.split()
    candidates = []

    for s in schemes:
        name_val = s.get("scheme_name", "") or s.get("title", "")
        name_norm = normalize(name_val)
        abbr_val = s.get("abbreviation", "")
        abbr_norm = normalize(abbr_val)
        aliases = s.get("aliases", [])
        keywords = s.get("keywords", [])
        tags = s.get("tags", [])

        # 1. Exact Name Match
        if q_norm == name_norm:
            candidates.append((s, 100))
            continue

        # 2. Exact Abbreviation Match
        if abbr_norm and q_norm == abbr_norm:
            candidates.append((s, 95))
            continue

        # 3. Exact Alias Match
        alias_matched = False
        for alias in aliases:
            if q_norm == normalize(alias):
                candidates.append((s, 90))
                alias_matched = True
                break
        if alias_matched:
            continue

        # 4. Space-removed exact matching
        q_no_space = q_norm.replace(" ", "")
        if q_no_space == name_norm.replace(" ", ""):
            candidates.append((s, 85))
            continue
        if abbr_norm and q_no_space == abbr_norm.replace(" ", ""):
            candidates.append((s, 80))
            continue
        alias_no_space_matched = False
        for alias in aliases:
            if q_no_space == normalize(alias).replace(" ", ""):
                candidates.append((s, 75))
                alias_no_space_matched = True
                break
        if alias_no_space_matched:
            continue

        # 5. Fuzzy string similarity matching
        best_ratio = similarity_ratio(q_norm, name_norm)
        best_ratio = max(best_ratio, similarity_ratio(q_no_space, name_norm.replace(" ", "")))
        
        if abbr_norm:
            best_ratio = max(best_ratio, similarity_ratio(q_norm, abbr_norm), similarity_ratio(q_no_space, abbr_norm.replace(" ", "")))
            
        for alias in aliases:
            alias_norm = normalize(alias)
            best_ratio = max(best_ratio, similarity_ratio(q_norm, alias_norm), similarity_ratio(q_no_space, alias_norm.replace(" ", "")))

        if best_ratio >= 0.80:
            candidates.append((s, best_ratio * 70))
            continue

        # 6. Fuzzy token subset matching (token spelling correction tolerance)
        name_words = name_norm.split()
        matched_words_count = 0
        for qw in q_words:
            word_matched = False
            for nw in name_words:
                if qw == nw or similarity_ratio(qw, nw) >= 0.75:
                    word_matched = True
                    break
            if not word_matched:
                for alias in aliases:
                    alias_words = normalize(alias).split()
                    for aw in alias_words:
                        if qw == aw or similarity_ratio(qw, aw) >= 0.75:
                            word_matched = True
                            break
                    if word_matched:
                        break
            if word_matched:
                matched_words_count += 1

        if matched_words_count == len(q_words):
            ratio = len(q_words) / max(len(name_words), 1)
            candidates.append((s, 40 + ratio * 20))
            continue

    if not candidates:
        return None

    candidates.sort(key=lambda item: (item[1], item[0].get("priority_score", 0)), reverse=True)
    return candidates[0][0]

class GeminiService:
    def __init__(self):
        try:
            self.model = genai.GenerativeModel('gemini-flash-latest')
        except Exception as e:
            print(f"Error initializing Gemini: {e}")
            self.model = None

    def generate_response(self, user_query, user_profile=None, profile_updated=False):
        """
        Processes query, detects if a scheme is target of query, and either returns details
        or runs eligibility assessment.
        """
        try:
            # 1. Fetch all available schemes
            all_schemes = SchemeModel.get_all_schemes()

            # Greeting Detection
            clean_query = re.sub(r'[^\w\s]', '', user_query.lower()).strip()
            greetings = {"hi", "hello", "hey", "hi there", "hello there", "hey there", "good morning", "good afternoon", "good evening"}
            if clean_query in greetings:
                greeting_text = (
                    "Hello! I'm GovGuide AI.\n\n"
                    "Ask me about government schemes, scholarships, loans, subsidies or eligibility."
                )
                return json.dumps({"message": greeting_text})

            # Category Search detection
            q_clean = clean_query.strip()
            farmer_phrases = {
                "farmer schemes", "farmers schemes", "schemes for farmers", "farmer scheme", "farmers scheme",
                "farmer yojana", "farmers yojana", "schemes for farmer", "agriculture schemes", "agricultural schemes"
            }
            student_phrases = {
                "student schemes", "students schemes", "schemes for students", "student scheme", "students scheme",
                "student yojana", "students yojana", "schemes for student", "scholarship schemes", "scholarships for students",
                "student scholarships", "scholarship scheme", "student schemes yojana", "student scheme yojana"
            }
            women_phrases = {
                "women schemes", "womens schemes", "schemes for women", "women scheme", "womens scheme",
                "women yojana", "womens yojana", "girl schemes", "girl scheme", "female schemes", "female scheme",
                "schemes for girls", "schemes for women", "schemes for female", "girl student schemes"
            }

            skill_phrases = {
                "skill development programs", "skill training", "skills training",
                "schemes for skill development", "skills training programs", "skill training schemes"
            }
            health_phrases = {
                "health schemes", "healthcare schemes", "schemes for healthcare", "health insurance schemes",
                "medical schemes", "medical insurance schemes", "health insurance", "health insurance schemes"
            }
            pension_phrases = {
                "pension schemes", "schemes for pension", "old age pension", "retirement schemes",
                "senior citizen schemes", "pension scheme"
            }

            is_farmer_cat = q_clean in farmer_phrases
            is_student_cat = q_clean in student_phrases
            is_women_cat = q_clean in women_phrases
            is_skill_cat = q_clean in skill_phrases
            is_health_cat = q_clean in health_phrases
            is_pension_cat = q_clean in pension_phrases

            if is_farmer_cat:
                cat_schemes = []
                for s_id in ["pm-kisan", "pradhan-mantri-fasal-bima-yojana", "kisan-credit-card"]:
                    for s in all_schemes:
                        if s.get("id") == s_id or s.get("slug") == s_id:
                            cat_schemes.append(s)
                            break
                return ResponseBuilder.build_category_response("Farmers", cat_schemes)

            if is_student_cat:
                cat_schemes = []
                for s_id in ["pragati-scholarship-diploma", "pragati-scholarship-degree", "csss-cus", "national-scholarship-portal"]:
                    for s in all_schemes:
                        if s.get("id") == s_id or s.get("slug") == s_id:
                            cat_schemes.append(s)
                            break
                return ResponseBuilder.build_category_response("Students", cat_schemes)

            if is_women_cat:
                cat_schemes = []
                for s_id in ["stand-up-india", "pragati-scholarship-diploma", "pragati-scholarship-degree"]:
                    for s in all_schemes:
                        if s.get("id") == s_id or s.get("slug") == s_id:
                            cat_schemes.append(s)
                            break
                return ResponseBuilder.build_category_response("Women", cat_schemes)

            if is_skill_cat:
                cat_schemes = []
                for s_id in ["pm-vishwakarma", "mahila-shakti-kendra"]:
                    for s in all_schemes:
                        if s.get("id") == s_id or s.get("slug") == s_id:
                            cat_schemes.append(s)
                            break
                return ResponseBuilder.build_category_response("Skill Training", cat_schemes)

            if is_health_cat:
                cat_schemes = []
                for s_id in ["ayushman-bharat-pmjay"]:
                    for s in all_schemes:
                        if s.get("id") == s_id or s.get("slug") == s_id:
                            cat_schemes.append(s)
                            break
                return ResponseBuilder.build_category_response("Healthcare", cat_schemes)

            if is_pension_cat:
                cat_schemes = []
                for s_id in ["atal-pension-yojana", "indira-gandhi-national-old-age-pension-scheme"]:
                    for s in all_schemes:
                        if s.get("id") == s_id or s.get("slug") == s_id:
                            cat_schemes.append(s)
                            break
                return ResponseBuilder.build_category_response("Pensioners", cat_schemes)
            
            # 2. Document, eligibility, benefits, and amount queries
            doc_triggers = ["documents", "required documents", "what documents", "papers needed", "papers", "documents required"]
            eligibility_triggers = ["eligibility criteria", "eligibility", "eligible", "criteria", "requirements", "who can apply", "who is eligible", "qualify", "who can"]
            benefits_triggers = ["benefits of", "benefits", "what will i get", "benefit", "advantages", "what does it offer", "what are the benefits"]
            amount_triggers = ["amount", "scholarship amount", "sum", "grant", "financial assistance", "how much", "money"]

            is_doc_query = any(re.search(r'\b' + re.escape(t) + r'\b', user_query.lower()) for t in doc_triggers)
            is_eligibility_query = any(re.search(r'\b' + re.escape(t) + r'\b', user_query.lower()) for t in eligibility_triggers)
            is_benefits_query = any(re.search(r'\b' + re.escape(t) + r'\b', user_query.lower()) for t in benefits_triggers)
            is_amount_query = any(re.search(r'\b' + re.escape(t) + r'\b', user_query.lower()) for t in amount_triggers)
            
            # Detect personal eligibility vs general info
            personal_triggers = ["am i", "can i", "my", "check my", "check if i", "eligible for me", "qualify for me"]
            is_personal_check = any(re.search(r'\b' + re.escape(t) + r'\b', user_query.lower()) for t in personal_triggers)
            
            # Clean query for scheme matching: strip info triggers and noise/preposition/prefix words
            noise_prepositions = [
                "tell me about", "tell me", "show me", "tell", "show", "me",
                "under", "of", "for", "in", "on", "at", "to", "about", 
                "the", "a", "an", "what", "is", "are", "was", "were", "am",
                "do", "does", "did", "can", "could", "should", "would",
                "explain", "details", "info", "needed", "required"
            ]
            info_words = doc_triggers + eligibility_triggers + benefits_triggers + amount_triggers + noise_prepositions
            clean_query = user_query.lower()
            for w in sorted(info_words, key=len, reverse=True):
                clean_query = re.sub(r'\b' + re.escape(w) + r'\b', ' ', clean_query)
            clean_query = clean_query.strip()

            matched_scheme = find_matching_scheme(clean_query, all_schemes)
            
            # Decide routing:
            if matched_scheme:
                if is_doc_query:
                    python_response_str = ResponseBuilder.build_scheme_intent_response(matched_scheme, "documents")
                elif is_benefits_query:
                    python_response_str = ResponseBuilder.build_scheme_intent_response(matched_scheme, "benefits")
                elif is_amount_query:
                    python_response_str = ResponseBuilder.build_scheme_intent_response(matched_scheme, "amount")
                elif is_eligibility_query and not is_personal_check:
                    python_response_str = ResponseBuilder.build_scheme_intent_response(matched_scheme, "eligibility")
                elif not is_personal_check:
                    # Default: return full scheme details
                    python_response_str = ResponseBuilder.build_scheme_details_response(matched_scheme)
                else:
                    # Personal eligibility flow for matched scheme
                    candidate_schemes = [matched_scheme]
                    matched_schemes = EligibilityService.filter_schemes(candidate_schemes, user_profile or {})
                    missing_fields = MissingFieldService.get_missing_fields(user_profile)
                    python_response_str = ResponseBuilder.build_response(user_profile or {}, matched_schemes, missing_fields)
            else:
                # No scheme matched: run general eligibility matching only if they explicitly/semantically ask for recommendations
                # Otherwise, generate a direct conversational response or direct fallback message.
                q_normalized = re.sub(r'[^\w\s]', '', user_query.lower()).strip()
                direct_recommendation_phrases = {
                    "recommend schemes",
                    "what schemes can i apply for",
                    "eligible schemes for me",
                    "schemes for me",
                    "suggest schemes",
                    "recommend scholarships",
                    "what can i apply for",
                    "government schemes for me",
                    "find schemes for me",
                    "what schemes do i qualify for",
                    "which schemes can i get",
                    "recommend some schemes",
                    "suggest some schemes",
                    "find some schemes",
                    "scholarship for me",
                    "scholarships for me"
                }
                
                # Check semantic recommendation request:
                verbs = {"recommend", "suggest", "find", "show", "check", "list", "get", "whats", "what", "which", "any", "suggesting"}
                targets = {"schemes", "scholarship", "scholarships", "yojana", "yojanas", "programs", "benefits"}
                pronouns = {"me", "myself", "i", "my"}
                
                query_words = set(q_normalized.split())
                has_verb = any(v in query_words for v in verbs) or "apply for" in q_normalized or "qualify for" in q_normalized
                has_target = any(t in query_words for t in targets) or "eligible" in query_words or "eligibility" in query_words
                has_pronoun = any(p in query_words for p in pronouns) or "for me" in q_normalized or "can i" in q_normalized
                
                is_rec_query = (
                    q_normalized in direct_recommendation_phrases
                    or any(phrase in q_normalized for phrase in direct_recommendation_phrases)
                    or ((has_verb or has_pronoun) and has_target)
                )

                if is_rec_query or profile_updated:
                    matched_schemes = EligibilityService.filter_schemes(all_schemes, user_profile or {})
                    missing_fields = MissingFieldService.get_missing_fields(user_profile)
                    python_response_str = ResponseBuilder.build_response(user_profile or {}, matched_schemes, missing_fields)
                else:
                    # Generic query fallback: we do NOT run eligibility, do NOT return schemes, do NOT return tracker_section!
                    if self.model:
                        try:
                            prompt = f"""
You are GovGuide AI, a professional government scheme eligibility assistant.
Please answer the user's query conversationally and professionally.

=== USER QUERY ===
{user_query}
"""
                            response = self.model.generate_content(prompt)
                            if response and response.text:
                                return json.dumps({"message": response.text})
                        except Exception as api_err:
                            print(f"[Warning] Gemini API unavailable or quota reached: {api_err}.")
                    
                    fallback_msg = "I'm sorry, I couldn't find any specific government schemes matching your request. Try asking about a specific scheme (like 'PM Kisan') or ask 'Recommend schemes' to check your eligibility."
                    python_response_str = json.dumps({"message": fallback_msg})
            
            try:
                python_response_json = json.loads(python_response_str)
            except Exception:
                python_response_json = {"message": python_response_str}

            # 3. Use Gemini purely for natural language polish of conversational message
            if self.model:
                try:
                    prompt = f"""
You are GovGuide AI, a professional government scheme eligibility assistant.

Your task is to take the following factual message prepared by our system and polish it into a warm, natural, and friendly conversational response.

=== SYSTEM MESSAGE ===
{python_response_json.get("message", "")}

=== CONVERSATIONAL FORMATTING RULES ===
1. Keep the exact details and questions if any.
2. DO NOT add any extra schemes or details that are NOT listed in the raw response.
3. Keep the tone extremely polite, conversational, and helpful.
"""
                    if is_doc_query or is_eligibility_query or is_benefits_query or is_amount_query:
                        prompt += "\n4. You MUST keep ONLY the requested section details (Documents, Eligibility, Benefits, or Amount details) as listed in the system message. DO NOT add other sections if they are not in the system message."
                    
                    has_profile_data = user_profile and any(
                        user_profile.get(f) and str(user_profile.get(f)).strip() != "" and str(user_profile.get(f)).strip().upper() != "N/A"
                        for f in ["gender", "state", "occupation", "income", "category", "education_level", "land_required", "age"]
                    )
                    if not has_profile_data:
                        prompt += "\n5. Since we have no profile details, DO NOT use phrases like 'Based on your profile' or 'Based on your verified profile'. If the system message says 'I don't have enough information yet', keep that phrasing."

                    response = self.model.generate_content(prompt)
                    if response and response.text:
                        python_response_json["message"] = response.text
                        return json.dumps(python_response_json)
                except Exception as api_err:
                    print(f"[Warning] Gemini API unavailable or quota reached: {api_err}. Serving deterministic Python response.")
            
            return json.dumps(python_response_json)

        except Exception as e:
            print(f"Error in eligibility system: {e}")
            return "I encountered an error while trying to process your request. Please try again later."
