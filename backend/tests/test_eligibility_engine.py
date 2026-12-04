import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from services.eligibility_service import EligibilityService


def _scheme(**overrides):
    base = {
        "id": "demo-scheme",
        "scheme_name": "Demo Scheme",
        "active": True,
        "gender": ["All"],
        "state": ["All"],
        "social_categories": ["All"],
        "education_levels": ["All"],
        "occupation_categories": ["All"],
        "income_limit": None,
        "age_min": None,
        "age_max": None,
        "eligibility": [],
        "priority_score": 1,
    }
    base.update(overrides)
    return base


def test_male_user_is_rejected_from_female_only_scheme():
    profile = {"age": 19, "gender": "male", "state": "Andhra Pradesh", "occupation": "Student", "income": 100000, "category": "OBC", "education": "Higher Secondary", "disability": "no"}
    schemes = [_scheme(id="pragati", scheme_name="Pragati Scholarship", gender=["Female"], occupation_categories=["Student"], social_categories=["All"], education_levels=["Higher Secondary"], income_limit=800000)]

    result = EligibilityService.evaluate_schemes(profile, schemes)

    assert result["eligible_schemes"] == []
    assert any("Requires Female applicant" in item["rejection_reasons"] for item in result["rejected_schemes"])


def test_disability_required_scheme_rejected_for_non_disabled_user():
    profile = {"age": 22, "gender": "male", "state": "Andhra Pradesh", "occupation": "Student", "income": 100000, "category": "OBC", "education": "Higher Secondary", "disability": "no"}
    schemes = [_scheme(id="adip", scheme_name="ADIP Scheme", disability_required=True)]

    result = EligibilityService.evaluate_schemes(profile, schemes)

    assert result["eligible_schemes"] == []
    assert any("Requires disability documentation" in item["rejection_reasons"] for item in result["rejected_schemes"])


def test_obc_user_is_rejected_from_sc_only_scheme():
    profile = {"age": 25, "gender": "male", "state": "Andhra Pradesh", "occupation": "Student", "income": 100000, "category": "OBC", "education": "Graduate", "disability": "no"}
    schemes = [_scheme(id="sc-scholarship", scheme_name="SC Scholarship", social_categories=["SC"])]

    result = EligibilityService.evaluate_schemes(profile, schemes)

    assert result["eligible_schemes"] == []
    assert any("Requires SC category" in item["rejection_reasons"] for item in result["rejected_schemes"])


def test_income_exceeding_limit_is_rejected():
    profile = {"age": 30, "gender": "male", "state": "Andhra Pradesh", "occupation": "Business", "income": 1000000, "category": "General", "education": "Graduate", "disability": "no"}
    schemes = [_scheme(id="income-limit", scheme_name="Low Income Scheme", income_limit=800000)]

    result = EligibilityService.evaluate_schemes(profile, schemes)

    assert result["eligible_schemes"] == []
    assert any("Income exceeds" in item["rejection_reasons"][0] for item in result["rejected_schemes"])


def test_higher_secondary_student_is_rejected_from_degree_only_scheme():
    profile = {"age": 17, "gender": "male", "state": "Andhra Pradesh", "occupation": "Student", "income": 100000, "category": "OBC", "education": "Higher Secondary", "disability": "no"}
    schemes = [_scheme(id="degree-only", scheme_name="Degree Scholarship", education_levels=["Graduate"])]

    result = EligibilityService.evaluate_schemes(profile, schemes)

    assert result["eligible_schemes"] == []
    assert any("Education level mismatch" in item["rejection_reasons"] for item in result["rejected_schemes"])


def test_farmer_is_rejected_from_student_only_scheme():
    profile = {"age": 35, "gender": "male", "state": "Andhra Pradesh", "occupation": "Farmer", "income": 200000, "category": "General", "education": "Graduate", "disability": "no"}
    schemes = [_scheme(id="student-only", scheme_name="Student Support", occupation_categories=["Student"])]

    result = EligibilityService.evaluate_schemes(profile, schemes)

    assert result["eligible_schemes"] == []
    assert any("Occupation mismatch" in item["rejection_reasons"] for item in result["rejected_schemes"])


def test_open_healthcare_scheme_without_occupation_categories_matches_student():
    profile = {"age": 60, "gender": "male", "state": "Andhra Pradesh", "occupation": "Student", "income": 100000, "category": "OBC", "disability": "no"}
    schemes = [{
        "id": "dr-ntr-vaidya-seva",
        "scheme_name": "Dr. NTR Vaidya Seva",
        "status": "Active",
        "category": ["Healthcare", "Health Insurance", "Medical Assistance"],
        "state": "Andhra Pradesh",
        "income_limit": 500000,
    }]

    result = EligibilityService.evaluate_schemes(profile, schemes)

    assert len(result["eligible_schemes"]) == 1
    assert result["eligible_schemes"][0]["id"] == "dr-ntr-vaidya-seva"


def test_general_public_occupation_allows_any_occupation():
    profile = {"age": 60, "gender": "male", "state": "Andhra Pradesh", "occupation": "Student", "income": 100000, "category": "OBC", "disability": "no"}
    schemes = [_scheme(id="dialysis", scheme_name="PM Dialysis", occupation_categories=["Patients", "General Public"])]

    result = EligibilityService.evaluate_schemes(profile, schemes)

    assert len(result["eligible_schemes"]) == 1
    assert result["eligible_schemes"][0]["id"] == "dialysis"
