import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
    GROQ_API_KEY = os.getenv("GROQ_API_KEY")
    DEFAULT_PROVIDER = os.getenv("DEFAULT_PROVIDER", "gemini")
    GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    GROQ_MODEL = os.getenv("GROQ_MODEL", "qwen/qwen3.8-27b")
    JWT_SECRET = os.getenv("JWT_SECRET", "default_secret_key")
    FIREBASE_SERVICE_ACCOUNT = os.getenv("FIREBASE_SERVICE_ACCOUNT", "firebase-adminsdk.json")
    PORT = int(os.getenv("PORT", 5000))
    DEBUG = os.getenv("FLASK_ENV") == "development"
    DEBUG_AI_PIPELINE = os.getenv("DEBUG_AI_PIPELINE", "false").lower() == "true"

print("===================================")
print(f"DEBUG_AI_PIPELINE = {Config.DEBUG_AI_PIPELINE}")
print("===================================")
