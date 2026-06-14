import unittest
import json
import sys
import os

# Add backend directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from models.scheme_model import SchemeModel
from chatbot.gemini_service import find_matching_scheme, GeminiService
from config import Config

class TestChatbotRegression(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Force MockDB to avoid connecting to Firestore during unit tests
        import database.db
        database.db.db = database.db.MockDB()

        # Force offline mode for Gemini API so tests are deterministic and run instantly
        Config.GEMINI_API_KEY = None
        cls.all_schemes = SchemeModel.get_all_schemes()
        cls.gemini_service = GeminiService()
        cls.gemini_service.model = None

    def test_scheme_matching_and_routing(self):
        """
        Verify that all 32 schemes can be matched and routed correctly using:
        1. "What is <scheme_name>"
        2. "Tell me about <scheme_name>"
        3. "Explain <scheme_name>"
        4. "<abbreviation>" (if available)
        5. First alias (if available)
        """
        print(f"Loaded {len(self.all_schemes)} schemes for testing.")
        self.assertGreater(len(self.all_schemes), 0, "No schemes loaded!")
        
        for scheme in self.all_schemes:
            name = scheme.get("scheme_name") or scheme.get("title")
            abbreviation = scheme.get("abbreviation")
            aliases = scheme.get("aliases", [])
            
            # Form queries
            queries = [
                f"What is {name}",
                f"Tell me about {name}",
                f"Explain {name}",
                f"{name} scheme",
                f"About {name}"
            ]
            
            if abbreviation:
                queries.append(abbreviation)
                queries.append(f"What is {abbreviation}")
                
            if aliases and len(aliases) > 0:
                first_alias = aliases[0]
                queries.append(first_alias)
                queries.append(f"Tell me about {first_alias}")

            for query in queries:
                with self.subTest(scheme=name, query=query):
                    # 1. Assert scheme matching works
                    matched = find_matching_scheme(query, self.all_schemes)
                    self.assertIsNotNone(matched, f"Failed to match query '{query}' for scheme '{name}'")
                    matched_name = matched.get("scheme_name") or matched.get("title")
                    self.assertIsNotNone(matched_name)
                    
                    # 2. Assert chatbot routing does not enter eligibility mode and returns correct details
                    response_str = self.gemini_service.generate_response(query, None)
                    response = json.loads(response_str)
                    
                    self.assertIn("message", response)
                    self.assertIn("schemes", response)
                    self.assertEqual(len(response["schemes"]), 1, f"Query '{query}' did not return exactly 1 scheme details structure.")
                    
                    scheme_details = response["schemes"][0]
                    self.assertNotEqual(scheme_details["benefits"], "undefined")
                    self.assertNotIn("undefined", response["message"].lower())
                    self.assertNotIn("undefined", scheme_details["benefits"].lower())

    def test_eligibility_bypass_and_explicit_routing(self):
        """
        Verify that eligibility mode is entered only when eligibility triggers are explicitly present.
        """
        # A query without eligibility triggers should NOT enter eligibility mode
        response_str = self.gemini_service.generate_response("what is Ayushman Bharat", None)
        response = json.loads(response_str)
        self.assertEqual(len(response["schemes"]), 1)
        self.assertEqual(response["schemes"][0]["name"], "Ayushman Bharat - Pradhan Mantri Jan Arogya Yojana")

        # A query WITH eligibility triggers and a blank profile should enter eligibility mode,
        # prompting for missing fields, and not containing structured schemes list.
        response_str = self.gemini_service.generate_response("Am I eligible for Ayushman Bharat", None)
        response = json.loads(response_str)
        self.assertNotIn("schemes", response)
        self.assertIn("remaining details", response["message"].lower())

        # A query WITH eligibility triggers and a complete profile should run eligibility check
        # and return the schemes list.
        full_profile = {
            "age": 35,
            "gender": "male",
            "state": "Delhi",
            "occupation": "farmer",
            "income": 20000,
            "category": "General",
            "education_level": "Undergraduate",
            "land_required": "yes"
        }
        response_str = self.gemini_service.generate_response("Am I eligible for PM Kisan", full_profile)
        response = json.loads(response_str)
        self.assertIn("schemes", response)
        self.assertGreater(len(response["schemes"]), 0)

    def test_fuzzy_matching_variations(self):
        """
        Verify that misspelled queries and variations match their expected schemes.
        """
        test_cases = [
            ("pmkisaan", ["PM Kisan", "Pradhan Mantri Kisan"]),
            ("pm kisan", ["PM Kisan", "Pradhan Mantri Kisan"]),
            ("pm-kisan", ["PM Kisan", "Pradhan Mantri Kisan"]),
            ("mudraa", ["Mudra Yojana", "Mudra Loan"]),
            ("mudra", ["Mudra Yojana", "Mudra Loan"]),
            ("inspre scholarship", ["INSPIRE Scholarship", "Innovation in Science Pursuit"]),
            ("inspire scholarship", ["INSPIRE Scholarship", "Innovation in Science Pursuit"]),
            ("ayushmaan", ["Ayushman Bharat"]),
            ("ayushman", ["Ayushman Bharat"]),
            ("yassavi", ["PM YASASVI", "YASASVI"]),
            ("yasasvi", ["PM YASASVI", "YASASVI"])
        ]
        
        for query, expected_substrings in test_cases:
            with self.subTest(query=query):
                matched = find_matching_scheme(query, self.all_schemes)
                self.assertIsNotNone(matched, f"Failed to match fuzzy query '{query}'")
                matched_name = matched.get("scheme_name") or matched.get("title") or ""
                success = any(sub.lower() in matched_name.lower() for sub in expected_substrings)
                self.assertTrue(success, f"Fuzzy query '{query}' matched '{matched_name}', but expected one of {expected_substrings}")

    def test_batch_a_logic_fixes(self):
        """
        Verify the fixes for Batch A:
        1. Intent Routing (Documents, Eligibility, Benefits, Amount)
        2. Greeting Detection
        3. Profile Hallucination Fix
        4. Category Search
        5. Recommendation Engine Fix
        6. Education Memory Extraction and Normalization
        """
        # 1. Intent Routing
        # A. Documents Query
        res_docs = json.loads(self.gemini_service.generate_response("Documents required for PM Kisan", None))
        self.assertIn("schemes", res_docs)
        self.assertEqual(len(res_docs["schemes"]), 1)
        self.assertIn("required documents for", res_docs["message"].lower())
        self.assertNotIn("eligibility criteria", res_docs["message"].lower())
        self.assertNotIn("key benefits", res_docs["message"].lower())
        
        # B. Eligibility Query
        res_elig = json.loads(self.gemini_service.generate_response("Eligibility for Stand Up India", None))
        self.assertIn("schemes", res_elig)
        self.assertEqual(len(res_elig["schemes"]), 1)
        self.assertIn("eligibility criteria for", res_elig["message"].lower())
        self.assertNotIn("key benefits", res_elig["message"].lower())
        self.assertNotIn("required documents", res_elig["message"].lower())
        
        # C. Benefits Query
        res_ben = json.loads(self.gemini_service.generate_response("Benefits of PM Kisan", None))
        self.assertIn("schemes", res_ben)
        self.assertEqual(len(res_ben["schemes"]), 1)
        self.assertIn("benefits of", res_ben["message"].lower())
        self.assertNotIn("eligibility criteria", res_ben["message"].lower())
        self.assertNotIn("required documents", res_ben["message"].lower())
        
        # D. Amount Query
        res_amt = json.loads(self.gemini_service.generate_response("Scholarship amount under Pragati", None))
        self.assertIn("schemes", res_amt)
        self.assertEqual(len(res_amt["schemes"]), 1)
        self.assertIn("amount-related information for", res_amt["message"].lower())
        self.assertIn("50,000", res_amt["message"])
        
        # 2. Greeting Detection
        res_greet = json.loads(self.gemini_service.generate_response("hi", None))
        self.assertIn("Hello! I'm GovGuide AI", res_greet["message"])
        self.assertNotIn("schemes", res_greet)
        
        # 3. Profile Hallucination Fix
        res_empty_profile = json.loads(self.gemini_service.generate_response("Am I eligible for PM Kisan", None))
        self.assertIn("i don't have enough information yet", res_empty_profile["message"].lower())
        self.assertNotIn("based on your profile", res_empty_profile["message"].lower())
        
        # 4. Category Search Fix
        res_farmers = json.loads(self.gemini_service.generate_response("Farmer schemes", None))
        self.assertIn("schemes", res_farmers)
        self.assertEqual(len(res_farmers["schemes"]), 3)
        self.assertNotIn("scheme not found", res_farmers["message"].lower())
        
        res_students = json.loads(self.gemini_service.generate_response("Student schemes", None))
        self.assertIn("schemes", res_students)
        self.assertEqual(len(res_students["schemes"]), 4) # Pragati-diploma, Pragati-degree, central sector, nsp
        
        res_women = json.loads(self.gemini_service.generate_response("Women schemes", None))
        self.assertIn("schemes", res_women)
        self.assertEqual(len(res_women["schemes"]), 3) # Stand Up India, Pragati-diploma, Pragati-degree
        
        # 5. Recommendation Engine Fix
        # Incomplete profile (no occupation/state/income) -> no recommendation in message
        res_incomp = json.loads(self.gemini_service.generate_response("Am I eligible for PM Kisan", {"age": 25}))
        self.assertNotIn("you may qualify for", res_incomp["message"].lower())
        
        # Complete profile -> recommendations present
        full_profile = {"occupation": "Farmer", "state": "Telangana", "income": 50000, "age": 30, "gender": "Male", "land_required": "Yes"}
        res_comp = json.loads(self.gemini_service.generate_response("Am I eligible for PM Kisan", full_profile))
        self.assertIn("schemes", res_comp)
        
        # 6. Education Memory Fix
        from services.profile_extractor import ProfileExtractor
        from services.eligibility_service import EligibilityService
        
        ext_diploma = ProfileExtractor.extract_profile("I am a diploma student")
        self.assertEqual(ext_diploma.get("education_level"), "Diploma")
        self.assertEqual(ext_diploma.get("occupation"), "Student")
        
        norm_diploma = EligibilityService._normalize_profile(ext_diploma)
        self.assertEqual(norm_diploma.get("education"), "diploma")
        
        ext_10 = ProfileExtractor.extract_profile("I passed 10th class")
        self.assertEqual(ext_10.get("education_level"), "10th")
        
        norm_10 = EligibilityService._normalize_profile(ext_10)
        self.assertEqual(norm_10.get("education"), "high school")

        # 7. Greeting contamination test
        # First send: "hi" -> Expected: greeting response
        res1 = json.loads(self.gemini_service.generate_response("hi", None))
        self.assertIn("Hello! I'm GovGuide AI", res1["message"])
        self.assertNotIn("schemes", res1)
        self.assertNotIn("Profile Memory Scopes", res1["message"])
        
        # Then send: "What documents are required for PM Kisan?" -> Expected: documents only, no greeting, no recommendations, no profile memory scopes
        res2 = json.loads(self.gemini_service.generate_response("What documents are required for PM Kisan?", None))
        self.assertIn("required documents for", res2["message"].lower())
        self.assertNotIn("Hello! I'm GovGuide AI", res2["message"])
        self.assertNotIn("Profile Memory Scopes", res2["message"])
        self.assertIn("schemes", res2)
        self.assertEqual(len(res2["schemes"]), 1)

if __name__ == "__main__":
    unittest.main()
