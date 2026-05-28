class MissingFieldService:
    @staticmethod
    def get_missing_fields(profile):
        """
        Dynamically calculates which fields are required and missing from the user's profile
        based on their occupation and candidate scheme requirements.
        """
        if not profile:
            profile = {}

        # 1. Base check: If occupation is unknown, we must collect basic profile details first
        user_occ = profile.get("occupation")
        if not user_occ or str(user_occ).strip() == "" or str(user_occ).upper() == "N/A":
            # Ask for basic details to classify the user
            base_required = ["occupation", "state", "gender"]
            missing = []
            for field in base_required:
                val = profile.get(field)
                if val is None or str(val).strip() == "" or str(val).strip().upper() == "N/A":
                    missing.append(field)
            return missing

        # 2. Dynamic Required Fields based on occupation context
        occupation_clean = str(user_occ).lower().strip()
        
        if "student" in occupation_clean:
            # Student-specific schemes (NSP, PM YASASVI, EWS Scholarship, etc.)
            # These need category, annual family income, education level, state, and age.
            required_list = ["age", "gender", "state", "income", "category", "education_level"]
            
        elif "farmer" in occupation_clean:
            # Farmer-specific schemes (PM Kisan, Rythu Bandhu, etc.)
            # These need land ownership, income status, and state.
            required_list = ["state", "income", "land_required"]
            
        elif "business" in occupation_clean or "self" in occupation_clean:
            # Business/Entrepreneur schemes (Stand-Up India, Mudra Loan, PMEGP, etc.)
            # These need category, gender, state, and income.
            required_list = ["gender", "state", "income", "category"]
            
        else:
            # General fallback check for other occupations
            required_list = ["age", "gender", "state", "income", "category"]

        # Calculate which of the dynamically required fields are missing
        missing = []
        for field in required_list:
            val = profile.get(field)
            if val is None or str(val).strip() == "" or str(val).strip().upper() == "N/A":
                missing.append(field)

        return missing
