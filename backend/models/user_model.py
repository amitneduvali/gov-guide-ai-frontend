from database.db import get_db

class UserModel:
    @staticmethod
    def get_collection():
        return get_db().collection("users")

    @staticmethod
    def create_user(user_data):
        try:
            # We can use the uid or email as the document ID
            uid = user_data.get("uid") or user_data.get("firebase_uid")
            email = user_data.get("email")
            doc_id = uid or email
            if doc_id:
                UserModel.get_collection().document(str(doc_id)).set(user_data)
                return type('obj', (object,), {'inserted_id': str(doc_id)})
            else:
                _, doc_ref = UserModel.get_collection().add(user_data)
                return type('obj', (object,), {'inserted_id': doc_ref.id})
        except Exception as e:
            print(f"Error creating user: {e}")
            class MockResult: inserted_id = "mock_user_id_123"
            return MockResult()

    @staticmethod
    def find_by_uid(uid, fast=False, skip_direct=False):
        if not uid:
            return None
        try:
            if not skip_direct:
                doc = UserModel.get_collection().document(str(uid)).get()
                if doc.exists:
                    user = doc.to_dict()
                    user["_id"] = doc.id
                    return user
            if fast:
                return None
            # Fallback query if saved under email with firebase_uid field
            docs = UserModel.get_collection().where("firebase_uid", "==", str(uid)).limit(1).stream()
            for d in docs:
                user = d.to_dict()
                user["_id"] = d.id
                return user
            return None
        except Exception:
            return None

    @staticmethod
    def link_google_account(user_id, uid):
        try:
            UserModel.get_collection().document(str(user_id)).update({
                "firebase_uid": str(uid)
            })
            return True
        except Exception as e:
            print(f"Error linking Google account: {e}")
            return False

    @staticmethod
    def find_by_email(email, fast=False, skip_direct=False):
        if not email:
            return None
        try:
            if not skip_direct:
                doc = UserModel.get_collection().document(email).get()
                if doc.exists:
                    user = doc.to_dict()
                    user["_id"] = doc.id
                    return user
            if fast:
                return None
            # Also query where email matches
            docs = UserModel.get_collection().where("email", "==", email).limit(1).stream()
            for d in docs:
                user = d.to_dict()
                user["_id"] = d.id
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
