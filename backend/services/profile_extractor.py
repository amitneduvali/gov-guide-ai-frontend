import re

class ProfileExtractor:

    @staticmethod
    def extract_profile(message):
        profile = {}
        text = message.lower()

        # 1. Other Person Detection
        other_person_keywords = [
            "friend",
            "father",
            "mother",
            "brother",
            "sister",
            "relative",
            "uncle",
            "aunt",
            "son",
            "daughter"
        ]
        
        is_other_person = any(word in text for word in other_person_keywords)
        profile["is_other_person"] = is_other_person

        # 2. Education keywords processing (implies occupation = Student)
        education_mapping = [
            ("post-graduation", "Postgraduate"),
            ("post graduation", "Postgraduate"),
            ("postgraduate", "Postgraduate"),
            ("post graduate", "Postgraduate"),
            ("undergraduate", "Graduate"),
            ("graduation", "Graduate"),
            ("graduate", "Graduate"),
            ("bachelor", "Graduate"),
            ("master", "Postgraduate"),
            ("diploma", "Diploma"),
            ("intermediate", "12th"),
            ("twelfth", "12th"),
            ("12th", "12th"),
            ("tenth", "10th"),
            ("matric", "10th"),
            ("10th", "10th"),
            ("degree", "Graduate"),
            ("btech", "Graduate")
        ]

        has_education = False
        for key, value in education_mapping:
            if re.search(r'\b' + re.escape(key) + r'\b', text):
                profile["education_level"] = value
                profile["occupation"] = "Student"
                has_education = True
                break

        # 3. Standard Occupation Check (only if education was not matched first)
        if not has_education:
            occupations = [
                "farmer",
                "student",
                "business",
                "unemployed",
                "self-employed",
                "salaried"
            ]

            for occ in occupations:
                if occ in text:
                    profile["occupation"] = occ.title()

        # 4. Gender
        if "female" in text or "woman" in text or "girl" in text:
            profile["gender"] = "Female"
        elif "male" in text or "man" in text or "boy" in text:
            profile["gender"] = "Male"

        # Social Category
        categories = [
            "obc",
            "sc",
            "st",
            "ews",
            "minority",
            "general"
        ]

        for cat in categories:
            if re.search(r'\b' + cat + r'\b', text):
                profile["category"] = cat.upper()

        # 5. States
        states = [
            "telangana",
            "andhra pradesh",
            "karnataka",
            "tamil nadu",
            "maharashtra",
            "delhi"
        ]

        for state in states:
            if state in text:
                profile["state"] = state.title()
                # Quick handling for AP
                if state == "andhra pradesh":
                    profile["state"] = "Andhra Pradesh"

        # Special short state name checks
        if " ap " in f" {text} ":
            profile["state"] = "Andhra Pradesh"

        # 6. Income extraction
        income_match = re.search(r'(\d{4,10})', text)
        if income_match:
            profile["income"] = int(income_match.group(1))

        # 7. Land ownership
        if "own land" in text or "agricultural land" in text or "cultivable land" in text:
            profile["land_required"] = "Yes"

        return profile
