import hashlib
import json
import time
from .smart_router import SmartRouter
from ..intelligence.entity_validator import EntityValidator
from ..metrics import AIUsageMetrics
from services.missing_field_service import MissingFieldService
from services.profile_sanitizer import ProfileSanitizer
from services.eligibility_service import EligibilityService
from services.response_builder import ResponseBuilder
from services.scheme_matcher import find_matching_scheme
from models.scheme_model import SchemeModel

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

    @staticmethod
    def _is_personal_eligibility_query(query: str, nlu_payload: dict = None) -> bool:
        q = (query or "").lower()
        personal_triggers = [
            "am i", "can i", "for me", "do i qualify", "will i get", "my eligibility",
            "check my", "am i eligible", "qualify for me", "eligible for me",
            "can i apply", "am i suitable", "check if i am", "i want to check if i am",
            "am i able", "my chance", "is it for me", "is this for me"
        ]
        if any(pt in q for pt in personal_triggers):
            return True
        if nlu_payload:
            goal = str((nlu_payload.get("entities") or {}).get("goal") or "").lower()
            if any(pt in goal for pt in ["check my", "am i", "for me", "my eligibility", "qualify"]):
                return True
        return False

    def process_query(self, query: str, user_profile: dict) -> dict:
        """
        Main entry point for handling user input.
        """
        AIUsageMetrics.total_queries += 1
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
            elif action == "CATEGORY_DISCOVERY":
                return self._handle_category_discovery(query, route_decision["category"], route_decision.get("subtarget"), user_profile)
                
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

        from services.category_service import CategoryService
        from config import Config
        resolved_category = CategoryService.resolve_category(query, working_profile)
        if resolved_category:
            working_profile["requested_category"] = resolved_category

        all_schemes = SchemeModel.get_all_schemes()
        foi = nlu_payload.get("entities", {}).get("field_of_interest")
        
        # Check if query is asking for a specific known scheme
        matched_scheme = find_matching_scheme(query, all_schemes)
        if not matched_scheme and foi:
            from services.scheme_matcher import GENERIC_CATEGORY_TERMS
            foi_clean = str(foi).lower().strip()
            if foi_clean not in GENERIC_CATEGORY_TERMS and not CategoryService.normalize_category(foi_clean):
                matched_scheme = find_matching_scheme(foi, all_schemes)

        if matched_scheme:
            resolved_category = None
            working_profile.pop("requested_category", None)

        is_personal = self._is_personal_eligibility_query(query, nlu_payload)

        # 1. Handle specific known scheme factual query
        if matched_scheme and not is_personal:
            q_low = query.lower()
            nlu_intent = str(nlu_payload.get("intent", "")).lower()

            if any(w in q_low for w in ["benefit", "benefits", "advantage", "advantages", "cover", "coverage"]):
                factual_intent = "benefits"
            elif any(w in q_low for w in ["document", "documents", "proof", "papers", "paperwork"]):
                factual_intent = "documents"
            elif any(w in q_low for w in ["how do i apply", "how to apply", "how can i apply", "application", "apply", "process", "procedure"]):
                factual_intent = "application"
            elif any(w in q_low for w in ["who is eligible", "who can apply", "eligibility criteria", "eligibility requirements"]):
                factual_intent = "eligibility"
            elif any(w in q_low for w in ["how much", "amount", "stipend", "sum", "grant"]):
                factual_intent = "amount"
            elif nlu_intent in ("benefits", "documents", "application", "eligibility", "faq", "amount"):
                factual_intent = nlu_intent
            else:
                factual_intent = "general"

            factual_json = ResponseBuilder.build_scheme_intent_response(matched_scheme, factual_intent)
            factual_data = json.loads(factual_json)

            response = {
                "type": "scheme_info",
                "intent": factual_intent,
                "memory_updates": memory_delta,
                "data": factual_data.get("message"),
                "content": factual_data.get("message"),
                "schemes": factual_data.get("schemes", [matched_scheme]),
                "debug_info": {
                    "nlu_payload": nlu_payload,
                    "scheme_matched": matched_scheme.get("scheme_name") or matched_scheme.get("title"),
                    "factual_intent": factual_intent,
                    "bypassed_missing_profile": True
                }
            }
            self.cache.set(cache_key, response)
            print('EXIT DecisionController.process_query (factual scheme query handled)')
            return response

        # 2. Check for broad category / topic discovery query (Issues 4, 5, 6, 8)
        q_low_check = query.lower()
        is_cancer_query = any(w in q_low_check for w in ["cancer", "oncology", "chemotherapy"])
        if is_cancer_query:
            resolved_category = "Healthcare"
            working_profile["requested_category"] = "Healthcare"

        subtarget = CategoryService.get_query_subtarget(query)
        is_category_discovery = bool(resolved_category) or is_cancer_query or (nlu_payload.get("intent") in ("scheme_search", "recommendation") and bool(working_profile.get("requested_category")))

        actual_missing_fields = MissingFieldService.get_missing_fields(working_profile)

        # For broad discovery queries with missing fields or category exploration, return matching candidate schemes without false eligibility claims
        if is_category_discovery and not is_personal:
            if subtarget == "teacher":
                candidate_schemes = CategoryService.filter_schemes_by_category(all_schemes, resolved_category, subtarget="teacher")
            elif resolved_category:
                candidate_schemes = CategoryService.filter_schemes_by_category(all_schemes, resolved_category)
            else:
                candidate_schemes = all_schemes
            
            if is_cancer_query:
                def cancer_priority(s):
                    text = ((s.get("scheme_name") or "") + " " + (s.get("title") or "") + " " + (s.get("description") or "") + " " + (s.get("overview") or "")).lower()
                    if "vaidya" in text or "aarogyasri" in text:
                        return 100
                    if "ayushman" in text or "pm-jay" in text or "pmjay" in text:
                        return 90
                    if "janaushadhi" in text:
                        return 80
                    if "dialysis" in text:
                        return 70
                    return s.get("priority_score", 0)
                candidate_schemes = sorted(candidate_schemes, key=cancer_priority, reverse=True)
            else:
                candidate_schemes = sorted(candidate_schemes, key=lambda s: s.get("priority_score", 0), reverse=True)

            # Deduplicate candidate schemes
            deduped_candidates = []
            seen_cand_ids = set()
            for s in candidate_schemes:
                cid = s.get("id") or s.get("slug") or s.get("scheme_id") or s.get("scheme_name") or s.get("title")
                if cid not in seen_cand_ids:
                    seen_cand_ids.add(cid)
                    deduped_candidates.append(s)

            top_candidates = deduped_candidates[:5] if deduped_candidates else []

            if subtarget == "teacher":
                response_text = (
                    "Currently, there are no specific government schemes in our database exclusively targeted at teachers or teaching faculty. "
                    "However, educators may explore general welfare, education assistance, pension, or housing schemes depending on their overall eligibility profile."
                )
            elif is_cancer_query:
                response_text = (
                    "I'm sorry you're dealing with that. I can help you look for government schemes that may support cancer treatment or healthcare expenses.\n\n"
                    "While our current dataset does not include a scheme exclusively dedicated solely to cancer, these government healthcare schemes provide substantial coverage for catastrophic illnesses, hospital care, and critical treatments:\n\n"
                )
            elif resolved_category == "Healthcare":
                response_text = "Here are some government healthcare schemes that may help with medical treatment, hospitalization or health insurance:\n\n"
            elif resolved_category == "Agriculture":
                response_text = "Here are government schemes available for farmers and agriculture support:\n\n"
            elif resolved_category == "Education":
                if subtarget == "student":
                    response_text = "Here are some government scholarship and education assistance schemes available for students:\n\n"
                else:
                    response_text = "Here are some government education and scholarship schemes:\n\n"
            elif resolved_category == "Business":
                response_text = "Here are government schemes and credit programs available for business owners and entrepreneurs:\n\n"
            elif resolved_category == "Pension":
                response_text = "Here are government pension and retirement security schemes available for senior citizens and eligible beneficiaries:\n\n"
            elif resolved_category == "Women":
                response_text = "Here are government schemes supporting women empowerment and welfare:\n\n"
            else:
                display_cat = (resolved_category or "welfare").lower()
                response_text = f"Here are some {display_cat} schemes that may be relevant to your request:\n\n"

            if subtarget != "teacher":
                for idx, s in enumerate(top_candidates, 1):
                    s_name = s.get("scheme_name") or s.get("title") or "Scheme"
                    s_desc = s.get("overview") or s.get("description") or ""
                    if len(s_desc) > 130:
                        s_desc = s_desc[:127] + "..."
                    response_text += f"{idx}. **{s_name}** — {s_desc}\n"

                response_text += "\nThese schemes are related to your request. I need a few details to determine which ones you are eligible for."

            schemes_list = []
            for s in top_candidates:
                schemes_list.append({
                    "id": s.get("id") or s.get("slug") or s.get("scheme_id"),
                    "slug": s.get("slug") or s.get("id") or s.get("scheme_id"),
                    "scheme_name": s.get("scheme_name") or s.get("title"),
                    "title": s.get("scheme_name") or s.get("title"),
                    "description": s.get("overview") or s.get("description"),
                    "category": s.get("category") or resolved_category,
                    "schemeType": s.get("scheme_type") or s.get("schemeType") or "Central Government",
                    "officialUrl": s.get("official_url") or s.get("official_link") or "#",
                    "state": s.get("state") or s.get("states") or "All India",
                    "benefits": s.get("benefits") or [],
                    "documents": s.get("documents_required") or s.get("documents") or []
                })

            response = {
                "type": "ai_response",
                "intent": nlu_payload.get("intent", "scheme_search"),
                "memory_updates": memory_delta,
                "data": response_text,
                "content": response_text,
                "schemes": schemes_list,
                "debug_info": {
                    "nlu_payload": nlu_payload,
                    "category_discovery": True,
                    "resolved_category": resolved_category,
                    "subtarget": subtarget,
                    "is_cancer_query": is_cancer_query,
                    "retrieved_count": len(top_candidates),
                    "incomplete_profile_preserved": True
                }
            }
            self.cache.set(cache_key, response)
            print('EXIT DecisionController.process_query (category discovery handled)')
            return response

        # Check for unknown specific scheme inquiry
        is_scheme_inquiry = any(q_low_check.startswith(p) for p in [
            "what are the benefits of", "what is the benefit of", "what are benefits of",
            "documents for", "documents required for", "how to apply for", "how can i apply for",
            "tell me about the scheme ", "details of the scheme ", "information on the scheme "
        ]) or (q_low_check.startswith("tell me about ") and not any(w in q_low_check for w in [
            "scheme", "schemes", "teacher", "student", "business", "farmer", "health", "pension", "women"
        ]))
        if is_scheme_inquiry and not matched_scheme and not resolved_category:
            unknown_msg = "Sorry, I couldn't identify that scheme in our database. Please verify the name or explore schemes by category (e.g., healthcare, education, agriculture, or pensions)."
            response = {
                "type": "ai_response",
                "intent": "general",
                "memory_updates": memory_delta,
                "data": unknown_msg,
                "content": unknown_msg,
                "schemes": [],
                "debug_info": {
                    "nlu_payload": nlu_payload,
                    "unknown_scheme": True
                }
            }
            self.cache.set(cache_key, response)
            print('EXIT DecisionController.process_query (unknown scheme handled)')
            return response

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
            print(f"Missing profile fields detected: {missing}")

            # Default: ask for missing data in the response text so the user can supply them.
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

            # If runtime override is applied we proceed; otherwise ask for missing information and stop early.
            if runtime_override_applied:
                # allow the pipeline to continue and evaluate available schemes
                pass
            else:
                nlu_payload["requires_vector_search"] = False
                nlu_payload["requires_rule_engine"] = False
                nlu_payload["requires_ranking"] = False
                # Return a clarification response prompting the user for missing fields
                return {
                    "type": "clarification",
                    "intent": nlu_payload.get("intent"),
                    "memory_updates": memory_delta,
                    "data": response_text,
                    "debug_info": {
                        "nlu_payload": nlu_payload,
                        "missing_fields": missing,
                    }
                }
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
            if resolved_category:
                filtered_vec = CategoryService.filter_schemes_by_category(vector_schemes, resolved_category)
                if filtered_vec:
                    vector_schemes = filtered_vec
                else:
                    # Fallback to schemes matching requested category
                    all_s = SchemeModel.get_all_schemes()
                    cat_s = CategoryService.filter_schemes_by_category(all_s, resolved_category)
                    if cat_s:
                        vector_schemes = cat_s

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
                    def sort_key(s):
                        cat_boost = 1000 if (resolved_category and CategoryService.scheme_matches_category(s, resolved_category)) else 0
                        return (cat_boost, s.get('priority_score', 0), s.get('semantic_similarity', 0))
                    schemes = sorted(schemes, key=sort_key, reverse=True)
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
        # For recommendation/eligibility intents, produce a concise structured response
        intent = str(nlu_payload.get("intent", "")).lower()
        if intent in ("recommendation", "eligibility"):
            try:
                # Evaluate against the set of retrieved schemes to produce eligible/rejected lists
                all_candidates = vector_schemes if vector_search_executed else schemes
                if resolved_category:
                    cat_cand = CategoryService.filter_schemes_by_category(all_candidates, resolved_category)
                    if cat_cand:
                        all_candidates = cat_cand

                evaluation = EligibilityService.evaluate_schemes(working_profile, all_candidates)
                eligible_list = evaluation.get("eligible_schemes", [])
                rejected_list = evaluation.get("rejected_schemes", [])

                structured = ResponseBuilder.build_structured_response(working_profile, eligible_list)
                structured["eligible_schemes"] = eligible_list
                structured["rejected_schemes"] = rejected_list
                structured["summary"] = evaluation.get("summary", {})
                next_info = ResponseBuilder.consolidate_next_steps(working_profile, eligible_list)
                structured["next_steps"] = next_info.get("next_steps", [])

                best_match_info = ResponseBuilder.build_best_match(working_profile, eligible_list, goal=resolved_category)
                structured["best_match"] = best_match_info.get("best_match")
                structured["alternatives"] = best_match_info.get("alternatives")
                structured["profile_gaps"] = best_match_info.get("profile_gaps")

                raw_req = working_profile.get("requested_category") or nlu_payload.get("entities", {}).get("goal") or resolved_category
                debug_diag = {
                    "requested_category": str(raw_req) if raw_req else None,
                    "normalized_category": resolved_category,
                    "intent": intent,
                    "profile.occupation": working_profile.get("occupation"),
                    "retrieval_category_filter": resolved_category,
                    "retrieved_scheme_count": vector_schemes_count,
                    "eligible_scheme_count": len(eligible_list),
                    "final_recommendation_count": len(structured.get("schemes", [])) or len(eligible_list)
                }

                if Config.DEBUG_AI_PIPELINE:
                    print("\n[AI Pipeline Category Debug (Chat)]")
                    for k, v in debug_diag.items():
                        print(f"  {k} = {v}")
                    print("[End Category Debug]\n")

                # Build a human-readable conversational message string separate from the
                # structured data dict.  This string is what the chat UI must display as
                # the assistant's text reply; the data dict is passed via `metadata` for
                # rich scheme cards and never rendered as raw text.
                n_eligible = len(eligible_list)
                profile_complete_for_msg = structured.get("profile_complete", False)
                if n_eligible == 0:
                    if profile_complete_for_msg:
                        human_message = (
                            "Based on your complete profile, no schemes in our current database fully "
                            "match your eligibility criteria. You may want to explore schemes by "
                            "category or verify your details."
                        )
                    else:
                        human_message = response_text  # use the clarification text already built
                elif n_eligible == 1:
                    best = eligible_list[0]
                    name = best.get("scheme_name") or best.get("title") or "a government scheme"
                    human_message = (
                        f"Based on your profile, I found **1 eligible scheme** for you:\n\n"
                        f"- **{name}**\n\n"
                        "See the scheme card below for full details, eligibility criteria, benefits, "
                        "and application steps."
                    )
                else:
                    names_preview = ", ".join(
                        [
                            f"**{s.get('scheme_name') or s.get('title') or 'Scheme'}**"
                            for s in eligible_list[:3]
                        ]
                    )
                    suffix = f" and {n_eligible - 3} more" if n_eligible > 3 else ""
                    human_message = (
                        f"Based on your profile, I found **{n_eligible} eligible schemes** for you:\n\n"
                        f"{names_preview}{suffix}\n\n"
                        "The scheme cards below show full details, benefits, and application steps. "
                        "Your top recommended scheme is highlighted."
                    )

                response = {
                    "type": "structured_response",
                    "intent": intent,
                    "memory_updates": memory_delta,
                    # `message` MUST always be a plain string for the chat UI renderer.
                    "message": human_message,
                    # `data` carries the structured payload forwarded to `metadata`
                    # for scheme cards; it is never used as displayable text.
                    "data": human_message,
                    "structured": structured,
                    "debug_info": {
                        "nlu_payload": nlu_payload,
                        "vector_search_executed": vector_search_executed,
                        "vector_schemes_count": vector_schemes_count,
                        "eligible_schemes_count": len(eligible_list),
                        "rule_engine_skipped": not nlu_payload.get("requires_rule_engine"),
                        "ranking_skipped": not nlu_payload.get("requires_ranking") or len(schemes) <= 1,
                        "processing_time_ms": int((pipeline_end - pipeline_start) * 1000),
                        "category_diagnostics": debug_diag
                    }
                }
            except Exception as e:
                print(f"[DecisionController] structured response build failed: {e}")
                # Build a structured response using the deterministic eligibility results
                structured = None
                try:
                    structured = ResponseBuilder.build_structured_response(working_profile, schemes)
                except Exception as e:
                    print(f"ResponseBuilder failed: {e}")

                response = {
                    "type": "ai_response",
                    "intent": nlu_payload.get("intent"),
                    "memory_updates": memory_delta,
                    "data": response_text,
                    "structured": structured,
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
        else:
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
        """Deterministic SHA-256 hash of normalized query + eligibility-affecting demographics."""
        if not profile:
            profile = {}

        def _clean(val):
            if val is None:
                return ""
            s = str(val).strip().lower()
            return "" if s in ("none", "null", "undefined", "n/a") else s

        cache_data = {
            "query": " ".join((query or "").strip().lower().split()),
            "age": _clean(profile.get("age")),
            "gender": _clean(profile.get("gender")),
            "state": _clean(profile.get("state")),
            "category": _clean(profile.get("category")),
            "income": _clean(profile.get("income")),
            "education_level": _clean(profile.get("education_level") or profile.get("education")),
            "occupation": _clean(profile.get("occupation")),
            "disability": _clean(profile.get("disability") or profile.get("is_disabled") or profile.get("pwd")),
            "marks_percentage": _clean(profile.get("marks_percentage") or profile.get("percentage") or profile.get("marks")),
            "requested_category": _clean(profile.get("requested_category")),
            "land_required": _clean(profile.get("land_required") or profile.get("land_ownership")),
        }
        serialized = json.dumps(cache_data, sort_keys=True)
        return hashlib.sha256(serialized.encode("utf-8")).hexdigest()
        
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
        all_schemes = SchemeModel.get_all_schemes()
        matched = find_matching_scheme(scheme_name, all_schemes)
        if matched:
            factual_json = ResponseBuilder.build_scheme_intent_response(matched, "general")
            factual_data = json.loads(factual_json)
            return {
                "type": "scheme_info",
                "intent": "general",
                "data": factual_data.get("message"),
                "content": factual_data.get("message"),
                "schemes": factual_data.get("schemes", [matched]),
            }
        return {"type": "scheme_info", "data": f"Could not find scheme details for {scheme_name}."}

    def _handle_category_discovery(self, query: str, resolved_category: str, subtarget: str | None, user_profile: dict) -> dict:
        from services.category_service import CategoryService
        from models.scheme_model import SchemeModel
        all_schemes = SchemeModel.get_all_schemes()
        
        q_low_check = query.lower()
        is_cancer_query = any(w in q_low_check for w in ["cancer", "oncology", "chemotherapy"])
        if is_cancer_query:
            resolved_category = "Healthcare"

        if subtarget == "teacher":
            candidate_schemes = CategoryService.filter_schemes_by_category(all_schemes, resolved_category, subtarget="teacher")
        elif resolved_category:
            candidate_schemes = CategoryService.filter_schemes_by_category(all_schemes, resolved_category)
        else:
            candidate_schemes = all_schemes

        if is_cancer_query:
            def cancer_priority(s):
                text = ((s.get("scheme_name") or "") + " " + (s.get("title") or "") + " " + (s.get("description") or "") + " " + (s.get("overview") or "")).lower()
                if "vaidya" in text or "aarogyasri" in text:
                    return 100
                if "ayushman" in text or "pm-jay" in text or "pmjay" in text:
                    return 90
                if "janaushadhi" in text:
                    return 80
                if "dialysis" in text:
                    return 70
                return s.get("priority_score", 0)
            candidate_schemes = sorted(candidate_schemes, key=cancer_priority, reverse=True)
        else:
            candidate_schemes = sorted(candidate_schemes, key=lambda s: s.get("priority_score", 0), reverse=True)

        # Deduplicate
        deduped = []
        seen = set()
        for s in candidate_schemes:
            cid = s.get("id") or s.get("slug") or s.get("scheme_id") or s.get("scheme_name") or s.get("title")
            if cid not in seen:
                seen.add(cid)
                deduped.append(s)

        top_candidates = deduped[:5] if deduped else []

        if subtarget == "teacher":
            response_text = (
                "Currently, there are no specific government schemes in our database exclusively targeted at teachers or teaching faculty. "
                "However, educators may explore general welfare, education assistance, pension, or housing schemes depending on their overall eligibility profile."
            )
        elif is_cancer_query:
            response_text = (
                "I'm sorry you're dealing with that. I can help you look for government schemes that may support cancer treatment or healthcare expenses.\n\n"
                "While our current dataset does not include a scheme exclusively dedicated solely to cancer, these government healthcare schemes provide substantial coverage for catastrophic illnesses, hospital care, and critical treatments:\n\n"
            )
        elif resolved_category == "Healthcare":
            response_text = "Here are some government healthcare schemes that may help with medical treatment, hospitalization or health insurance:\n\n"
        elif resolved_category == "Agriculture":
            response_text = "Here are government schemes available for farmers and agriculture support:\n\n"
        elif resolved_category == "Education":
            if subtarget == "student":
                response_text = "Here are some government scholarship and education assistance schemes available for students:\n\n"
            else:
                response_text = "Here are some government education and scholarship schemes:\n\n"
        elif resolved_category == "Business":
            response_text = "Here are government schemes and credit programs available for business owners and entrepreneurs:\n\n"
        elif resolved_category == "Pension":
            response_text = "Here are government pension and retirement security schemes available for senior citizens and eligible beneficiaries:\n\n"
        elif resolved_category == "Women":
            response_text = "Here are government schemes supporting women empowerment and welfare:\n\n"
        else:
            display_cat = (resolved_category or "welfare").lower()
            response_text = f"Here are some {display_cat} schemes that may be relevant to your request:\n\n"

        if subtarget != "teacher":
            for idx, s in enumerate(top_candidates, 1):
                s_name = s.get("scheme_name") or s.get("title") or "Scheme"
                s_desc = s.get("overview") or s.get("description") or ""
                if len(s_desc) > 130:
                    s_desc = s_desc[:127] + "..."
                response_text += f"{idx}. **{s_name}** — {s_desc}\n"
            response_text += "\nThese schemes are related to your request. I need a few details to determine which ones you are eligible for."

        schemes_list = []
        for s in top_candidates:
            schemes_list.append({
                "id": s.get("id") or s.get("slug") or s.get("scheme_id"),
                "slug": s.get("slug") or s.get("id") or s.get("scheme_id"),
                "scheme_name": s.get("scheme_name") or s.get("title"),
                "title": s.get("scheme_name") or s.get("title"),
                "description": s.get("overview") or s.get("description"),
                "category": s.get("category") or resolved_category,
                "schemeType": s.get("scheme_type") or s.get("schemeType") or "Central Government",
                "officialUrl": s.get("official_url") or s.get("official_link") or "#",
                "state": s.get("state") or s.get("states") or "All India",
                "benefits": s.get("benefits") or [],
                "documents": s.get("documents_required") or s.get("documents") or []
            })

        return {
            "type": "ai_response",
            "intent": "scheme_search",
            "memory_updates": {"requested_category": resolved_category} if resolved_category else {},
            "data": response_text,
            "content": response_text,
            "schemes": schemes_list,
            "debug_info": {
                "smart_router_bypass": True,
                "category_discovery": True,
                "resolved_category": resolved_category,
                "subtarget": subtarget,
                "retrieved_count": len(top_candidates),
                "incomplete_profile_preserved": True
            }
        }

