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

if __name__ == "__main__":
    unittest.main()
