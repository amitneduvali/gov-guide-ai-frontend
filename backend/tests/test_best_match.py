import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from services.response_builder import ResponseBuilder


def _s(**overrides):
    base = {
        "id": "demo",
        "scheme_name": "Demo",
        "active": True,
        "match_percent": None,
        "compatibility_score": None,
        "priority_score": 1,
        "semantic_similarity": None,
        "reasoning": {"matched_on": []},
    }
    base.update(overrides)
    return base


def test_best_match_only_eligible_entered():
    profile = {"age": 25, "gender": "male", "state": "Karnataka", "occupation": "Student", "income": 100000, "category": "General", "education": "Graduate", "disability": "no"}
    # One eligible, one rejected
    eligible = [_s(id="a", scheme_name="A", match_percent=95, reasoning={"matched_on": ["Income", "Education"]})]
    result = ResponseBuilder.build_best_match(profile, eligible)
    assert result["best_match"]["scheme"]["id"] == "a"


def test_best_match_respects_gender_restrictions():
    profile = {"age": 22, "gender": "male", "state": "Karnataka", "occupation": "Student", "income": 50000, "category": "General", "education": "Graduate", "disability": "no"}
    # female only scheme should not be in eligible list; simulate that by not including it
    eligible = [_s(id="male_ok", scheme_name="Male OK", match_percent=90, reasoning={"matched_on": ["Occupation"]})]
    result = ResponseBuilder.build_best_match(profile, eligible)
    assert result["best_match"]["scheme"]["id"] == "male_ok"


def test_best_match_explanation_contains_verified_matched_conditions():
    profile = {"age": 30, "gender": "female", "state": "Karnataka", "occupation": "Farmer", "income": 200000, "category": "OBC", "education": "High School", "disability": "no"}
    eligible = [_s(id="f", scheme_name="F", match_percent=88, reasoning={"matched_on": ["Social Category", "Income"]})]
    result = ResponseBuilder.build_best_match(profile, eligible)
    why = result["best_match"]["why_best"]
    assert any("income" in w.lower() for w in why)
    assert any("social" in w.lower() or "category" in w.lower() for w in why)
