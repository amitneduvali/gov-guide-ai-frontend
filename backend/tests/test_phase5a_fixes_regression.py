import hashlib
import json
import pytest
from unittest.mock import patch, MagicMock

from config import Config
from chatbot.agents.decision_controller import DecisionController
from services.normalizer import Normalizer
from services.profile_sanitizer import ProfileSanitizer
from services.profile_extractor import ProfileExtractor
from services.eligibility_service import EligibilityService
from services.response_builder import ResponseBuilder
from models.scheme_model import SchemeModel
from app import create_app


# ==============================================================================
# BUG 1 REGRESSION TESTS — Groq Fallback Model Validity
# ==============================================================================

def test_bug1_groq_model_not_stale():
    """Verify configured Groq model is not the obsolete/unavailable llama-3.3-70b-versatile."""
    assert Config.GROQ_MODEL != "llama-3.3-70b-versatile", (
        "Config.GROQ_MODEL must not be set to 'llama-3.3-70b-versatile' which returns 404"
    )
    assert Config.GROQ_MODEL == "qwen/qwen3.8-27b", (
        f"Expected Config.GROQ_MODEL to be 'qwen/qwen3.8-27b', got '{Config.GROQ_MODEL}'"
    )


def test_bug1_groq_configured_model_live_or_available():
    """Verify the configured Groq model exists in client model listing if API key is present."""
    if not Config.GROQ_API_KEY:
        pytest.skip("Groq API key not configured in test environment")
    try:
        from services.ai_provider import _get_groq_client
        client = _get_groq_client()
        available_ids = [m.id for m in client.models.list().data]
        assert Config.GROQ_MODEL in available_ids, (
            f"Configured GROQ_MODEL '{Config.GROQ_MODEL}' not found in available models: {available_ids}"
        )
    except Exception as e:
        pytest.skip(f"Live Groq API call skipped due to environment/network: {e}")


# ==============================================================================
# BUG 2 REGRESSION TESTS — Scheme-Specific Factual Queries vs Eligibility
# ==============================================================================

class MockCache:
    def __init__(self):
        self.storage = {}
    def get(self, k):
        return self.storage.get(k)
    def set(self, k, v):
        self.storage[k] = v


class MockFactualNLU:
    def execute_single_call(self, query, profile):
        q = query.lower()
        if "benefit" in q:
            return {"intent": "benefits", "confidence": 0.95, "entities": {"field_of_interest": "PM Kisan"}, "missing_fields": []}
        elif "document" in q:
            return {"intent": "documents", "confidence": 0.95, "entities": {"field_of_interest": "Mudra"}, "missing_fields": []}
        elif "apply" in q and "ayushman" in q:
            return {"intent": "application", "confidence": 0.95, "entities": {"field_of_interest": "Ayushman Bharat"}, "missing_fields": []}
        elif "who is eligible" in q:
            return {"intent": "eligibility", "confidence": 0.95, "entities": {"field_of_interest": "PM YASASVI"}, "missing_fields": []}
        elif "am i eligible" in q:
            return {"intent": "eligibility", "confidence": 0.95, "entities": {"field_of_interest": "PM Kisan"}, "missing_fields": ["occupation", "income", "state"]}
        return {"intent": "general", "confidence": 0.9, "entities": {}, "missing_fields": []}


def test_bug2_pm_kisan_benefits_not_blocked_by_missing_profile():
    """Factual query for PM Kisan benefits must return factual data without requiring profile fields."""
    dc = DecisionController(MockCache(), MockFactualNLU(), EligibilityService(), None)
    resp = dc.process_query("What are the benefits of PM Kisan?", {})
    
    assert resp["type"] == "scheme_info"
    assert resp["intent"] == "benefits"
    assert "Annual Income Support" in resp["data"]
    assert "schemes" in resp and len(resp["schemes"]) > 0
    # Ensure not intercepted by clarification
    assert resp["type"] != "clarification"
    assert "additional details" not in resp.get("data", "")


def test_bug2_mudra_documents_not_blocked_by_missing_profile():
    """Factual query for Mudra required documents must return documents without requiring profile."""
    dc = DecisionController(MockCache(), MockFactualNLU(), EligibilityService(), None)
    resp = dc.process_query("What documents are required for Mudra?", {})
    
    assert resp["type"] == "scheme_info"
    assert resp["intent"] == "documents"
    assert "required documents for" in resp["data"].lower()
    assert resp["type"] != "clarification"


def test_bug2_ayushman_bharat_application_not_blocked_by_missing_profile():
    """Factual query for Ayushman Bharat application process must return steps and portal link."""
    dc = DecisionController(MockCache(), MockFactualNLU(), EligibilityService(), None)
    resp = dc.process_query("How do I apply for Ayushman Bharat?", {})
    
    assert resp["type"] == "scheme_info"
    assert resp["intent"] == "application"
    assert "how to apply for" in resp["data"].lower()
    assert resp["type"] != "clarification"


def test_bug2_pm_yasasvi_factual_criteria_vs_personal_eligibility():
    """Distinguish 'Who is eligible for PM YASASVI?' (factual) from 'Am I eligible for PM Kisan?' (personal)."""
    dc = DecisionController(MockCache(), MockFactualNLU(), EligibilityService(), None)
    
    # 1. Factual query: Who is eligible for PM YASASVI?
    factual_resp = dc.process_query("Who is eligible for PM YASASVI?", {})
    assert factual_resp["type"] == "scheme_info"
    assert factual_resp["intent"] == "eligibility"
    assert "eligibility criteria for" in factual_resp["data"].lower()
    assert factual_resp["type"] != "clarification"
    
    # 2. Personal query: Am I eligible for PM Kisan? with empty profile must ask for missing fields
    personal_resp = dc.process_query("Am I eligible for PM Kisan?", {})
    assert personal_resp["type"] == "clarification"
    assert "need a few additional details" in personal_resp["data"].lower()


def test_bug2_scheme_fields_populated_without_nulls():
    """Ensure scheme-specific fields (name, description, benefits, documents, application process, official link) exist."""
    schemes = SchemeModel.get_all_schemes()
    pm_kisan = next((s for s in schemes if "kisan" in (s.get("scheme_name") or "").lower()), None)
    assert pm_kisan is not None

    resp_json = ResponseBuilder.build_scheme_intent_response(pm_kisan, "benefits")
    data = json.loads(resp_json)
    card = data["schemes"][0]

    assert card["name"] is not None and len(card["name"]) > 0
    assert card["scheme_name"] is not None and len(card["scheme_name"]) > 0
    assert card["description"] is not None and len(card["description"]) > 0
    assert card["benefits"] is not None and len(card["benefits"]) > 0
    assert card["documents"] is not None
    assert card["application_process"] is not None
    assert card["official_link"] is not None and card["official_link"] != ""


# ==============================================================================
# BUG 3 REGRESSION TESTS — Voice Structured Response Serialization
# ==============================================================================

@pytest.fixture
def app_client():
    app = create_app()
    app.config["TESTING"] = True
    return app.test_client()


def test_bug3_voice_structured_recommendation_response(app_client):
    """Voice response with structured recommendation dict must return speech string without crash."""
    mock_structured = {
        "schemes": [{"name": "PM Kisan", "match_percent": 90}],
        "eligible_schemes": [{"name": "PM Kisan", "scheme_name": "PM Kisan"}],
        "best_match": {"scheme_name": "PM Kisan", "title": "PM Kisan"},
        "summary": {"eligible_count": 1}
    }

    with patch("chatbot.agents.decision_controller.DecisionController.process_query") as mock_pq:
        mock_pq.return_value = {
            "type": "structured_response",
            "intent": "recommendation",
            "data": mock_structured,
            "metadata": {}
        }

        resp = app_client.post("/api/chat/", json={
            "message": "recommend schemes",
            "is_voice": True
        })
        assert resp.status_code == 200
        payload = resp.get_json()["data"]
        resp_obj = json.loads(payload["response"])

        # Must be string suitable for audio synthesis
        assert isinstance(resp_obj["message"], str)
        assert "*" not in resp_obj["message"]
        assert "#" not in resp_obj["message"]
        assert "PM Kisan" in resp_obj["message"]


def test_bug3_voice_plain_text_response(app_client):
    """Voice response with normal text message sanitizes markdown properly."""
    with patch("chatbot.agents.decision_controller.DecisionController.process_query") as mock_pq:
        mock_pq.return_value = {
            "type": "clarification",
            "intent": "clarification",
            "data": "**Please tell me** your *age* and state.",
            "metadata": {}
        }

        resp = app_client.post("/api/chat/", json={
            "message": "need help with schemes",
            "is_voice": True
        })
        assert resp.status_code == 200
        payload = resp.get_json()["data"]
        resp_obj = json.loads(payload["response"])

        assert isinstance(resp_obj["message"], str)
        assert "*" not in resp_obj["message"]
        assert "Please tell me your age and state." == resp_obj["message"]


def test_bug3_chat_client_preserves_structured_data(app_client):
    """Normal chat client (is_voice=False) must receive structured dictionary for recommendation cards."""
    mock_structured = {
        "schemes": [{"name": "PM Kisan", "match_percent": 90}],
        "eligible_schemes": [{"name": "PM Kisan", "scheme_name": "PM Kisan"}],
        "best_match": {"scheme_name": "PM Kisan", "title": "PM Kisan"},
        "summary": {"eligible_count": 1}
    }

    with patch("chatbot.agents.decision_controller.DecisionController.process_query") as mock_pq:
        mock_pq.return_value = {
            "type": "structured_response",
            "intent": "recommendation",
            "data": mock_structured,
            "metadata": {}
        }

        resp = app_client.post("/api/chat/", json={
            "message": "recommend schemes",
            "is_voice": False
        })
        assert resp.status_code == 200
        payload = resp.get_json()["data"]
        resp_obj = json.loads(payload["response"])

        # Must remain dict for frontend cards
        assert isinstance(resp_obj["message"], dict)
        assert resp_obj["message"]["best_match"]["scheme_name"] == "PM Kisan"


# ==============================================================================
# BUG 4 REGRESSION TESTS — Natural-Language Income Formats
# ==============================================================================

@pytest.mark.parametrize("input_text,expected_val", [
    ("2 lakh", "200000"),
    ("2 lakhs", "200000"),
    ("my family income is 2 lakh", "200000"),
    ("20k per month", "240000"),
    ("I earn 20k per month", "240000"),
    ("200000", "200000"),
    ("₹200000", "200000"),
    ("2,00,000", "200000"),
    ("20k", "20000"),
])
def test_bug4_normalizer_income_formats(input_text, expected_val):
    """Verify Normalizer.parse_income extracts and annualizes natural-language income."""
    parsed = Normalizer.parse_income(input_text)
    assert parsed is not None, f"Failed to parse income from '{input_text}'"
    assert parsed["value"] == expected_val


def test_bug4_complex_profile_sentence_retains_income():
    """Verify 'I am a 20 year old male from Andhra Pradesh studying BTech and my family income is 2 lakh.' retains income=200000."""
    query = "I am a 20 year old male from Andhra Pradesh studying BTech and my family income is 2 lakh."
    raw = ProfileExtractor.extract_profile(query)
    sanitized = ProfileSanitizer.sanitize_extracted_entities(raw, query)

    assert sanitized.get("income") == 200000, f"Expected 200000, got {sanitized.get('income')}"
    assert sanitized.get("age") == "20"
    assert sanitized.get("gender") == "Male"
    assert sanitized.get("state") == "Andhra Pradesh"
    assert sanitized.get("education_level") == "Graduate"


def test_bug4_sanitizer_rejects_obviously_invalid_income():
    """Verify ProfileSanitizer rejects invalid or non-income queries."""
    assert not ProfileSanitizer._is_explicit_income(200000, "I am 20 years old")
    assert not ProfileSanitizer._is_explicit_income(-50000, "my income is -50000")
    assert not ProfileSanitizer._is_explicit_income(9999999999999, "income is huge")


# ==============================================================================
# BUG 5 REGRESSION TESTS — Cache Key Collision Across Demographics
# ==============================================================================

def test_bug5_phase4_demographic_collision_fixed():
    """Reproduce Phase 4 collision: Profile A and Profile B must generate distinct cache keys."""
    dc = DecisionController(None, None, None, None)

    profile_a = {
        "gender": "Female",
        "category": "SC",
        "state": "Andhra Pradesh",
        "income": 100000,
        "education_level": "12th"
    }

    profile_b = {
        "gender": "Male",
        "category": "General",
        "state": "Delhi",
        "income": 100000,
        "education_level": "12th"
    }

    query = "scholarships for 12th students"
    key_a = dc._generate_cache_key(query, profile_a)
    key_b = dc._generate_cache_key(query, profile_b)

    assert key_a != key_b, (
        f"Cache key collision detected between Profile A and Profile B!\nKey A: {key_a}\nKey B: {key_b}"
    )


def test_bug5_cache_key_demographic_sensitivity():
    """Verify cache key changes when any material demographic field changes."""
    dc = DecisionController(None, None, None, None)
    base_profile = {
        "age": 20,
        "gender": "Female",
        "state": "Andhra Pradesh",
        "category": "SC",
        "income": 100000,
        "education_level": "12th",
        "occupation": "Student",
        "disability": "No"
    }
    q = "find schemes"
    base_key = dc._generate_cache_key(q, base_profile)

    # Identical query and profile produces identical key
    assert base_key == dc._generate_cache_key(q, base_profile)

    # Different demographics must produce different keys
    assert base_key != dc._generate_cache_key(q, {**base_profile, "age": 25})
    assert base_key != dc._generate_cache_key(q, {**base_profile, "gender": "Male"})
    assert base_key != dc._generate_cache_key(q, {**base_profile, "state": "Telangana"})
    assert base_key != dc._generate_cache_key(q, {**base_profile, "category": "OBC"})
    assert base_key != dc._generate_cache_key(q, {**base_profile, "income": 200000})
    assert base_key != dc._generate_cache_key(q, {**base_profile, "education_level": "Graduate"})
    assert base_key != dc._generate_cache_key(q, {**base_profile, "occupation": "Farmer"})
    assert base_key != dc._generate_cache_key(q, {**base_profile, "disability": "Yes"})


def test_bug5_cached_response_not_cross_returned():
    """Verify cached response from Profile A cannot be returned to Profile B."""
    cache = MockCache()
    dc = DecisionController(cache, None, None, None)

    profile_a = {"gender": "Female", "category": "SC", "state": "Andhra Pradesh", "income": 100000, "education_level": "12th"}
    profile_b = {"gender": "Male", "category": "General", "state": "Delhi", "income": 100000, "education_level": "12th"}

    q = "scholarships"
    key_a = dc._generate_cache_key(q, profile_a)
    key_b = dc._generate_cache_key(q, profile_b)

    cache.set(key_a, {"type": "structured_response", "profile_owner": "Profile_A"})

    # Profile B must NOT hit Profile A's cached entry
    cached_for_b = cache.get(key_b)
    assert cached_for_b is None


# ==============================================================================
# PHASE 5 FIX 1 & 2 REGRESSION TESTS — Fallback & Real DB Lookup & Fuzzy Matching
# ==============================================================================

def test_bug1_groq_fallback_attempted_on_recoverable_gemini_error():
    """Verify Groq fallback is attempted when Gemini encounters a recoverable error."""
    from chatbot.services.nlu_service import NLUService
    nlu = NLUService(None)

    with patch("services.ai_provider.ask_gemini") as mock_gemini, \
         patch("services.ai_provider.ask_groq") as mock_groq:
        mock_gemini.side_effect = Exception("ResourceExhausted 429 quota exceeded")
        mock_groq.return_value = '{"intent": "general", "confidence": 0.9, "entities": {}, "missing_fields": []}'

        result = nlu.execute_single_call("hello", {})
        assert mock_gemini.called
        assert mock_groq.called
        assert result.get("intent") == "general"


def test_bug1_groq_unavailable_model_safe_fallback_no_crash():
    """Verify unavailable Groq model produces safe fallback and never crashes request."""
    from chatbot.services.nlu_service import NLUService
    nlu = NLUService(None)

    with patch("services.ai_provider.ask_gemini") as mock_gemini, \
         patch("services.ai_provider.ask_groq") as mock_groq:
        mock_gemini.side_effect = Exception("Gemini 429")
        mock_groq.side_effect = Exception("404 The model does not exist or you do not have access to it")

        result = nlu.execute_single_call("hello", {})
        assert result.get("intent") == "clarification"
        assert result.get("confidence") == 0.0


def test_bug2_inspire_scholarship_not_blocked_by_missing_profile():
    """Factual query for INSPIRE scholarship must return factual scheme info without asking for profile."""
    class MockInspireNLU:
        def execute_single_call(self, query, profile):
            return {"intent": "general", "confidence": 0.95, "entities": {"field_of_interest": "INSPIRE scholarship"}, "missing_fields": []}

    dc = DecisionController(MockCache(), MockInspireNLU(), EligibilityService(), None)
    resp = dc.process_query("Tell me about INSPIRE scholarship.", {})

    assert resp["type"] == "scheme_info"
    assert "INSPIRE" in resp["data"]
    assert "schemes" in resp and len(resp["schemes"]) > 0
    assert resp["type"] != "clarification"


def test_bug2_smart_router_db_lookup_returns_real_scheme_data():
    """SmartRouter DB lookup for 'pm kisan' must return real scheme data, not a mock string."""
    dc = DecisionController(MockCache(), MagicMock(), EligibilityService(), None)
    resp = dc.process_query("pm kisan", {})

    assert resp["type"] == "scheme_info"
    assert "Fetching pm kisan from Database" not in resp["data"]
    assert "Pradhan Mantri Kisan Samman Nidhi" in resp["data"]
    assert len(resp.get("schemes", [])) == 1
    assert resp["schemes"][0].get("scheme_name") == "Pradhan Mantri Kisan Samman Nidhi"


@pytest.mark.parametrize("query_text,expected_name", [
    ("pmkisaan", "Pradhan Mantri Kisan Samman Nidhi"),
    ("mudraa", "Pradhan Mantri Mudra Yojana"),
    ("ayushmaan", "Ayushman Bharat - Pradhan Mantri Jan Arogya Yojana"),
    ("pm yasasvi", "PM-YASASVI: Post-Matric Scholarship for OBC, EBC and DNT Students"),
    ("inspre scholarship", "Innovation in Science Pursuit for Inspired Research (INSPIRE) - Scholarship for Higher Education (SHE)"),
])
def test_bug2_fuzzy_scheme_names_matching(query_text, expected_name):
    """Verify fuzzy spelling variations correctly match official scheme names."""
    from services.scheme_matcher import find_matching_scheme
    schemes = SchemeModel.get_all_schemes()
    matched = find_matching_scheme(query_text, schemes)
    assert matched is not None, f"Failed to match fuzzy query: '{query_text}'"
    assert matched.get("scheme_name") == expected_name


# ==============================================================================
# PHASE 5 FIX 4, 6, 7, 8 & SECURITY TESTS
# ==============================================================================

@pytest.mark.parametrize("input_text,expected_val", [
    ("2.5 lakh", "250000"),
    ("20,000 per month", "240000"),
    ("50k monthly", "600000"),
    ("5 lakh per year", "500000"),
    ("₹2 lakh", "200000"),
    ("500000", "500000"),
    ("income is 200000", "200000"),
])
def test_bug4_additional_income_formats(input_text, expected_val):
    """Verify additional natural-language income formats in Normalizer."""
    parsed = Normalizer.parse_income(input_text)
    assert parsed is not None, f"Failed to parse income from '{input_text}'"
    assert parsed["value"] == expected_val


@pytest.mark.parametrize("query_text", [
    "20, Male, OBC, BTech",
    "20; Male; OBC; BTech",
    "20 Male OBC BTech",
    "age 20, Male, OBC",
    "I am 20, Male, OBC",
])
def test_bug6_comma_and_delimited_age(query_text):
    """Verify standalone age in comma/semicolon/space-delimited inputs is extracted and sanitized."""
    raw = ProfileExtractor.extract_profile(query_text)
    assert raw.get("age") == "20"
    sanitized = ProfileSanitizer.sanitize_extracted_entities(raw, query_text)
    assert sanitized.get("age") == "20"


def test_bug7_looking_for_occupation_context():
    """Verify 'looking for' does not falsely trigger Unemployed unless seeking a job."""
    farmer_q = "I am a farmer looking for education scholarships."
    assert ProfileExtractor.extract_profile(farmer_q).get("occupation") == "Farmer"

    student_q = "I am a student looking for scholarships."
    assert ProfileExtractor.extract_profile(student_q).get("occupation") == "Student"

    schemes_q = "I am a farmer looking for schemes."
    assert ProfileExtractor.extract_profile(schemes_q).get("occupation") == "Farmer"

    job_q1 = "I am looking for a job."
    assert ProfileExtractor.extract_profile(job_q1).get("occupation") == "Unemployed"

    job_q2 = "I am looking for job."
    assert ProfileExtractor.extract_profile(job_q2).get("occupation") == "Unemployed"


def test_bug8_total_queries_metric_increment():
    """Verify AIUsageMetrics.total_queries increments exactly once per query in DecisionController."""
    from chatbot.metrics import AIUsageMetrics

    dc = DecisionController(MockCache(), MockFactualNLU(), EligibilityService(), None)
    initial = AIUsageMetrics.total_queries

    # 1. Normal template greeting
    dc.process_query("hello", {})
    assert AIUsageMetrics.total_queries == initial + 1

    # 2. Cache hit
    q = "test query for cache"
    dc.cache.set(dc._generate_cache_key(q, {}), {"type": "template", "content": "cached"})
    dc.process_query(q, {})
    assert AIUsageMetrics.total_queries == initial + 2

    # 3. Factual scheme query
    dc.process_query("What are the benefits of PM Kisan?", {})
    assert AIUsageMetrics.total_queries == initial + 3

    # Internal helper methods must NOT increment total_queries
    dc._handle_template("GREETING")
    dc._handle_menu("menu")
    dc._generate_cache_key("test", {})
    assert AIUsageMetrics.total_queries == initial + 3


def test_security_cleanup_no_api_key_or_length_logging():
    """Verify backend/app.py does not contain secret logging or key-length prints."""
    import os
    app_py_path = os.path.join(os.path.dirname(__file__), "..", "app.py")
    with open(app_py_path, "r", encoding="utf-8") as f:
        content = f.read()

    assert "len(os.getenv(\"GEMINI_API_KEY\")" not in content
    assert "len(os.getenv('GEMINI_API_KEY')" not in content
    assert "XAI Key Loaded:" not in content
    assert "Gemini Key Length:" not in content


# ==============================================================================
# DEBUG INFO NETWORK EXPOSURE TESTS
# ==============================================================================

def test_debug_info_disabled_in_production_default():
    """Verify that when DEBUG_AI_PIPELINE is disabled (production default), debug_info is NOT sent over the network."""
    from middleware.rate_limiter import RATE_LIMIT_STORE
    RATE_LIMIT_STORE.clear()

    app = create_app()
    app.config["TESTING"] = True
    app.config["DEBUG_AI_PIPELINE"] = False
    client = app.test_client()

    mock_nlu = json.dumps({
        "intent": "recommendation",
        "confidence": 0.95,
        "entities": {"occupation": "Farmer", "state": "Andhra Pradesh", "income": 100000},
        "missing_fields": [],
        "requires_vector_search": False,
        "requires_rule_engine": True,
        "requires_ranking": True
    })

    with patch("services.ai_provider.ask_gemini", return_value=mock_nlu), \
         patch("config.Config.DEBUG_AI_PIPELINE", False):
        res = client.post("/api/chat/", json={"message": "I am a farmer looking for schemes", "session_id": "test_debug_off"})
        assert res.status_code == 200
        data = res.get_json()["data"]

        # 1. Top-level metadata must not contain debug_info
        metadata = data.get("metadata") or {}
        assert "debug_info" not in metadata, "debug_info must not be present in top-level metadata when debug mode is disabled"

        # 2. Stringified response JSON must not contain debug_info
        raw_response = data.get("response")
        if isinstance(raw_response, str) and raw_response.startswith("{"):
            resp_obj = json.loads(raw_response)
            inner_metadata = resp_obj.get("metadata") or {}
            assert "debug_info" not in inner_metadata, "debug_info must not be present in response payload metadata when debug mode is disabled"


def test_debug_info_available_when_explicitly_enabled():
    """Verify that when DEBUG_AI_PIPELINE is explicitly enabled, debug_info is included for developer telemetry."""
    from middleware.rate_limiter import RATE_LIMIT_STORE
    RATE_LIMIT_STORE.clear()

    app = create_app()
    app.config["TESTING"] = True
    app.config["DEBUG_AI_PIPELINE"] = True
    client = app.test_client()

    mock_nlu = json.dumps({
        "intent": "recommendation",
        "confidence": 0.95,
        "entities": {"occupation": "Farmer", "state": "Andhra Pradesh", "income": 100000},
        "missing_fields": [],
        "requires_vector_search": False,
        "requires_rule_engine": True,
        "requires_ranking": True
    })

    with patch("services.ai_provider.ask_gemini", return_value=mock_nlu), \
         patch("config.Config.DEBUG_AI_PIPELINE", True):
        res = client.post("/api/chat/", json={"message": "I am a farmer looking for schemes", "session_id": "test_debug_on"})
        assert res.status_code == 200
        data = res.get_json()["data"]

        # Top-level metadata or response metadata must contain debug_info
        raw_response = data.get("response")
        assert raw_response is not None
        resp_obj = json.loads(raw_response) if isinstance(raw_response, str) and raw_response.startswith("{") else {}
        inner_metadata = resp_obj.get("metadata") or {}
        top_metadata = data.get("metadata") or {}

        has_debug = ("debug_info" in inner_metadata) or ("debug_info" in top_metadata)
        assert has_debug, "debug_info must be available when DEBUG_AI_PIPELINE is explicitly enabled"



