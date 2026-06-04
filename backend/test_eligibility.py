from services.eligibility_service import EligibilityService
from models.scheme_model import SchemeModel
from database.db import init_db

# Initialize database contexts
print("Initializing Firestore database...")
init_db()
schemes = SchemeModel.get_all_schemes()

# Test case 1: Farmer with low income, male, from Telangana
profile_farmer = {
    "income": 100000,
    "gender": "male",
    "occupation": "farmer",
    "state": "Telangana",
    "category": "General",
    "education": "Secondary"
}

# Test case 2: Student with low income, female, from Andhra Pradesh
profile_student = {
    "income": 150000,
    "gender": "female",
    "occupation": "student",
    "state": "Andhra Pradesh",
    "category": "OBC",
    "education": "Intermediate"
}

# Test case 3: High income student (should be rejected for low income schemes)
profile_high_income = {
    "income": 900000,
    "gender": "female",
    "occupation": "student",
    "state": "Telangana",
    "category": "OBC",
    "education": "Intermediate"
}

print("\n=== RUNNING SCORING ENGINE TESTS ===")

# 1. Test Farmer Matching
print("\n--- Evaluating Farmer Profile ---")
matched_farmer = EligibilityService.check_eligibility(profile_farmer, schemes)
print(f"\nFarmer matches ({len(matched_farmer)} schemes found):")
for s in matched_farmer:
    print(f"- {s['scheme_name']}: {s['match_percent']}% Compatibility (Matched on: {s['reasoning']['matched_on']})")

# Kisan Samman Nidhi must be recommended for farmer
farmer_matched_names = [s["scheme_name"] for s in matched_farmer]
assert "Pradhan Mantri Kisan Samman Nidhi" in farmer_matched_names, "Pradhan Mantri Kisan Samman Nidhi should match farmer!"
# Sukanya Samriddhi must NOT match male farmer (gender mismatch)
assert "Sukanya Samriddhi Yojana" not in farmer_matched_names, "Sukanya Samriddhi Yojana must be filtered out for male user!"


# 2. Test Student Matching
print("\n--- Evaluating Student Profile ---")
matched_student = EligibilityService.check_eligibility(profile_student, schemes)
print(f"\nStudent matches ({len(matched_student)} schemes found):")
for s in matched_student:
    print(f"- {s['scheme_name']}: {s['match_percent']}% Compatibility (Matched on: {s['reasoning']['matched_on']})")

student_matched_names = [s["scheme_name"] for s in matched_student]
assert any("PM-YASASVI" in name for name in student_matched_names), "PM YASASVI Scholarship should match student!"
# PM Kisan Samman Nidhi must NOT match student (occupation mismatch)
assert "Pradhan Mantri Kisan Samman Nidhi" not in student_matched_names, "Pradhan Mantri Kisan Samman Nidhi must be filtered out for student!"


# 3. Test High Income Student (Hard Limit Exclusion)
print("\n--- Evaluating High Income Student ---")
matched_high = EligibilityService.check_eligibility(profile_high_income, schemes)
high_matched_names = [s["scheme_name"] for s in matched_high]
# YASASVI income limit is 2.5L, user has 9.0L. Must be filtered out.
assert "PM YASASVI Scholarship" not in high_matched_names, "PM YASASVI Scholarship must exclude high income!"


print("\n=======================================================")
print("[SUCCESS] ALL DETERMINISTIC COMPATIBILITY TESTS PASSED!")
print("=======================================================")
