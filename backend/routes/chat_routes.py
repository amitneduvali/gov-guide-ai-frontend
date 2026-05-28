from flask import Blueprint
from controllers.chat_controller import ChatController
from middleware.auth_middleware import optional_token, token_required

chat_bp = Blueprint('chat', __name__)

# We use optional_token so non-logged-in users can also chat, 
# but logged-in users get their chat history saved to their account.
chat_bp.route('/', methods=['POST'])(optional_token(ChatController.handle_chat))

# Only logged-in users can fetch their history
chat_bp.route('/history', methods=['GET'])(token_required(ChatController.get_chat_history))
