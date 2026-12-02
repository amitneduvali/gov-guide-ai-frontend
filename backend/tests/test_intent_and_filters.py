import json
import sys
import os
# Ensure backend package path is on sys.path for test import resolution
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from services.eligibility_service import EligibilityService
from services.response_builder import ResponseBuilder
from chatbot.agents.smart_router import SmartRouter


def test_disability_filter_excludes_disability_only():
    user_profile = {
        "age": 25,
        "gender": "male",
        "state": "All",
        "occupation": "student",
        "education": "graduate",
        "income": 100000,
        "disability": "no",
        "category": "General"
    }

    scheme = {
        "scheme_name": "ADIP",
        "disability_required": True,
        "gender": ["All"],
        "state": ["All"],
        "occupation_categories": ["Student"],
        "education_levels": ["graduate"],
        "income_limit": None,
        "active": True
    }

    result = EligibilityService.evaluate_schemes(user_profile, [scheme])
    assert len(result["eligible_schemes"]) == 0
    assert len(result["rejected_schemes"]) == 1
    rejection_reasons = result["rejected_schemes"][0].get("rejection_reasons", [])
    assert any("disability" in r.lower() or "requires" in r.lower() for r in rejection_reasons)


def test_gender_filter_excludes_female_only():
    user_profile = {
        "age": 22,
        "gender": "male",
        "state": "All",
        "occupation": "student",
        "education": "higher secondary",
        "income": 200000,
        "category": "General"
    }

    scheme = {
        "scheme_name": "Pragati",
        "gender": ["Female"],
        "state": ["All"],
        "occupation_categories": ["Student"],
        "education_levels": ["higher secondary"],
        "income_limit": None,
        "active": True
    }

    result = EligibilityService.evaluate_schemes(user_profile, [scheme])
    assert len(result["eligible_schemes"]) == 0
    assert any("female" in r.lower() or "gender" in r.lower() for r in result["rejected_schemes"][0].get("rejection_reasons", []))


def test_education_stage_filter_excludes_lower_stage():
    user_profile = {
        "age": 19,
        "gender": "male",
        "state": "Andhra Pradesh",
        "occupation": "student",
        "education": "graduate",
        "income": 100000,
        "category": "OBC"
    }

    scheme = {
        "scheme_name": "NMMSS",
        "education_levels": ["middle school", "class 8"],
        "state": ["All"],
        "occupation_categories": ["Student"],
        "income_limit": None,
        "active": True
    }

    result = EligibilityService.evaluate_schemes(user_profile, [scheme])
    assert len(result["eligible_schemes"]) == 0
    assert any("education" in r.lower() or "level" in r.lower() for r in result["rejected_schemes"][0].get("rejection_reasons", []))


def test_documents_intent_response_is_concise():
    scheme = {
        "scheme_name": "Dr NTR",
        "documents": [
            "Aadhaar Card",
            "Income Certificate",
            "Caste Certificate",
            "College Bonafide"
        ],
        "official_url": "https://example.gov/apply",
        "active": True
    }

    resp_json = ResponseBuilder.build_scheme_intent_response(scheme, "documents")
    payload = json.loads(resp_json)
    message = payload.get("message", "")
    assert "required documents" in message.lower() or "required" in message.lower()
    assert "aadhaar" in message.lower()
    # Should not include long benefits/eligibility dump
    assert "eligibility" not in message.lower().splitlines()[0].lower()


def test_benefits_intent_response_returns_only_benefits():
    scheme = {
        "scheme_name": "PM-KISAN",
        "benefits": ["Direct benefit transfer", "Support for farmers"],
        "official_url": "https://pmkisan.gov.in/",
        "active": True
    }

    resp = ResponseBuilder.build_scheme_intent_response(scheme, "benefits")
    payload = json.loads(resp)
    message = payload.get("message", "")
    assert "benefit" in message.lower()
    assert "direct benefit transfer" in message.lower()
    assert "how to apply" not in message.lower()


def test_application_intent_response_includes_portal_and_steps():
    scheme = {
        "scheme_name": "PM-KISAN",
        "application_process": {"online": ["Register", "Submit form"], "offline": ["Visit office"]},
        "official_url": "https://pmkisan.gov.in/",
        "active": True
    }
    resp = ResponseBuilder.build_scheme_intent_response(scheme, "application")
    payload = json.loads(resp)
    message = payload.get("message", "")
    assert "how to apply" in message.lower() or "official portal" in message.lower() or "register" in message.lower()
    assert "https://pmkisan.gov.in/" in message


def test_smart_router_db_lookup_for_known_scheme():
    route = SmartRouter.get_route("pm kisan")
    assert route.get("action") == "DB_LOOKUP" or route.get("requires_ai") is True
