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

    def generate_response(self, user_query, user_profile=None):
        """
        Processes query, detects if a scheme is target of query, and either returns details
        or runs eligibility assessment.
        """
        try:
            # 1. Fetch all available schemes
            all_schemes = SchemeModel.get_all_schemes()
            
            # 2. Document and general eligibility queries
            doc_triggers = ["documents", "required documents", "what documents", "papers needed", "papers"]
            is_doc_query = any(re.search(r'\b' + re.escape(t) + r'\b', user_query.lower()) for t in doc_triggers)
            
            # Detect personal eligibility vs general info
            personal_triggers = ["am i", "can i", "my", "check my", "check if i", "eligible for me", "qualify for me"]
            is_personal_check = any(re.search(r'\b' + re.escape(t) + r'\b', user_query.lower()) for t in personal_triggers)
            
            # Clean query for scheme matching: strip document, eligibility, and general info triggers
            info_words = [
                "required documents", "what documents", "papers needed", "documents required", "documents", "papers",
                "eligibility criteria", "eligibility", "eligible", "criteria", "requirements", "who can apply", "who is eligible", "qualify",
                "who can"
            ]
            clean_query = user_query.lower()
            for w in sorted(info_words, key=len, reverse=True):
                clean_query = re.sub(r'\b' + re.escape(w) + r'\b', ' ', clean_query)
            clean_query = clean_query.strip()

            matched_scheme = find_matching_scheme(clean_query, all_schemes)
            
            # Decide routing:
            # If we matched a scheme:
            # - If it's a doc query: show details (never trigger eligibility flow)
            # - If it's NOT a personal check: show details (e.g. "Who can apply...", "PM Kisan eligibility")
            # - Otherwise: run eligibility flow (personal check)
            if matched_scheme:
                if is_doc_query or not is_personal_check:
                    python_response_str = ResponseBuilder.build_scheme_details_response(matched_scheme)
                else:
                    # Personal eligibility flow for matched scheme
                    candidate_schemes = [matched_scheme]
                    matched_schemes = EligibilityService.filter_schemes(candidate_schemes, user_profile or {})
                    missing_fields = MissingFieldService.get_missing_fields(user_profile)
                    python_response_str = ResponseBuilder.build_response(user_profile or {}, matched_schemes, missing_fields)
            else:
                # No scheme matched: run general eligibility matching over all schemes
                matched_schemes = EligibilityService.filter_schemes(all_schemes, user_profile or {})
                missing_fields = MissingFieldService.get_missing_fields(user_profile)
                python_response_str = ResponseBuilder.build_response(user_profile or {}, matched_schemes, missing_fields)
            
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
