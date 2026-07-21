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
        
        all_schemes = SchemeModel.get_all_schemes()
        eligible_schemes = EligibilityService.check_eligibility(user_profile, all_schemes)
        
        try:
            from services.analytics_logger import AnalyticsLogger
            from services.missing_field_service import MissingFieldService
            user_id = user_profile.get("user_id", "anonymous") if isinstance(user_profile, dict) else "anonymous"
            session_id = request.headers.get("X-Session-ID", "anonymous")
            missing_fields = MissingFieldService.get_missing_fields(user_profile)
            AnalyticsLogger.log_eligibility_check(user_id, session_id, user_profile, eligible_schemes, [], missing_fields)
        except Exception as e:
            print(f"Error logging eligibility check in controller: {e}")
        
        # Translate BEFORE building response so that reasoning and scheme objects are in target language
        translated_schemes = SchemeController._translate(eligible_schemes)
        
        from services.response_builder import ResponseBuilder
        response_payload = ResponseBuilder.build_structured_response(user_profile, translated_schemes)
        return jsonify({
            "status": "success",
            "data": response_payload
        }), 200

    @staticmethod
    def get_popular_schemes():
        schemes = SchemeModel.get_all_schemes()[:5]
        return jsonify({
            "status": "success",
            "count": len(schemes),
            "data": SchemeController._translate(schemes)
        }), 200
