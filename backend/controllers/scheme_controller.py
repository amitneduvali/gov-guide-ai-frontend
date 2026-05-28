from flask import request, jsonify
from models.scheme_model import SchemeModel
from services.eligibility_service import EligibilityService
from middleware.error_handler import APIError

class SchemeController:
    @staticmethod
    def get_all_schemes():
        schemes = SchemeModel.get_all_schemes()
        return jsonify({
            "status": "success",
            "count": len(schemes),
            "data": schemes
        }), 200

    @staticmethod
    def get_scheme_by_id(scheme_id):
        scheme = SchemeModel.get_scheme_by_id(scheme_id)
        if not scheme:
            raise APIError("Scheme not found", 404)
            
        return jsonify({
            "status": "success",
            "data": scheme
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
            "data": schemes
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
            "data": schemes
        }), 200

    @staticmethod
    def _validate_profile(profile):
        """Validate incoming profile payload.
        Raises APIError with 400 if validation fails.
        """
        if not isinstance(profile, dict):
            raise APIError("Invalid payload format: expected JSON object", 400)
        # Income numeric check
        if 'income' in profile:
            try:
                int(profile['income'])
            except Exception:
                raise APIError("Income must be numeric", 400)
        # Age numeric check (if provided)
        if 'age' in profile:
            try:
                int(profile['age'])
            except Exception:
                raise APIError("Age must be numeric", 400)
        # Gender canonical check
        gender_raw = str(profile.get('gender', '')).strip().lower()
        if gender_raw:
            if gender_raw not in ['male', 'female', 'other', 'm', 'f', 'o']:
                raise APIError("Gender must be one of male, female, other", 400)
        # State optional but if provided ensure non-empty string
        if 'state' in profile:
            state_val = str(profile['state']).strip()
            if not state_val:
                raise APIError("State cannot be empty", 400)
        # Additional fields can be added later
        return True

    @staticmethod
    def check_eligibility():
        user_profile = request.get_json()
        if not user_profile:
            raise APIError("User profile data is required", 400)
        # Validate payload
        SchemeController._validate_profile(user_profile)
        all_schemes = SchemeModel.get_all_schemes()
        eligible_schemes = EligibilityService.check_eligibility(user_profile, all_schemes)
        # Build structured response using ResponseBuilder
        from services.response_builder import ResponseBuilder
        response_payload = ResponseBuilder.build_structured_response(user_profile, eligible_schemes)
        return jsonify(response_payload), 200

    @staticmethod
    def get_popular_schemes():
        # For dummy purposes, we just return the first 5 schemes
        # In a real app, you might sort by views or saves
        schemes = SchemeModel.get_all_schemes()[:5]
        return jsonify({
            "status": "success",
            "count": len(schemes),
            "data": schemes
        }), 200
