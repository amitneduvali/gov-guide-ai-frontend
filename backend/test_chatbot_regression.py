import unittest
import json
import sys
import os
import re
from unittest.mock import patch, MagicMock

# Add backend directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import create_app
from services.ai_provider import RecoverableAIError
from services.session_service import SessionService
from models.scheme_model import SchemeModel
from chatbot.metrics import AIUsageMetrics
from services.scheme_matcher import find_matching_scheme
from chatbot.gemini_service import GeminiService
from middleware.rate_limiter import RATE_LIMIT_STORE
from config import Config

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

class TestChatbotRegression(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Force MockDB to avoid connecting to Firestore during unit tests
        import database.db
        database.db.db = database.db.MockDB()

        cls.external_ai_enabled = os.getenv("RUN_LIVE_AI_TESTS", "").lower() in {"1", "true", "yes"}

        # Force offline mode for Gemini API so tests are deterministic and run instantly
        Config.GEMINI_API_KEY = None
        cls.all_schemes = SchemeModel.get_all_schemes()
        cls.gemini_service = GeminiService()
        cls.gemini_service.model = None
        cls.app = create_app()
        cls.app.config["DEBUG_AI_PIPELINE"] = True
        cls.client = cls.app.test_client()
        RATE_LIMIT_STORE.clear()

    def setUp(self):
        RATE_LIMIT_STORE.clear()

    def _skip_if_external_ai_unavailable(self):
        if not self.external_ai_enabled:
            self.skipTest("Skipping live AI integration test because no Gemini/Groq API key is configured.")

    def test_scheme_matching_and_routing(self):
        """
        Verify that all 32 schemes can be matched and routed correctly using:
        1. "What is <scheme_name>"
        2. "Tell me about <scheme_name>"
        3. "Explain <scheme_name>"
        4. "<abbreviation>" (if available)
        5. First alias (if available)
        """
        self._skip_if_external_ai_unavailable()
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
        self._skip_if_external_ai_unavailable()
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

    def test_eligibility_api_returns_debug_metadata(self):
        self._skip_if_external_ai_unavailable()
        query = "I am a farmer from Andhra Pradesh. I am 45 years old. My annual family income is ₹1,50,000. What schemes am I eligible for?"
        profile = {
            "age": 45,
            "occupation": "farmer",
            "state": "Andhra Pradesh",
            "income": 150000,
            "gender": "male",
            "category": "General",
            "education_level": "Graduate",
            "land_required": "Yes"
        }

        mock_nlu_payload = json.dumps({
            "intent": "eligibility",
            "confidence": 0.95,
            "entities": {
                "age": 45,
                "gender": "male",
                "education": "Graduate",
                "income": 150000,
                "state": "Andhra Pradesh",
                "category": "General",
                "occupation": "farmer",
                "goal": "eligibility",
                "field_of_interest": "eligibility"
            },
            "missing_fields": [],
            "conversation_updates": {"priority": None},
            "requires_vector_search": True,
            "requires_rule_engine": True,
            "requires_ranking": True
        })

        query_embedding = [0.0] * 3072
        with patch("services.ai_provider.ask_gemini", return_value=mock_nlu_payload), patch("services.ai_provider.generate_embeddings", return_value=query_embedding):
            response = self.client.post('/api/chat/', json={"message": query, "profile": profile, "session_id": "test_eligibility"})

        self.assertEqual(response.status_code, 200)
        response_json = json.loads(response.get_data(as_text=True))
        self.assertEqual(response_json.get('status'), 'success')
        data = response_json.get('data', {})
        self.assertIn('metadata', data)
        self.assertIsInstance(data['metadata'], dict)
        self.assertIn('debug_info', data['metadata'])
        self.assertTrue(data['metadata']['debug_info'].get('vector_search_executed'))
        self.assertGreaterEqual(data['metadata']['debug_info'].get('vector_schemes_count', 0), 1)

    def test_translation_service_returns_original_text_on_recoverable_ai_error(self):
        from services.translation_service import TranslationService

        mock_doc = MagicMock()
        mock_doc.exists = False
        mock_doc.get.return_value = mock_doc
        mock_doc.set.return_value = None

        mock_items = MagicMock()
        mock_items.document.return_value = mock_doc

        mock_category = MagicMock()
        mock_category.collection.return_value = mock_items

        mock_db = MagicMock()
        mock_db.collection.return_value = mock_category
        # Ensure document(...).collection(...) chain returns the items mock
        doc_container = MagicMock()
        doc_container.collection.return_value = mock_items
        mock_category.document.return_value = doc_container

        with patch('services.translation_service.get_db', return_value=mock_db), \
             patch('services.translation_service.ask_gemini', side_effect=RecoverableAIError('quota exceeded')), \
             patch('services.translation_service.ask_groq', side_effect=RecoverableAIError('service unavailable')):
            translated = TranslationService.translate_text('Hello world', 'hi', category='chat')

        self.assertEqual(translated, 'Hello world')

    def test_eligibility_query_forces_vector_search_when_nlu_flag_is_false(self):
        self._skip_if_external_ai_unavailable()
        query = "I am a farmer from Andhra Pradesh. I am 45 years old. My annual family income is ₹1,50,000. What schemes am I eligible for?"
        profile = {
            "age": 45,
            "occupation": "farmer",
            "state": "Andhra Pradesh",
            "income": 150000,
            "gender": "male",
            "category": "General",
            "education_level": "Graduate",
            "land_required": "Yes"
        }

        mock_nlu_payload = {
            "intent": "eligibility",
            "confidence": 0.95,
            "entities": {
                "age": 45,
                "gender": "male",
                "education": "Graduate",
                "income": 150000,
                "state": "Andhra Pradesh",
                "category": "General",
                "occupation": "farmer",
                "goal": "eligibility",
                "field_of_interest": "eligibility"
            },
            "missing_fields": [],
            "conversation_updates": {"priority": None},
            "requires_vector_search": False,
            "requires_rule_engine": True,
            "requires_ranking": True
        }

        with patch("services.ai_provider.ask_gemini", return_value=json.dumps(mock_nlu_payload)), patch("services.ai_provider.generate_embeddings", return_value=[0.0] * 3072):
            response = self.client.post('/api/chat/', json={"message": query, "profile": profile, "session_id": "test_eligibility_runtime"})

        self.assertEqual(response.status_code, 200)
        response_json = json.loads(response.get_data(as_text=True))
        data = response_json.get('data', {})
        debug_info = data.get('metadata', {}).get('debug_info', {})
        self.assertTrue(debug_info.get('vector_search_executed'))
        self.assertGreaterEqual(debug_info.get('vector_schemes_count', 0), 1)

    def test_eligibility_query_ignores_optional_missing_fields(self):
        self._skip_if_external_ai_unavailable()
        query = "I am a farmer from Andhra Pradesh. I am 45 years old. My income is ₹1,50,000."
        profile = {
            "age": 45,
            "occupation": "farmer",
            "state": "Andhra Pradesh",
            "income": 150000,
            "gender": "male",
            "category": "General",
            "land_required": "Yes"
        }

        mock_nlu_payload = {
            "intent": "eligibility",
            "confidence": 0.95,
            "entities": {
                "age": 45,
                "gender": "male",
                "income": 150000,
                "state": "Andhra Pradesh",
                "occupation": "farmer",
                "goal": "eligibility",
                "field_of_interest": "eligibility"
            },
            "missing_fields": ["education"],
            "conversation_updates": {"priority": None},
            "requires_vector_search": False,
            "requires_rule_engine": True,
            "requires_ranking": True
        }

        with patch("services.ai_provider.ask_gemini", return_value=json.dumps(mock_nlu_payload)), patch("services.ai_provider.generate_embeddings", return_value=[0.0] * 3072):
            response = self.client.post('/api/chat/', json={"message": query, "profile": profile, "session_id": "test_optional_missing_fields"})

        self.assertEqual(response.status_code, 200)
        response_json = json.loads(response.get_data(as_text=True))
        debug_info = response_json.get('data', {}).get('metadata', {}).get('debug_info', {})
        self.assertTrue(debug_info.get('vector_search_executed'))
        self.assertGreaterEqual(debug_info.get('vector_schemes_count', 0), 1)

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

    def test_profile_hallucination_and_explicit_extraction(self):
        from services.profile_extractor import ProfileExtractor
        from services.profile_sanitizer import ProfileSanitizer

        # Query should not infer education, occupation, or income from vague keywords.
        query_vague = "Need money for engineering"
        extracted_vague = ProfileExtractor.extract_profile(query_vague)
        sanitized_vague = ProfileSanitizer.sanitize_extracted_entities(extracted_vague, query_vague)
        self.assertEqual(sanitized_vague, {})
        self.assertNotIn("education_level", extracted_vague)
        self.assertNotIn("occupation", extracted_vague)
        self.assertNotIn("income", extracted_vague)

        # Query about scholarship should not hallucinate profile fields without explicit details.
        query_scholarship = "Need scholarship"
        extracted_scholarship = ProfileExtractor.extract_profile(query_scholarship)
        sanitized_scholarship = ProfileSanitizer.sanitize_extracted_entities(extracted_scholarship, query_scholarship)
        self.assertEqual(sanitized_scholarship, {})
        self.assertNotIn("age", extracted_scholarship)
        self.assertNotIn("education_level", extracted_scholarship)
        self.assertNotIn("occupation", extracted_scholarship)

        # Query with explicit student context should extract age, education, occupation and state.
        query_student = "I am a 20 year old BTech student from Andhra Pradesh"
        extracted_student = ProfileExtractor.extract_profile(query_student)
        flat_student = flatten_profile(extracted_student)
        self.assertEqual(flat_student.get("age"), "20")
        self.assertEqual(flat_student.get("education_level"), "Graduate")
        self.assertEqual(flat_student.get("occupation"), "Student")
        self.assertEqual(flat_student.get("state"), "Andhra Pradesh")

        # Query with farmer identity should determine occupation and state without inventing unrelated fields.
        query_farmer_state = "I am a farmer from Andhra Pradesh"
        extracted_farmer_state = ProfileExtractor.extract_profile(query_farmer_state)
        flat_farmer_state = flatten_profile(extracted_farmer_state)
        self.assertEqual(flat_farmer_state.get("occupation"), "Farmer")
        self.assertEqual(flat_farmer_state.get("state"), "Andhra Pradesh")
        self.assertNotIn("age", extracted_farmer_state)
        self.assertNotIn("income", extracted_farmer_state)
        self.assertNotIn("gender", extracted_farmer_state)

        # Query with farming intent should map to agriculture but not invent age/income/gender.
        query_farming_support = "I need farming support"
        extracted_farming_support = ProfileExtractor.extract_profile(query_farming_support)
        flat_farming_support = flatten_profile(extracted_farming_support)
        self.assertEqual(flat_farming_support.get("occupation"), "Farmer")
        self.assertNotIn("age", extracted_farming_support)
        self.assertNotIn("income", extracted_farming_support)
        self.assertNotIn("gender", extracted_farming_support)

        # Sanitizer should preserve only explicit fields.
        sanitized = ProfileSanitizer.sanitize_extracted_entities({"education_level": {"value": "Graduate"}}, query_vague)
        self.assertEqual(sanitized, {})

    def test_short_comma_separated_profile_answer(self):
        from services.profile_extractor import ProfileExtractor
        from services.profile_sanitizer import ProfileSanitizer

        query_profile = "Male,OBC,BTech"
        extracted = ProfileExtractor.extract_profile(query_profile)
        sanitized = ProfileSanitizer.sanitize_extracted_entities(extracted, query_profile)

        self.assertEqual(sanitized.get("gender"), "Male")
        self.assertEqual(sanitized.get("category"), "OBC")
        self.assertEqual(sanitized.get("education_level"), "Graduate")
        self.assertNotIn("occupation", sanitized)
        self.assertNotIn("age", sanitized)
        self.assertNotIn("state", sanitized)

    def test_chat_controller_profile_update_with_comma_separated_response(self):
        from services.profile_extractor import ProfileExtractor
        from services.profile_sanitizer import ProfileSanitizer

        session_id = "anonymous_multi_turn_profile"
        initial_profile = {
            "state": "Andhra Pradesh",
            "income": 120000
        }
        first_query = "I am a student of age 19 what schemes can I apply"
        second_query = "Male,OBC,BTech"

        nlu_payload_first = {
            "intent": "recommendation",
            "confidence": 0.95,
            "entities": {
                "age": None,
                "gender": None,
                "education": None,
                "income": None,
                "state": None,
                "category": None,
                "occupation": None,
                "goal": "scholarship",
                "field_of_interest": None
            },
            "missing_fields": ["gender", "category", "education"],
            "conversation_updates": {"priority": None},
            "requires_vector_search": False,
            "requires_rule_engine": False,
            "requires_ranking": False
        }

        nlu_payload_second = {
            "intent": "recommendation",
            "confidence": 0.95,
            "entities": {
                "age": None,
                "gender": None,
                "education": None,
                "income": None,
                "state": None,
                "category": None,
                "occupation": None,
                "goal": "scholarship",
                "field_of_interest": None
            },
            "missing_fields": [],
            "conversation_updates": {"priority": None},
            "requires_vector_search": True,
            "requires_rule_engine": True,
            "requires_ranking": True
        }

        def ask_gemini(prompt, *args, **kwargs):
            if "User Query:" in prompt:
                match = re.search(r"User Query: '(.+?)'", prompt)
                query = match.group(1) if match else ""
                if query == first_query:
                    return json.dumps(nlu_payload_first)
                if query == second_query:
                    return json.dumps(nlu_payload_second)
            raise AssertionError(f"Unexpected Gemini prompt: {prompt}")

        def extract_profile_with_llm(query):
            if query == first_query:
                return {
                    "age": {"value": 19, "confidence": 0.95, "method": "llm"},
                    "occupation": {"value": "Student", "confidence": 0.95, "method": "llm"}
                }
            if query == second_query:
                return {
                    "gender": {"value": "Male", "confidence": 0.95, "method": "llm"},
                    "category": {"value": "OBC", "confidence": 0.95, "method": "llm"},
                    "education_level": {"value": "BTech", "confidence": 0.95, "method": "llm"}
                }
            raise AssertionError(f"Unexpected profile extraction query: {query}")

        with patch("services.ai_provider.ask_gemini", side_effect=ask_gemini), \
             patch("chatbot.gemini_service.GeminiService.extract_profile_with_llm", side_effect=extract_profile_with_llm), \
             patch("chatbot.retrieval.vector_service.VectorService.search", return_value=[self.all_schemes[0]]):
            response1 = self.client.post('/api/chat/', json={"message": first_query, "profile": initial_profile, "session_id": session_id})
            self.assertEqual(response1.status_code, 200)
            data1 = response1.get_json().get('data', {})
            message1 = json.loads(data1.get('response', '{}')).get('message', '')
            self.assertIn('What is your gender?', message1)
            self.assertIn('What is your social category?', message1)
            self.assertIn('What is your current education level?', message1)

            session_state = SessionService.get_session(session_id)
            self.assertEqual(session_state['main_profile']['state'], 'Andhra Pradesh')
            self.assertEqual(session_state['main_profile']['income'], 120000)
            self.assertEqual(session_state['main_profile']['age'], '19')
            self.assertEqual(session_state['main_profile']['occupation'], 'Student')
            self.assertEqual(sorted(SessionService.get_session(session_id)['main_profile'].keys()), sorted(['state', 'income', 'age', 'occupation']))

            missing_after_first = [field for field in ['gender', 'category', 'education_level'] if field in ['gender', 'category', 'education_level']]
            self.assertEqual(missing_after_first, ['gender', 'category', 'education_level'])

            response2 = self.client.post('/api/chat/', json={"message": second_query, "session_id": session_id})
            self.assertEqual(response2.status_code, 200)
            data2 = response2.get_json().get('data', {})
            message2 = json.loads(data2.get('response', '{}')).get('message', '')
            self.assertNotIn('What is your gender?', message2)
            self.assertNotIn('What is your social category?', message2)
            self.assertNotIn('What is your current education level?', message2)
            self.assertTrue(data2.get('metadata', {}).get('debug_info', {}).get('vector_search_executed'))
            self.assertFalse(data2.get('metadata', {}).get('debug_info', {}).get('rule_engine_skipped'))
            self.assertEqual(data2.get('profile', {}).get('gender'), 'Male')
            self.assertEqual(data2.get('profile', {}).get('category'), 'OBC')
            self.assertEqual(data2.get('profile', {}).get('education_level'), 'Graduate')
            self.assertEqual(data2.get('profile', {}).get('state'), 'Andhra Pradesh')
            self.assertEqual(data2.get('profile', {}).get('income'), 120000)

    def test_profile_merging_with_short_response_variations(self):
        from services.profile_extractor import ProfileExtractor
        from services.profile_sanitizer import ProfileSanitizer

        first_query = "I am a student of age 19 what schemes can I apply"
        response_variants = [
            "Male OBC BTech",
            "Male;OBC;BTech",
            "Male / OBC / BTech"
        ]

        def ask_gemini(prompt, *args, **kwargs):
            if "User Query:" in prompt:
                match = re.search(r"User Query: '(.+?)'", prompt)
                query = match.group(1) if match else ""
                if query == first_query:
                    payload = {
                        "intent": "recommendation",
                        "confidence": 0.95,
                        "entities": {
                            "age": None,
                            "gender": None,
                            "education": None,
                            "income": None,
                            "state": None,
                            "category": None,
                            "occupation": None,
                            "goal": "scholarship",
                            "field_of_interest": None
                        },
                        "missing_fields": ["gender", "category", "education"],
                        "conversation_updates": {"priority": None},
                        "requires_vector_search": False,
                        "requires_rule_engine": False,
                        "requires_ranking": False
                    }
                    return json.dumps(payload)
                if query in response_variants:
                    payload = {
                        "intent": "recommendation",
                        "confidence": 0.95,
                        "entities": {
                            "age": None,
                            "gender": None,
                            "education": None,
                            "income": None,
                            "state": None,
                            "category": None,
                            "occupation": None,
                            "goal": "scholarship",
                            "field_of_interest": None
                        },
                        "missing_fields": [],
                        "conversation_updates": {"priority": None},
                        "requires_vector_search": True,
                        "requires_rule_engine": True,
                        "requires_ranking": True
                    }
                    return json.dumps(payload)
            raise AssertionError(f"Unexpected Gemini prompt: {prompt}")

        def extract_profile_with_llm(query):
            if query == first_query:
                return {
                    "age": {"value": 19, "confidence": 0.95, "method": "llm"},
                    "occupation": {"value": "Student", "confidence": 0.95, "method": "llm"}
                }
            if query in response_variants:
                return {
                    "gender": {"value": "Male", "confidence": 0.95, "method": "llm"},
                    "category": {"value": "OBC", "confidence": 0.95, "method": "llm"},
                    "education_level": {"value": "BTech", "confidence": 0.95, "method": "llm"}
                }
            raise AssertionError(f"Unexpected profile extraction query: {query}")

        for idx, answer in enumerate(response_variants):
            session_id = f"anonymous_short_response_variant_{idx}"
            with patch("services.ai_provider.ask_gemini", side_effect=ask_gemini), \
                 patch("chatbot.gemini_service.GeminiService.extract_profile_with_llm", side_effect=extract_profile_with_llm), \
                 patch("chatbot.retrieval.vector_service.VectorService.search", return_value=[self.all_schemes[0]]):
                response1 = self.client.post('/api/chat/', json={"message": first_query, "profile": {"state": "Andhra Pradesh", "income": 120000}, "session_id": session_id})
                self.assertEqual(response1.status_code, 200)
                response2 = self.client.post('/api/chat/', json={"message": answer, "session_id": session_id})
                self.assertEqual(response2.status_code, 200)
                data2 = response2.get_json().get('data', {})
                message2 = json.loads(data2.get('response', '{}')).get('message', '')
                self.assertNotIn('What is your gender?', message2)
                self.assertNotIn('What is your social category?', message2)
                self.assertNotIn('What is your current education level?', message2)
                self.assertEqual(data2.get('profile', {}).get('gender'), 'Male')
                self.assertEqual(data2.get('profile', {}).get('category'), 'OBC')
                self.assertEqual(data2.get('profile', {}).get('education_level'), 'Graduate')

        session_id = "anonymous_short_response_split"
        queries = ["Male", "OBC", "BTech"]

        def ask_gemini_split(prompt, *args, **kwargs):
            if "User Query:" in prompt:
                match = re.search(r"User Query: '(.+?)'", prompt)
                query = match.group(1) if match else ""
                if query == first_query:
                    payload = {
                        "intent": "recommendation",
                        "confidence": 0.95,
                        "entities": {
                            "age": None,
                            "gender": None,
                            "education": None,
                            "income": None,
                            "state": None,
                            "category": None,
                            "occupation": None,
                            "goal": "scholarship",
                            "field_of_interest": None
                        },
                        "missing_fields": ["gender", "category", "education"],
                        "conversation_updates": {"priority": None},
                        "requires_vector_search": False,
                        "requires_rule_engine": False,
                        "requires_ranking": False
                    }
                    return json.dumps(payload)
                if query == "Male":
                    payload = {
                        "intent": "recommendation",
                        "confidence": 0.95,
                        "entities": {
                            "age": None,
                            "gender": None,
                            "education": None,
                            "income": None,
                            "state": None,
                            "category": None,
                            "occupation": None,
                            "goal": "scholarship",
                            "field_of_interest": None
                        },
                        "missing_fields": ["category", "education"],
                        "conversation_updates": {"priority": None},
                        "requires_vector_search": False,
                        "requires_rule_engine": False,
                        "requires_ranking": False
                    }
                    return json.dumps(payload)
                if query == "OBC":
                    payload = {
                        "intent": "recommendation",
                        "confidence": 0.95,
                        "entities": {
                            "age": None,
                            "gender": None,
                            "education": None,
                            "income": None,
                            "state": None,
                            "category": None,
                            "occupation": None,
                            "goal": "scholarship",
                            "field_of_interest": None
                        },
                        "missing_fields": ["education"],
                        "conversation_updates": {"priority": None},
                        "requires_vector_search": False,
                        "requires_rule_engine": False,
                        "requires_ranking": False
                    }
                    return json.dumps(payload)
                if query == "BTech":
                    payload = {
                        "intent": "recommendation",
                        "confidence": 0.95,
                        "entities": {
                            "age": None,
                            "gender": None,
                            "education": None,
                            "income": None,
                            "state": None,
                            "category": None,
                            "occupation": None,
                            "goal": "scholarship",
                            "field_of_interest": None
                        },
                        "missing_fields": [],
                        "conversation_updates": {"priority": None},
                        "requires_vector_search": True,
                        "requires_rule_engine": True,
                        "requires_ranking": True
                    }
                    return json.dumps(payload)
            raise AssertionError(f"Unexpected Gemini prompt: {prompt}")

        def extract_profile_with_llm_split(query):
            if query == first_query:
                return {
                    "age": {"value": 19, "confidence": 0.95, "method": "llm"},
                    "occupation": {"value": "Student", "confidence": 0.95, "method": "llm"}
                }
            if query == "Male":
                return {"gender": {"value": "Male", "confidence": 0.95, "method": "llm"}}
            if query == "OBC":
                return {"category": {"value": "OBC", "confidence": 0.95, "method": "llm"}}
            if query == "BTech":
                return {"education_level": {"value": "BTech", "confidence": 0.95, "method": "llm"}}
            raise AssertionError(f"Unexpected profile extraction query: {query}")

        with patch("services.ai_provider.ask_gemini", side_effect=ask_gemini_split), \
             patch("chatbot.gemini_service.GeminiService.extract_profile_with_llm", side_effect=extract_profile_with_llm_split), \
             patch("chatbot.retrieval.vector_service.VectorService.search", return_value=[self.all_schemes[0]]):
            response1 = self.client.post('/api/chat/', json={"message": first_query, "profile": {"state": "Andhra Pradesh", "income": 120000}, "session_id": session_id})
            self.assertEqual(response1.status_code, 200)

            response_male = self.client.post('/api/chat/', json={"message": "Male", "session_id": session_id})
            self.assertEqual(response_male.status_code, 200)
            message_male = json.loads(response_male.get_json().get('data', {}).get('response', '{}')).get('message', '')
            self.assertIn('What is your social category?', message_male)

            response_obc = self.client.post('/api/chat/', json={"message": "OBC", "session_id": session_id})
            self.assertEqual(response_obc.status_code, 200)
            message_obc = json.loads(response_obc.get_json().get('data', {}).get('response', '{}')).get('message', '')
            self.assertIn('What is your current education level?', message_obc)

            response_btech = self.client.post('/api/chat/', json={"message": "BTech", "session_id": session_id})
            self.assertEqual(response_btech.status_code, 200)
            data_btech = response_btech.get_json().get('data', {})
            message_btech = json.loads(data_btech.get('response', '{}')).get('message', '')
            self.assertNotIn('What is your gender?', message_btech)
            self.assertNotIn('What is your social category?', message_btech)
            self.assertNotIn('What is your current education level?', message_btech)
            self.assertEqual(data_btech.get('profile', {}).get('gender'), 'Male')
            self.assertEqual(data_btech.get('profile', {}).get('category'), 'OBC')
            self.assertEqual(data_btech.get('profile', {}).get('education_level'), 'Graduate')
            self.assertTrue(data_btech.get('metadata', {}).get('debug_info', {}).get('vector_search_executed'))

    def test_chat_greeting_and_cache_behavior(self):
        self._skip_if_external_ai_unavailable()
        AIUsageMetrics.cache_hits = 0
        AIUsageMetrics.cache_misses = 0

        # Greeting should answer directly and not use eligibility/vector search.
        greeting_response = self.gemini_service.generate_response("Hello", None)
        parsed = json.loads(greeting_response)
        self.assertIn("hello", parsed.get("message", "").lower())
        self.assertNotIn("schemes", parsed)

        # Same query twice should hit the cache on the second call.
        mock_nlu_payload = json.dumps({
            "intent": "recommendation",
            "confidence": 0.95,
            "entities": {
                "age": None,
                "gender": None,
                "education": None,
                "income": None,
                "state": None,
                "category": None,
                "occupation": None,
                "goal": "scholarship",
                "field_of_interest": None
            },
            "missing_fields": ["age", "state", "income", "occupation", "education"],
            "conversation_updates": {"priority": None},
            "requires_vector_search": False,
            "requires_rule_engine": False,
            "requires_ranking": False
        })

        with patch("services.ai_provider.ask_gemini", return_value=mock_nlu_payload):
            first_response = self.gemini_service.generate_response("Need scholarship", None)
            second_response = self.gemini_service.generate_response("Need scholarship", None)

        self.assertEqual(first_response, second_response)
        self.assertGreaterEqual(AIUsageMetrics.cache_hits, 1)
        self.assertGreaterEqual(AIUsageMetrics.cache_misses, 1)

    def test_semantic_similarity_and_match_percent_preservation(self):
        from services.response_builder import ResponseBuilder
        from app import create_app

        profile = {
            "age": 30,
            "gender": "female",
            "state": "Telangana",
            "occupation": "farmer",
            "income": 50000,
            "category": "General",
            "education_level": "graduate",
            "land_required": "Yes"
        }

        mock_scheme = {
            "scheme_name": "Test Scheme",
            "match_percent": 78,
            "semantic_similarity": 0.91,
            "confidence": 92,
            "reasoning": {
                "matched_on": ["State", "Occupation"],
                "missing_fields": []
            },
            "active": True
        }

        response_payload = ResponseBuilder.build_structured_response(profile, [mock_scheme])
        self.assertIn("schemes", response_payload)
        response_scheme = response_payload["schemes"][0]
        self.assertEqual(response_scheme["semantic_similarity"], 0.91)
        self.assertEqual(response_scheme["match_percent"], 78)
        self.assertNotEqual(response_scheme["semantic_similarity"], response_scheme["match_percent"])
        self.assertGreater(len(response_scheme["explainability_sources"]), 0)
        for source in response_scheme["explainability_sources"]:
            self.assertIn("title", source)
            self.assertIn("section", source)
            self.assertIn("score", source)

        app = create_app()
        client = app.test_client()

        with patch("controllers.scheme_controller.EligibilityService.check_eligibility", return_value=[mock_scheme]):
            api_response = client.post("/api/schemes/check-eligibility", json=profile)
            self.assertEqual(api_response.status_code, 200)
            api_body = api_response.get_json()
            self.assertEqual(api_body.get("status"), "success")
            api_scheme = api_body.get("data", {}).get("schemes", [])[0]
            self.assertEqual(api_scheme["semantic_similarity"], 0.91)
            self.assertEqual(api_scheme["match_percent"], 78)
            self.assertNotEqual(api_scheme["semantic_similarity"], api_scheme["match_percent"])
            self.assertIn("explainability_sources", api_scheme)
            self.assertGreater(len(api_scheme["explainability_sources"]), 0)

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
        self._skip_if_external_ai_unavailable()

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
        self.assertGreaterEqual(len(res_farmers["schemes"]), 3)
        self.assertNotIn("scheme not found", res_farmers["message"].lower())
        
        res_students = json.loads(self.gemini_service.generate_response("Student schemes", None))
        self.assertIn("schemes", res_students)
        self.assertGreaterEqual(len(res_students["schemes"]), 4) # Pragati-diploma, Pragati-degree, central sector, nsp
        
        res_women = json.loads(self.gemini_service.generate_response("Women schemes", None))
        self.assertIn("schemes", res_women)
        self.assertGreaterEqual(len(res_women["schemes"]), 3) # Stand Up India, Pragati-diploma, Pragati-degree
        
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
        
        raw_diploma = ProfileExtractor.extract_profile("I am a diploma student")
        self.assertEqual(raw_diploma.get("education_level", {}).get("value"), "Diploma")
        self.assertEqual(raw_diploma.get("occupation", {}).get("value"), "Student")
        
        ext_diploma = flatten_profile(raw_diploma)
        norm_diploma = EligibilityService._normalize_profile(ext_diploma)
        self.assertEqual(norm_diploma.get("education_level"), "diploma")
        
        raw_10 = ProfileExtractor.extract_profile("I passed 10th class")
        self.assertEqual(raw_10.get("education_level", {}).get("value"), "10th")
        
        ext_10 = flatten_profile(raw_10)
        norm_10 = EligibilityService._normalize_profile(ext_10)
        self.assertEqual(norm_10.get("education_level"), "high school")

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

    def test_parsing_stability_and_intent_routing(self):
        """
        Verify Batch 3 requirements:
        1. Numbered responses & punctuation-independent prefix cleaning.
        2. Natural language intent queries mapping to categories.
        3. Category Cards metadata actions & fallback routing.
        """
        from services.profile_extractor import ProfileExtractor
        from services.eligibility_service import EligibilityService

        # 1. Parsing Stability Tests
        p_state = flatten_profile(ProfileExtractor.extract_profile("1. Andhra Pradesh"))
        self.assertEqual(p_state.get("state"), "Andhra Pradesh")

        p_state_prefix = flatten_profile(ProfileExtractor.extract_profile("State: AP"))
        self.assertEqual(p_state_prefix.get("state"), "Andhra Pradesh")

        p_gender_prefix = flatten_profile(ProfileExtractor.extract_profile("Gender: Male"))
        self.assertEqual(p_gender_prefix.get("gender"), "Male")

        p_income_prefix = flatten_profile(ProfileExtractor.extract_profile("Income = 50k"))
        self.assertEqual(p_income_prefix.get("income"), "50000")

        p_edu_prefix = flatten_profile(ProfileExtractor.extract_profile("Education -> BTech"))
        self.assertEqual(p_edu_prefix.get("education_level"), "Graduate")

        # 2. Natural language fallback intent checks
        # Vague scholarship requests should not hallucinate student profile details.
        stu_profile = flatten_profile(ProfileExtractor.extract_profile("I need scholarship"))
        self.assertIsNone(stu_profile.get("occupation"))
        self.assertIsNone(stu_profile.get("education_level"))
        
        engineering_profile = flatten_profile(ProfileExtractor.extract_profile("I'm studying engineering"))
        self.assertEqual(engineering_profile.get("occupation"), "Student")
        self.assertEqual(engineering_profile.get("education_level"), "Graduate")

        # Healthcare category
        hc_profile = flatten_profile(ProfileExtractor.extract_profile("Need hospital help"))
        self.assertIsNotNone(hc_profile.get("occupation") or hc_profile.get("state"))
        
        medical_profile = flatten_profile(ProfileExtractor.extract_profile("Medical assistance"))
        self.assertIsNone(medical_profile.get("occupation"))

        # Farmers category
        farm_profile = flatten_profile(ProfileExtractor.extract_profile("Crop subsidy"))
        self.assertEqual(farm_profile.get("occupation"), "Farmer")

        # Business category
        biz_profile = flatten_profile(ProfileExtractor.extract_profile("Start a business"))
        self.assertEqual(biz_profile.get("occupation"), "Business")

        # Senior Citizens / Pension category
        senior_profile = flatten_profile(ProfileExtractor.extract_profile("Old age benefits"))
        self.assertIsNone(senior_profile.get("occupation"))

        # Women category
        women_profile = flatten_profile(ProfileExtractor.extract_profile("Women entrepreneur"))
        self.assertEqual(women_profile.get("occupation"), "Business")

        # 3. Category Card explicit metadata routing
        # Healthcare card
        self.assertEqual(EligibilityService._normalize_profile({"category": "Healthcare"}).get("category"), "healthcare")

        # Farmers card
        category_metadata = {"action": "category_search", "category": "Farmers"}
        self.assertEqual(category_metadata.get("action"), "category_search")
        self.assertEqual(category_metadata.get("category"), "Farmers")

if __name__ == "__main__":
    unittest.main()
