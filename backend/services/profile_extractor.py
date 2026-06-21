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
        state_variations = {
            "andhra pradesh": "Andhra Pradesh",
            "telangana": "Telangana",
            "uttar pradesh": "Uttar Pradesh",
            "madhya pradesh": "Madhya Pradesh",
            "jammu & kashmir": "Jammu & Kashmir",
            "jammu and kashmir": "Jammu & Kashmir",
            "karnataka": "Karnataka",
            "tamil nadu": "Tamil Nadu",
            "maharashtra": "Maharashtra",
            "delhi": "Delhi",
            "kerala": "Kerala",
            "west bengal": "West Bengal",
            "gujarat": "Gujarat",
            "rajasthan": "Rajasthan",
            "punjab": "Punjab",
            "haryana": "Haryana",
            "bihar": "Bihar",
            "odisha": "Odisha",
            "goa": "Goa",
            "assam": "Assam",
            "himachal pradesh": "Himachal Pradesh",
            "jharkhand": "Jharkhand",
            "sikkim": "Sikkim",
            "tripura": "Tripura",
            "uttarakhand": "Uttarakhand",
            "chhattisgarh": "Chhattisgarh",
            "manipur": "Manipur",
            "meghalaya": "Meghalaya",
            "mizoram": "Mizoram",
            "nagaland": "Nagaland"
        }

        # Check full state name matches first
        matched_state = False
        for s_name, normalized in state_variations.items():
            if re.search(r'\b' + re.escape(s_name) + r'\b', text):
                profile["state"] = normalized
                matched_state = True
                break

        # Check abbreviation state matches if full name not found
        if not matched_state:
            abbr_variations = {
                "ap": "Andhra Pradesh",
                "ts": "Telangana",
                "mp": "Madhya Pradesh",
                "jk": "Jammu & Kashmir",
                "j&k": "Jammu & Kashmir",
                "ka": "Karnataka",
                "tn": "Tamil Nadu",
                "mh": "Maharashtra",
                "dl": "Delhi",
                "kl": "Kerala",
                "wb": "West Bengal",
                "gj": "Gujarat",
                "rj": "Rajasthan",
                "pb": "Punjab",
                "hr": "Haryana",
                "br": "Bihar",
                "hp": "Himachal Pradesh",
                "jh": "Jharkhand",
                "sk": "Sikkim",
                "tr": "Tripura",
                "uk": "Uttarakhand",
                "ga": "Goa"
            }
            for abbr, normalized in abbr_variations.items():
                if re.search(r'\b' + re.escape(abbr) + r'\b', text):
                    profile["state"] = normalized
                    matched_state = True
                    break

        # Tricky abbreviations that are common English words
        if not matched_state:
            tricky_variations = {
                "up": "Uttar Pradesh",
                "or": "Odisha",
                "as": "Assam"
            }
            for abbr, normalized in tricky_variations.items():
                pattern = rf'^\s*{abbr}\s*$'
                context_pattern = rf'\b(?:in|from|state|reside\s+in|live\s+in|of)\b\s*[:\-=\s]?\s*\b{abbr}\b'
                
                # Check adjacent to comma, semicolon or newline
                is_in_list = False
                if re.search(rf'\b{abbr}\s*[,;\n\r]', text) or re.search(rf'[,;\n\r]\s*\b{abbr}\b', text):
                    profile_keywords = ["general", "obc", "sc", "st", "ews", "male", "female", "student", "farmer", "unemployed", "income", "lakh", "age", "class", "passed", "degree"]
                    has_profile_context = any(kw in text for kw in profile_keywords) or any(char.isdigit() for char in text)
                    if has_profile_context:
                        is_in_list = True

                if (re.search(pattern, text) or 
                    re.search(context_pattern, text) or 
                    is_in_list):
                    profile["state"] = normalized
                    matched_state = True
                    break

        # 6. Age extraction
        age_patterns = [
            r'\bage\s*(?:is|:)?\s*(\d{1,2})\b',
            r'\b(\d{1,2})\s*(?:years?(?:\s+old)?|yrs?(?:\s+old)?)\b',
            r'\baged\s*(\d{1,2})\b',
            r'\bi\s+am\s+(\d{1,2})\b',
            r'^\s*(\d{1,2})\s*$'
        ]
        for pattern in age_patterns:
            age_match = re.search(pattern, text)
            if age_match:
                profile["age"] = int(age_match.group(1))
                break

        # 7. Income extraction
        # Handle lakh patterns first
        lakh_match = re.search(r'(\d+(?:\.\d+)?)\s*lakhs?\b', text)
        if lakh_match:
            try:
                val = float(lakh_match.group(1))
                profile["income"] = int(val * 100000)
            except ValueError:
                pass
        else:
            text_no_commas = text.replace(",", "")
            income_keyword_match = re.search(r'\b(?:income|salary|earn|earning|earns|family\s+income)\s*(?:is|:|of)?\s*(\d{3,10})\b', text_no_commas)
            if income_keyword_match:
                profile["income"] = int(income_keyword_match.group(1))
            else:
                raw_number_match = re.search(r'\b(\d{4,10})\b', text_no_commas)
                if raw_number_match:
                    profile["income"] = int(raw_number_match.group(1))

        # 8. Land ownership
        if "own land" in text or "agricultural land" in text or "cultivable land" in text:
            profile["land_required"] = "Yes"

        return profile
