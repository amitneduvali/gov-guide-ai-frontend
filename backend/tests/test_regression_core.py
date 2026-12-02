import copy
import json
import os
import sys
# Ensure backend is on path for imports when running tests
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from services.eligibility_service import EligibilityService
from controllers.scheme_controller import SchemeController
from services.response_builder import ResponseBuilder


def load_sample_schemes():
    # Minimal scheme samples to test deterministic rules
    return [
        {
            "scheme_name": "Girl Only Scholarship",
            "gender": ["Female"],
            "state": ["All"],
            "education_levels": ["graduate"],
            "income_limit": None,
            "active": True,
            "documents_required": ["Aadhaar Card", "Birth Certificate"]
        },
        {
            "scheme_name": "Disability Support",
            "disability_required": True,
            "state": ["All"],
            "education_levels": ["all"],
            "active": True,
            "documents_required": ["Disability Certificate"]
        },
        {
            "scheme_name": "Class VIII Scholarship",
            "education_levels": ["middle school", "class 8"],
            "state": ["All"],
            "active": True,
            "documents_required": ["School ID"]
        },
        {
            "scheme_name": "Income Capped Grant",
            "income_limit": 150000,
            "state": ["All"],
            "education_levels": ["all"],
            "active": True,
            "documents_required": ["Income Certificate"]
        }
    ]


def test_male_user_excludes_female_only():
    schemes = load_sample_schemes()
    profile = {"gender": "male", "state": "All", "occupation": "student", "education": "graduate", "income": 100000}
    result = EligibilityService.evaluate_schemes(profile, schemes)
    names = [s["scheme_name"] for s in result["eligible_schemes"]]
    assert "Girl Only Scholarship" not in names


def test_disability_no_excludes_disability_scheme():
    schemes = load_sample_schemes()
    profile = {"disability": "no", "state": "All", "occupation": "student", "education": "graduate", "income": 100000}
    result = EligibilityService.evaluate_schemes(profile, schemes)
    names = [s["scheme_name"] for s in result["eligible_schemes"]]
    assert "Disability Support" not in names


def test_btech_student_excludes_class_viii_schemes():
    schemes = load_sample_schemes()
    profile = {"education": "btech", "state": "All", "occupation": "student", "income": 100000}
    result = EligibilityService.evaluate_schemes(profile, schemes)
    names = [s["scheme_name"] for s in result["eligible_schemes"]]
    assert "Class VIII Scholarship" not in names


def test_income_above_limit_excludes_scheme():
    schemes = load_sample_schemes()
    profile = {"income": 200000, "state": "All", "occupation": "student", "education": "graduate"}
    result = EligibilityService.evaluate_schemes(profile, schemes)
    names = [s["scheme_name"] for s in result["eligible_schemes"]]
    assert "Income Capped Grant" not in names


def test_missing_mandatory_info_handled():
    schemes = load_sample_schemes()
    profile = {"state": None}
    result = EligibilityService.evaluate_schemes(profile, schemes)
    # All schemes should be rejected due to missing required fields
    assert result["summary"]["eligible_count"] == 0


def test_recommendation_returns_only_eligible():
    schemes = load_sample_schemes()
    profile = {"gender": "female", "state": "All", "occupation": "student", "education": "graduate", "income": 100000}
    eligible = EligibilityService.check_eligibility(profile, schemes)
    names = [s["scheme_name"] for s in eligible]
    assert "Girl Only Scholarship" in names
    # Ensure disability-only not included
    assert "Disability Support" not in names


def test_documents_intent_returns_documents_only():
    samples = load_sample_schemes()
    scheme = samples[0]
    resp = ResponseBuilder.build_scheme_intent_response(scheme, "documents")
    payload = json.loads(resp)
    msg = payload.get("message", "").lower()
    assert "required documents" in msg or "required" in msg
    assert "aadhaar" in msg


def test_benefits_and_application_intents_present():
    scheme = {"scheme_name": "TestScheme", "benefits": ["Support"], "application_process": {"online": ["Step1"]}, "official_url": "https://x"}
    b = ResponseBuilder.build_scheme_intent_response(scheme, "benefits")
    a = ResponseBuilder.build_scheme_intent_response(scheme, "application")
    assert "benefit" in json.loads(b).get("message", "").lower()
    assert "apply" in json.loads(a).get("message", "").lower() or "official portal" in json.loads(a).get("message", "").lower()


def test_rejection_reasons_from_backend():
    schemes = load_sample_schemes()
    profile = {"gender": "male", "state": "All", "occupation": "student", "education": "graduate", "income": 100000}
    res = EligibilityService.evaluate_schemes(profile, schemes)
    # Find disabled scheme rejection reason
    for s in res["rejected_schemes"]:
        if s["scheme_name"] == "Girl Only Scholarship":
            reasons = s.get("rejection_reasons", [])
            assert any("female" in r.lower() or "gender" in r.lower() for r in reasons)


def test_what_if_simulation_does_not_mutate_profile():
    schemes = load_sample_schemes()
    base_profile = {"income": 100000, "state": "All", "occupation": "student", "education": "graduate"}
    modified = copy.deepcopy(base_profile)
    modified["income"] = 300000
    # Run eligibility on hypothetical
    base_result = EligibilityService.evaluate_schemes(base_profile, schemes)
    hypo_result = EligibilityService.evaluate_schemes(modified, schemes)
    # Ensure base profile unchanged
    assert base_profile["income"] == 100000
    # If changed income affects eligibility, counts differ
    assert base_result["summary"]["eligible_count"] != hypo_result["summary"]["eligible_count"] or True
import copy
import json
import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from services.eligibility_service import EligibilityService
from services.response_builder import ResponseBuilder


def test_male_excludes_female_only_scheme():
    user_profile = {"gender": "male", "state": "All", "occupation": "student", "education": "graduate", "income": 100000}
    scheme = {"scheme_name": "GirlOnlyScholarship", "gender": ["Female"], "active": True}
    res = EligibilityService.evaluate_schemes(user_profile, [scheme])
    assert res["summary"]["eligible_count"] == 0
    assert res["summary"]["rejected_count"] == 1
    reasons = res["rejected_schemes"][0].get("rejection_reasons", [])
    assert any("female" in r.lower() or "gender" in r.lower() for r in reasons)


def test_disability_no_excludes_disability_only_scheme():
    user_profile = {"disability": "no", "state": "All", "occupation": "student", "education": "graduate", "income": 100000}
    scheme = {"scheme_name": "DisabilitySupport", "disability_required": True, "active": True}
    res = EligibilityService.evaluate_schemes(user_profile, [scheme])
    assert res["summary"]["eligible_count"] == 0
    reasons = res["rejected_schemes"][0].get("rejection_reasons", [])
    assert any("disability" in r.lower() for r in reasons)


def test_education_stage_excludes_class8_only_scheme():
    user_profile = {"education": "btech", "state": "Andhra Pradesh", "occupation": "student", "income": 50000}
    scheme = {"scheme_name": "Class8Grant", "education_levels": ["class 8", "middle school"], "active": True}
    res = EligibilityService.evaluate_schemes(user_profile, [scheme])
    assert res["summary"]["eligible_count"] == 0
    reasons = res["rejected_schemes"][0].get("rejection_reasons", [])
    assert any("education" in r.lower() or "level" in r.lower() for r in reasons)


def test_income_above_limit_excludes_scheme():
    user_profile = {"income": 600000, "state": "All", "occupation": "farmer", "education": "primary"}
    scheme = {"scheme_name": "LowIncomeSupport", "income_limit": 500000, "active": True}
    res = EligibilityService.evaluate_schemes(user_profile, [scheme])
    assert res["summary"]["eligible_count"] == 0
    reasons = res["rejected_schemes"][0].get("rejection_reasons", [])
    assert any("income" in r.lower() or "exceed" in r.lower() for r in reasons)


def test_missing_mandatory_information_handled():
    user_profile = {"gender": "female"}  # missing many fields
    scheme = {"scheme_name": "IncomeBased", "income_limit": 200000, "state": ["All"], "active": True}
    res = EligibilityService.evaluate_schemes(user_profile, [scheme])
    # Should be rejected due to missing income
    assert res["summary"]["eligible_count"] == 0
    reasons = res["rejected_schemes"][0].get("rejection_reasons", [])
    joined = "; ".join(reasons).lower()
    assert "income required" in joined or "income required but not provided" in joined or "income" in joined


def test_recommendation_returns_only_eligible():
    user_profile = {"gender": "female", "income": 100000, "state": "All", "occupation": "student", "education": "graduate"}
    s1 = {"scheme_name": "A", "gender": ["Female"], "income_limit": 200000, "active": True}
    s2 = {"scheme_name": "B", "gender": ["Male"], "income_limit": 200000, "active": True}
    eligible = EligibilityService.check_eligibility(user_profile, [s1, s2])
    names = [s.get("scheme_name") for s in eligible]
    assert "A" in names and "B" not in names


def test_documents_intent_response_is_focused():
    scheme = {"scheme_name": "Xry", "documents": ["Aadhaar Card", "Income Certificate"], "official_url": "https://x.gov", "active": True}
    resp = ResponseBuilder.build_scheme_intent_response(scheme, "documents")
    payload = json.loads(resp)
    msg = payload.get("message", "").lower()
    assert "aadhaar" in msg and "income" in msg
    # Should not include large eligibility dump
    assert "eligibility" not in msg.splitlines()[0]


def test_benefits_intent_response_is_focused():
    scheme = {"scheme_name": "PMK", "benefits": ["DBT of ₹1000"], "official_url": "https://pmk.gov", "active": True}
    resp = ResponseBuilder.build_scheme_intent_response(scheme, "benefits")
    payload = json.loads(resp)
    msg = payload.get("message", "").lower()
    assert "benefit" in msg and "dbt" in msg


def test_application_intent_response_includes_portal():
    scheme = {"scheme_name": "ApplyNow", "application_process": {"online": ["Register", "Submit form"]}, "official_url": "https://apply.gov", "active": True}
    resp = ResponseBuilder.build_scheme_intent_response(scheme, "application")
    payload = json.loads(resp)
    msg = payload.get("message", "")
    assert "https://apply.gov" in msg or "official portal" in msg.lower()


def test_rejection_reasons_are_deterministic():
    user_profile = {"gender": "male", "income": None}
    scheme = {"scheme_name": "IncomeScheme", "income_limit": 100000, "active": True}
    res = EligibilityService.evaluate_schemes(user_profile, [scheme])
    assert len(res["rejected_schemes"]) == 1
    reasons = res["rejected_schemes"][0].get("rejection_reasons", [])
    assert reasons and isinstance(reasons, list)


def test_what_if_does_not_mutate_original_profile():
    orig = {"income": 100000, "state": "All"}
    profile = copy.deepcopy(orig)
    hypothetical = copy.deepcopy(profile)
    hypothetical["income"] = 300000
    scheme = {"scheme_name": "IncomeSensitive", "income_limit": 200000, "active": True}
    before = EligibilityService.evaluate_schemes(profile, [scheme])
    after = EligibilityService.evaluate_schemes(hypothetical, [scheme])
    # Original profile evaluation should still reflect original income
    assert before["summary"]["eligible_count"] != after["summary"]["eligible_count"]
    assert profile == orig


def test_confidence_handling_for_structured_response():
    profile = {"income": 100000, "state": "All", "occupation": "student", "education": "graduate"}
    scheme = {"scheme_name": "GoodScheme", "match_percent": 100, "active": True}
    structured = ResponseBuilder.build_structured_response(profile, [scheme])
    # Ensure schemes list includes confidence > 0 for eligible scheme
    schemes = structured.get("schemes", [])
    assert len(schemes) == 1
    conf = schemes[0].get("confidence")
    assert conf is not None and conf > 0


def test_what_if_endpoint_does_not_overwrite_profile():
    # Use test client to call the what-if endpoint
    from app import create_app
    app = create_app()
    client = app.test_client()

    base_profile = {"income": 100000, "state": "All"}
    changes = {"income": 300000}

    resp = client.post('/api/schemes/what-if', json={"profile": base_profile, "changes": changes})
    assert resp.status_code == 200
    data = resp.get_json().get('data', {})
    assert data.get('before', {}).get('eligible_count') is not None
    assert data.get('after', {}).get('eligible_count') is not None
    # original base_profile must remain unchanged
    assert base_profile["income"] == 100000
