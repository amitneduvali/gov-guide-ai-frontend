from database.db import get_db
from google.cloud import firestore

class SessionService:
    _in_memory_sessions = {}

    @staticmethod
    def get_session(session_id):
        """
        Fetches the user's multi-scope session memory context from Firestore (or Mock DB).
        """
        if not session_id or session_id.startswith("anonymous"):
            if session_id in SessionService._in_memory_sessions:
                return SessionService._in_memory_sessions[session_id]
            return {
                "main_profile": {},
                "temporary_profile": {},
                "active_scope": "main"
            }

        try:
            db = get_db()
            doc_ref = db.collection("sessions").document(session_id)
            doc = doc_ref.get()

            if doc.exists:
                return doc.to_dict()
        except Exception as e:
            print(f"[Warning] Firestore get_session failed: {e}. Falling back to in-memory session.")
            if session_id in SessionService._in_memory_sessions:
                return SessionService._in_memory_sessions[session_id]

        # Return a fresh default structure if no session exists yet
        return {
            "main_profile": {},
            "temporary_profile": {},
            "active_scope": "main"
        }

    @staticmethod
    def save_session(session_id, session_data):
        """
        Saves the user's active session scopes (main, temporary, active_scope) to Firestore.
        """
        # Keep local copy in memory as cache/fallback
        SessionService._in_memory_sessions[session_id] = session_data

        if not session_id or session_id.startswith("anonymous"):
            return

        try:
            db = get_db()
            
            # Safe timestamp fallback for MockDB/offline usage
            try:
                session_data["updated_at"] = firestore.SERVER_TIMESTAMP
            except Exception:
                import datetime
                session_data["updated_at"] = datetime.datetime.utcnow()

            db.collection("sessions").document(session_id).set(session_data)
        except Exception as e:
            print(f"[Warning] Firestore save_session failed: {e}. Session saved in-memory only.")
