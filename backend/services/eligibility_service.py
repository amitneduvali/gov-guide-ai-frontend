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
        edu_raw = str(profile.get("education", "") or profile.get("education_level", "")).strip().lower()
        if "post" in edu_raw or "pg" in edu_raw or "master" in edu_raw:
            p["education"] = "post graduate"
        elif "doctor" in edu_raw or "phd" in edu_raw:
            p["education"] = "doctorate"
        elif "diploma" in edu_raw:
            p["education"] = "diploma"
        elif "grad" in edu_raw or "btech" in edu_raw or "degree" in edu_raw or "ug" in edu_raw or "bachelor" in edu_raw:
            p["education"] = "graduate"
        elif "higher secondary" in edu_raw or "12" in edu_raw or "twelfth" in edu_raw or "intermediate" in edu_raw or "inter" in edu_raw:
            p["education"] = "higher secondary"
        elif "high school" in edu_raw or "secondary" in edu_raw or "10" in edu_raw or "tenth" in edu_raw or "matric" in edu_raw:
            p["education"] = "high school"
        elif "middle" in edu_raw or "class 8" in edu_raw or "8th" in edu_raw or "eight" in edu_raw:
            p["education"] = "middle school"
        elif "primary" in edu_raw or "class 5" in edu_raw or "5th" in edu_raw:
            p["education"] = "primary school"
        elif "no formal" in edu_raw or "illiterate" in edu_raw:
            p["education"] = "no formal education"
        else:
            p["education"] = None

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

        return p

    @staticmethod
    def check_eligibility(user_profile, schemes):
        """
        Deterministic, config-driven scoring matching algorithm.
        Returns matching schemes with calculated compatibility scores, sorted descending.
        """
        if not schemes:
            return []

        normalized_user = EligibilityService._normalize_profile(user_profile)
        matched_schemes = []

        # Print debug header for active validation checking
        print(f"\n--- Deterministic Matching Run for Profile: {normalized_user} ---")

        for raw_scheme in schemes:
            scheme_name = raw_scheme.get("scheme_name", "Unknown Scheme")
            
            # Ensure we operate on a copy of the scheme dict so we don't modify database cache
            scheme = raw_scheme.copy()

            # Active check
            if not scheme.get("active", True):
                continue

            score = 0
            matched_on = []
            missing_fields = []
            is_rejected = False
            rejection_reason = ""

            # ----------------------------------------------------
            # 1. Gender Validation (Weight: 15)
            # ----------------------------------------------------
            scheme_genders = [g.lower() for g in scheme.get("gender", ["All"])]
            is_all_gender = "all" in scheme_genders or "any" in scheme_genders
            
            user_gender = normalized_user.get("gender")
            if is_all_gender:
                score += EligibilityService.SCORING_WEIGHTS["gender"]
                matched_on.append("Gender")
            elif user_gender:
                if user_gender in scheme_genders:
                    score += EligibilityService.SCORING_WEIGHTS["gender"]
                    matched_on.append("Gender")
                else:
                    is_rejected = True
                    rejection_reason = f"Gender mismatch (User: '{user_gender}', Scheme expects: {scheme_genders})"
            else:
                # Profile Completeness Penalty
                score += EligibilityService.SCORING_WEIGHTS["gender"] * 0.5
                missing_fields.append("Gender")

            if is_rejected:
                print(f"[REJECTION LOG] Scheme: {scheme_name} | Reason: {rejection_reason}")
                continue

            # ----------------------------------------------------
            # 2. State Validation (Weight: 15)
            # ----------------------------------------------------
            scheme_states = [s.lower() for s in scheme.get("state", ["All"])]
            is_all_state = "all" in scheme_states or "all india" in scheme_states or "any" in scheme_states
            
            user_state = normalized_user.get("state")
            if is_all_state:
                score += EligibilityService.SCORING_WEIGHTS["state"]
                matched_on.append("State")
            elif user_state:
                if user_state.lower() in scheme_states:
                    score += EligibilityService.SCORING_WEIGHTS["state"]
                    matched_on.append("State")
                else:
                    is_rejected = True
                    rejection_reason = f"State mismatch (User: '{user_state}', Scheme expects: {scheme_states})"
            else:
                score += EligibilityService.SCORING_WEIGHTS["state"] * 0.5
                missing_fields.append("State")

            if is_rejected:
                print(f"[REJECTION LOG] Scheme: {scheme_name} | Reason: {rejection_reason}")
                continue

            # ----------------------------------------------------
            # 3. Income Validation (Weight: 20)
            # ----------------------------------------------------
            income_val = scheme.get("income_limit")
            income_limit = int(income_val) if income_val is not None and str(income_val).strip() not in ("", "None", "null") else 99999999
            is_no_income_limit = income_limit >= 99999999
            
            user_income = normalized_user.get("income")
            if is_no_income_limit:
                score += EligibilityService.SCORING_WEIGHTS["income"]
                matched_on.append("Annual Income")
            elif user_income is not None:
                if user_income <= income_limit:
                    score += EligibilityService.SCORING_WEIGHTS["income"]
                    matched_on.append("Annual Income")
                else:
                    is_rejected = True
                    rejection_reason = f"Income limit exceeded (User: Rs. {user_income}, Scheme limit: Rs. {income_limit})"
            else:
                score += EligibilityService.SCORING_WEIGHTS["income"] * 0.5
                missing_fields.append("Annual Income")

            if is_rejected:
                print(f"[REJECTION LOG] Scheme: {scheme_name} | Reason: {rejection_reason}")
                continue

            # ----------------------------------------------------
            # 4. Occupation Validation (Weight: 20)
            # ----------------------------------------------------
            scheme_categories = [c.lower() for c in scheme.get("category", ["All"])]
            is_all_occ = "all" in scheme_categories or "any" in scheme_categories
            
            user_occ = normalized_user.get("occupation")
            if is_all_occ:
                score += EligibilityService.SCORING_WEIGHTS["occupation"]
                matched_on.append("Occupation")
            elif user_occ:
                # Occupation matches category list or keywords list
                occ_keywords = [k.lower() for k in scheme.get("keywords", [])]
                if user_occ in scheme_categories or user_occ in occ_keywords:
                    score += EligibilityService.SCORING_WEIGHTS["occupation"]
                    matched_on.append("Occupation")
                else:
                    # Double check if any aliases of user_occ match category elements
                    occ_matched = False
                    aliases = EligibilityService.OCCUPATION_ALIASES.get(user_occ, [])
                    for alias in aliases:
                        if alias in scheme_categories:
                            occ_matched = True
                            break
                    if occ_matched:
                        score += EligibilityService.SCORING_WEIGHTS["occupation"]
                        matched_on.append("Occupation")
                    else:
                        is_rejected = True
                        rejection_reason = f"Occupation mismatch (User: '{user_occ}', Scheme targets: {scheme_categories})"
            else:
                score += EligibilityService.SCORING_WEIGHTS["occupation"] * 0.5
                missing_fields.append("Occupation")

            if is_rejected:
                print(f"[REJECTION LOG] Scheme: {scheme_name} | Reason: {rejection_reason}")
                continue

            # ----------------------------------------------------
            # 5. Social Category Validation (Weight: 15)
            # ----------------------------------------------------
            scheme_social_cats = [sc.upper() for sc in scheme.get("social_categories", ["All"])]
            is_all_social = "ALL" in scheme_social_cats or "ANY" in scheme_social_cats
            
            user_social_cat = normalized_user.get("social_category")
            if is_all_social:
                score += EligibilityService.SCORING_WEIGHTS["social_category"]
                matched_on.append("Social Category")
            elif user_social_cat:
                if user_social_cat in scheme_social_cats:
                    score += EligibilityService.SCORING_WEIGHTS["social_category"]
                    matched_on.append("Social Category")
                else:
                    is_rejected = True
                    rejection_reason = f"Social Category mismatch (User: '{user_social_cat}', Scheme targets: {scheme_social_cats})"
            else:
                score += EligibilityService.SCORING_WEIGHTS["social_category"] * 0.5
                missing_fields.append("Social Category")

            if is_rejected:
                print(f"[REJECTION LOG] Scheme: {scheme_name} | Reason: {rejection_reason}")
                continue

            # ----------------------------------------------------
            # 6. Education Level Validation (Weight: 15)
            # ----------------------------------------------------
            scheme_edus = scheme.get("education_levels", ["All"])
            scheme_edus_lower = [e.lower() for e in scheme_edus] if isinstance(scheme_edus, list) else [str(scheme_edus).lower()]
            is_all_edu = "all" in scheme_edus_lower or "any" in scheme_edus_lower or "not applicable" in scheme_edus_lower
            
            user_edu = normalized_user.get("education")
            if is_all_edu:
                score += EligibilityService.SCORING_WEIGHTS["education"]
                matched_on.append("Education Level")
            elif user_edu:
                matched = False
                user_edu_lower = user_edu.lower()
                
                for se in scheme_edus_lower:
                    if user_edu_lower == se:
                        matched = True
                        break
                    
                    if user_edu_lower == "primary school":
                        if re.search(r'\b(class|standard|std)\s+[1-5]\b', se):
                            matched = True
                            break
                    elif user_edu_lower == "middle school":
                        if re.search(r'\b(class|standard|std)\s+[6-8]\b', se) or "8th" in se:
                            matched = True
                            break
                    elif user_edu_lower == "high school":
                        if re.search(r'\b(class|standard|std)\s+(9|10)\b', se) or "9th" in se or "10th" in se or "secondary" in se:
                            matched = True
                            break
                    elif user_edu_lower == "higher secondary":
                        if re.search(r'\b(class|standard|std)\s+(11|12)\b', se) or "11th" in se or "12th" in se or any(w in se for w in ["intermediate", "diploma", "iti", "polytechnic"]):
                            matched = True
                            break
                    elif user_edu_lower == "diploma":
                        if any(w in se for w in ["diploma", "polytechnic", "iti", "technical", "higher secondary", "12th", "graduate"]):
                            matched = True
                            break
                    elif user_edu_lower == "graduate":
                        if any(w in se for w in ["undergraduate", "degree", "graduate", "bachelor", "b.pharma", "engineering", "diploma", "polytechnic", "iti", "technical", "professional"]):
                            matched = True
                            break
                    elif user_edu_lower == "post graduate":
                        if any(w in se for w in ["postgraduate", "master", "integrated", "professional", "post graduate"]):
                            matched = True
                            break
                    elif user_edu_lower == "doctorate":
                        if any(w in se for w in ["phd", "doctorate", "doctor"]):
                            matched = True
                            break

                if matched:
                    score += EligibilityService.SCORING_WEIGHTS["education"]
                    matched_on.append("Education Level")
                else:
                    is_rejected = True
                    rejection_reason = f"Education level mismatch (User: '{user_edu}', Scheme expects: {scheme_edus})"
            else:
                score += EligibilityService.SCORING_WEIGHTS["education"] * 0.5
                missing_fields.append("Education Level")

            if is_rejected:
                print(f"[REJECTION LOG] Scheme: {scheme_name} | Reason: {rejection_reason}")
                continue

            # ----------------------------------------------------
            # 7. Final Score Processing & Filter
            # ----------------------------------------------------
            final_percent = int(round(score))
            
            # Filter threshold is >= 50%
            if final_percent >= 50:
                scheme["match_percent"] = final_percent
                scheme["reasoning"] = {
                    "matched_on": matched_on,
                    "missing_fields": missing_fields
                }
                matched_schemes.append(scheme)
                print(f"[MATCH LOG] Scheme: {scheme_name} | Compatibility Score: {final_percent}%")

        # Sort candidate matching schemes by match_percent desc, and then by priority_score desc
        matched_schemes.sort(key=lambda s: (s.get("match_percent", 0), s.get("priority_score", 0)), reverse=True)
        return matched_schemes
