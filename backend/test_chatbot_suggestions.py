import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from chatbot.gemini_service import GeminiService
from database.db import init_db

print("Initializing DB...")
init_db()

service = GeminiService()

prompts = [
    "Scholarships for OBC students",
    "Schemes for farmers",
    "Women startup loans",
    "Skill development programs"
]

for p in prompts:
    print(f"\n========================================\nPROMPT: {p}\n========================================")
    try:
        response = service.generate_response(p)
        print(response)
    except Exception as e:
        print(f"Error: {e}")
