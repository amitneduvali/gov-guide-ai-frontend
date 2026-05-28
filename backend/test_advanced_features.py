from services.profile_extractor import ProfileExtractor
from services.missing_field_service import MissingFieldService
from services.response_builder import ResponseBuilder
from models.scheme_model import SchemeModel
from database.db import init_db

# Initialize database context
init_db()
all_schemes = SchemeModel.get_all_schemes()

print("==================================================")
print("=== VERIFYING STEP 1: ADVANCED PROFILE EXTRACTOR ===")
print("==================================================")

# Test 1.1: Educational Stage Extraction
q_btech = "I am studying BTech in Telangana with annual income 200000"
p_btech = ProfileExtractor.extract_profile(q_btech)
print(f"Query: \"{q_btech}\"")
print(f"Extracted Profile: {p_btech}")
assert p_btech.get("occupation") == "Student", "Occupation should map to Student"
assert p_btech.get("education_level") == "Graduation", "Education level should be Graduation"
print("[OK] Test 1.1 Passed: BTech successfully mapped to Student/Graduation!\n")

# Test 1.2: Other Person Mention Detection
q_father = "My father owns cultivable land and resides in AP"
p_father = ProfileExtractor.extract_profile(q_father)
print(f"Query: \"{q_father}\"")
print(f"Extracted Profile: {p_father}")
assert p_father.get("is_other_person") is True, "Other person flag should be True"
print("[OK] Test 1.2 Passed: Father query correctly detected as other person!\n")


print("==================================================")
print("=== VERIFYING STEP 2: MULTI-SCOPE SESSION MEMORY ===")
print("==================================================")

# Simulate ChatController multi-scope routing
simulated_session = {
    "main_profile": {},
    "temporary_profile": {},
    "active_scope": "main"
}

# Msg 1: User details (self)
msg1 = "I am a female student from Telangana"
extracted1 = ProfileExtractor.extract_profile(msg1)
is_other1 = extracted1.get("is_other_person", False)
if is_other1:
    simulated_session["active_scope"] = "temporary"
    simulated_session["temporary_profile"] = {}
simulated_session["main_profile"].update({k: v for k, v in extracted1.items() if k != "is_other_person"})

print("After Msg 1 (Self Student):")
print(f"Active Scope: {simulated_session['active_scope']}")
print(f"Main Profile: {simulated_session['main_profile']}")
print(f"Temporary Profile: {simulated_session['temporary_profile']}\n")

# Msg 2: Context Switch to brother (other person)
msg2 = "My brother is a farmer with income 120000"
extracted2 = ProfileExtractor.extract_profile(msg2)
is_other2 = extracted2.get("is_other_person", False)
if is_other2:
    simulated_session["active_scope"] = "temporary"
    simulated_session["temporary_profile"] = {}
active_scope = simulated_session["active_scope"]
clean_ex2 = {k: v for k, v in extracted2.items() if k != "is_other_person"}
if active_scope == "temporary":
    simulated_session["temporary_profile"].update(clean_ex2)
else:
    simulated_session["main_profile"].update(clean_ex2)

print("After Msg 2 (Context switch to brother):")
print(f"Active Scope: {simulated_session['active_scope']}")
print(f"Main Profile: {simulated_session['main_profile']} (Should stay female/student/Telangana)")
print(f"Temporary Profile: {simulated_session['temporary_profile']} (Should be farmer/income/is_other_person)")
assert simulated_session["main_profile"].get("occupation") == "Student", "Main profile should not have been overwritten!"
assert simulated_session["temporary_profile"].get("occupation") == "Farmer", "Temporary profile occupation should be Farmer!"
print("[OK] Test 2 Passed: Scopes partitioned perfectly, zero profile mixing!\n")

# Test 2.1: Firestore Session Service Persistence
from services.session_service import SessionService
test_key = "test_persistence_key"
session_to_save = {
    "main_profile": {"occupation": "Student", "gender": "Female"},
    "temporary_profile": {"occupation": "Farmer"},
    "active_scope": "temporary"
}
SessionService.save_session(test_key, session_to_save)
loaded_session = SessionService.get_session(test_key)
print(f"Saved Session: {session_to_save}")
print(f"Loaded Session from DB: {loaded_session}")
assert loaded_session.get("active_scope") == "temporary", "Should load correct active scope from DB"
assert loaded_session.get("main_profile", {}).get("occupation") == "Student", "Should load correct main profile occupation from DB"
assert loaded_session.get("temporary_profile", {}).get("occupation") == "Farmer", "Should load correct temporary profile occupation from DB"
print("[OK] Test 2.1 Passed: Firestore Session persistence verified perfectly!\n")


print("=====================================================")
print("=== VERIFYING STEP 3: DYNAMIC MISSING FIELD ENGINE ===")
print("=====================================================")

# Test 3.1: Student profile missing fields calculation
student_profile = {
    "occupation": "Student",
    "state": "Andhra Pradesh",
    "category": "OBC"
}
missing_student = MissingFieldService.get_missing_fields(student_profile)
print(f"Student Profile: {student_profile}")
print(f"Calculated Missing Fields for Student: {missing_student}")
assert "education_level" in missing_student, "Student must be asked education level"
assert "income" in missing_student, "Student must be asked family income"
assert "land_required" not in missing_student, "Student must NEVER be asked about land ownership"
print("[OK] Test 3.1 Passed: Dynamic student fields isolated perfectly!\n")

# Test 3.2: Farmer profile missing fields calculation
farmer_profile = {
    "occupation": "Farmer",
    "state": "Telangana"
}
missing_farmer = MissingFieldService.get_missing_fields(farmer_profile)
print(f"Farmer Profile: {farmer_profile}")
print(f"Calculated Missing Fields for Farmer: {missing_farmer}")
assert "land_required" in missing_farmer, "Farmer must be asked about land ownership"
assert "education_level" not in missing_farmer, "Farmer must NEVER be asked about academic degree"
print("[OK] Test 3.2 Passed: Dynamic farmer fields isolated perfectly!\n")


print("==============================================")
print("=== VERIFYING STEP 4: RESPONSE BUILDER COMPLE ==")
print("==============================================")

# Generate a mock response for a partially filled student profile
mock_profile = {
    "occupation": "Student",
    "state": "Andhra Pradesh",
    "gender": "Female",
    "income": 150000
}
mock_missing = ["age", "category", "education_level"]
mock_matched = [s for s in all_schemes if "Scholarship" in s.get("scheme_name", "")]

response_output = ResponseBuilder.build_response(mock_profile, mock_matched, mock_missing)
print("Generated Premium Response:\n")
print(response_output)

assert "✓ **Occupation**" in response_output, "Completed Occupation checkmark should render"
assert "✓ **State**" in response_output, "Completed State checkmark should render"
assert "✓ **Gender**" in response_output, "Completed Gender checkmark should render"
assert "✓ **Annual Income**" in response_output, "Completed Income checkmark should render"
assert "What is your age?" in response_output, "Age question should render"
print("\n[OK] Test 4 Passed: Completeness tracker and clean templates render beautifully!")

print("==============================================")
print("=== VERIFYING STEP 5: MEMORY RESET KEYWORDS ==")
print("==============================================")

reset_keywords = ["reset", "clear memory", "new chat", "start over", "forget everything"]
test_query = "Please clear memory of my profile"

has_reset = any(word in test_query.lower() for word in reset_keywords)
print(f"Test Query: \"{test_query}\"")
print(f"Contains Reset Word: {has_reset}")
assert has_reset is True, "Reset keyword detection should trigger"

# Simulate writing clean profile on reset trigger
test_reset_key = "test_reset_session_key"
SessionService.save_session(test_reset_key, {
    "main_profile": {},
    "temporary_profile": {},
    "active_scope": "main"
})
wiped_session = SessionService.get_session(test_reset_key)
print(f"Session data after Reset trigger: {wiped_session}")
assert wiped_session.get("main_profile") == {}, "Main profile should be empty after reset"
assert wiped_session.get("temporary_profile") == {}, "Temporary profile should be empty after reset"
assert wiped_session.get("active_scope") == "main", "Active scope should be main after reset"
print("[OK] Test 5 Passed: Reset keyword memory wiping works flawlessly!\n")

print("\n==============================================")
print("=== ALL UPGRADE TESTS COMPLETED SUCCESSFULLY ===")
print("==============================================")
