class MissingFieldService:
    @staticmethod
    def get_missing_fields(profile):
        """
        Calculates which fields are required and missing from the user's profile.
        Age, Gender, Occupation, and State are strictly mandatory.
        """
        if not profile:
            profile = {}

        # 1. Base check: Age, Gender, Occupation, State are always required
        base_required = ["age", "gender", "occupation", "state"]
        missing = []
        for field in base_required:
            val = profile.get(field)
            if val is None or str(val).strip() == "" or str(val).strip().upper() == "N/A":
                missing.append(field)
        
        # If base fields are missing, we still may want to ask dynamic fields
        # when the occupation is present in the profile (e.g., Student -> ask education_level).
        # Do not early-return here; collect dynamic fields below if occupation is available.

        # 2. Dynamic Required Fields based on occupation context
        user_occ = profile.get("occupation")
        occupation_clean = str(user_occ).lower().strip()
        
        dynamic_required = []
        if "student" in occupation_clean:
            dynamic_required = ["income", "category", "education_level"]
        elif "farmer" in occupation_clean:
            dynamic_required = ["income", "land_required"]
        elif "business" in occupation_clean or "self" in occupation_clean:
            dynamic_required = ["income", "category"]
        else:
            dynamic_required = ["income", "category"]

        for field in dynamic_required:
            val = profile.get(field)
            if val is None or str(val).strip() == "" or str(val).strip().upper() == "N/A":
                missing.append(field)

        return missing

