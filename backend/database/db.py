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
    def add(self, data):
        class MockRef:
            id = "mock_id_123"

        return None, MockRef()

    def document(self, id):
        class MockDoc:
            def get(self):
                class Doc:
                    exists = False

                    def to_dict(self):
                        return {}

                return Doc()

            def set(self, data):
                return None

            def update(self, data):
                return None

            def delete(self):
                return None

        return MockDoc()

    def where(self, *args):
        return self

    def limit(self, *args):
        return self

    def stream(self):
        return MockCursor()

    def get(self):
        return MockCursor()


class MockDB:
    def collection(self, name):
        return MockCollection()

    def __getattr__(self, name):
        return self.collection(name)