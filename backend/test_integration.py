from services.profile_extractor import ProfileExtractor
from services.eligibility_service import EligibilityService
from chatbot.gemini_service import GeminiService
from database.db import init_db

# Initialize database connection
init_db()

# Initialize chatbot service
service = GeminiService()

# Simulated user query containing multiple pieces of eligibility criteria
query = "I am a female student from Telangana with family income 120000"
print(f"--- 1. SIMULATING USER QUERY ---")
print(f"Message: \"{query}\"\n")

# 1. Extract profile in Python
extracted_profile = ProfileExtractor.extract_profile(query)
print(f"--- 2. PYTHON PROFILE EXTRACTED ---")
print(f"{extracted_profile}\n")

# 2. Check matched schemes in Python
from models.scheme_model import SchemeModel
all_schemes = SchemeModel.get_all_schemes()
matched = EligibilityService.check_eligibility(extracted_profile, all_schemes)
print(f"--- 3. PYTHON ELIGIBILITY ENGINE RESULTS ---")
print(f"Matched Schemes count: {len(matched)}")
print(f"Eligible Schemes: {[s['scheme_name'] for s in matched]}\n")

# 3. Call chatbot service (uses both under-the-hood)
print(f"--- 4. CALLING INTEGRATED CHATBOT SERVICE ---")
response = service.generate_response(query, extracted_profile)
print(f"Chatbot Response:\n{response}")
