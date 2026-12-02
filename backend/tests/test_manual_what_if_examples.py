import sys
from pathlib import Path
import json

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import create_app
from models.scheme_model import SchemeModel


def _scheme(**overrides):
    base = {
        "id": "scheme-unknown",
        "scheme_name": "Demo Scheme",
        "active": True,
        "gender": ["All"],
        "state": ["All"],
        "social_categories": ["All"],
        "education_levels": ["All"],
        "occupation_categories": ["All"],
        "income_limit": None,
        "eligibility": [],
        "priority_score": 1,
    }
    base.update(overrides)
    return base


def test_manual_examples(monkeypatch):
    app = create_app()
    client = app.test_client()

    schemes = [
        _scheme(id="always-eligible", scheme_name="Universal Support", income_limit=None),
        _scheme(id="low-income-300", scheme_name="Low Income Relief 300k", income_limit=300000),
        _scheme(id="obc-only", scheme_name="OBC Opportunity", social_categories=["OBC"], income_limit=None),
        _scheme(id="disability-benefit", scheme_name="Disability Support", disability_required=True),
        _scheme(id="graduate-scholarship", scheme_name="Graduate Scholarship", education_levels=["Graduate"]),
    ]

    monkeypatch.setattr(SchemeModel, "get_all_schemes", staticmethod(lambda: schemes))

    examples = []

    # Example 1: income 500k -> 200k
    base1 = {"age": 30, "gender": "male", "state": "Karnataka", "occupation": "Business", "income": 500000, "category": "General", "education": "Graduate", "disability": "no"}
    changes1 = {"income": 200000}
    examples.append(("Income drop to 200k", base1, changes1))

    # Example 2: category General -> OBC
    base2 = {"age": 28, "gender": "female", "state": "Karnataka", "occupation": "Student", "income": 250000, "category": "General", "education": "Higher Secondary", "disability": "no"}
    changes2 = {"category": "OBC"}
    examples.append(("Category to OBC", base2, changes2))

    # Example 3: disability No -> Yes
    base3 = {"age": 40, "gender": "male", "state": "Karnataka", "occupation": "Farmer", "income": 350000, "category": "General", "education": "High School", "disability": "no"}
    changes3 = {"disability": "yes"}
    examples.append(("Disability to yes", base3, changes3))

    # Example 4: education Higher Secondary -> Graduate
    base4 = {"age": 19, "gender": "male", "state": "Karnataka", "occupation": "Student", "income": 150000, "category": "General", "education": "Higher Secondary", "disability": "no"}
    changes4 = {"education": "Graduate"}
    examples.append(("Education to Graduate", base4, changes4))

    for title, base, changes in examples:
        orig_copy = json.loads(json.dumps(base))
        payload = {"profile": base, "changes": changes}
        resp = client.post("/api/schemes/what-if", json=payload)
        assert resp.status_code == 200, f"{title} failed with status {resp.status_code}"
        data = resp.get_json()
        assert data["status"] == "success"
        print("---", title, "---")
        print("Before eligible:", data["data"]["before"]["eligible_count"]) 
        print("After eligible:", data["data"]["after"]["eligible_count"]) 
        print("Newly eligible:", [item["scheme"]["scheme_name"] for item in data["data"].get("newly_eligible", [])])
        print("Became ineligible:", [item["scheme"]["scheme_name"] for item in data["data"].get("became_ineligible", [])])
        # Ensure original profile not mutated
        assert base == orig_copy, f"Original profile mutated for {title}"
