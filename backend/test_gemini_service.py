from chatbot.gemini_service import GeminiService
from database.db import init_db

# Initialize DB connection manually
init_db()

service = GeminiService()
response = service.generate_response("i am currently stydying in btech so is there any govt scjemes applicable for me")
print("Response:", response)
