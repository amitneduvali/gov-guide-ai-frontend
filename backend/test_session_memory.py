from services.profile_extractor import ProfileExtractor
from services.eligibility_service import EligibilityService

# Simulated session tracking
simulated_sessions = {}
session_key = "test_user_session_123"

# Simulated sequence of 3 chat messages from the same user
chat_sequence = [
    "I am a student",
    "I am a female residing in Telangana",
    "My family's annual income is 150000"
]

print("--- STARTING SESSION MEMORY SIMULATION ---")

for idx, msg in enumerate(chat_sequence, 1):
    print(f"\n[Message {idx}]: \"{msg}\"")
    
    # 1. Extract details from current message
    current_profile = ProfileExtractor.extract_profile(msg)
    print(f"  Extracted from current message: {current_profile}")
    
    # 2. Retrieve history and merge
    existing_profile = simulated_sessions.get(session_key, {})
    merged_profile = {
        **existing_profile,
        **current_profile
    }
    
    # 3. Save back
    simulated_sessions[session_key] = merged_profile
    print(f"  Accumulated Session Memory: {merged_profile}")

print("\n--- FINAL ELIGIBILITY CHECK WITH ACCUMULATED PROFILE ---")
from models.scheme_model import SchemeModel
from database.db import init_db

init_db()
all_schemes = SchemeModel.get_all_schemes()
final_profile = simulated_sessions[session_key]

matched = EligibilityService.check_eligibility(final_profile, all_schemes)
print(f"Final profile is student, female, from Telangana, income 150,000.")
print(f"Matched Schemes: {[s['scheme_name'] for s in matched]}")
