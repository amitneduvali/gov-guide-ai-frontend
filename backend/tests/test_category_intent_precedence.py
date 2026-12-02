import pytest
from services.category_service import CategoryService
from services.eligibility_service import EligibilityService
from services.response_builder import ResponseBuilder
from models.scheme_model import SchemeModel

# Test Schemes Fixture
TEST_SCHEMES = [
    {
        "id": "pmjay-health",
        "scheme_name": "Ayushman Bharat PM-JAY",
        "category": ["Healthcare", "Health"],
        "description": "Cashless health cover up to 5 lakhs for secondary and tertiary healthcare.",
        "gender": ["all"],
        "state": ["all"],
        "income_limit": 500000,
        "occupation_categories": ["all"],
        "social_categories": ["All"],
        "education_levels": ["All"],
        "priority_score": 10,
        "active": True
    },
    {
        "id": "mudra-business",
        "scheme_name": "Pradhan Mantri Mudra Yojana",
        "category": ["Business", "Loan"],
        "description": "Loans up to 10 lakhs for micro and small enterprises.",
        "gender": ["all"],
        "state": ["all"],
        "income_limit": 99999999,
        "occupation_categories": ["business"],
        "social_categories": ["All"],
        "education_levels": ["All"],
        "priority_score": 9,
        "active": True
    },
    {
        "id": "post-matric-edu",
        "scheme_name": "Post Matric Scholarship",
        "category": ["Education", "Student"],
        "description": "Financial assistance for post-matriculation or post-secondary education.",
        "gender": ["all"],
        "state": ["all"],
        "income_limit": 250000,
        "occupation_categories": ["student"],
        "social_categories": ["All"],
        "education_levels": ["graduate", "higher secondary"],
        "priority_score": 8,
        "active": True
    },
    {
        "id": "pm-kisan-agri",
        "scheme_name": "PM Kisan Samman Nidhi",
        "category": ["Agriculture", "Farmer"],
        "description": "Income support of Rs 6,000 per year for farmer families.",
        "gender": ["all"],
        "state": ["all"],
        "income_limit": 99999999,
        "occupation_categories": ["farmer"],
        "social_categories": ["All"],
        "education_levels": ["All"],
        "priority_score": 9,
        "active": True
    }
]

class TestCategoryIntentPrecedence:
    """
    Regression test suite enforcing explicit category/intent precedence over occupation:
    Precedence:
    1. Explicit user-requested category/goal
    2. Explicit scheme/category constraints from conversation
    3. Profile attributes (occupation, education, state, etc.) used strictly for deterministic ELIGIBILITY
    4. Broad recommendation only when no specific category was requested
    """

    def test_synonym_normalization(self):
        """Test normalization of various user queries into canonical categories."""
        assert CategoryService.normalize_category("healthcare schemes") == "Healthcare"
        assert CategoryService.normalize_category("medical schemes") == "Healthcare"
        assert CategoryService.normalize_category("schemes for health") == "Healthcare"
        assert CategoryService.normalize_category("I need medical assistance") == "Healthcare"

        assert CategoryService.normalize_category("education scholarships") == "Education"
        assert CategoryService.normalize_category("student scholarships") == "Education"
        assert CategoryService.normalize_category("I need a scholarship for BTech") == "Education"

        assert CategoryService.normalize_category("farmer schemes") == "Agriculture"
        assert CategoryService.normalize_category("agriculture schemes") == "Agriculture"
        assert CategoryService.normalize_category("What schemes are available for farmers?") == "Agriculture"

        assert CategoryService.normalize_category("business schemes") == "Business"
        assert CategoryService.normalize_category("Show business schemes") == "Business"
        assert CategoryService.normalize_category("msme schemes") == "Business"

        assert CategoryService.normalize_category("women welfare schemes") == "Women"
        assert CategoryService.normalize_category("housing schemes") == "Housing"
        assert CategoryService.normalize_category("pension schemes") == "Pension"
        assert CategoryService.normalize_category("What schemes can help with disability?") == "Disability"

        # Broad queries with no explicit category
        assert CategoryService.normalize_category("What government schemes am I eligible for?") is None
        assert CategoryService.normalize_category("I don't know what schemes I qualify for") is None

    def test_case_a_healthcare_plus_business_occupation(self):
        """
        Case A: User requested Healthcare + occupation is Business.
        Expected: Healthcare schemes returned. NO business schemes in recommendation or Best Match!
        """
        profile = {
            "age": 22,
            "gender": "male",
            "state": "Andhra Pradesh",
            "occupation": "business",
            "income": 200000,
            "goal": "I am looking for healthcare schemes"
        }
        resolved_category = CategoryService.resolve_category(user_profile=profile)
        assert resolved_category == "Healthcare"

        candidates = CategoryService.filter_schemes_by_category(TEST_SCHEMES, resolved_category)
        eligible = EligibilityService.check_eligibility(profile, candidates)

        # Must include PMJAY
        scheme_names = [s["scheme_name"] for s in eligible]
        assert "Ayushman Bharat PM-JAY" in scheme_names
        # Must NOT include Mudra loan
        assert "Pradhan Mantri Mudra Yojana" not in scheme_names

        best_match_info = ResponseBuilder.build_best_match(profile, eligible, goal=resolved_category)
        best = best_match_info["best_match"]
        assert best is not None
        assert best["scheme"]["scheme_name"] == "Ayushman Bharat PM-JAY"

    def test_case_b_education_plus_business_occupation(self):
        """
        Case B: User requested Education + occupation is Business.
        Expected: Education schemes evaluated. NO business schemes returned.
        """
        profile = {
            "age": 20,
            "gender": "male",
            "state": "Andhra Pradesh",
            "occupation": "business",
            "education": "graduate",
            "income": 100000,
            "goal": "education scholarships"
        }
        resolved_category = CategoryService.resolve_category(user_profile=profile)
        assert resolved_category == "Education"

        candidates = CategoryService.filter_schemes_by_category(TEST_SCHEMES, resolved_category)
        for s in candidates:
            assert CategoryService.scheme_matches_category(s, "Education")
            assert not CategoryService.scheme_matches_category(s, "Business")

    def test_case_c_agriculture_plus_business_occupation(self):
        """
        Case C: Agriculture query + Business occupation.
        Expected: Agriculture schemes evaluated, no business schemes returned.
        """
        profile = {
            "age": 45,
            "gender": "male",
            "state": "Punjab",
            "occupation": "business",
            "goal": "agriculture schemes"
        }
        resolved_category = CategoryService.resolve_category(user_profile=profile)
        assert resolved_category == "Agriculture"

        candidates = CategoryService.filter_schemes_by_category(TEST_SCHEMES, resolved_category)
        scheme_names = [s["scheme_name"] for s in candidates]
        assert "PM Kisan Samman Nidhi" in scheme_names
        assert "Pradhan Mantri Mudra Yojana" not in scheme_names

    def test_case_d_business_plus_business_occupation(self):
        """
        Case D: User requested Business + occupation is Business.
        Expected: Business schemes returned and eligible.
        """
        profile = {
            "age": 30,
            "gender": "male",
            "state": "Maharashtra",
            "occupation": "business",
            "income": 300000,
            "goal": "I want business schemes"
        }
        resolved_category = CategoryService.resolve_category(user_profile=profile)
        assert resolved_category == "Business"

        candidates = CategoryService.filter_schemes_by_category(TEST_SCHEMES, resolved_category)
        eligible = EligibilityService.check_eligibility(profile, candidates)
        scheme_names = [s["scheme_name"] for s in eligible]
        assert "Pradhan Mantri Mudra Yojana" in scheme_names

    def test_case_e_no_category_specified_plus_business_occupation(self):
        """
        Case E: Query: 'What government schemes am I eligible for?' + occupation=Business.
        Expected: Broad recommendations across all eligible categories (can include both business & healthcare).
        """
        profile = {
            "age": 28,
            "gender": "female",
            "state": "Delhi",
            "occupation": "business",
            "income": 200000,
            "goal": "What government schemes am I eligible for?"
        }
        resolved_category = CategoryService.resolve_category(user_profile=profile)
        assert resolved_category is None  # Broad recommendation

        candidates = CategoryService.filter_schemes_by_category(TEST_SCHEMES, resolved_category)
        assert len(candidates) == len(TEST_SCHEMES)

        eligible = EligibilityService.check_eligibility(profile, candidates)
        eligible_names = [s["scheme_name"] for s in eligible]
        # Both PMJAY and Mudra can be eligible for a low-income business owner in broad recommendation
        assert "Ayushman Bharat PM-JAY" in eligible_names
        assert "Pradhan Mantri Mudra Yojana" in eligible_names

    def test_case_f_healthcare_plus_farmer_occupation(self):
        """
        Case F: Healthcare + Farmer occupation.
        Expected: Healthcare schemes returned, NOT farmer schemes.
        """
        profile = {
            "age": 40,
            "gender": "male",
            "state": "Uttar Pradesh",
            "occupation": "farmer",
            "income": 100000,
            "goal": "schemes for health"
        }
        resolved_category = CategoryService.resolve_category(user_profile=profile)
        assert resolved_category == "Healthcare"

        candidates = CategoryService.filter_schemes_by_category(TEST_SCHEMES, resolved_category)
        eligible = EligibilityService.check_eligibility(profile, candidates)
        scheme_names = [s["scheme_name"] for s in eligible]
        assert "Ayushman Bharat PM-JAY" in scheme_names
        assert "PM Kisan Samman Nidhi" not in scheme_names

    def test_case_g_healthcare_plus_student_occupation(self):
        """
        Case G: Healthcare + Student occupation.
        Expected: Healthcare schemes returned, NOT student scholarships.
        """
        profile = {
            "age": 19,
            "gender": "female",
            "state": "Karnataka",
            "occupation": "student",
            "income": 80000,
            "goal": "medical schemes"
        }
        resolved_category = CategoryService.resolve_category(user_profile=profile)
        assert resolved_category == "Healthcare"

        candidates = CategoryService.filter_schemes_by_category(TEST_SCHEMES, resolved_category)
        eligible = EligibilityService.check_eligibility(profile, candidates)
        scheme_names = [s["scheme_name"] for s in eligible]
        assert "Ayushman Bharat PM-JAY" in scheme_names
        assert "Post Matric Scholarship" not in scheme_names

    def test_multi_turn_category_persistence(self):
        """
        Multi-turn test:
        Turn 1: User says 'I need healthcare schemes' -> category = Healthcare
        Turn 2: User says 'I am a business owner' -> category remains Healthcare, occupation = Business
        Next recommendation must be healthcare-focused.
        """
        session_state = {}
        # Turn 1
        query_1 = "I need healthcare schemes"
        cat_1 = CategoryService.normalize_category(query_1)
        assert cat_1 == "Healthcare"
        session_state["requested_category"] = cat_1

        # Turn 2
        query_2 = "I am a business owner"
        cat_2 = CategoryService.normalize_category(query_2)
        assert cat_2 is None  # no new category requested in Turn 2

        # Precedence check: session remembered category persists!
        final_category = session_state.get("requested_category")
        assert final_category == "Healthcare"

        profile_after_turn_2 = {
            "occupation": "business",
            "age": 30,
            "state": "Andhra Pradesh",
            "income": 200000,
            "requested_category": final_category
        }
        candidates = CategoryService.filter_schemes_by_category(TEST_SCHEMES, final_category)
        eligible = EligibilityService.check_eligibility(profile_after_turn_2, candidates)
        scheme_names = [s["scheme_name"] for s in eligible]
        assert "Ayushman Bharat PM-JAY" in scheme_names
        assert "Pradhan Mantri Mudra Yojana" not in scheme_names
