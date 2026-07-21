from flask import Blueprint, request, jsonify
from datetime import datetime, timezone
from database.db import get_db
from middleware.auth_middleware import optional_token

feedback_bp = Blueprint('feedback', __name__)

@feedback_bp.route('/', methods=['POST'])
@optional_token
def submit_feedback(current_user):
    data = request.get_json()
    if not data:
        return jsonify({"status": "error", "message": "No data provided"}), 400
        
    db = get_db()
    feedback_data = {
        "query": data.get("query", ""),
        "response": data.get("response", ""),
        "rating": data.get("rating", 1),
        "reason": data.get("reason", ""),
        "comment": data.get("comment", ""),
        "provider": data.get("provider", ""),
        "language": data.get("language", "en"),
        "voice": data.get("voice", False),
        "session_id": data.get("session_id", ""),
        "user_id": str(current_user["_id"]) if current_user else "anonymous",
        "timestamp": datetime.now(timezone.utc)
    }
    db.collection("feedback").add(feedback_data)
    
    return jsonify({
        "status": "success",
        "message": "Feedback submitted successfully"
    }), 201
