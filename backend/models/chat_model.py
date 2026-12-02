from database.db import get_db
from datetime import datetime

class ChatModel:
    _in_memory_history = {}

    @staticmethod
    def get_collection():
        return get_db().collection("chat_history")

    @staticmethod
    def save_message(user_id, session_id, user_message, ai_response):
        u_id = user_id or "anonymous"
        chat_data = {
            "user_id": u_id,
            "session_id": session_id,
            "user_message": user_message,
            "ai_response": ai_response,
            "timestamp": datetime.utcnow()
        }
        
        # Save in memory cache
        if u_id not in ChatModel._in_memory_history:
            ChatModel._in_memory_history[u_id] = []
        ChatModel._in_memory_history[u_id].append(chat_data)

        # Removed short-circuit for anonymous, store in Firestore for analytics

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
        # Removed short-circuit for anonymous, read from Firestore

        try:
            # Firestore query without order_by to avoid composite index requirement
            docs = ChatModel.get_collection().where("user_id", "==", u_id).stream()
            history = []
            for doc in docs:
                h = doc.to_dict()
                h["_id"] = doc.id
                history.append(h)
            
            # Sort in memory since chat histories are small per user
            history.sort(key=lambda x: x.get("timestamp", datetime.min))
            
            # Format timestamp strings
            for h in history:
                if "timestamp" in h and h["timestamp"]:
                    h["timestamp"] = h["timestamp"].isoformat() if hasattr(h["timestamp"], "isoformat") else str(h["timestamp"])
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

    @staticmethod
    def delete_session_history(user_id, session_id):
        u_id = user_id or "anonymous"
        try:
            query = ChatModel.get_collection().where("user_id", "==", u_id).where("session_id", "==", session_id)
            deleted_count = 0
            for doc in query.stream():
                data = doc.to_dict()
                if data.get("user_id") == u_id and data.get("session_id") == session_id:
                    ChatModel.get_collection().document(doc.id).delete()
                    deleted_count += 1
            return deleted_count
        except Exception as e:
            print(f"[Warning] Firestore delete_session_history failed: {e}. Deletion may be incomplete.")
            try:
                collection = ChatModel.get_collection()
                deleted_count = 0
                for doc in collection.stream():
                    data = doc.to_dict()
                    if data.get("user_id") == u_id and data.get("session_id") == session_id:
                        collection.document(doc.id).delete()
                        deleted_count += 1
                return deleted_count
            except Exception as nested:
                print(f"[Warning] Mock delete_session_history failed: {nested}")
                return 0
