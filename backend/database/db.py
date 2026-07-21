import os
import firebase_admin
from firebase_admin import credentials, firestore
from config import Config

# Global database object
db = None


def init_db(app=None):
    global db

    try:
        # Check if Firebase is already initialized
        if not firebase_admin._apps:

            # Safely get the path from Config with a default fallback
            cred_path = getattr(
                Config,
                'FIREBASE_SERVICE_ACCOUNT',
                "firebase-adminsdk.json"
            )

            # If the path is relative, make sure we check the backend root
            if not os.path.isabs(cred_path) and not os.path.exists(cred_path):

                # Try looking in the parent directory
                alt_path = os.path.join(
                    os.path.dirname(os.path.dirname(__file__)),
                    cred_path
                )

                if os.path.exists(alt_path):
                    cred_path = alt_path

            # Check Render environment variable
            firebase_json = os.environ.get("FIREBASE_CREDENTIALS")

            if firebase_json:
                import json

                cred_dict = json.loads(firebase_json)

                cred = credentials.Certificate(cred_dict)

                firebase_admin.initialize_app(cred)

                print("Firebase initialized using Render environment variable")

            elif os.path.exists(cred_path):

                cred = credentials.Certificate(cred_path)

                firebase_admin.initialize_app(cred)

                print(f"Firebase initialized with local service account: {cred_path}")

            else:
                print(f"WARNING: Firebase service account key not found at {cred_path}")
                print("Running with Mock DB.")

                db = MockDB()
                return

        db = firestore.client()

        print("Firestore connected successfully")

    except Exception as e:
        print(f"Firebase Initialization Error: {e}")
        print("Running in offline/mock mode due to connection failure.")

        db = MockDB()


def get_db():
    global db

    if db is None:
        init_db()

    return db


# Mock classes to allow the app to run without a real connection

class MockCursor:
    def __init__(self, data=None):
        self.data = data or []

    def sort(self, *args, **kwargs):
        return self

    def limit(self, *args, **kwargs):
        return self

    def __iter__(self):
        return iter(self.data)

    def __getitem__(self, index):
        return self.data[index]

    def stream(self):
        return self


class MockCollection:
    def __init__(self, name=""):
        self.name = name
        self.store = {}

    def add(self, data):
        import uuid
        new_id = str(uuid.uuid4())
        self.store[new_id] = data
        class MockRef:
            id = new_id
        return None, MockRef()

    def document(self, id):
        collection_store = self.store
        class MockDoc:
            def get(self):
                class Doc:
                    def __init__(self, exists, data):
                        self.exists = exists
                        self.id = id
                        self._data = data
                    def to_dict(self):
                        return self._data
                
                if id in collection_store:
                    return Doc(True, collection_store[id])
                return Doc(False, {})

            def set(self, data, merge=False):
                if merge and id in collection_store:
                    collection_store[id].update(data)
                else:
                    collection_store[id] = data
                return None

            def update(self, data):
                if id in collection_store:
                    collection_store[id].update(data)
                return None

            def delete(self):
                if id in collection_store:
                    del collection_store[id]
                return None

        return MockDoc()

    def where(self, *args):
        return self

    def limit(self, *args):
        return self

    def stream(self):
        docs = []
        class StreamDoc:
            def __init__(self, id, data):
                self.id = id
                self._data = data
            def to_dict(self):
                return self._data
        for k, v in self.store.items():
            docs.append(StreamDoc(k, v))
        return MockCursor(docs)

    def get(self):
        return self.stream()

class MockDB:
    def __init__(self):
        self.collections = {}
        # Pre-populate with admin user to survive backend restarts in mock mode
        admin_email = "amitneduvali@gmail.com"
        self.collection("users").store[admin_email] = {
            "name": "Amith Admin",
            "email": admin_email,
            "password": b"", # Mock password
            "saved_schemes": [],
            "created_at": "2026-07-12T00:00:00Z"
        }

    def collection(self, name):
        if name not in self.collections:
            self.collections[name] = MockCollection(name)
        return self.collections[name]

    def __getattr__(self, name):
        return self.collection(name)