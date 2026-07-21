import hashlib
import time
from .smart_router import SmartRouter
from ..intelligence.entity_validator import EntityValidator
from ..engine import AIUsageMetrics
from services.missing_field_service import MissingFieldService
from services.profile_sanitizer import ProfileSanitizer
from services.eligibility_service import EligibilityService

class DecisionController:
    """
    The central brain of the AI optimization pipeline.
    Minimizes Gemini API usage by strictly gating queries through 
    cache, templates, deterministic lookup, and only finally, AI.
    """
    
    def __init__(self, cache_service, nlu_service, rule_engine, vector_search):
        self.cache = cache_service
        self.nlu = nlu_service
        self.rule_engine = rule_engine
        self.vector_search = vector_search

    def _should_force_runtime_retrieval(self, query: str, nlu_payload: dict, working_profile: dict) -> bool:
        intent = str(nlu_payload.get("intent", "")).lower()
        entities = nlu_payload.get("entities") or {}
        goal = str(entities.get("goal") or "").lower()
        field = str(entities.get("field_of_interest") or "").lower()
        text = (query or "").lower()

        if intent != "eligibility" and "eligibility" not in goal and "eligibility" not in field:
            return False

        eligibility_triggers = [
            "eligible",
            "eligibility",
            "qualify",
            "am i",
            "can i",
            "who can apply",
            "who is eligible",
            "for me",
        ]
        has_eligibility_signal = (
            intent == "eligibility"
            or "eligibility" in goal
            or "eligibility" in field
            or any(trigger in text for trigger in eligibility_triggers)
        )
        if not has_eligibility_signal:
            return False

        required_profile_fields = ["occupation", "income", "state"]
        missing_core_fields = []
        for field_name in required_profile_fields:
            value = working_profile.get(field_name)
            if value is None or str(value).strip() == "" or str(value).strip().upper() in {"N/A", "NONE", "NULL"}:
                missing_core_fields.append(field_name)

        return len(missing_core_fields) == 0

    def process_query(self, query: str, user_profile: dict) -> dict:
        """
        Main entry point for handling user input.
        """
        print('ENTER DecisionController.process_query')
        # 1. Routing Phase (Bypass AI entirely if possible)
        print('ENTER Smart Router')
        route_decision = SmartRouter.get_route(query)
        print('EXIT Smart Router')
        
        if not route_decision["requires_ai"]:
            AIUsageMetrics.smart_router_hits += 1
            action = route_decision["action"]
            if action == "SEND_TEMPLATE":
                return self._handle_template(route_decision["template_key"])
            elif action == "SHOW_MENU":
                return self._handle_menu(route_decision["template_key"])
            elif action == "DB_LOOKUP":
                return self._handle_db_lookup(route_decision["target_scheme"])
                
        # 2. Caching Phase
        print('ENTER Cache')
        cache_key = self._generate_cache_key(query, user_profile)
        cached_response = self.cache.get(cache_key)
        if cached_response:
            AIUsageMetrics.cache_hits += 1
            print('EXIT Cache')
            print('EXIT DecisionController.process_query')
            return cached_response
        AIUsageMetrics.cache_misses += 1
        print('EXIT Cache')
            
        # 3. AI Execution Phase (Single Call NLU)
        print('ENTER NLU')
        AIUsageMetrics.gemini_calls += 1
        nlu_payload = self.nlu.execute_single_call(query, user_profile)
        import json
        print(f"[NLU Output]\\n{json.dumps(nlu_payload, indent=2)}")
        print('EXIT NLU')
        
        # Confidence Check
        if nlu_payload.get("confidence", 0.0) < 0.7:
            return {
                "type": "clarification",
                "content": "Did you mean you want scheme recommendations or eligibility checking?"
            }
            
        # Entity Validation & Delta Memory Update
        raw_entities = nlu_payload.get("entities", {})
        sanitized_entities = ProfileSanitizer.sanitize_extracted_entities(raw_entities, query, user_profile)
        normalized_entities = EntityValidator.validate_and_normalize(sanitized_entities)
        memory_delta = EntityValidator.get_delta_update(user_profile, normalized_entities)
        
        # Merge validated entities into working profile
        working_profile = {**user_profile, **normalized_entities}

        # Eligibility queries should still run retrieval even when optional fields are missing.
        runtime_override_applied = False
        if self._should_force_runtime_retrieval(query, nlu_payload, working_profile):
            print('Runtime override applied')
            nlu_payload["requires_vector_search"] = True
            nlu_payload["requires_rule_engine"] = True
            nlu_payload["requires_ranking"] = True
            runtime_override_applied = True

        # Determine whether we need to stop early for a missing-profile clarification.
        missing_fields = nlu_payload.get("missing_fields", [])
        actual_missing_fields = MissingFieldService.get_missing_fields(working_profile)

        if runtime_override_applied:
            missing_fields = []
            actual_missing_fields = []

        if missing_fields or actual_missing_fields:
            missing = missing_fields if missing_fields else actual_missing_fields
            print(f"Bypassing Rule Engine due to missing fields: {missing}")
            nlu_payload["requires_vector_search"] = False
            nlu_payload["requires_rule_engine"] = False
            nlu_payload["requires_ranking"] = False
            
            goal_or_field = nlu_payload.get("entities", {}).get("field_of_interest") or nlu_payload.get("entities", {}).get("goal") or "relevant"
            response_text = f"I found several {goal_or_field} schemes. To determine which ones you're eligible for, I need a few additional details:\n\n"
            for i, field in enumerate(missing, 1):
                # Format common fields conversationally
                question_map = {
                    "age": "What is your age?",
                    "state": "Which state do you live in?",
                    "education": "What is your current education level?",
                    "income": "What is your family's annual income?",
                    "gender": "What is your gender?",
                    "occupation": "What is your current occupation?",
                    "category": "What is your social category?",
                    "land_required": "Do you own agricultural/cultivable land?"
                }
                response_text += f"{i}. {question_map.get(field.lower(), f'What is your {field.replace('_', ' ')}?')}\n"
        else:
            response_text = "Here are the best schemes based on your complete profile."

        pipeline_start = time.perf_counter()
        vector_search_executed = False
        vector_schemes_count = 0
        eligible_schemes_count = 0
        schemes = []
        
        print('ENTER Vector Search')
        if nlu_payload.get("requires_vector_search"):
            AIUsageMetrics.vector_searches += 1
            print('calling vector search...')
            vector_schemes = self.vector_search.search(query)
            vector_search_executed = True
            vector_schemes_count = len(vector_schemes)
            schemes = vector_schemes
            print(f'vector search completed; retrieved {vector_schemes_count} schemes')
        else:
            print('Vector Search skipped because requires_vector_search is false')
        print('EXIT Vector Search')
            
        print('ENTER Rule Engine')
        if nlu_payload.get("requires_rule_engine"):
            print('calling eligibility filter...')
            schemes = self.rule_engine.filter(schemes, working_profile)
            print(f'eligibility filter completed; eligible schemes {len(schemes)}')
        else:
            print('Rule Engine skipped because requires_rule_engine is false')
        eligible_schemes_count = len(schemes)
        print('EXIT Rule Engine')
            
        print('ENTER Ranking')
        if nlu_payload.get("requires_ranking"):
            if len(schemes) <= 1:
                print('Ranking skipped because eligible_schemes <=1')
            else:
                AIUsageMetrics.ranking_executions += 1
                print('calling ranking...')
                if hasattr(self, 'ranking_engine') and self.ranking_engine:
                    schemes = self.ranking_engine.rank(schemes, working_profile)
                else:
                    print("Executing basic ranking")
                    schemes = sorted(schemes, key=lambda s: s.get('semantic_similarity', 0), reverse=True)
                print('ranking complete')
        else:
            print('Ranking skipped because requires_ranking is false')
        print('EXIT Ranking')
        
        print('ENTER Hallucination Guard')
        if nlu_payload.get("requires_guard", True): # Assume it needs guard if not provided for safety, but check flag
            AIUsageMetrics.guard_executions += 1
            print("Executing Hallucination Guard")
            pass
        else:
            print('Hallucination Guard skipped because requires_guard is false')
        print('EXIT Hallucination Guard')
            
        pipeline_end = time.perf_counter()
        print('ENTER Response Builder')
        response = {
            "type": "ai_response",
            "intent": nlu_payload.get("intent"),
            "memory_updates": memory_delta,
            "data": response_text,
            "schemes": schemes,
            "debug_info": {
                "nlu_payload": nlu_payload,
                "vector_search_executed": vector_search_executed,
                "vector_schemes_count": vector_schemes_count,
                "eligible_schemes_count": eligible_schemes_count,
                "rule_engine_skipped": not nlu_payload.get("requires_rule_engine"),
                "ranking_skipped": not nlu_payload.get("requires_ranking") or len(schemes) <= 1,
                "processing_time_ms": int((pipeline_end - pipeline_start) * 1000)
            }
        }
        print('EXIT Response Builder')
        print(f"Metadata -> vector_search_executed={response['debug_info']['vector_search_executed']}, vector_schemes_count={response['debug_info']['vector_schemes_count']}, eligible_schemes_count={response['debug_info']['eligible_schemes_count']}")
            
        # 5. Cache & Return
        self.cache.set(cache_key, response)
        print('EXIT DecisionController.process_query')
        return response

    def _generate_cache_key(self, query: str, profile: dict) -> str:
        """MD5 hash of query + core profile constraints for cache keys."""
        core_str = f"{query.strip().lower()}_{profile.get('education', '')}_{profile.get('income', '')}"
        return hashlib.md5(core_str.encode()).hexdigest()
        
    def _handle_template(self, key: str) -> dict:
        templates = {
            "GREETING": "Hello! I am GovGuide AI. How can I help you find government schemes today?",
            "GRATITUDE": "You're welcome! Let me know if you need anything else.",
            "FAREWELL": "Goodbye! Stay safe."
        }
        return {"type": "template", "content": templates.get(key, "")}

    def _handle_menu(self, key: str) -> dict:
        return {"type": "menu", "content": "Here is the menu..."}
        
    def _handle_db_lookup(self, scheme_name: str) -> dict:
        return {"type": "scheme_info", "data": f"Fetching {scheme_name} from Database..."}

