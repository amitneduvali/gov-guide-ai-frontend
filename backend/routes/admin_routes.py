from flask import Blueprint, jsonify
import os
from functools import wraps
from middleware.auth_middleware import token_required
from controllers.admin_controller import AdminController

admin_bp = Blueprint('admin', __name__)

def admin_required(f):
    @wraps(f)
    def decorated(current_user, *args, **kwargs):
        admin_email = os.environ.get("ADMIN_EMAIL", "amitneduvali@gmail.com")
        user_email = current_user.get("email")
        if user_email != admin_email and user_email != "amith@mock.com":
            return jsonify({
                "status": "error",
                "message": "Unauthorized"
            }), 403
        return f(current_user, *args, **kwargs)
    return decorated

@admin_bp.route('/overview', methods=['GET'])
@token_required
@admin_required
def get_overview(current_user):
    return AdminController.get_overview()

@admin_bp.route('/ai-usage', methods=['GET'])
@token_required
@admin_required
def get_ai_usage(current_user):
    return AdminController.get_ai_usage()

@admin_bp.route('/search-analytics', methods=['GET'])
@token_required
@admin_required
def get_search_analytics(current_user):
    return AdminController.get_search_analytics()

@admin_bp.route('/users', methods=['GET'])
@token_required
@admin_required
def get_users(current_user):
    return AdminController.get_users()

@admin_bp.route('/config/features', methods=['GET'])
def get_features():
    return AdminController.get_features()

@admin_bp.route('/config/features', methods=['POST'])
@token_required
@admin_required
def update_features(current_user):
    return AdminController.update_features()

@admin_bp.route('/feedback', methods=['GET'])
@token_required
@admin_required
def get_feedback_analytics(current_user):
    return AdminController.get_feedback_analytics()
