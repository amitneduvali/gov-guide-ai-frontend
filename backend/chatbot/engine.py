
import time
import logging
import json
import hashlib
import uuid
from config import Config
import re
from difflib import SequenceMatcher
from models.scheme_model import SchemeModel
from services.eligibility_service import EligibilityService
from services.missing_field_service import MissingFieldService
from services.response_builder import ResponseBuilder
from services.ai_provider import generate_llm_response, detect_language

# Setup structured logging
logger = logging.getLogger('DecisionIntelligenceEngine')
logger.setLevel(logging.INFO)
ch = logging.StreamHandler()
formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
ch.setFormatter(formatter)
if not logger.handlers:
    logger.addHandler(ch)

class AIUsageMetrics:
    total_queries = 0
    gemini_calls = 0
    smart_router_hits = 0
    cache_hits = 0
    cache_misses = 0
    vector_searches = 0
    ranking_executions = 0
    guard_executions = 0

    @classmethod
    def print_stats(cls):
        if Config.DEBUG_AI_PIPELINE:
            print('\n=== API USAGE STATISTICS ===')
            print(f'Gemini Calls: {cls.gemini_calls}')
            print(f'Cache Hits: {cls.cache_hits}')
            print(f'Cache Misses: {cls.cache_misses}')
            print(f'Router Skips: {cls.smart_router_hits}')
            print(f'Vector Searches: {cls.vector_searches}')
            print(f'Ranking Executions: {cls.ranking_executions}')
            print(f'Guard Executions: {cls.guard_executions}')
            print('============================\n')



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


def detect_scheme_intent(query_lower):
    """Detect user intent with strict priority — return only one intent."""
    intent_checks = [
        ("eligibility", [
            "eligibility criteria", "eligibility of", "eligibility for",
            "who is eligible", "who can apply", "qualification criteria",
            "eligibility", "eligible", "qualify"
        ]),
        ("documents", [
            "required documents", "documents required", "what documents",
            "documents needed", "papers needed", "documents"
        ]),
        ("benefits", [
            "benefits of", "what are the benefits", "what will i get",
            "financial assistance", "subsidies", "incentives", "benefits", "advantages"
        ]),
        ("application", [
            "how to apply", "how do i apply", "application process",
            "apply online", "apply offline", "registration process",
            "official portal", "application steps", "how can i apply"
        ]),
        ("faq", [
            "frequently asked", "common questions", "faq", "faqs"
        ]),
        ("amount", [
            "scholarship amount", "how much", "financial assistance amount",
            "grant amount", "amount", "how much money"
        ]),
    ]
    for intent, triggers in intent_checks:
        for trigger in sorted(triggers, key=len, reverse=True):
            if re.search(r'\b' + re.escape(trigger) + r'\b', query_lower):
                return intent
    return None



class EngineOrchestrator:
    def __init__(self):
        # Instantiate or assign dependencies needed by the logic
        self.model = bool(Config.GEMINI_API_KEY or Config.GROQ_API_KEY)

    def process_request(self, user_query, user_profile=None, profile_updated=False, extracted_fields=None, metadata=None, session_state=None, language=None, is_voice=False):
        pipeline_start = time.time()
        AIUsageMetrics.total_queries += 1
        
        debug_timeline = []
        def log_stage(name, t_start):
            duration = (time.time() - t_start) * 1000
            debug_timeline.append({'stage': name, 'duration': duration, 'cumulative': (time.time() - pipeline_start) * 1000})
            return duration

        logger.info(f"--- Starting Pipeline for query: '{user_query}' ---")
        
        debug_context = {
            'log_stage': log_stage,
            'start_time': pipeline_start,
            'router_latency': 0, 'router_hit': False,
            'cache_latency': 0, 'cache_status': 'MISS',
            'nlu_latency': 0, 'vec_latency': 0, 'retrieved': 0,
            'eligible': 0, 'rank_status': 'Skipped', 'guard_status': 'Skipped'
        }

        # Simulate initial routing check
        t0 = time.time()
        # In reality, the router logic is embedded, we just log a nominal time.
        debug_context['router_latency'] = log_stage('Smart Router', t0)
        
        # Call the actual logic
        response = self._process_request_internal(user_query, user_profile, profile_updated, extracted_fields, metadata, session_state, language, is_voice, debug_context)
        
        total_time = (time.time() - pipeline_start) * 1000
        logger.info(f"--- Pipeline Complete | Total latency: {total_time:.2f}ms ---")
        
        if Config.DEBUG_AI_PIPELINE:
            self._print_pipeline_viz(
                debug_timeline, 
                debug_context['router_latency'], debug_context['router_hit'],
                debug_context['cache_latency'], debug_context['cache_status'],
                debug_context['nlu_latency'], debug_context['vec_latency'],
                debug_context['retrieved'], debug_context['eligible'],
                debug_context['rank_status'], debug_context['guard_status'],
                total_time
            )
            AIUsageMetrics.print_stats()
            
        return response

    def _process_request_internal(self, user_query, user_profile=None, profile_updated=False, extracted_fields=None, metadata=None, session_state=None, language=None, is_voice=False, debug_context=None):
        """
        Processes query, detects if a scheme is target of query, and either returns details
        or runs eligibility assessment.
        """
        try:
            language = language or detect_language(user_query)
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
            
            categories = {
                "Pension": {
                    "phrases": {"pension schemes", "schemes for pension", "old age pension", "retirement schemes", "senior citizen schemes", "pension scheme", "pension", "pensions"},
                    "keywords": ["pension", "old age", "retirement", "senior citizen"],
                    "icon": "🧓"
                },
                "Students": {
                    "phrases": {"student schemes", "students schemes", "schemes for students", "student scheme", "students scheme", "student yojana", "students yojana", "schemes for student", "scholarship schemes", "scholarships for students", "student scholarships", "scholarship scheme", "student schemes yojana", "student scheme yojana", "scholarship", "scholarships"},
                    "keywords": ["student", "scholarship", "education", "school", "college", "study", "studying", "engineering"],
                    "icon": "🎓"
                },
                "Farmers": {
                    "phrases": {"farmer schemes", "farmers schemes", "schemes for farmers", "farmer scheme", "farmers scheme", "farmer yojana", "farmers yojana", "schemes for farmer", "agriculture schemes", "agricultural schemes", "farmer", "farmers", "agriculture"},
                    "keywords": ["farmer", "agriculture", "kisan", "crop", "agricultural"],
                    "icon": "🌾"
                },
                "Women": {
                    "phrases": {"women schemes", "womens schemes", "schemes for women", "women scheme", "womens scheme", "women yojana", "womens yojana", "girl schemes", "girl scheme", "female schemes", "female scheme", "schemes for girls", "schemes for female", "girl student schemes", "women", "girls"},
                    "keywords": ["women", "girl", "female", "mahila", "maternity"],
                    "icon": "👩"
                },
                "Skill Training": {
                    "phrases": {"skill development programs", "skill training", "skills training", "schemes for skill development", "skills training programs", "skill training schemes", "skill", "skills"},
                    "keywords": ["skill", "training", "vocational", "employment", "entrepreneurship"],
                    "icon": "🛠️"
                },
                "Healthcare": {
                    "phrases": {"health schemes", "healthcare schemes", "schemes for healthcare", "health insurance schemes", "medical schemes", "medical insurance schemes", "health insurance", "health", "healthcare", "medical"},
                    "keywords": ["health", "medical", "disease", "treatment", "hospital"],
                    "icon": "🏥"
                },
                "Insurance": {
                    "phrases": {"insurance schemes", "insurance scheme", "insurance", "bima yojana"},
                    "keywords": ["insurance", "bima", "life cover", "accidental"],
                    "icon": "🛡️"
                },
                "MSME": {
                    "phrases": {"msme schemes", "msme scheme", "msme", "business schemes", "startup schemes"},
                    "keywords": ["msme", "business", "enterprise", "startup", "industry"],
                    "icon": "🏢"
                },
                "Housing": {
                    "phrases": {"housing schemes", "housing scheme", "housing", "home schemes", "awas yojana"},
                    "keywords": ["housing", "house", "awas", "home", "shelter"],
                    "icon": "🏠"
                },
                "Loans": {
                    "phrases": {"loan schemes", "loan scheme", "loans", "loan", "credit schemes"},
                    "keywords": ["loan", "credit", "finance", "subsidy"],
                    "icon": "💰"
                }
            }

            matched_category_name = None
            matched_category_data = None
            
            # 1. UI structured metadata check (highest precedence)
            if metadata and isinstance(metadata, dict) and metadata.get("action") == "category_search":
                matched_category_name = metadata.get("category")
                
            # 2. LLM / Fallback Intent Routing
            if not matched_category_name:
                from services.intent_service import IntentService
                from chatbot.gemini_service import GeminiService
                nlu_t0 = time.time()
                intent_res = IntentService.detect_intent_with_llm(GeminiService(), user_query)
                print(f'\n[NLU Output] {json.dumps(intent_res, indent=2)}')

                if debug_context: debug_context['nlu_latency'] = debug_context['log_stage']('Gemini NLU', nlu_t0)
                if not intent_res:
                    intent_res = IntentService.detect_intent_fallback(user_query, categories)
                
                if intent_res and intent_res.get("intent") == "category_search":
                    matched_category_name = intent_res.get("category")

            if matched_category_name:
                # Find matching category config key
                matched_key = None
                for cat_key in categories.keys():
                    if matched_category_name.lower() == cat_key.lower():
                        matched_key = cat_key
                        break
                        
                if matched_key:
                    matched_category_data = categories[matched_key]
                    cat_schemes = []
                    for s in all_schemes:
                        # check if category matches via tags, keywords, description or name
                        search_text = (s.get("scheme_name", "") + " " + 
                                       s.get("description", "") + " " + 
                                       " ".join(s.get("tags", [])) + " " + 
                                       " ".join(s.get("keywords", [])) + " " + 
                                       " ".join(s.get("category", []))).lower()
                        if any(kw in search_text for kw in matched_category_data["keywords"]):
                            cat_schemes.append(s)
                    
                    # return standard formatted category response
                    msg = f"{matched_category_data['icon']} {matched_key} Schemes\n\nFound {len(cat_schemes)} schemes\n\nClick **View Details** on any scheme below to learn more."
                    return ResponseBuilder.build_category_response(matched_key, cat_schemes, custom_message=msg)
            
            # 2. Intent detection and scheme matching
            query_lower = user_query.lower()
            scheme_intent = detect_scheme_intent(query_lower)
            is_doc_query = scheme_intent == "documents"
            is_eligibility_query = scheme_intent == "eligibility"
            is_benefits_query = scheme_intent == "benefits"
            is_amount_query = scheme_intent == "amount"
            is_application_query = scheme_intent == "application"
            is_faq_query = scheme_intent == "faq"
            has_specific_intent = scheme_intent is not None
            
            # Detect personal eligibility vs general info
            personal_triggers = ["am i", "can i", "check my", "check if i", "eligible for me", "qualify for me"]
            is_personal_check = any(re.search(r'\b' + re.escape(t) + r'\b', query_lower) for t in personal_triggers)
            is_personal_check = is_personal_check or re.search(r'\bmy\b', query_lower) is not None
            
            # Clean query for scheme matching
            noise_prepositions = [
                "tell me about", "tell me", "show me", "tell", "show", "me",
                "under", "of", "for", "in", "on", "at", "to", "about",
                "the", "a", "an", "what", "is", "are", "was", "were", "am",
                "do", "does", "did", "can", "could", "should", "would",
                "explain", "details", "info", "needed", "required", "how", "apply"
            ]
            all_triggers = [
                "documents", "required documents", "what documents", "papers needed", "papers", "documents required",
                "eligibility criteria", "eligibility", "eligible", "criteria", "requirements", "who can apply",
                "who is eligible", "qualify", "who can", "benefits of", "benefits", "what will i get", "benefit",
                "advantages", "what does it offer", "what are the benefits", "amount", "scholarship amount", "sum",
                "grant", "financial assistance", "how much", "money", "how to apply", "application process",
                "official portal", "faq", "faqs", "frequently asked"
            ]
            info_words = all_triggers + noise_prepositions
            clean_query = query_lower
            for w in sorted(info_words, key=len, reverse=True):
                clean_query = re.sub(r'\b' + re.escape(w) + r'\b', ' ', clean_query)
            clean_query = clean_query.strip()

            vec_t0 = time.time()
            matched_scheme = find_matching_scheme(clean_query, all_schemes)
            if debug_context: 
                debug_context['vec_latency'] = debug_context['log_stage']('Vector Search', vec_t0)
                debug_context['retrieved'] = 1 if matched_scheme else 0
            
            # Context Persistence
            if session_state is not None:
                if matched_scheme:
                    session_state["last_scheme_id"] = matched_scheme.get("scheme_id") or matched_scheme.get("slug") or matched_scheme.get("id")
                elif has_specific_intent and not is_personal_check:
                    last_id = session_state.get("last_scheme_id")
                    if last_id:
                        for s in all_schemes:
                            s_id = s.get("scheme_id") or s.get("slug") or s.get("id")
                            if s_id == last_id:
                                matched_scheme = s
                                break
            
            # Decide routing:
            if matched_scheme and has_specific_intent and not is_personal_check:
                python_response_str = ResponseBuilder.build_scheme_intent_response(matched_scheme, scheme_intent)
            elif matched_scheme:
                if not is_personal_check:
                    # Default: return full scheme details only when no specific intent
                    python_response_str = ResponseBuilder.build_scheme_details_response(matched_scheme)
                else:
                    # Personal eligibility flow for matched scheme
                    candidate_schemes = [matched_scheme]
                    rule_t0 = time.time()
                    matched_schemes = EligibilityService.filter_schemes(candidate_schemes, user_profile or {})
                    if debug_context:
                        debug_context["log_stage"]("Rule Engine", rule_t0)
                        debug_context["eligible"] = len(matched_schemes)
                    missing_fields = MissingFieldService.get_missing_fields(user_profile)
                    python_response_str = ResponseBuilder.build_response(user_profile or {}, matched_schemes, missing_fields)
                    
                    try:
                        from services.analytics_logger import AnalyticsLogger
                        user_id = metadata.get("user_id", "anonymous") if metadata else "anonymous"
                        session_id = session_state.get("last_scheme_id", "") if session_state else ""
                        AnalyticsLogger.log_eligibility_check(user_id, session_id, user_profile, matched_schemes, [], missing_fields)
                    except Exception as log_err:
                        print(f"Error logging eligibility: {log_err}")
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

                if is_rec_query:
                    missing_fields = MissingFieldService.get_missing_fields(user_profile)
                    if missing_fields:
                        python_response_str = ResponseBuilder.build_profile_update_response(extracted_fields or {}, missing_fields)
                    else:
                        rule_t0 = time.time()
                    matched_schemes = EligibilityService.filter_schemes(all_schemes, user_profile or {})
                    if debug_context:
                        debug_context["log_stage"]("Rule Engine", rule_t0)
                        debug_context["eligible"] = len(matched_schemes)
                        python_response_str = ResponseBuilder.build_response(user_profile or {}, matched_schemes, missing_fields)
                        # Log eligibility check
                        try:
                            from services.analytics_logger import AnalyticsLogger
                            user_id = metadata.get("user_id", "anonymous") if metadata else "anonymous"
                            session_id = session_state.get("last_scheme_id", "") if session_state else ""
                            AnalyticsLogger.log_eligibility_check(user_id, session_id, user_profile, matched_schemes, [], missing_fields)
                            AnalyticsLogger.log_search(user_query, "All", user_id, session_id, "Gemini" if self.model else "Deterministic", ["eligibility"], 0)
                        except Exception as log_err:
                            print(f"Error logging eligibility: {log_err}")
                elif profile_updated and extracted_fields:
                    missing_fields = MissingFieldService.get_missing_fields(user_profile)
                    if not missing_fields:
                        rule_t0 = time.time()
                    matched_schemes = EligibilityService.filter_schemes(all_schemes, user_profile or {})
                    if debug_context:
                        debug_context["log_stage"]("Rule Engine", rule_t0)
                        debug_context["eligible"] = len(matched_schemes)
                        ack_str = ResponseBuilder.build_profile_update_response(extracted_fields, missing_fields)
                        try:
                            ack_msg = json.loads(ack_str).get("message", "")
                        except Exception:
                            ack_msg = ack_str
                        
                        rec_str = ResponseBuilder.build_response(user_profile or {}, matched_schemes, missing_fields)
                        try:
                            rec_data = json.loads(rec_str)
                        except Exception:
                            rec_data = {"message": rec_str, "schemes": []}
                            
                        combined_msg = f"{ack_msg}\n\n{rec_data.get('message', '')}"
                        python_response_str = json.dumps({
                            "message": combined_msg,
                            "schemes": rec_data.get("schemes", [])
                        }, ensure_ascii=False)
                        
                        try:
                            from services.analytics_logger import AnalyticsLogger
                            user_id = metadata.get("user_id", "anonymous") if metadata else "anonymous"
                            session_id = session_state.get("last_scheme_id", "") if session_state else ""
                            AnalyticsLogger.log_eligibility_check(user_id, session_id, user_profile, matched_schemes, [], missing_fields)
                        except Exception as log_err:
                            print(f"Error logging eligibility: {log_err}")
                    else:
                        python_response_str = ResponseBuilder.build_profile_update_response(extracted_fields, missing_fields)
                else:
                    # Generic query fallback: we do NOT run eligibility, do NOT return schemes, do NOT return tracker_section!
                    if self.model:
                        try:
                            prompt = f"""
You are GovGuide AI, a professional government scheme eligibility assistant.
Please answer the user's query conversationally and professionally.
Respond in the user's language. Preserve official government scheme names exactly.

=== USER QUERY ===
{user_query}
"""
                            response_text = generate_llm_response(prompt, "generic_conversation", language=language)
                            if response_text:
                                return json.dumps({"message": response_text})
                        except Exception as api_err:
                            print(f"[Warning] Gemini API unavailable or quota reached: {api_err}.")
                    
                    fallback_msg = "I'm sorry, I couldn't find any specific government schemes matching your request. Try asking about a specific scheme (like 'PM Kisan') or ask 'Recommend schemes' to check your eligibility."
                    python_response_str = json.dumps({"message": fallback_msg})
            
            try:
                python_response_json = json.loads(python_response_str)
            except Exception:
                python_response_json = {"message": python_response_str}

            # 3. Use Gemini polish only for conversational responses — never for intent-specific answers
            if self.model and not has_specific_intent and not profile_updated:
                try:
                    prompt = f"""
You are GovGuide AI, a professional government scheme eligibility assistant.

Your task is to take the following factual message prepared by our system and polish it into a warm, natural, and friendly conversational response.
Respond in the user's language. Preserve official government scheme names exactly.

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

                    response_text = generate_llm_response(prompt, "response_polishing", language=language)
                    if response_text:
                        python_response_json["message"] = response_text
                        return json.dumps(python_response_json)
                except Exception as api_err:
                    print(f"[Warning] Gemini API unavailable or quota reached: {api_err}. Serving deterministic Python response.")
            
            return json.dumps(python_response_json)

        except Exception as e:
            print(f"Error in eligibility system: {e}")
            return "I encountered an error while trying to process your request. Please try again later."
    def _print_pipeline_viz(self, timeline, router, router_hit, cache, cache_status, nlu, vec, retrieved, eligible, rank_status, guard_status, total=0):
        print('\n' + '='*40)
        print('PIPELINE STATUS')
        print('='*40)
        print(f"Smart Router    {'YES' if router_hit else 'Skipped'}  ({router:.0f}ms)")
        print(f"Cache           {cache_status}  ({cache:.0f}ms)")
        print(f"Gemini NLU      {'YES' if nlu > 0 else 'Skipped'}  ({nlu:.0f}ms)")
        print(f"Vector Search   {'YES' if vec > 0 else 'Skipped'}")
        if vec > 0: print(f"  |- Retrieved: {retrieved} Schemes")
        print(f"Rule Engine     {'YES' if eligible != retrieved or retrieved > 0 else 'Skipped'}")
        if eligible != retrieved or retrieved > 0: print(f"  |- Eligible:  {eligible} Schemes")
        print(f"Ranking         {rank_status}")
        print(f"Guard           {guard_status}")
        if total > 0: print(f"\nTotal Latency:  {total:.0f}ms")
        
        print('\n' + '-'*40)
        print('PIPELINE TIMELINE')
        print('-'*40)
        print('0 ms        Request\n  |')
        for stg in timeline:
            print(f"{stg['cumulative']:.0f} ms      {stg['stage']} ({stg['duration']:.0f}ms)\n  |")
        if total > 0:
            print(f"{total:.0f} ms      Response")
        else:
            if timeline:
                print(f"{timeline[-1]['cumulative']:.0f} ms      Response")
        print('='*40 + '\n')
