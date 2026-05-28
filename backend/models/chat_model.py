from database.db import get_db
from bson import ObjectId
from datetime import datetime

class ChatModel:
    @staticmethod
    def get_collection():
        return get_db().collection("chat_history")

    @staticmethod
    def save_message(user_id, user_message, ai_response):
        chat_data = {
            "user_id": user_id,
            "user_message": user_message,
            "ai_response": ai_response,
            "timestamp": datetime.utcnow()
        }
        return ChatModel.get_collection().add(chat_data)

    @staticmethod
    def get_history_by_user(user_id):
        # Firestore query
        docs = ChatModel.get_collection().where("user_id", "==", user_id).order_by("timestamp").stream()
        history = []
        for doc in docs:
            h = doc.to_dict()
            h["_id"] = doc.id
            h["timestamp"] = h["timestamp"].isoformat() if hasattr(h["timestamp"], "isoformat") else str(h["timestamp"])
            history.append(h)
        return history
