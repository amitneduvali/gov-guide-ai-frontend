import sys
from pathlib import Path
import json

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import create_app
from models.scheme_model import SchemeModel


def _scheme(**overrides):
    base = {
        "id": "demo-low-income",
        "scheme_name": "Low Income Relief",
        "active": True,
        "gender": ["All"],
        "state": ["All"],
        "social_categories": ["All"],
        "education_levels": ["All"],
        "occupation_categories": ["All"],
        "income_limit": 300000,
        "eligibility": [],
        "priority_score": 1,
    }
    base.update(overrides)
    return base


def test_what_if_income_reduction_creates_new_eligibility(monkeypatch):
    app = create_app()
    client = app.test_client()

    # Prepare controlled schemes: one always-eligible, one income-limited
    schemes = [
        _scheme(id="always-eligible", scheme_name="Universal Support", income_limit=None),
        _scheme(id="low-income", scheme_name="Low Income Relief", income_limit=300000),
    ]

    monkeypatch.setattr(SchemeModel, "get_all_schemes", staticmethod(lambda: schemes))

    base_profile = {"age": 30, "gender": "male", "state": "Karnataka", "occupation": "Business", "income": 500000}
    original_copy = json.loads(json.dumps(base_profile))

    payload = {"profile": base_profile, "changes": {"income": 300000}}

    resp = client.post("/api/schemes/what-if", json=payload)
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "success"

    result = data["data"]
    assert result["before"]["eligible_count"] == 1
    assert result["after"]["eligible_count"] == 2

    # newly_eligible should include the low-income scheme
    keys = [item["key"] for item in result.get("newly_eligible", [])]
    assert "low-income" in keys

    # The original profile object must remain unchanged
    assert base_profile == original_copy
