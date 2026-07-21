from flask import Blueprint, jsonify
from database.db import get_db
from services.scheme_loader import load_all_schemes

stats_bp = Blueprint('stats', __name__)

@stats_bp.route('/', methods=['GET'])
def get_stats():
    db = get_db()
    
    # 1. Users Aggregation
    try:
        users_query = db.collection('users').count()
        users_count = users_query.get()[0][0].value
    except Exception as e:
        try:
            users_count = len(db.collection('users').get())
        except:
            users_count = 0
            
    # 2. AI Conversations (Chats) Aggregation
    try:
        chats_query = db.collection('chat_history').count()
        chats_count = chats_query.get()[0][0].value
    except Exception as e:
        try:
            chats_count = len(db.collection('chat_history').get())
        except:
            chats_count = 0

    # 3. Schemes Count
    try:
        schemes = load_all_schemes()
        schemes_count = len(schemes)
    except:
        schemes_count = 0

    # 4. Eligibility Checks
    try:
        eligibility_query = db.collection('eligibility_checks').count()
        eligibility_count = eligibility_query.get()[0][0].value
    except:
        try:
            eligibility_count = len(db.collection('eligibility_checks').get())
        except:
            eligibility_count = 0
            
    return jsonify({
        "status": "success",
        "data": {
            "users": users_count,
            "ai_conversations": chats_count,
            "schemes": schemes_count,
            "eligibility_checks": eligibility_count
        }
    }), 200

from flask import request
from firebase_admin import firestore

@stats_bp.route('/search', methods=['POST'])
def log_search():
    try:
        data = request.json
        db = get_db()
        db.collection('search_logs').add({
            "query": data.get("query", ""),
            "intent": data.get("intent", ""),
            "category": data.get("category", ""),
            "matched_scheme": data.get("matched_scheme", ""),
            "recommendation_type": data.get("recommendation_type", "search"),
            "user_id": data.get("user_id", "anonymous"),
            "session_id": data.get("session_id", ""),
            "timestamp": firestore.SERVER_TIMESTAMP,
            "provider": data.get("provider", ""),
            "response_time_ms": data.get("response_time_ms", 0)
        })
        return jsonify({"status": "success"})
    except Exception as e:
        print(f"Error logging search: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500
