import pytest
from chatbot.agents.decision_controller import DecisionController
from services.eligibility_service import EligibilityService
from services.scheme_matcher import find_matching_scheme
from services.category_service import CategoryService
from models.scheme_model import SchemeModel


class MockPhase8NLU:
    """Mock NLU simulating natural language understanding for Phase 8 test queries."""
    def execute_single_call(self, query: str, user_profile: dict) -> dict:
        q_low = query.lower()
        if "teacher" in q_low or "teaching" in q_low:
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "teachers"},
                "missing_fields": []
            }
        elif "business" in q_low or "msme" in q_low or "entrepreneur" in q_low:
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "business"},
                "missing_fields": []
            }
        elif "student" in q_low or "scholarship" in q_low:
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "scholarships"},
                "missing_fields": []
            }
        elif "healthcare" in q_low or "health" in q_low or "medical" in q_low:
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "healthcare"},
                "missing_fields": []
            }
        elif "farmer" in q_low or "agriculture" in q_low:
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "agriculture"},
                "missing_fields": []
            }
        elif "pension" in q_low:
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "pension"},
                "missing_fields": []
            }
        elif "women" in q_low or "female" in q_low:
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "women"},
                "missing_fields": []
            }
        elif "education" in q_low:
            return {
                "intent": "scheme_search",
                "confidence": 0.95,
                "entities": {"field_of_interest": "education"},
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


# ==============================================================================
# PHASE 8 REGRESSION TESTS
# ==============================================================================

def test_1_teacher_scheme_discovery():
    """1. Teacher scheme discovery: explain absence of exclusive teacher schemes without false matches."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    res = dc.process_query("i want to know about the schemes related to teachers", {})
    assert res["type"] == "ai_response"
    assert "couldn't identify" not in res["data"].lower()
    assert "teacher" in res["data"].lower()
    assert len(res.get("schemes", [])) == 0


def test_2_business_scheme_discovery():
    """2. Business scheme discovery: returns business/MSME schemes."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    res = dc.process_query("i want to know schemes related to business people", {})
    assert res["type"] == "ai_response"
    assert len(res.get("schemes", [])) >= 2
    names = [s.get("scheme_name", "").lower() for s in res["schemes"]]
    assert any("mudra" in n or "stand-up" in n or "employment generation" in n or "vishwakarma" in n for n in names)


def test_3_student_scholarship_discovery():
    """3. Student scholarship discovery: returns student/scholarship schemes."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    res = dc.process_query("i want to know about schemes for students", {})
    assert res["type"] == "ai_response"
    assert len(res.get("schemes", [])) >= 2
    names = [s.get("scheme_name", "").lower() for s in res["schemes"]]
    assert any("scholarship" in n or "student" in n for n in names)


def test_4_healthcare_scheme_discovery():
    """4. Healthcare scheme discovery: returns legitimate healthcare schemes."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    res = dc.process_query("show me healthcare schemes", {})
    assert res["type"] == "ai_response"
    assert len(res.get("schemes", [])) >= 2
    names = [s.get("scheme_name", "").lower() for s in res["schemes"]]
    assert any("ayushman" in n or "dialysis" in n or "janaushadhi" in n or "vaidya" in n or "adip" in n for n in names)


def test_5_farmer_scheme_discovery():
    """5. Farmer scheme discovery: returns agriculture and farming schemes."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    res = dc.process_query("what government schemes are available for farmers?", {})
    assert res["type"] == "ai_response"
    assert len(res.get("schemes", [])) >= 2
    names = [s.get("scheme_name", "").lower() for s in res["schemes"]]
    assert any("kisan" in n or "fasal bima" in n or "krishi" in n for n in names)


def test_6_pension_scheme_discovery():
    """6. Pension scheme discovery: returns retirement and pension schemes."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    res = dc.process_query("show me pension schemes", {})
    assert res["type"] == "ai_response"
    assert len(res.get("schemes", [])) >= 2
    names = [s.get("scheme_name", "").lower() for s in res["schemes"]]
    assert any("pension" in n or "senior citizens" in n for n in names)


def test_7_women_focused_scheme_discovery():
    """7. Women-focused scheme discovery: returns women welfare schemes."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    res = dc.process_query("are there any schemes for women?", {})
    assert res["type"] == "ai_response"
    assert len(res.get("schemes", [])) >= 2
    names = [s.get("scheme_name", "").lower() for s in res["schemes"]]
    assert any("sukanya" in n or "stand-up" in n or "pragati" in n or "begum hazrat" in n for n in names)


def test_8_education_scheme_discovery():
    """8. Education scheme discovery: returns education and scholarship schemes."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    res = dc.process_query("show me education schemes", {})
    assert res["type"] == "ai_response"
    assert len(res.get("schemes", [])) >= 2
    names = [s.get("scheme_name", "").lower() for s in res["schemes"]]
    assert any("scholarship" in n or "inspire" in n or "swanath" in n for n in names)


def test_9_healthcare_excludes_unrelated_agriculture():
    """9. Explicit healthcare query strictly excludes unrelated agriculture schemes."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    res = dc.process_query("show me healthcare schemes", {})
    names = [s.get("scheme_name", "").lower() for s in res.get("schemes", [])]
    assert not any("soil health" in n for n in names)
    assert not any("paramparagat krishi" in n for n in names)
    assert not any("pm kisan" in n for n in names)


def test_10_healthcare_excludes_unrelated_education():
    """10. Explicit healthcare query strictly excludes unrelated education scholarships."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    res = dc.process_query("show me healthcare schemes", {})
    names = [s.get("scheme_name", "").lower() for s in res.get("schemes", [])]
    assert not any("ishan uday" in n for n in names)
    assert not any("swanath" in n for n in names)
    assert not any("pm-usp" in n for n in names)


def test_11_legitimate_multi_category_schemes_remain_available():
    """11. Multi-category schemes (e.g. ADIP, BBBP, Janaushadhi) remain discoverable."""
    all_schemes = SchemeModel.get_all_schemes()
    adip = next((s for s in all_schemes if "ADIP" in (s.get("scheme_name") or s.get("title") or "")), None)
    assert adip is not None
    assert CategoryService.scheme_matches_category(adip, "Healthcare")
    assert CategoryService.scheme_matches_category(adip, "Disability")

    bbbp = next((s for s in all_schemes if "BBBP" in (s.get("scheme_name") or s.get("title") or "") or "Beti Bachao" in (s.get("scheme_name") or s.get("title") or "")), None)
    assert bbbp is not None
    assert CategoryService.scheme_matches_category(bbbp, "Women")
    assert CategoryService.scheme_matches_category(bbbp, "Education")


def test_12_profile_occupation_does_not_override_requested_category():
    """12. Profile occupation (e.g. Farmer or Business) does not override explicit healthcare request."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    user_profile = {"occupation": "Farmer", "income": 120000, "state": "Andhra Pradesh"}
    res = dc.process_query("show me healthcare schemes", user_profile)
    names = [s.get("scheme_name", "").lower() for s in res.get("schemes", [])]
    assert len(names) > 0
    assert not any("kisan" in n or "soil" in n or "fasal" in n for n in names)


def test_13_broad_category_queries_do_not_enter_specific_lookup():
    """13. Broad category queries do not get treated as specific scheme names."""
    all_schemes = SchemeModel.get_all_schemes()
    for q in [
        "i want to know about the schemes related to teachers",
        "i want to know schemes related to business people",
        "i want to know about schemes for students",
        "show me healthcare schemes",
        "what government schemes are available for farmers?",
        "show me pension schemes",
        "are there any schemes for women?",
        "show me education schemes"
    ]:
        matched = find_matching_scheme(q, all_schemes)
        assert matched is None, f"Query '{q}' should not match a single scheme name"


def test_14_unknown_specific_scheme_inquiry():
    """14. Unknown specific scheme names still receive appropriate handling."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    res = dc.process_query("What are the benefits of XYZ Nonexistent Scheme 12345?", {})
    assert res["type"] == "ai_response"
    assert "couldn't identify that scheme" in res["data"].lower()
    assert len(res.get("schemes", [])) == 0


def test_15_no_duplicate_schemes_in_recommendations():
    """15. No duplicate schemes appear in category discovery recommendations."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    for q in ["show me healthcare schemes", "show me education schemes", "what government schemes are available for farmers?"]:
        res = dc.process_query(q, {})
        schemes = res.get("schemes", [])
        ids = [s.get("id") or s.get("slug") for s in schemes]
        assert len(ids) == len(set(ids)), f"Duplicate scheme detected in query '{q}'"


def test_16_incomplete_profile_no_false_confirmed_eligibility():
    """16. Incomplete profiles do not receive false confirmed-eligibility claims."""
    dc = DecisionController(MockCache(), MockPhase8NLU(), EligibilityService(), None)
    res = dc.process_query("show me healthcare schemes", {})
    text = res.get("data", "").lower()
    assert "you are 100% eligible" not in text
    assert "guaranteed" not in text
    assert "need a few details" in text or "related to your request" in text

