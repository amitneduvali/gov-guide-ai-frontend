from flask import jsonify, request
import os
from database.db import get_db
from models.user_model import UserModel

class AdminController:
    @staticmethod
    def get_overview():
        db = get_db()
        users_count = len(list(db.collection("users").stream()))
        chats_count = len(list(db.collection("chat_history").stream()))
        feedback_count = len(list(db.collection("feedback").stream()))
        eligibility_count = len(list(db.collection("eligibility_logs").stream()))
        
        return jsonify({
            "status": "success",
            "data": {
                "Total Users": users_count,
                "Total Chats": chats_count,
                "Total Eligibility Checks": eligibility_count,
                "Feedback Count": feedback_count
            }
        }), 200

    @staticmethod
    def get_ai_usage():
        db = get_db()
        logs = list(db.collection("api_usage_logs").stream())
        gemini_count = 0
        groq_count = 0
        gemini_tokens = 0
        groq_tokens = 0
        errors = 0

        for log in logs:
            data = log.to_dict()
            provider = data.get("provider", "")
            if provider == "gemini":
                gemini_count += 1
                gemini_tokens += data.get("total_tokens", 0)
            elif provider == "groq":
                groq_count += 1
                groq_tokens += data.get("total_tokens", 0)
            if not data.get("success", True):
                errors += 1

        return jsonify({
            "status": "success",
            "data": {
                "Gemini": {
                    "Requests": gemini_count,
                    "Tokens Used": gemini_tokens,
                },
                "Groq": {
                    "Requests": groq_count,
                    "Tokens Used": groq_tokens,
                },
                "Total Errors": errors
            }
        }), 200

    @staticmethod
    def get_search_analytics():
        db = get_db()
        logs = list(db.collection("search_logs").stream())
        return jsonify({
            "status": "success",
            "data": {
                "Total Searches": len(logs)
            }
        }), 200

    @staticmethod
    def get_users():
        db = get_db()
        users = []
        for doc in db.collection("users").stream():
            data = doc.to_dict()
            data["id"] = doc.id
            if "password_hash" in data:
                del data["password_hash"]
            if "password" in data:
                del data["password"]
            users.append(data)
        return jsonify({
            "status": "success",
            "data": users
        }), 200

    @staticmethod
    def get_features():
        db = get_db()
        doc = db.collection("config").document("features").get()
        features = doc.to_dict() if doc.exists else {}
        return jsonify({
            "status": "success",
            "data": features
        }), 200

    @staticmethod
    def update_features():
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data provided"}), 400
            
        db = get_db()
        db.collection("config").document("features").set(data, merge=True)
        return jsonify({"status": "success"}), 200

    @staticmethod
    def get_feedback_analytics():
        db = get_db()
        feedbacks = []
        for doc in db.collection("feedback").stream():
            data = doc.to_dict()
            data["id"] = doc.id
            feedbacks.append(data)
            
        total = len(feedbacks)
        positive = sum(1 for f in feedbacks if f.get("rating", 0) > 0)
        negative = sum(1 for f in feedbacks if f.get("rating", 0) < 0)
        
        # Calculate most common complaint
        complaints = {}
        for f in feedbacks:
            if f.get("rating", 0) < 0 and f.get("reason"):
                complaints[f["reason"]] = complaints.get(f["reason"], 0) + 1
        most_common_complaint = max(complaints, key=complaints.get) if complaints else None
        
        # Sort by most recent
        recent = sorted(feedbacks, key=lambda x: x.get("timestamp", ""), reverse=True)
        
        return jsonify({
            "status": "success",
            "data": {
                "total": total,
                "positive": positive,
                "negative": negative,
                "most_common_complaint": most_common_complaint,
                "recent_feedback": recent[:50],  # Return latest 50
                "all_feedback": feedbacks
            }
        }), 200
