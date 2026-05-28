from flask import Blueprint
from controllers.user_controller import UserController
from middleware.auth_middleware import token_required

user_bp = Blueprint('user', __name__)

user_bp.route('/saved-schemes', methods=['GET'])(token_required(UserController.get_saved_schemes))
user_bp.route('/saved-schemes', methods=['POST'])(token_required(UserController.save_scheme))
user_bp.route('/saved-schemes/<scheme_id>', methods=['DELETE'])(token_required(UserController.remove_saved_scheme))
