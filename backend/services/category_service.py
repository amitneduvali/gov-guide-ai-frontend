import re

class CategoryService:
    """
    Central authoritative service for category normalization and precedence rules.
    Prevents category leakage (e.g. occupation=Business overriding requested Healthcare schemes).

    Precedence:
    1. Explicit user-requested category / goal
    2. Explicit scheme/category constraints from conversation
    3. Profile attributes (occupation, education, etc.) used strictly for deterministic ELIGIBILITY
    4. Broad recommendation only when no specific category was requested
    """

    CANONICAL_CATEGORIES = {
        "Healthcare": {
            "synonyms": [
                "healthcare", "health", "medical", "schemes for health", "healthcare schemes",
                "healthcare scheme", "health scheme", "health schemes", "medical schemes",
                "medical scheme", "government healthcare schemes", "government healthcare scheme",
                "government health schemes", "government health scheme", "hospital", "hospitalization",
                "hospital treatment", "treatment", "medical treatment", "treatment assistance", "medical assistance",
                "medicine", "medicines", "health insurance", "ayushman", "swasthya", "sanitary", "doctor",
                "clinical", "medication", "health care", "mediclaim", "wellness", "maternity health",
                "cancer", "cancer treatment", "oncology", "chemotherapy", "dialysis",
                "critical illness", "critical medical", "disability-related healthcare assistance",
                "chronic disease", "chronic diseases"
            ],
            "scheme_keywords": [
                "healthcare", "health", "medical", "hospital", "hospitalization", "ayushman",
                "treatment", "medicine", "pmjay", "swasthya", "disease", "dialysis",
                "cancer", "illness", "cashless treatment", "medical assistance",
                "health insurance", "chronic disease support", "public healthcare", "vaidya seva"
            ]
        },
        "Education": {
            "synonyms": [
                "education", "scholarship", "scholarships", "education scholarships",
                "education scholarship", "student scholarships", "student scholarship",
                "scholarships for students", "scholarship for students", "study", "studying",
                "school", "college", "university", "tuition", "fellowship", "fellowships",
                "stipend", "btech", "degree", "diploma", "post-matric", "pre-matric",
                "higher education", "student schemes", "student scheme", "schemes for students",
                "schemes for student", "school students", "school student", "college students",
                "college student", "student", "students", "teachers", "teacher", "teaching",
                "faculty", "educators", "educator", "schemes related to teachers",
                "schemes for teachers", "schemes for teaching", "educational assistance",
                "educational", "education schemes", "education scheme"
            ],
            "scheme_keywords": [
                "education", "scholarship", "scholarships", "student", "students", "school",
                "college", "study", "fellowship", "vidya", "yasasvi", "pragati", "saksham",
                "higher education", "school education", "technical education", "student welfare",
                "fee reimbursement", "diploma", "degree", "apprenticeship"
            ]
        },
        "Agriculture": {
            "synonyms": [
                "agriculture", "farmer", "farmers", "farmer schemes", "farmer scheme",
                "government schemes for farmers", "schemes for farmers", "agriculture schemes",
                "agriculture scheme", "farming", "farming schemes", "agricultural", "kisan",
                "crop", "crops", "land", "cultivator", "cultivators", "farm", "irrigation",
                "tractor", "fertilizer", "seed", "seeds", "horticulture", "krishi", "fasal",
                "available for farmers", "agricultural subsidy", "agricultural subsidies",
                "organic farming", "sustainable agriculture"
            ],
            "scheme_keywords": [
                "agriculture", "farmer", "farmers", "farmer welfare", "kisan", "crop", "crops",
                "farming", "land", "agricultural", "krishi", "fasal", "soil health",
                "sustainable agriculture", "sustainable farming", "organic farming", "irrigation",
                "agri startup", "agri entrepreneurship", "crop protection", "beekeeping"
            ]
        },
        "Business": {
            "synonyms": [
                "business", "business schemes", "business scheme", "business loan",
                "business loans", "business loan schemes", "business loan scheme", "msme",
                "msme schemes", "msme scheme", "startup", "startups", "startup schemes",
                "entrepreneur", "entrepreneurs", "entrepreneurship", "trade", "enterprise",
                "enterprises", "micro enterprise", "micro enterprises", "small business",
                "small businesses", "mudra", "shopkeeper", "merchant", "commerce",
                "self-employed business", "self employment", "self employed", "business owners",
                "business owner", "business people", "businessman", "businessmen",
                "schemes related to business", "schemes related to business people"
            ],
            "scheme_keywords": [
                "business", "msme", "enterprise", "enterprises", "startup", "startups",
                "entrepreneur", "entrepreneurship", "trade", "mudra", "stand up", "pmegp",
                "commercial", "small enterprises", "micro enterprises", "credit guarantee",
                "collateral free loan", "self employment", "rural entrepreneurship"
            ]
        },
        "Women": {
            "synonyms": [
                "women", "woman", "women welfare", "women welfare schemes", "women welfare scheme",
                "women schemes", "women scheme", "schemes for women", "girl", "girls", "girl child",
                "female", "female schemes", "female beneficiaries", "female beneficiary",
                "mahila", "maternity", "mother", "nari", "widow", "sakhi",
                "women empowerment", "are there any schemes for women"
            ],
            "scheme_keywords": [
                "women", "girl", "girls", "female", "mahila", "maternity", "sukanya",
                "widow", "mother", "nari", "women empowerment", "women welfare",
                "girl child", "girl child welfare", "sakhi", "sakhi niwas"
            ]
        },
        "Housing": {
            "synonyms": [
                "housing", "housing schemes", "housing scheme", "home schemes", "home scheme",
                "house", "houses", "home", "homes", "awas", "shelter", "pmay", "affordable housing",
                "residential"
            ],
            "scheme_keywords": ["housing", "house", "home", "awas", "pmay", "shelter", "residential", "housing support"]
        },
        "Pension": {
            "synonyms": [
                "pension", "pensions", "pension schemes", "pension scheme",
                "government pension schemes", "government pension scheme", "senior citizen",
                "senior citizens", "senior citizen schemes", "elderly", "old age",
                "old age pension", "retirement", "retiree", "retirees", "vridha",
                "widow pension", "widow pensions", "disability pension", "disability pensions"
            ],
            "scheme_keywords": [
                "pension", "pensions", "senior citizen", "senior citizens", "elderly",
                "old age", "retirement", "ignoaps", "vayoshri", "atal pension"
            ]
        },
        "Disability": {
            "synonyms": [
                "disability", "disabilities", "disability schemes", "disability scheme",
                "schemes for disability", "schemes for disabled", "handicap", "disabled",
                "divyang", "divyangjan", "pwd", "assistive devices", "wheelchair",
                "prosthetic", "prosthetics", "hearing aid", "specially abled", "special needs"
            ],
            "scheme_keywords": [
                "disability", "disabilities", "disabled", "divyang", "pwd", "assistive",
                "assistive devices", "handicap", "wheelchair", "adip", "disability welfare",
                "rehabilitation"
            ]
        },
        "Loans": {
            "synonyms": [
                "loan", "loans", "loan schemes", "loan scheme", "credit", "financial assistance",
                "subsidy", "subsidies", "borrowing"
            ],
            "scheme_keywords": ["loan", "loans", "credit", "finance", "subsidy", "subsidies", "financial assistance"]
        }
    }

    @classmethod
    def normalize_category(cls, text: str) -> str | None:
        """
        Extracts and normalizes any explicit user requested category or goal into canonical category name.
        Returns canonical category name (e.g. 'Healthcare') or None if broad / not specified.
        """
        if not text:
            return None

        clean = re.sub(r'[^\w\s]', ' ', str(text).lower()).strip()
        words = clean.split()
        if not words:
            return None

        # Check if query is strictly an occupation declaration (not a category request)
        # e.g. "I am a business owner", "I'm a farmer", "I am a student"
        occ_decl_pattern = r'^\s*(?:i am|i\'m|im|my occupation is|i work as|occupation\s*[:=]?)\s*(?:a|an)?\s*(?:business owner|businessman|farmer|student|homemaker|entrepreneur|unemployed|worker|teacher)\.?\s*$'
        if re.match(occ_decl_pattern, clean):
            # Check if there is also an explicit scheme request in the query
            has_scheme_request = any(w in clean for w in [
                "scheme", "schemes", "yojana", "scholarship", "subsidy", "assistance",
                "show", "want", "need", "find", "get", "eligible for", "available"
            ])
            if not has_scheme_request:
                return None

        # Detect candidate categories
        matched_categories = []
        for cat_name, cat_info in cls.CANONICAL_CATEGORIES.items():
            for syn in sorted(cat_info["synonyms"], key=len, reverse=True):
                pattern = r'\b' + re.escape(syn) + r'\b'
                match = re.search(pattern, clean)
                if match:
                    # Check if this match is merely an occupation mention (e.g. "I am a business owner")
                    is_occ_mention = bool(re.search(r'\b(?:i am|i\'m|im|as a|as an|by profession)\s*(?:a|an)?\s*' + re.escape(syn), clean))
                    
                    # Check if this match has an explicit scheme/request indicator
                    req_patterns = [
                        re.escape(syn) + r'\s*(?:scheme|schemes|yojana|subsidy|aid|help|insurance|scholarship)',
                        r'(?:show|want|need|looking for|find|for|tell me about|know about|available for|related to)\s*(?:me\s*)?(?:the\s*)?(?:schemes?\s*(?:related to|for)?\s*)?(?:a\s*)?' + re.escape(syn),
                        r'schemes?\s*(?:related to|for|available for)\s*' + re.escape(syn),
                        r'(?:are there any|what)\s*(?:government\s*)?schemes?\s*(?:for|available for|related to)?\s*' + re.escape(syn)
                    ]
                    is_explicit_request = any(bool(re.search(p, clean)) for p in req_patterns)
                    
                    matched_categories.append({
                        "category": cat_name,
                        "synonym": syn,
                        "is_explicit_request": is_explicit_request,
                        "is_occ_mention": is_occ_mention,
                        "length": len(syn)
                    })
                    break

        if not matched_categories:
            return None

        # Prioritize explicit requests over mere occupation mentions
        explicit_matches = [m for m in matched_categories if m["is_explicit_request"] and not m["is_occ_mention"]]
        if explicit_matches:
            explicit_matches.sort(key=lambda x: x["length"], reverse=True)
            return explicit_matches[0]["category"]

        # Filter out pure occupation mentions if there are other matches
        non_occ_matches = [m for m in matched_categories if not m["is_occ_mention"]]
        if non_occ_matches:
            non_occ_matches.sort(key=lambda x: x["length"], reverse=True)
            return non_occ_matches[0]["category"]

        # If all matches were occupation mentions and query is an occupation statement, return None
        if all(m["is_occ_mention"] for m in matched_categories):
            return None

        # Fallback to the longest matched category synonym
        matched_categories.sort(key=lambda x: x["length"], reverse=True)
        return matched_categories[0]["category"]

    @classmethod
    def get_query_subtarget(cls, text: str) -> str | None:
        """
        Detects specific sub-target beneficiaries within a category, such as 'teachers' or 'students'.
        """
        clean = re.sub(r'[^\w\s]', ' ', str(text).lower()).strip()
        if any(w in clean.split() for w in ["teacher", "teachers", "teaching", "faculty", "educator", "educators"]):
            return "teacher"
        if any(w in clean.split() for w in ["student", "students", "scholarship", "scholarships"]):
            return "student"
        return None

    @classmethod
    def scheme_matches_category(cls, scheme: dict, category: str, subtarget: str | None = None) -> bool:
        """
        Determines whether a scheme strictly or semantically belongs to the given canonical category.
        Enforces strict category boundaries and prevents cross-category leakage.
        """
        if not category:
            return True

        # Special subtarget handling (e.g. teacher queries must match teacher target beneficiaries)
        if subtarget == "teacher":
            tb = [str(x).lower() for x in (scheme.get("target_beneficiaries") or [])]
            elig = str(scheme.get("eligibility") or "").lower()
            name = (scheme.get("scheme_name", "") + " " + scheme.get("title", "")).lower()
            return any("teacher" in x or "faculty" in x or "educator" in x for x in tb) or "teacher" in elig or "teacher" in name

        cat_info = cls.CANONICAL_CATEGORIES.get(category)
        if not cat_info:
            cat_lower = category.lower()
            scheme_cats = scheme.get("category", [])
            if isinstance(scheme_cats, list):
                return any(cat_lower in str(c).lower() for c in scheme_cats)
            return cat_lower in str(scheme_cats).lower()

        keywords = set(cat_info["scheme_keywords"])

        # Extract structured category / scheme_type / tags tokens
        raw_cats = scheme.get("category", [])
        if isinstance(raw_cats, str):
            raw_cats = [raw_cats]
        raw_st = scheme.get("scheme_type", [])
        if isinstance(raw_st, str):
            raw_st = [raw_st]
        raw_tags = scheme.get("tags", [])
        if isinstance(raw_tags, str):
            raw_tags = [raw_tags]

        tokens = [str(t).lower().strip() for t in (raw_cats + raw_st + raw_tags) if t]

        # Strict boundary rules:
        if category == "Healthcare":
            # Exclude soil health or agriculture schemes that only mention soil health
            is_hc = False
            for t in tokens:
                if "soil health" in t or "soil" in t or "crop health" in t or "animal health" in t:
                    continue
                if any(kw == t or kw in t.split() or t.startswith(kw) or t.endswith(kw) for kw in keywords):
                    is_hc = True
                    break
            return is_hc

        elif category == "Agriculture":
            is_agri = False
            for t in tokens:
                if any(kw == t or kw in t.split() or t.startswith(kw) or t.endswith(kw) for kw in keywords):
                    is_agri = True
                    break
            return is_agri

        elif category == "Education":
            is_edu = False
            for t in tokens:
                if any(kw == t or kw in t.split() or t.startswith(kw) or t.endswith(kw) for kw in keywords):
                    is_edu = True
                    break
            return is_edu

        elif category == "Business":
            is_biz = False
            for t in tokens:
                if any(kw == t or kw in t.split() or t.startswith(kw) or t.endswith(kw) for kw in keywords):
                    is_biz = True
                    break
            return is_biz

        elif category == "Pension":
            is_pension = False
            for t in tokens:
                if any(kw == t or kw in t.split() or t.startswith(kw) or t.endswith(kw) for kw in keywords):
                    is_pension = True
                    break
            return is_pension

        elif category == "Women":
            is_women = False
            for t in tokens:
                if any(kw == t or kw in t.split() or t.startswith(kw) or t.endswith(kw) for kw in keywords):
                    is_women = True
                    break
            return is_women

        # Generic fallback for other categories (Housing, Disability, Loans)
        for t in tokens:
            if any(kw == t or kw in t.split() or t.startswith(kw) or t.endswith(kw) for kw in keywords):
                return True

        return False

    @classmethod
    def filter_schemes_by_category(cls, schemes: list, category: str | None, subtarget: str | None = None) -> list:
        """
        Filters a list of schemes to only those that match the requested category.
        If category is None or empty, returns the original list (broad recommendations).
        """
        if not category:
            return schemes

        matched = [s for s in schemes if cls.scheme_matches_category(s, category, subtarget=subtarget)]
        return matched

    @classmethod
    def resolve_category(cls, user_query: str = "", user_profile: dict = None, session_state: dict = None) -> str | None:
        """
        Implements 4-tier precedence:
        1. Explicit user-requested category/goal from query or profile.goal
        2. Session-level remembered requested category
        3. None (Broad recommendation - occupation is used strictly for eligibility, not category)
        """
        # Tier 1: Explicit from current query
        if user_query:
            cat_from_query = cls.normalize_category(user_query)
            if cat_from_query:
                return cat_from_query

        # Tier 1b: Explicit from profile goal or requested_category
        if user_profile and isinstance(user_profile, dict):
            req_cat = user_profile.get("requested_category")
            if req_cat:
                normalized = cls.normalize_category(req_cat)
                if normalized:
                    return normalized

            goal = user_profile.get("goal") or user_profile.get("goalText") or user_profile.get("fieldOfInterest")
            if goal:
                normalized = cls.normalize_category(goal)
                if normalized:
                    return normalized

            # Also check if profile['category'] is actually a scheme category rather than social category
            cat_field = user_profile.get("category")
            if cat_field:
                normalized = cls.normalize_category(cat_field)
                # Ensure it's not a social category like SC/ST/OBC/General
                if normalized and str(cat_field).strip().upper() not in ["OBC", "SC", "ST", "EWS", "GENERAL", "GEN"]:
                    return normalized

        # Tier 2: Explicit remembered category from conversation session state
        if session_state and isinstance(session_state, dict):
            sess_cat = session_state.get("requested_category")
            if sess_cat:
                normalized = cls.normalize_category(sess_cat)
                if normalized:
                    return normalized

        # Tier 4: No explicit category requested -> broad recommendations
        return None
