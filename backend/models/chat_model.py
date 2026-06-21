from database.db import get_db
from bson import ObjectId
from datetime import datetime

class ChatModel:
    _in_memory_history = {}

    @staticmethod
    def get_collection():
        return get_db().collection("chat_history")

    @staticmethod
    def save_message(user_id, user_message, ai_response):
        u_id = user_id or "anonymous"
        chat_data = {
            "user_id": u_id,
            "user_message": user_message,
            "ai_response": ai_response,
            "timestamp": datetime.utcnow()
        }
        
        # Save in memory cache
        if u_id not in ChatModel._in_memory_history:
            ChatModel._in_memory_history[u_id] = []
        ChatModel._in_memory_history[u_id].append(chat_data)

        if u_id.startswith("anonymous"):
            class MockRef:
                id = f"mock_msg_{len(ChatModel._in_memory_history[u_id])}"
            return None, MockRef()

        try:
            return ChatModel.get_collection().add(chat_data)
        except Exception as e:
            print(f"[Warning] Firestore save_message failed: {e}. Stored message in-memory only.")
            
            class MockRef:
                id = f"mock_msg_{len(ChatModel._in_memory_history[u_id])}"

            return None, MockRef()

    @staticmethod
    def get_history_by_user(user_id):
        u_id = user_id or "anonymous"
        if u_id.startswith("anonymous"):
            history = []
            if u_id in ChatModel._in_memory_history:
                for idx, item in enumerate(ChatModel._in_memory_history[u_id]):
                    h = item.copy()
                    h["_id"] = f"mock_msg_{idx}"
                    h["timestamp"] = h["timestamp"].isoformat() if hasattr(h["timestamp"], "isoformat") else str(h["timestamp"])
                    history.append(h)
            return history

        try:
            # Firestore query
            docs = ChatModel.get_collection().where("user_id", "==", u_id).order_by("timestamp").stream()
            history = []
            for doc in docs:
                h = doc.to_dict()
                h["_id"] = doc.id
                h["timestamp"] = h["timestamp"].isoformat() if hasattr(h["timestamp"], "isoformat") else str(h["timestamp"])
                history.append(h)
            return history
        except Exception as e:
            print(f"[Warning] Firestore get_history_by_user failed: {e}. Serving in-memory history.")
            history = []
            if u_id in ChatModel._in_memory_history:
                for idx, item in enumerate(ChatModel._in_memory_history[u_id]):
                    h = item.copy()
                    h["_id"] = f"mock_msg_{idx}"
                    h["timestamp"] = h["timestamp"].isoformat() if hasattr(h["timestamp"], "isoformat") else str(h["timestamp"])
                    history.append(h)
            return history
