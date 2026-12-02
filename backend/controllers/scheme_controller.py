from flask import request, jsonify
from models.scheme_model import SchemeModel
from services.eligibility_service import EligibilityService
from services.translation_service import TranslationService
from middleware.error_handler import APIError

class SchemeController:
    @staticmethod
    def _translate(data):
        lang = request.args.get('lang', 'en')
        if lang == 'en':
            return data
            
        if isinstance(data, list):
            return [TranslationService.get_translated_scheme(s.get("slug") or s.get("id", "unknown"), lang, s) for s in data]
        else:
            return TranslationService.get_translated_scheme(data.get("slug") or data.get("id", "unknown"), lang, data)

    @staticmethod
    def get_all_schemes():
        schemes = SchemeModel.get_all_schemes()
        return jsonify({
            "status": "success",
            "count": len(schemes),
            "data": SchemeController._translate(schemes)
        }), 200

    @staticmethod
    def get_scheme_by_id(scheme_id):
        scheme = SchemeModel.get_scheme_by_id(scheme_id)
        if not scheme:
            raise APIError("Scheme not found", 404)
            
        return jsonify({
            "status": "success",
            "data": SchemeController._translate(scheme)
        }), 200

    @staticmethod
    def search_schemes():
        query = request.args.get('q', '')
        if not query:
            return SchemeController.get_all_schemes()
            
        schemes = SchemeModel.search_schemes(query)
        return jsonify({
            "status": "success",
            "count": len(schemes),
            "data": SchemeController._translate(schemes)
        }), 200
        
    @staticmethod
    def filter_schemes():
        filters = {
            "state": request.args.get('state'),
            "category": request.args.get('category')
        }
        schemes = SchemeModel.filter_schemes(filters)
        return jsonify({
            "status": "success",
            "count": len(schemes),
            "data": SchemeController._translate(schemes)
        }), 200

    @staticmethod
    def _validate_profile(profile):
        """Validate incoming profile payload."""
        if not isinstance(profile, dict):
            raise APIError("Invalid payload format: expected JSON object", 400)
            
        # Income numeric check
        income_val = profile.get('income')
        if income_val is not None and str(income_val).strip() not in ("", "None", "null"):
            try:
                int(income_val)
            except Exception:
                raise APIError("Income must be numeric", 400)
                
        # Age numeric check
        age_val = profile.get('age')
        if age_val is not None and str(age_val).strip() not in ("", "None", "null"):
            try:
                int(age_val)
            except Exception:
                raise APIError("Age must be numeric", 400)
                
        # Gender canonical check
        gender_val = profile.get('gender')
        if gender_val is not None:
            gender_raw = str(gender_val).strip().lower()
            if gender_raw and gender_raw not in ["none", "null"]:
                if gender_raw not in ['male', 'female', 'other', 'm', 'f', 'o']:
                    raise APIError("Gender must be one of male, female, other", 400)
                    
        return True

    @staticmethod
    def check_eligibility():
        user_profile = request.get_json()
        if not user_profile:
            raise APIError("User profile data is required", 400)
        SchemeController._validate_profile(user_profile)
        
        from services.category_service import CategoryService
        from config import Config

        # 1. Resolve explicit requested category using 4-tier precedence
        resolved_category = CategoryService.resolve_category(user_profile=user_profile)

        all_schemes = SchemeModel.get_all_schemes()
        candidate_schemes = all_schemes

        # If user explicitly specified a category/goal, filter candidates to that category
        if resolved_category:
            cat_filtered = CategoryService.filter_schemes_by_category(all_schemes, resolved_category)
            if cat_filtered:
                candidate_schemes = cat_filtered

        # 2. Authoritative deterministic EligibilityService evaluation
        try:
            eligible_schemes = EligibilityService.check_eligibility(user_profile, candidate_schemes)
        except Exception:
            evaluation_result = EligibilityService.evaluate_schemes(user_profile, candidate_schemes)
            eligible_schemes = evaluation_result.get("eligible_schemes", [])

        evaluation_result = EligibilityService.evaluate_schemes(user_profile, candidate_schemes)
        rejected_schemes = evaluation_result.get("rejected_schemes", [])
        
        try:
            from services.analytics_logger import AnalyticsLogger
            from services.missing_field_service import MissingFieldService
            user_id = user_profile.get("user_id", "anonymous") if isinstance(user_profile, dict) else "anonymous"
            session_id = request.headers.get("X-Session-ID", "anonymous")
            missing_fields = MissingFieldService.get_missing_fields(user_profile)
            AnalyticsLogger.log_eligibility_check(user_id, session_id, user_profile, eligible_schemes, rejected_schemes, missing_fields)
        except Exception as e:
            print(f"Error logging eligibility check in controller: {e}")
        
        # Translate BEFORE building response so that reasoning and scheme objects are in target language
        translated_schemes = SchemeController._translate(eligible_schemes)
        
        from services.response_builder import ResponseBuilder
        response_payload = ResponseBuilder.build_structured_response(user_profile, translated_schemes)
        # Attach deterministic eligible/rejected lists and a consolidated next_steps object
        response_payload["eligible_schemes"] = eligible_schemes
        response_payload["rejected_schemes"] = rejected_schemes
        response_payload["summary"] = evaluation_result.get("summary", {})
        # Consolidate next steps (documents, portals) from eligible schemes
        try:
            next_steps_info = ResponseBuilder.consolidate_next_steps(user_profile, eligible_schemes)
            response_payload["next_steps"] = next_steps_info.get("next_steps", [])
            response_payload["documents_consolidated"] = next_steps_info.get("documents", [])
            response_payload["missing_documents"] = next_steps_info.get("missing_documents", [])
            response_payload["application_portals"] = next_steps_info.get("portals", [])
        except Exception as e:
            print(f"Error consolidating next steps: {e}")
        # Build Best Match payload from deterministic eligible_schemes prioritizing resolved category
        try:
            best_match_info = ResponseBuilder.build_best_match(user_profile, eligible_schemes, goal=resolved_category)
            response_payload["best_match"] = best_match_info.get("best_match")
            response_payload["alternatives"] = best_match_info.get("alternatives")
            response_payload["profile_gaps"] = best_match_info.get("profile_gaps")
        except Exception as e:
            print(f"Error building best match: {e}")

        # Diagnostic debug metadata for category leakage monitoring (Section 11)
        raw_req = user_profile.get("requested_category") or user_profile.get("goal") or user_profile.get("goalText") or user_profile.get("category")
        debug_meta = {
            "requested_category": str(raw_req) if raw_req else None,
            "normalized_category": resolved_category,
            "intent": user_profile.get("intent", "recommendation"),
            "profile.occupation": user_profile.get("occupation"),
            "retrieval_category_filter": resolved_category,
            "retrieved_scheme_count": len(candidate_schemes),
            "eligible_scheme_count": len(eligible_schemes),
            "final_recommendation_count": len(response_payload.get("schemes", [])) or len(eligible_schemes)
        }

        if Config.DEBUG_AI_PIPELINE:
            print("\n[AI Pipeline Category Debug]")
            for k, v in debug_meta.items():
                print(f"  {k} = {v}")
            print("[End Category Debug]\n")
            response_payload["_debug_category_pipeline"] = debug_meta

        return jsonify({
            "status": "success",
            "data": response_payload
        }), 200

    @staticmethod
    def what_if():
        """Simulate eligibility for a hypothetical profile without mutating saved profile."""
        payload = request.get_json() or {}
        base_profile = payload.get("base_profile") or {}
        modifications = payload.get("modifications") or {}

        # Build hypothetical profile as a shallow merge copy
        hypo_profile = {**base_profile, **modifications}

        all_schemes = SchemeModel.get_all_schemes()
        evaluation_result = EligibilityService.evaluate_schemes(hypo_profile, all_schemes)

        return jsonify({
            "status": "success",
            "data": {
                "base_profile": base_profile,
                "hypothetical_profile": hypo_profile,
                "evaluation": evaluation_result
            }
        }), 200

    @staticmethod
    def get_popular_schemes():
        schemes = SchemeModel.get_all_schemes()[:5]
        return jsonify({
            "status": "success",
            "count": len(schemes),
            "data": SchemeController._translate(schemes)
        }), 200

    @staticmethod
    def simulate_what_if():
        """API: POST /api/schemes/what-if
        Body: { "profile": {...}, "changes": {...} }
        Returns a deterministic before/after eligibility diff using EligibilityService.
        """
        payload = request.get_json() or {}
        base_profile = payload.get("profile") or {}
        changes = payload.get("changes") or {}

        import copy

        all_schemes = SchemeModel.get_all_schemes()

        # Deepcopy profiles to ensure we never mutate caller's objects
        base_copy = copy.deepcopy(base_profile)
        changes_copy = copy.deepcopy(changes)

        before_eval = EligibilityService.evaluate_schemes(base_copy, all_schemes)

        # Build hypothetical profile without touching base_profile
        hypothetical = copy.deepcopy(base_copy)
        hypothetical.update(changes_copy)

        after_eval = EligibilityService.evaluate_schemes(hypothetical, all_schemes)

        # Map schemes by id or slug for deterministic diffing
        def key_of(s):
            return s.get("id") or s.get("slug") or s.get("scheme_name") or s.get("title")

        before_eligible = {key_of(s): s for s in before_eval.get("eligible_schemes", [])}
        after_eligible = {key_of(s): s for s in after_eval.get("eligible_schemes", [])}
        before_rejected = {key_of(s): s for s in before_eval.get("rejected_schemes", [])}
        after_rejected = {key_of(s): s for s in after_eval.get("rejected_schemes", [])}

        before_keys = set(before_eligible.keys())
        after_keys = set(after_eligible.keys())

        newly_eligible_keys = sorted(list(after_keys - before_keys))
        became_ineligible_keys = sorted(list(before_keys - after_keys))
        unchanged_keys = sorted(list(before_keys & after_keys))

        # Attach deterministic reasons for changes using rejection_reasons from the evaluation results
        newly_eligible = []
        for k in newly_eligible_keys:
            reason_before = before_rejected.get(k, {}).get("rejection_reasons", [])
            scheme_obj = after_eligible.get(k) or after_rejected.get(k) or {}
            newly_eligible.append({"key": k, "scheme": scheme_obj, "previous_rejection_reasons": reason_before})

        became_ineligible = []
        for k in became_ineligible_keys:
            reason_after = after_rejected.get(k, {}).get("rejection_reasons", [])
            scheme_obj = before_eligible.get(k) or before_rejected.get(k) or {}
            became_ineligible.append({"key": k, "scheme": scheme_obj, "now_rejection_reasons": reason_after})

        unchanged = []
        for k in unchanged_keys:
            unchanged.append({"key": k, "scheme": after_eligible.get(k)})

        return jsonify({
            "status": "success",
            "data": {
                "before": {"eligible_count": before_eval.get("summary", {}).get("eligible_count", 0)},
                "after": {"eligible_count": after_eval.get("summary", {}).get("eligible_count", 0)},
                "newly_eligible": newly_eligible,
                "became_ineligible": became_ineligible,
                "unchanged": unchanged,
                "hypothetical_profile": hypothetical
            }
        }), 200
