from flask import Blueprint
from controllers.chat_controller import ChatController
from middleware.auth_middleware import optional_token, token_required
from middleware.rate_limiter import rate_limit

chat_bp = Blueprint('chat', __name__)

# We use optional_token so non-logged-in users can also chat, 
# but logged-in users get their chat history saved to their account.
chat_bp.route('/', methods=['POST'])(rate_limit(max_requests=10, window_seconds=60)(optional_token(ChatController.handle_chat)))

chat_bp.route('/history', methods=['GET'])(token_required(ChatController.get_chat_history))
chat_bp.delete('/history/<session_id>')(token_required(ChatController.delete_chat_history))

chat_bp.route('/title', methods=['POST'])(optional_token(ChatController.generate_title))