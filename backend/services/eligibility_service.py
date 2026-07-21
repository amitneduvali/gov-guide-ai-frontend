import re

class EligibilityService:
    # 1. Config-Driven Weights Configuration
    SCORING_WEIGHTS = {
        "gender": 15,
        "state": 15,
        "income": 20,
        "occupation": 20,
        "social_category": 15,
        "education": 15
    }

    # 2. Occupation Aliases Taxonomy
    OCCUPATION_ALIASES = {
        "farmer": ["agriculture", "cultivator", "farming", "kisan", "agricultural worker", "husbandry"],
        "student": ["studying", "scholar", "college", "school", "education", "btech", "degree", "class"],
        "business": ["entrepreneur", "startup", "merchant", "trader", "self-employed", "owner", "business owner", "micro-enterprise"],
        "unemployed": ["jobless", "dropout", "dropouts"]
    }

    @staticmethod
    def filter(schemes, user_profile):
        """Alias required by DecisionController"""
        print(f'Retrieved schemes: {len(schemes)}')
        matched = EligibilityService.filter_schemes(schemes, user_profile)
        print(f'Eligible schemes: {len(matched)}')
        return matched

    @staticmethod
    def filter_schemes(schemes, user_profile):
        """
        Bulletproof compatibility alias that supports both (schemes, user_profile) 
        and (user_profile, schemes) parameter order.
        """
        if isinstance(schemes, dict) and isinstance(user_profile, list):
            return EligibilityService.check_eligibility(schemes, user_profile)
        return EligibilityService.check_eligibility(user_profile, schemes)

    @staticmethod
    def _normalize_profile(profile):
        """
        Normalizes and standardizes user profile values into canonical enums.
        """
        p = {}
        if not profile:
            profile = {}
            
        # Age
        try:
            p["age"] = int(profile.get("age")) if profile.get("age") is not None and str(profile.get("age")).strip() != "" else None
        except:
            p["age"] = None
            
        # Income
        try:
            p["income"] = int(profile.get("income")) if profile.get("income") is not None and str(profile.get("income")).strip() != "" else None
        except:
            p["income"] = None

        # Gender canonical enums
        gender_raw = str(profile.get("gender", "")).strip().lower()
        if gender_raw in ["female", "girl", "woman", "f"]:
            p["gender"] = "female"
        elif gender_raw in ["male", "boy", "man", "m"]:
            p["gender"] = "male"
        elif gender_raw in ["other", "transgender", "o"]:
            p["gender"] = "other"
        else:
            p["gender"] = None

        # State canonicalization
        state_raw = str(profile.get("state", "")).strip().title()
        p["state"] = state_raw if state_raw and state_raw != "None" else None

        # Social Category canonical enums
        cat_raw = str(profile.get("category", "")).strip().upper()
        if cat_raw in ["OBC", "OTHER BACKWARD CLASS", "OTHER BACKWARD CLASSES"]:
            p["social_category"] = "OBC"
        elif cat_raw in ["HEALTHCARE", "HEALTH", "MEDICAL"]:
            p["category"] = "healthcare"
            p["social_category"] = None
        elif cat_raw in ["SC", "SCHEDULED CASTE", "SCHEDULED CASTES"]:
            p["social_category"] = "SC"
        elif cat_raw in ["ST", "SCHEDULED TRIBE", "SCHEDULED TRIBES"]:
            p["social_category"] = "ST"
        elif cat_raw in ["EWS", "ECONOMICALLY WEAKER SECTION", "ECONOMICALLY WEAKER SECTIONS"]:
            p["social_category"] = "EWS"
        elif cat_raw in ["MINORITY", "MINORITY COMMUNITY"]:
            p["social_category"] = "Minority"
        elif cat_raw in ["GENERAL", "GEN", "OPEN"]:
            p["social_category"] = "General"
        else:
            p["social_category"] = None

        # Education Level canonicalization
        edu_raw = str(profile.get("education") or profile.get("education_level", "")).strip().lower()
        if "post" in edu_raw or "pg" in edu_raw or "master" in edu_raw:
            p["education_level"] = "post graduate"
        elif "doctor" in edu_raw or "phd" in edu_raw:
            p["education_level"] = "doctorate"
        elif "diploma" in edu_raw:
            p["education_level"] = "diploma"
        elif "grad" in edu_raw or "btech" in edu_raw or "degree" in edu_raw or "ug" in edu_raw or "bachelor" in edu_raw:
            p["education_level"] = "graduate"
        elif "higher secondary" in edu_raw or "12" in edu_raw or "twelfth" in edu_raw or "intermediate" in edu_raw or "inter" in edu_raw:
            p["education_level"] = "higher secondary"
        elif "high school" in edu_raw or "secondary" in edu_raw or "10" in edu_raw or "tenth" in edu_raw or "matric" in edu_raw:
            p["education_level"] = "high school"
        elif "middle" in edu_raw or "class 8" in edu_raw or "8th" in edu_raw or "eight" in edu_raw:
            p["education_level"] = "middle school"
        elif "primary" in edu_raw or "class 5" in edu_raw or "5th" in edu_raw:
            p["education_level"] = "primary school"
        elif "no formal" in edu_raw or "illiterate" in edu_raw:
            p["education_level"] = "no formal education"
        else:
            p["education_level"] = None

        # Occupation normalization utilizing Aliases
        occ_raw = str(profile.get("occupation", "")).strip().lower()
        if not occ_raw:
            p["occupation"] = None
        else:
            canonical_occ = None
            for canon, aliases in EligibilityService.OCCUPATION_ALIASES.items():
                if occ_raw == canon or occ_raw in aliases or any(alias in occ_raw for alias in aliases):
                    canonical_occ = canon
                    break
            p["occupation"] = canonical_occ if canonical_occ else occ_raw

        # Disability normalization
        dis_val = profile.get("disability")
        if dis_val is not None:
            dis_str = str(dis_val).strip().lower()
            if dis_str in ["yes", "true", "1", "disabled", "specially-abled", "specially abled"]:
                p["disability"] = True
            elif dis_str in ["no", "false", "0", "not disabled"]:
                p["disability"] = False
            else:
                p["disability"] = None
        else:
            p["disability"] = None

        # Minority normalization
        min_val = profile.get("minority")
        if min_val is not None:
            min_str = str(min_val).strip().lower()
            if min_str in ["yes", "true", "1", "minority"]:
                p["minority"] = True
            elif min_str in ["no", "false", "0", "not minority"]:
                p["minority"] = False
            else:
                p["minority"] = None
        else:
            p["minority"] = None

        return p

    @staticmethod
    def _education_matches(user_education, scheme_edus_lower):
        """Match normalized user education levels against scheme-specific education labels."""
        alias_groups = {
            "higher secondary": ["class 11", "class 12", "12th", "twelfth", "intermediate", "higher secondary"],
            "high school": ["class 9", "class 10", "10th", "tenth", "secondary", "high school", "ssc"],
            "graduate": ["undergraduate", "degree", "bachelor", "graduate", "ug", "btech", "be", "ba", "bsc", "bcom"],
            "post graduate": ["postgraduate", "master", "pg", "mba", "mtech", "mca", "msc", "ma", "mcom"],
            "diploma": ["diploma", "polytechnic"]
        }
        for normalized, aliases in alias_groups.items():
            if user_education == normalized:
                if any(alias in scheme_edus_lower for alias in aliases):
                    return True
        return False

    @staticmethod
    def check_eligibility(user_profile, schemes):
        """
        Deterministic, config-driven scoring matching algorithm with strict validation.
        Returns matching schemes that satisfy all provided conditions (strict AND validation).
        """
        if not schemes:
            return []

        normalized_user = EligibilityService._normalize_profile(user_profile)
        eligible_schemes = []

        print(f"\n--- Deterministic Strict Matching Run for Profile: {normalized_user} ---")

        for raw_scheme in schemes:
            scheme_name = raw_scheme.get("scheme_name", "Unknown Scheme")
            scheme = raw_scheme.copy()

            if not scheme.get("active", True):
                continue

            matched_on = []
            missing_fields = []
            is_rejected = False
            rejection_reasons = []

            # 1. Gender Validation (Strict)
            scheme_genders = [g.lower() for g in scheme.get("gender", [])]
            if not scheme_genders:
                scheme_genders = ["all"]
                
            is_all_gender = "all" in scheme_genders or "any" in scheme_genders
            user_gender = normalized_user.get("gender")
            if not is_all_gender:
                if not user_gender:
                    is_rejected = True
                    rejection_reasons.append("Gender required but not provided")
                elif user_gender not in scheme_genders:
                    is_rejected = True
                    rejection_reasons.append(f"Gender mismatch (User: '{user_gender}', Scheme expects: {scheme_genders})")
                else:
                    matched_on.append("Gender")

            # 2. State Validation (Strict)
            scheme_states = [s.lower() for s in scheme.get("state", ["All"])]
            is_all_state = "all" in scheme_states or "all india" in scheme_states or "any" in scheme_states
            user_state = normalized_user.get("state")
            if not is_all_state:
                if not user_state:
                    is_rejected = True
                    rejection_reasons.append("State required but not provided")
                elif user_state.lower() not in scheme_states:
                    is_rejected = True
                    rejection_reasons.append(f"State mismatch (User: '{user_state}', Scheme expects: {scheme_states})")
                else:
                    matched_on.append("State")

            # 3. Income Validation (Strict)
            income_val = scheme.get("income_limit")
            income_limit = int(income_val) if income_val is not None and str(income_val).strip() not in ("", "None", "null") else 99999999
            is_no_income_limit = income_limit >= 99999999
            user_income = normalized_user.get("income")
            if not is_no_income_limit:
                if user_income is None:
                    is_rejected = True
                    rejection_reasons.append("Income required but not provided")
                elif user_income > income_limit:
                    is_rejected = True
                    rejection_reasons.append(f"Income limit exceeded (User: Rs. {user_income}, Scheme limit: Rs. {income_limit})")
                else:
                    matched_on.append("Annual Income")

            # 4. Occupation Validation (Strict)
            scheme_categories = [c.lower() for c in scheme.get("category", ["All"])]
            scheme_occs = [o.lower() for o in scheme.get("occupation_categories", [])]
            is_all_occ = "all" in scheme_categories or "any" in scheme_categories or ("all" in scheme_occs)
            user_occ = normalized_user.get("occupation")
            
            if not is_all_occ:
                if not user_occ:
                    is_rejected = True
                    rejection_reasons.append("Occupation required but not provided")
                else:
                    user_occ_lower = user_occ.lower()
                    occ_matched = True
                        
                    if occ_matched and not is_all_occ:
                        # Check strict target list
                        occ_keywords = [k.lower() for k in scheme.get("keywords", [])]
                        target_list = scheme_occs if scheme_occs else scheme_categories
                        if user_occ_lower in target_list or user_occ_lower in occ_keywords:
                            pass # Matched
                        else:
                            aliases = EligibilityService.OCCUPATION_ALIASES.get(user_occ_lower, [])
                            if not any(alias in target_list or alias in occ_keywords for alias in aliases):
                                occ_matched = False

                    if occ_matched:
                        matched_on.append("Occupation")
                    else:
                        is_rejected = True
                        rejection_reasons.append(f"Occupation mismatch (User: '{user_occ}', Scheme targets: {scheme_occs or scheme_categories})")

            # 5. Social Category Validation (Strict)
            scheme_social_cats = [sc.upper() for sc in scheme.get("social_categories", ["All"])]
            is_all_social = "ALL" in scheme_social_cats or "ANY" in scheme_social_cats
            user_social_cat = normalized_user.get("social_category")
            if not is_all_social:
                if not user_social_cat:
                    is_rejected = True
                    rejection_reasons.append("Social Category required but not provided")
                elif user_social_cat not in scheme_social_cats:
                    is_rejected = True
                    rejection_reasons.append(f"Social Category mismatch (User: '{user_social_cat}', Scheme targets: {scheme_social_cats})")
                else:
                    matched_on.append("Social Category")

            # 6. Education Level Validation (Strict)
            scheme_edus = scheme.get("education_levels", ["All"])
            scheme_edus_lower = [e.lower() for e in scheme_edus] if isinstance(scheme_edus, list) else [str(scheme_edus).lower()]
            is_all_edu = "all" in scheme_edus_lower or "any" in scheme_edus_lower or "not applicable" in scheme_edus_lower
            user_edu = normalized_user.get("education_level")
            if not is_all_edu:
                if not user_edu:
                    is_rejected = True
                    rejection_reasons.append("Education Level required but not provided")
                else:
                    matched = False
                    user_edu_lower = user_edu.lower()
                    if user_edu_lower in scheme_edus_lower:
                        matched = True
                    elif EligibilityService._education_matches(user_edu_lower, scheme_edus_lower):
                        matched = True
                            
                    if matched:
                        matched_on.append("Education Level")
                    else:
                        is_rejected = True
                        rejection_reasons.append(f"Education level mismatch (User: '{user_edu}', Scheme expects: {scheme_edus})")

            # 7. Age Validation (Strict AND check)
            user_age = normalized_user.get("age")
            age_min = scheme.get("age_min")
            age_max = scheme.get("age_max")
            
            if age_min is not None or age_max is not None:
                if user_age is None:
                    is_rejected = True
                    rejection_reasons.append("Age required but not provided")
                else:
                    if age_min is not None and user_age < age_min:
                        is_rejected = True
                        rejection_reasons.append(f"Age under limit (User age: {user_age}, Min age: {age_min})")
                    elif age_max is not None and user_age > age_max:
                        is_rejected = True
                        rejection_reasons.append(f"Age over limit (User age: {user_age}, Max age: {age_max})")
                    else:
                        matched_on.append("Age")

            # 8. Disability Validation (Strict)
            user_disability = normalized_user.get("disability")
            is_disability_scheme = bool(scheme.get("disability_required", False))
            if is_disability_scheme:
                if user_disability is not True:
                    is_rejected = True
                    rejection_reasons.append("Disability required but user is explicitly not disabled or unknown")

            # 9. Minority Validation (Strict)
            user_minority = normalized_user.get("minority")
            is_minority_scheme = bool(scheme.get("minority_required", False))
            if is_minority_scheme:
                if user_minority is not True:
                    is_rejected = True
                    rejection_reasons.append("Minority status required but user is explicitly not a minority or unknown")

            if is_rejected:
                print(f"[REJECTION LOG] Scheme: {scheme_name} | Reasons: {'; '.join(rejection_reasons)}")
                # Do not return rejected schemes in the eligible result set.
                continue

            # 12. Final Processing
            # If it passed all rejection rules, it's a 100% match.
            scheme["is_eligible"] = True
            scheme["match_percent"] = 100
            scheme["reasoning"] = {
                "matched_on": matched_on,
                "missing_fields": missing_fields,
                "rejection_reasons": []
            }
            eligible_schemes.append(scheme)
            print(f"[MATCH LOG] Scheme: {scheme_name} | Compatibility Score: 100%")

        eligible_schemes.sort(key=lambda s: (-s.get("priority_score", 0), -s.get("match_percent", 0)))
        return eligible_schemes
