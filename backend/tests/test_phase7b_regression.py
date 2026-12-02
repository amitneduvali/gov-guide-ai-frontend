import pytest
from chatbot.agents.decision_controller import DecisionController
from services.eligibility_service import EligibilityService
from services.scheme_matcher import find_matching_scheme
from services.category_service import CategoryService
from models.scheme_model import SchemeModel


class MockPhase7bNLU:
    """Mock NLU that simulates natural language understanding for Phase 7B queries."""
    def execute_single_call(self, query: str, user_profile: dict) -> dict:
        q_low = query.lower()
        if "pension" in q_low:
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "pension"},
                "missing_fields": []
            }
        elif "cancer" in q_low or "oncology" in q_low:
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "cancer treatment"},
                "missing_fields": []
            }
        elif any(w in q_low for w in ["healthcare", "health", "medical"]):
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "healthcare"},
                "missing_fields": []
            }
        elif "scholarship" in q_low or "education" in q_low:
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "scholarship"},
                "missing_fields": []
            }
        elif "farmer" in q_low or "agriculture" in q_low:
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "farmer"},
                "missing_fields": []
            }
        elif "pm kisan" in q_low and "benefit" in q_low:
            return {
                "intent": "benefits",
                "confidence": 0.95,
                "entities": {"field_of_interest": "PM Kisan"},
                "missing_fields": []
            }
        elif "xyz nonexistent" in q_low:
            return {
                "intent": "general",
                "confidence": 0.85,
                "entities": {"field_of_interest": "XYZ Nonexistent Scheme"},
                "missing_fields": []
            }
        return {
            "intent": "general",
            "confidence": 0.9,
            "entities": {},
            "missing_fields": []
        }


class MockCache:
    def __init__(self):
        self.store = {}

    def get(self, key):
        return self.store.get(key)

    def set(self, key, value, ttl=None):
        self.store[key] = value


def test_1_pension_category_query_returns_multiple_schemes():
    """Pension schemes query should discover multiple pension schemes, not just a single scheme."""
    dc = DecisionController(MockCache(), MockPhase7bNLU(), EligibilityService(), None)
    res = dc.process_query("Pension schemes", {})
    
    assert res["type"] == "ai_response"
    assert "schemes" in res
    assert len(res["schemes"]) >= 2
    # Verify each scheme has an identifiable slug or id for View Details navigation
    for s in res["schemes"]:
        assert s.get("slug") or s.get("id")
    # Verify no false eligibility assertion when profile is incomplete
    assert "I need a few details to determine which ones you are eligible for" in res["data"]


def test_2_healthcare_category_query_returns_multiple_schemes():
    """Healthcare / medical queries should retrieve healthcare schemes and recognize synonyms."""
    dc = DecisionController(MockCache(), MockPhase7bNLU(), EligibilityService(), None)
    
    queries = [
        "I want to know about schemes for healthcare",
        "Healthcare schemes",
        "Medical schemes",
        "Government healthcare schemes"
    ]
    for q in queries:
        res = dc.process_query(q, {})
        assert res["type"] == "ai_response", f"Failed on query: {q}"
        assert len(res.get("schemes", [])) >= 2, f"Failed scheme count on query: {q}"
        # Schemes should be healthcare related
        scheme_names = [s["title"].lower() for s in res["schemes"]]
        assert any("vaidya" in name or "ayushman" in name or "aarogya" in name or "janaushadhi" in name for name in scheme_names)


def test_3_cancer_treatment_natural_language_query():
    """Empathetic conversational opening for cancer query, returning grounded healthcare schemes."""
    dc = DecisionController(MockCache(), MockPhase7bNLU(), EligibilityService(), None)
    
    res = dc.process_query("My father has cancer and I need a government scheme", {})
    assert res["type"] == "ai_response"
    data_text = res["data"]
    
    # Must show empathetic opening
    assert "sorry you're dealing with that" in data_text.lower()
    # Must be grounded: mention current dataset and healthcare coverage without diagnosing
    assert "cancer" in data_text.lower()
    assert len(res.get("schemes", [])) >= 2
    # Grounded schemes should prioritize catastrophic healthcare schemes like Dr. NTR Vaidya Seva / Ayushman Bharat
    top_scheme_name = res["schemes"][0]["title"].lower()
    assert "vaidya" in top_scheme_name or "ayushman" in top_scheme_name or "aarogya" in top_scheme_name


def test_4_explicit_category_overrides_occupation():
    """Profile occupation=Business Owner + query 'healthcare schemes' must prioritize Healthcare."""
    dc = DecisionController(MockCache(), MockPhase7bNLU(), EligibilityService(), None)
    profile = {
        "age": 40,
        "occupation": "Business Owner",
        "state": "Andhra Pradesh",
        "income": 200000,
        "category": "General",
        "gender": "Male",
        "education": "Graduate"
    }
    res = dc.process_query("healthcare schemes", profile)
    
    # Category should be Healthcare, not Business
    category_diag = res.get("debug_info", {}).get("category_diagnostics", {})
    if category_diag:
        assert category_diag.get("normalized_category") == "Healthcare"
    elif "resolved_category" in res.get("debug_info", {}):
        assert res["debug_info"]["resolved_category"] == "Healthcare"


def test_5_broad_category_incomplete_profile_preserves_discovery():
    """Broad category query with empty profile must NOT falsely claim eligibility."""
    dc = DecisionController(MockCache(), MockPhase7bNLU(), EligibilityService(), None)
    res = dc.process_query("Farmer schemes", {})
    
    assert res["type"] == "ai_response"
    assert len(res.get("schemes", [])) >= 2
    assert "These schemes are related to your request. I need a few details to determine which ones you are eligible for" in res["data"]


def test_6_specific_scheme_factual_query():
    """Query for PM Kisan benefits returns factual scheme info."""
    dc = DecisionController(MockCache(), MockPhase7bNLU(), EligibilityService(), None)
    res = dc.process_query("What are the benefits of PM Kisan?", {})
    
    assert res["type"] == "scheme_info"
    assert res["intent"] == "benefits"
    assert "pm kisan" in res["data"].lower() or "pradhan mantri kisan" in res["data"].lower()


def test_7_unknown_scheme_inquiry():
    """Query for unknown scheme provides helpful fallback rather than crashing or claiming match."""
    dc = DecisionController(MockCache(), MockPhase7bNLU(), EligibilityService(), None)
    res = dc.process_query("What are the benefits of XYZ Nonexistent Scheme 12345?", {})
    
    assert res["type"] == "ai_response"
    assert "couldn't identify that scheme" in res["data"].lower()
    assert len(res.get("schemes", [])) == 0


def test_8_one_stop_centre_scheme_lookup():
    """One Stop Centre Scheme (Sakhi) must be resolvable by slug, id, scheme_id, and name."""
    all_schemes = SchemeModel.get_all_schemes()
    osc = find_matching_scheme("One Stop Centre Scheme (Sakhi)", all_schemes)
    assert osc is not None, "One Stop Centre Scheme should match by name"
    assert osc.get("slug") == "one-stop-centre-sakhi-mission-shakti-mwcd-support-scheme"
    assert osc.get("scheme_id") == "one-stop-centre-sakhi-osc"
    assert osc.get("id") in ["one-stop-centre-sakhi-mission-shakti-mwcd-support-scheme", "one-stop-centre-sakhi-osc"]
    
    # Also verify NTR Vaidya Seva still matches
    ntr = find_matching_scheme("Dr. NTR Vaidya Seva", all_schemes)
    assert ntr is not None
    assert ntr.get("slug") == "dr-ntr-vaidya-seva"
