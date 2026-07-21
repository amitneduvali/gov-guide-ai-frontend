import re
from rapidfuzz import fuzz, process

class Normalizer:
    STATES = {
        "Andhra Pradesh": ["AP", "A.P.", "Andhra", "Andhra Pradesh", "Andra Pradesh"],
        "Telangana": ["TS", "TG", "Telengana", "Telangana"],
        "Uttar Pradesh": ["UP", "U.P.", "Uttar Pradesh"],
        "Madhya Pradesh": ["MP", "M.P.", "Madhya Pradesh"],
        "Jammu & Kashmir": ["JK", "J&K", "Jammu and Kashmir", "Jammu", "Kashmir"],
        "Karnataka": ["KA", "Karnatak", "Karnataka"],
        "Tamil Nadu": ["TN", "Tamilnadu", "Tamil Nadu"],
        "Maharashtra": ["MH", "Maharastra", "Mharashtra", "Maharashtra"],
        "Delhi": ["DL", "New Delhi", "Delhi"],
        "Kerala": ["KL", "Kerala"],
        "West Bengal": ["WB", "Bengal", "West Bengal"],
        "Gujarat": ["GJ", "Gujrat", "Gujarat"],
        "Rajasthan": ["RJ", "Rajasthan"],
        "Punjab": ["PB", "Punjab"],
        "Haryana": ["HR", "Haryana"],
        "Bihar": ["BR", "Bihar"],
        "Odisha": ["OR", "OD", "Orissa", "Odisha"],
        "Goa": ["GA", "Goa"],
        "Assam": ["AS", "Assam"],
        "Himachal Pradesh": ["HP", "Himachal", "Himachal Pradesh"],
        "Jharkhand": ["JH", "Jharkhand"],
        "Sikkim": ["SK", "Sikkim"],
        "Tripura": ["TR", "Tripura"],
        "Uttarakhand": ["UK", "UT", "Uttarakhand", "Uttaranchal"],
        "Chhattisgarh": ["CG", "Chattisgarh", "Chhattisgarh"],
        "Manipur": ["MN", "Manipur"],
        "Meghalaya": ["ML", "Meghalaya"],
        "Mizoram": ["MZ", "Mizoram"],
        "Nagaland": ["NL", "Nagaland"],
        "Arunachal Pradesh": ["AR", "Arunachal", "Arunachal Pradesh"]
    }

    EDUCATION = {
        "Postgraduate": ["Post-graduation", "Post graduation", "Postgraduate", "Post graduate", "Master", "Masters", "PG", "MTech", "M.Tech", "MBA", "MCA", "MSc", "MA", "MCom"],
        "Graduate": ["Undergraduate", "Graduation", "Graduate", "Grad", "Graduatoin", "Bachelor", "Degree", "BTech", "B.Tech", "B Tech", "btech", "bachelor of technology", "B.E", "B.E.", "BE", "BSc", "BA", "BCom", "BBA", "BCA", "MBBS", "engineering"],
        "Diploma": ["Diploma", "Polytechnic"],
        "12th": ["Intermediate", "Inter", "Twelfth", "12th", "12", "Plus two", "+2", "PUC"],
        "10th": ["Tenth", "Matric", "10th", "10", "SSC", "High school"],
        "ITI": ["ITI", "I.T.I."]
    }

    GENDER = {
        "Male": ["Male", "M", "Boy", "Man", "Men"],
        "Female": ["Female", "F", "Girl", "Woman", "Women"]
    }

    CATEGORY = {
        "GENERAL": ["Gen", "General", "OC", "UR", "Unreserved"],
        "OBC": ["OBC", "OBC-NCL", "BC"],
        "SC": ["SC", "Scheduled Caste"],
        "ST": ["ST", "Scheduled Tribe"],
        "EWS": ["EWS", "Economically Weaker Section"],
        "MINORITY": ["Minority", "Muslim", "Christian", "Sikh", "Buddhist", "Parsi", "Jain"]
    }

    OCCUPATION = {
        "Student": ["student", "college student", "engineering student", "school student", "studying"],
        "Farmer": ["farmer", "agriculture", "farming", "cultivator"],
        "Business": ["business", "businessman", "shop owner", "entrepreneur", "self-employed"],
        "Salaried": ["salaried", "employee", "job", "worker", "private job", "government job", "employed"],
        "Unemployed": ["unemployed", "no job", "looking for job"]
    }

    _cache = {}

    @classmethod
    def clean_text(cls, text):
        # 1. Strip field prefixes regardless of punctuation (e.g. State: AP, Gender - Male, Age = 19, Education -> BTech)
        text = re.sub(r'(?i)^\s*(?:state|age|gender|income|occupation|category|education(?:_level)?|land_required)\s*(?:[:\-=\u2192]|->)\s*', '', text, flags=re.MULTILINE)
        
        # 2. Remove markdown list bullets, numbering like "1.", "1)", "(a)", "a.", etc.
        text = re.sub(r'^\s*(?:\d+[\.\)]|[a-zA-Z][\.\)]|\([a-zA-Z0-9]+\)|[\-\*•])\s*', '', text, flags=re.MULTILINE)
        
        return text.strip()

    @classmethod
    def parse_income(cls, text):
        original = text or ""
        clean = cls.clean_text(original).lower()
        
        # Regex to find amounts with explicit income context or currency units.
        pattern = r'(?:rs|inr|₹)?\s*(\d+(?:\.\d+)?)(?:\s*(lakhs?|l|k|thousands?|cr|crores?))?\b'
        match = re.search(pattern, clean)
        
        if match:
            number = match.group(1)
            unit = match.group(2)
            raw_text = original.lower()
            has_income_context = bool(re.search(r'\b(income|salary|earning|earn|annual income|family income|per annum|per month|rupees|rs|inr|₹)\b', raw_text))
            if not has_income_context and not re.search(r'\b(earn|income|salary|salary\s*is|family income|annual income|income\s*=)\b', raw_text):
                return None

            try:
                numeric_value = number if number is not None else "0"
                val = float(numeric_value)
                if unit:
                    unit = unit.lower()
                    if unit.startswith('l'):
                        val *= 100000
                    elif unit.startswith('k') or unit.startswith('thousand'):
                        val *= 1000
                    elif unit.startswith('c'):
                        val *= 10000000
                return {"value": str(int(val)), "confidence": 1.0, "method": "regex"}
            except (TypeError, ValueError):
                pass
        return None

    @classmethod
    def parse_age(cls, text):
        clean = cls.clean_text(text).lower()
        age_patterns = [
            r'\bage\s*(?:is|:)?\s*(\d{1,2})\b',
            r'\b(\d{1,2})\s*(?:years?(?:\s+old)?|yrs?(?:\s+old)?)\b',
            r'\baged\s*(\d{1,2})\b',
            r'\bi\s+am\s+(\d{1,2})\b',
            r'^\s*(\d{1,2})\s*$'
        ]
        for pattern in age_patterns:
            match = re.search(pattern, clean)
            if match:
                try:
                    return {"value": match.group(1), "confidence": 1.0, "method": "regex"}
                except ValueError:
                    pass
        return None

    @classmethod
    def _normalize_category(cls, value, dictionary, cache_key_prefix):
        clean_val = value.strip().lower()
        if not clean_val:
            return None

        cache_key = f"{cache_key_prefix}_{clean_val}"
        if cache_key in cls._cache:
            return cls._cache[cache_key]

        # 1. Exact/Alias Match
        for standard_key, aliases in dictionary.items():
            if clean_val == standard_key.lower() or clean_val in [a.lower() for a in aliases]:
                res = {"value": standard_key, "confidence": 1.0, "method": "alias"}
                cls._cache[cache_key] = res
                return res
        
        # 2. Fuzzy Match against all aliases and standard keys
        choices = []
        mapping = {}
        for standard_key, aliases in dictionary.items():
            s_lower = standard_key.lower()
            if s_lower not in choices:
                choices.append(s_lower)
                mapping[s_lower] = standard_key
            for a in aliases:
                a_lower = a.lower()
                if a_lower not in choices:
                    choices.append(a_lower)
                    mapping[a_lower] = standard_key
                
        # Get best match using rapidfuzz
        best = process.extractOne(clean_val, choices, scorer=fuzz.WRatio)
        if best:
            match_str, score, _ = best
            if score > 85: # Threshold for acceptance
                # Avoid matching a short alias (e.g. "ma") to a longer different query (e.g. "male")
                if (len(match_str) <= 3 or len(clean_val) <= 3) and clean_val != match_str:
                    pass
                else:
                    res = {"value": mapping[match_str], "confidence": round(score / 100, 2), "method": "fuzzy"}
                    cls._cache[cache_key] = res
                    return res

        return None

    @classmethod
    def normalize_state(cls, value):
        return cls._normalize_category(value, cls.STATES, "state")

    @classmethod
    def normalize_education(cls, value):
        return cls._normalize_category(value, cls.EDUCATION, "edu")

    @classmethod
    def normalize_gender(cls, value):
        return cls._normalize_category(value, cls.GENDER, "gender")

    @classmethod
    def _is_explicit_occupation_context(cls, text, chunk):
        if not text or not chunk:
            return False
        text_lower = text.lower()
        chunk_lower = chunk.strip().lower()

        if chunk_lower in ["student", "farmer", "business", "salaried", "unemployed", "entrepreneur"]:
            return True

        if re.search(rf"\b(i am|i'm|i’m|my occupation is|my job is|work as|working as|as a|as an|i work as)\b.*\b{re.escape(chunk_lower)}\b", text_lower):
            return True

        if re.search(rf"\b{re.escape(chunk_lower)}\b.*\b(as a|as an|job|occupation|work|profession|professionally)\b", text_lower):
            return True

        if re.search(rf"\b{re.escape(chunk_lower)}\b.*\b(support|assistance|help|subsidy|loan|program|scheme)\b", text_lower):
            return True
        if re.search(rf"\b(support|assistance|help|subsidy|loan|program|scheme)\b.*\b{re.escape(chunk_lower)}\b", text_lower):
            return True

        return False

    @classmethod
    def normalize_category(cls, value):
        return cls._normalize_category(value, cls.CATEGORY, "cat")

    @classmethod
    def normalize_occupation(cls, value):
        return cls._normalize_category(value, cls.OCCUPATION, "occ")

    @classmethod
    def extract_all(cls, text):
        clean = cls.clean_text(text)
        words = re.findall(r'\b\w+(?:[\.\-]\w+)*\b', clean)
        
        results = {}
        
        # Check income and age via regex on full text
        income = cls.parse_income(text)
        if income:
            results["income"] = income
            
        age = cls.parse_age(text)
        if age:
            results["age"] = age

        # Token-based and chunk-based checks for other fields
        chunks = []
        for i in range(len(words)):
            chunks.append(words[i])
            if i < len(words) - 1:
                chunks.append(f"{words[i]} {words[i+1]}")
            if i < len(words) - 2:
                chunks.append(f"{words[i]} {words[i+1]} {words[i+2]}")

        # Reverse sort chunks by length to match multi-word first (e.g. "Andhra Pradesh")
        chunks.sort(key=lambda x: len(x), reverse=True)

        matched_tokens = set()

        for chunk in chunks:
            if any(w in matched_tokens for w in chunk.split()):
                continue

            if "state" not in results:
                res = cls.normalize_state(chunk)
                if res:
                    results["state"] = res
                    matched_tokens.update(chunk.split())
                    continue

            if "education_level" not in results:
                lower_chunk = chunk.strip().lower()
                if "engineering" in lower_chunk:
                    if not re.search(r'\b(studying|student|degree|course|college|university|enrolled|pursuing|technical|training|diploma|btech)\b', clean.lower()):
                        continue
                res = cls.normalize_education(chunk)
                if res:
                    results["education_level"] = res
                    matched_tokens.update(chunk.split())
                    continue

            if "gender" not in results:
                res = cls.normalize_gender(chunk)
                if res:
                    results["gender"] = res
                    matched_tokens.update(chunk.split())
                    continue

            if "category" not in results:
                res = cls.normalize_category(chunk)
                if res:
                    results["category"] = res
                    matched_tokens.update(chunk.split())
                    continue

            if "occupation" not in results:
                lower_chunk = chunk.strip().lower()
                if any(term in lower_chunk for term in ["farming", "agriculture", "business", "entrepreneurship", "studying", "engineering", "support", "help", "assistance", "loan", "money"]):
                    if not cls._is_explicit_occupation_context(clean, chunk):
                        continue
                res = cls.normalize_occupation(chunk)
                if res:
                    results["occupation"] = res
                    matched_tokens.update(chunk.split())
                    continue
                    
        return results
