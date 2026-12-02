import json
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from services.eligibility_service import EligibilityService
from services.response_builder import ResponseBuilder


def _make_scheme(name, **kwargs):
    base = {
        "scheme_name": name, "gender": ["All"], "state": ["All"],
        "education_levels": ["All"], "income_limit": None, "active": True,
        "occupation_categories": ["All"], "social_categories": ["All"],
        "documents_required": [], "priority_score": 0,
    }
    base.update(kwargs)
    return base


def _safe_extract_text(resp):
    """Mirrors the safe extraction logic in chat_controller.py."""
    raw_data = resp.get("data", "")
    raw_msg = resp.get("message", "")
    if isinstance(raw_data, str) and raw_data.strip():
        return raw_data
    if isinstance(raw_msg, str) and raw_msg.strip():
        return raw_msg
    if isinstance(raw_data, dict):
        msg = raw_data.get("message") or raw_data.get("summary") or raw_data.get("content") or ""
        if not isinstance(msg, str):
            msg = ""
        return msg
    return resp.get("content", "") or ""


def _is_valid_profile_value(val):
    """Mirrors is_valid_profile_value from chat_controller."""
    if val is None:
        return False
    val_str = str(val).strip()
    if val_str == "" or val_str.upper() in ["N/A", "NONE", "NULL", "UNDEFINED"]:
        return False
    return True


def _merge_profiles(existing, incoming):
    """Mirrors merge_profiles from chat_controller."""
    if not existing:
        existing = {}
    if not incoming:
        incoming = {}
    result = existing.copy()
    for k, v in incoming.items():
        if _is_valid_profile_value(v):
            result[k] = v
    return result


# Test 1 - empty profile
def test_empty_profile_no_confirmed_eligibility():
    result = EligibilityService.evaluate_schemes({}, [_make_scheme("PM Kisan", income_limit=200000)])
    assert result["summary"]["eligible_count"] == 0


# Test 2 - partial profile
def test_partial_profile_no_income_rejects_scheme():
    result = EligibilityService.evaluate_schemes({"gender": "female", "state": "Maharashtra"}, [_make_scheme("Income Scheme", income_limit=100000)])
    assert result["summary"]["eligible_count"] == 0


def test_partial_extraction_returns_string():
    text = _safe_extract_text({"data": "Need more info.", "message": "Need more info."})
    assert isinstance(text, str) and len(text) > 0


# Test 3 - complete profile
def test_complete_profile_eligible_returned():
    schemes = [_make_scheme("Universal"), _make_scheme("Female Only", gender=["Female"])]
    profile = {"gender": "male", "state": "Andhra Pradesh", "occupation": "farmer", "income": 50000, "category": "General", "education_level": "graduate", "age": 30}
    result = EligibilityService.evaluate_schemes(profile, schemes)
    names = [s["scheme_name"] for s in result["eligible_schemes"]]
    assert "Universal" in names
    assert "Female Only" not in names


def test_complete_profile_structured_build():
    eligible = [{**_make_scheme("Scheme A"), "match_percent": 100, "semantic_similarity": 0.9}]
    structured = ResponseBuilder.build_structured_response({"gender": "male", "state": "AP", "income": 50000}, eligible)
    assert isinstance(structured, dict) and "schemes" in structured


# Test 4 - nested objects in message
def test_nested_object_message_not_rendered_as_raw_json():
    resp = {"type": "structured_response", "data": {"schema_version": "v2", "schemes": [], "message": "Found results"}, "message": ""}
    text = _safe_extract_text(resp)
    assert isinstance(text, str) and "[object Object]" not in text
    assert text in ("Found results", "")


def test_array_data_falls_back_to_message():
    text = _safe_extract_text({"data": ["s1", "s2"], "message": "Here are schemes."})
    assert isinstance(text, str)


# Test 5 - malformed response shapes
def test_none_data_returns_string():
    assert isinstance(_safe_extract_text({"data": None, "message": None}), str)


def test_missing_fields_returns_string():
    assert isinstance(_safe_extract_text({}), str)


def test_integer_data_no_crash():
    assert isinstance(_safe_extract_text({"data": 42}), str)


# Test 6 - conflicting active-status fields
def test_is_active_false_wins_over_status_active():
    scheme = _make_scheme("Conflict", is_active=False, active=True, status="Active")
    result = EligibilityService.evaluate_schemes({"gender": "male", "state": "All", "income": 50000, "occupation": "farmer"}, [scheme])
    assert result["summary"]["eligible_count"] == 0


def test_is_active_true_wins_over_active_false():
    scheme = _make_scheme("Active Win", is_active=True, active=False)
    result = EligibilityService.evaluate_schemes({"gender": "male", "state": "All", "income": 50000, "occupation": "farmer"}, [scheme])
    assert result["summary"]["eligible_count"] == 1


def test_status_inactive_skips_scheme():
    scheme = _make_scheme("Closed", status="Inactive")
    scheme.pop("active", None)
    result = EligibilityService.evaluate_schemes({"gender": "male", "state": "All", "income": 50000, "occupation": "farmer"}, [scheme])
    assert result["summary"]["eligible_count"] == 0


# Test 7 - NSP portal vs individual scholarships
def test_nsp_portal_excluded():
    nsp = _make_scheme("National Scholarship Portal", is_active=False, active=True, status="Active")
    individual = _make_scheme("Central Sector Scholarship")
    profile = {"gender": "female", "state": "All", "income": 80000, "occupation": "student", "education_level": "graduate"}
    result = EligibilityService.evaluate_schemes(profile, [nsp, individual])
    names = [s["scheme_name"] for s in result["eligible_schemes"]]
    assert "National Scholarship Portal" not in names
    assert "Central Sector Scholarship" in names


# Test 8 - missing decisive info
def test_missing_gender_rejects_gendered_scheme():
    result = EligibilityService.evaluate_schemes({"state": "Maharashtra", "income": 50000}, [_make_scheme("Women Scheme", gender=["Female"])])
    assert result["summary"]["eligible_count"] == 0


def test_missing_education_rejects_edu_scheme():
    result = EligibilityService.evaluate_schemes({"gender": "male", "state": "All", "income": 50000}, [_make_scheme("Graduate Only", education_levels=["graduate"])])
    assert result["summary"]["eligible_count"] == 0


# Test 9 - scheme detail
def test_scheme_intent_message_is_string():
    scheme = {"scheme_name": "PM Awas Yojana", "description": "Housing scheme.", "benefits": ["subsidy"], "documents_required": ["Aadhaar"]}
    parsed = json.loads(ResponseBuilder.build_scheme_intent_response(scheme, "general"))
    assert isinstance(parsed["message"], str) and "PM Awas Yojana" in parsed["message"]


def test_scheme_intent_benefits_is_string():
    scheme = {"scheme_name": "Test", "benefits": [{"title": "Pension", "amount": "500"}]}
    parsed = json.loads(ResponseBuilder.build_scheme_intent_response(scheme, "benefits"))
    assert isinstance(parsed["message"], str)


# Test 10 - existing behaviour guards
def test_merge_profiles_rejects_invalid():
    merged = _merge_profiles({"income": 50000}, {"income": None, "age": 25})
    assert merged["income"] == 50000 and merged["age"] == 25


def test_is_valid_profile_value():
    assert _is_valid_profile_value("Maharashtra") is True
    assert _is_valid_profile_value(None) is False
    assert _is_valid_profile_value("N/A") is False
    assert _is_valid_profile_value(50000) is True


def test_raw_json_never_rendered():
    struct = {"schema_version": "v2", "schemes": []}
    text = _safe_extract_text({"data": struct, "message": ""})
    assert text != str(struct) and isinstance(text, str)
