from flask import request, jsonify
from models.user_model import UserModel
from middleware.error_handler import APIError

class UserController:
    @staticmethod
    def get_saved_schemes(current_user):
        schemes = UserModel.get_saved_schemes(str(current_user["_id"]))
        return jsonify({
            "status": "success",
            "data": schemes
        }), 200

    @staticmethod
    def save_scheme(current_user):
        data = request.get_json()
        scheme_id = data.get("scheme_id")
        
        if not scheme_id:
            raise APIError("Scheme ID is required", 400)
            
        UserModel.add_saved_scheme(str(current_user["_id"]), scheme_id)
        
        return jsonify({
            "status": "success",
            "message": "Scheme saved successfully"
        }), 200

    @staticmethod
    def remove_saved_scheme(current_user, scheme_id):
        UserModel.remove_saved_scheme(str(current_user["_id"]), scheme_id)
        
        return jsonify({
            "status": "success",
            "message": "Scheme removed successfully"
        }), 200
