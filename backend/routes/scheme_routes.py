from flask import Blueprint
from controllers.scheme_controller import SchemeController

scheme_bp = Blueprint('scheme', __name__)

scheme_bp.route('/', methods=['GET'])(SchemeController.get_all_schemes)
scheme_bp.route('/<scheme_id>', methods=['GET'])(SchemeController.get_scheme_by_id)
scheme_bp.route('/search', methods=['GET'])(SchemeController.search_schemes)
scheme_bp.route('/filter', methods=['GET'])(SchemeController.filter_schemes)
scheme_bp.route('/popular', methods=['GET'])(SchemeController.get_popular_schemes)
scheme_bp.route('/check-eligibility', methods=['POST'])(SchemeController.check_eligibility)
scheme_bp.route('/what-if', methods=['POST'])(SchemeController.simulate_what_if)
