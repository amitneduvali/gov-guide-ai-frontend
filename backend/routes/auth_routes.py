from flask import Blueprint
from controllers.auth_controller import AuthController

auth_bp = Blueprint('auth', __name__)

auth_bp.route('/signup', methods=['POST'])(AuthController.signup)
auth_bp.route('/login', methods=['POST'])(AuthController.login)
auth_bp.route('/google', methods=['POST'])(AuthController.google_login)
auth_bp.route('/logout', methods=['POST'])(AuthController.logout)
