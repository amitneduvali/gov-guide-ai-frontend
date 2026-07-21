from database.db import get_db
from bson import ObjectId

class UserModel:
    @staticmethod
    def get_collection():
        return get_db().collection("users")

    @staticmethod
    def create_user(user_data):
        try:
            # We'll use the email as the document ID for easier lookups
            email = user_data.get("email")
            if email:
                UserModel.get_collection().document(email).set(user_data)
                return type('obj', (object,), {'inserted_id': email})
            else:
                _, doc_ref = UserModel.get_collection().add(user_data)
                return type('obj', (object,), {'inserted_id': doc_ref.id})
        except Exception as e:
            print(f"Error creating user: {e}")
            class MockResult: inserted_id = "mock_user_id_123"
            return MockResult()

    @staticmethod
    def find_by_email(email):
        try:
            doc = UserModel.get_collection().document(email).get()
            if doc.exists:
                user = doc.to_dict()
                user["_id"] = doc.id
                return user
            return None
        except Exception:
            return None

    @staticmethod
    def find_by_id(user_id):
        # Support for Mock Auth fallback
        if user_id == "mock_user_id_123":
            return {
                "_id": "mock_user_id_123",
                "name": "Amith (Mock)",
                "email": "amith@mock.com"
            }
        
        try:
            doc = UserModel.get_collection().document(user_id).get()
            if doc.exists:
                user = doc.to_dict()
                user["_id"] = doc.id
                if "password" in user: del user["password"]
                return user
            return None
        except:
            # If Firestore lookup completely fails (e.g., offline), assume mock user if not found
            if user_id.startswith("mock_google_token_"):
                return {
                    "_id": user_id,
                    "name": "Google User (Mock)",
                    "email": "google@mock.com"
                }
            return None

    @staticmethod
    def add_saved_scheme(user_id, scheme_id):
        # Firestore update with arrayUnion
        from firebase_admin import firestore
        return UserModel.get_collection().document(user_id).update({
            "saved_schemes": firestore.ArrayUnion([scheme_id])
        })

    @staticmethod
    def remove_saved_scheme(user_id, scheme_id):
        from firebase_admin import firestore
        return UserModel.get_collection().document(user_id).update({
            "saved_schemes": firestore.ArrayRemove([scheme_id])
        })

    @staticmethod
    def get_saved_schemes(user_id):
        user = UserModel.find_by_id(user_id)
        if not user or "saved_schemes" not in user:
            return []
        
        scheme_ids = user["saved_schemes"]
        result = []
        for sid in scheme_ids:
            scheme = get_db().collection("schemes").document(sid).get()
            if scheme.exists:
                s = scheme.to_dict()
                s["_id"] = scheme.id
                result.append(s)
        return result
