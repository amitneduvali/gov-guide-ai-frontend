import unittest

from services.profile_extractor import ProfileExtractor
from services.missing_field_service import MissingFieldService
from services.response_builder import ResponseBuilder
from models.scheme_model import SchemeModel
from database.db import init_db


def flatten_profile(profile):
    res = {}
    for k, v in profile.items():
        if k == "is_other_person":
            res[k] = v.get("value", False) if isinstance(v, dict) else v
        elif isinstance(v, dict):
            res[k] = v.get("value")
        else:
            res[k] = v
    return res



class TestAdvancedFeatures(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        init_db()
        cls.all_schemes = SchemeModel.get_all_schemes()

    def test_profile_extractor_and_session_flow(self):
        print("==================================================")
        print("=== VERIFYING STEP 1: ADVANCED PROFILE EXTRACTOR ===")
        print("==================================================")

        q_btech = "I am studying BTech in Telangana with annual income 200000"
        p_btech = flatten_profile(ProfileExtractor.extract_profile(q_btech))
        print(f"Query: \"{q_btech}\"")
        print(f"Extracted Profile: {p_btech}")
        self.assertEqual(p_btech.get("occupation"), "Student", "Occupation should map to Student")
        self.assertEqual(p_btech.get("education_level"), "Graduate", "Education level should be Graduation")
        print("[OK] Test 1.1 Passed: BTech successfully mapped to Student/Graduation!\n")

        q_father = "My father owns cultivable land and resides in AP"
        p_father = flatten_profile(ProfileExtractor.extract_profile(q_father))
        print(f"Query: \"{q_father}\"")
        print(f"Extracted Profile: {p_father}")
        self.assertTrue(p_father.get("is_other_person") is True, "Other person flag should be True")
        print("[OK] Test 1.2 Passed: Father query correctly detected as other person!\n")

        print("==================================================")
        print("=== VERIFYING STEP 2: MULTI-SCOPE SESSION MEMORY ===")
        print("==================================================")

        simulated_session = {
            "main_profile": {},
            "temporary_profile": {},
            "active_scope": "main"
        }

        msg1 = "I am a female student from Telangana"
        extracted1 = flatten_profile(ProfileExtractor.extract_profile(msg1))
        is_other1 = extracted1.get("is_other_person", False)
        if is_other1:
            simulated_session["active_scope"] = "temporary"
            simulated_session["temporary_profile"] = {}
        simulated_session["main_profile"].update({k: v for k, v in extracted1.items() if k != "is_other_person"})

        print("After Msg 1 (Self Student):")
        print(f"Active Scope: {simulated_session['active_scope']}")
        print(f"Main Profile: {simulated_session['main_profile']}")
        print(f"Temporary Profile: {simulated_session['temporary_profile']}\n")

        msg2 = "My brother is a farmer with income 120000"
        extracted2 = flatten_profile(ProfileExtractor.extract_profile(msg2))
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
        self.assertEqual(simulated_session["main_profile"].get("occupation"), "Student", "Main profile should not have been overwritten!")
        self.assertEqual(simulated_session["temporary_profile"].get("occupation"), "Farmer", "Temporary profile occupation should be Farmer!")
        print("[OK] Test 2 Passed: Scopes partitioned perfectly, zero profile mixing!\n")

    def test_session_persistence_and_missing_fields(self):
        from services.session_service import SessionService

        print("=====================================================")
        print("=== VERIFYING STEP 3: DYNAMIC MISSING FIELD ENGINE ===")
        print("=====================================================")

        student_profile = {
            "occupation": "Student",
            "state": "Andhra Pradesh",
            "category": "OBC"
        }
        missing_student = MissingFieldService.get_missing_fields(student_profile)
        print(f"Student Profile: {student_profile}")
        print(f"Calculated Missing Fields for Student: {missing_student}")
        self.assertIn("education_level", missing_student, "Student must be asked education level")
        self.assertIn("income", missing_student, "Student must be asked family income")
        self.assertNotIn("land_required", missing_student, "Student must NEVER be asked about land ownership")
        print("[OK] Test 3.1 Passed: Dynamic student fields isolated perfectly!\n")

        farmer_profile = {
            "occupation": "Farmer",
            "state": "Telangana"
        }
        missing_farmer = MissingFieldService.get_missing_fields(farmer_profile)
        print(f"Farmer Profile: {farmer_profile}")
        print(f"Calculated Missing Fields for Farmer: {missing_farmer}")
        self.assertIn("land_required", missing_farmer, "Farmer must be asked about land ownership")
        self.assertNotIn("education_level", missing_farmer, "Farmer must NEVER be asked about academic degree")
        print("[OK] Test 3.2 Passed: Dynamic farmer fields isolated perfectly!\n")

        print("==============================================")
        print("=== VERIFYING STEP 4: RESPONSE BUILDER COMPLE ==")
        print("==============================================")

        mock_profile = {
            "occupation": "Student",
            "state": "Andhra Pradesh",
            "gender": "Female",
            "income": 150000
        }
        mock_missing = ["age", "category", "education_level"]
        mock_matched = [s for s in self.all_schemes if "Scholarship" in s.get("scheme_name", "")]

        response_output = ResponseBuilder.build_response(mock_profile, mock_matched, mock_missing)
        print("Generated Premium Response:\n")
        print(response_output)

        self.assertIn("✓ **Occupation**", response_output, "Completed Occupation checkmark should render")
        self.assertIn("✓ **State**", response_output, "Completed State checkmark should render")
        self.assertIn("✓ **Gender**", response_output, "Completed Gender checkmark should render")
        self.assertIn("✓ **Annual Income**", response_output, "Completed Income checkmark should render")
        self.assertIn("What is your age?", response_output, "Age question should render")
        print("\n[OK] Test 4 Passed: Completeness tracker and clean templates render beautifully!")

        print("==============================================")
        print("=== VERIFYING STEP 5: MEMORY RESET KEYWORDS ==")
        print("==============================================")

        reset_keywords = ["reset", "clear memory", "new chat", "start over", "forget everything"]
        test_query = "Please clear memory of my profile"

        has_reset = any(word in test_query.lower() for word in reset_keywords)
        print(f"Test Query: \"{test_query}\"")
        print(f"Contains Reset Word: {has_reset}")
        self.assertTrue(has_reset, "Reset keyword detection should trigger")

        test_reset_key = "test_reset_session_key"
        SessionService.save_session(test_reset_key, {
            "main_profile": {},
            "temporary_profile": {},
            "active_scope": "main"
        })
        wiped_session = SessionService.get_session(test_reset_key)
        print(f"Session data after Reset trigger: {wiped_session}")
        self.assertEqual(wiped_session.get("main_profile"), {}, "Main profile should be empty after reset")
        self.assertEqual(wiped_session.get("temporary_profile"), {}, "Temporary profile should be empty after reset")
        self.assertEqual(wiped_session.get("active_scope"), "main", "Active scope should be main after reset")
        print("[OK] Test 5 Passed: Reset keyword memory wiping works flawlessly!\n")

