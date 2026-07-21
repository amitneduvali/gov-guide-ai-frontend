class EntityValidator:
    """
    Validates and normalizes raw LLM entity extractions into canonical 
    internal representations suitable for the deterministic Rule Engine.
    """
    
    # Canonical mappings
    EDUCATION_MAP = {
        "btech": "UNDERGRAD_ENGINEERING",
        "b.tech": "UNDERGRAD_ENGINEERING",
        "bachelor of technology": "UNDERGRAD_ENGINEERING",
        "10th": "HIGH_SCHOOL",
        "12th": "SENIOR_SECONDARY",
        "phd": "DOCTORATE"
    }
    
    CATEGORY_MAP = {
        "sc": "SCHEDULED_CASTE",
        "st": "SCHEDULED_TRIBE",
        "obc": "OTHER_BACKWARD_CLASS",
        "general": "GENERAL"
    }
    
    OCCUPATION_MAP = {
        "farmer": "FARMER",
        "student": "STUDENT",
        "business": "BUSINESS_OWNER",
        "unemployed": "UNEMPLOYED"
    }

    @classmethod
    def validate_and_normalize(cls, raw_entities: dict) -> dict:
        """
        Takes raw entities from LLM, filters out invalid types/values,
        and translates them to the canonical schema.
        """
        clean_entities = {}
        
        # Age validation
        raw_age = raw_entities.get("age")
        if raw_age is not None:
            try:
                age = int(raw_age)
                if 0 <= age <= 120:
                    clean_entities["age"] = age
            except ValueError:
                pass
                
        # Income validation
        raw_income = raw_entities.get("income")
        if raw_income is not None:
            try:
                income = int(raw_income)
                if income >= 0:
                    clean_entities["income"] = income
            except ValueError:
                pass

        # Education Normalization
        raw_edu = raw_entities.get("education")
        if raw_edu and isinstance(raw_edu, str):
            edu_lower = raw_edu.lower().strip()
            clean_entities["education"] = cls.EDUCATION_MAP.get(edu_lower, raw_edu)
            
        # Category Normalization
        raw_cat = raw_entities.get("category")
        if raw_cat and isinstance(raw_cat, str):
            cat_lower = raw_cat.lower().strip()
            clean_entities["category"] = cls.CATEGORY_MAP.get(cat_lower, raw_cat)
            
        # Occupation Normalization
        raw_occ = raw_entities.get("occupation")
        if raw_occ and isinstance(raw_occ, str):
            occ_lower = raw_occ.lower().strip()
            clean_entities["occupation"] = cls.OCCUPATION_MAP.get(occ_lower, raw_occ)

        # State Normalization (Basic example)
        raw_state = raw_entities.get("state")
        if raw_state and isinstance(raw_state, str):
            state_map = {"ap": "Andhra Pradesh", "up": "Uttar Pradesh", "tn": "Tamil Nadu"}
            clean_entities["state"] = state_map.get(raw_state.lower().strip(), raw_state)

        return clean_entities

    @staticmethod
    def get_delta_update(current_profile: dict, new_entities: dict) -> dict:
        """
        Computes the delta between the current profile and normalized new entities
        to save database write costs and maintain an audit log.
        """
        delta = {}
        for key, value in new_entities.items():
            if current_profile.get(key) != value:
                delta[key] = {
                    "old": current_profile.get(key),
                    "new": value
                }
        return delta
