from database.db import get_db
from google.cloud import firestore

class SessionService:

    @staticmethod
    def get_session(session_id):
        """
        Fetches the user's multi-scope session memory context from Firestore (or Mock DB).
        """
        db = get_db()
        doc_ref = db.collection("sessions").document(session_id)
        doc = doc_ref.get()

        if doc.exists:
            return doc.to_dict()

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
        db = get_db()
        
        # Safe timestamp fallback for MockDB/offline usage
        try:
            session_data["updated_at"] = firestore.SERVER_TIMESTAMP
        except Exception:
            import datetime
            session_data["updated_at"] = datetime.datetime.utcnow()

        db.collection("sessions").document(session_id).set(session_data)
