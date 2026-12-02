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
        "Unemployed": ["unemployed", "no job", "looking for job", "looking for a job", "job seeker"]
    }

    _cache = {}

    @classmethod
    def clean_text(cls, text):
        # 1. Strip field prefixes regardless of punctuation (e.g. State: AP, Gender - Male, Age = 19, Education -> BTech)
        text = re.sub(r'(?i)^\s*(?:state|age|gender|income|occupation|category|education(?:_level)?|land_required)\s*(?:[:\-=\u2192]|->)\s*', '', text, flags=re.MULTILINE)
        
        # 2. Remove markdown list bullets, numbering like "1. ", "1) ", "(a) ", "a. ", etc. (require space to preserve decimals like 2.5)
        text = re.sub(r'^\s*(?:\d+[\.\)](?=\s)|[a-zA-Z][\.\)](?=\s)|\([a-zA-Z0-9]+\)\s*|[\-\*•]\s*)', '', text, flags=re.MULTILINE)
        
        return text.strip()

    @classmethod
    def parse_income(cls, text):
        original = text or ""
        clean = cls.clean_text(original).lower()

        # Prioritized patterns for income extraction:
        # 1. Income keyword context (e.g. "family income is 2 lakh", "earn 20k per month", "salary: 250000")
        # 2. Explicit currency symbols/words (e.g. "₹200000", "rs. 50,000", "20000 rupees")
        # 3. Explicit denomination units (e.g. "2 lakh", "2 lakhs", "20k", "5 crore")
        # 4. Pure numeric or monthly income response (e.g. "200000", "2,00,000", "20k per month")
        patterns = [
            # Explicit income context
            r'\b(?:income|salary|earning|earn|ctc)\s*(?:is|of|:|=)?\s*(?:rs\.?|inr|₹)?\s*(\d+(?:,\d+)*(?:\.\d+)?)\s*(lakhs?|lac|lacs?|l|k|thousands?|cr|crores?)?(?:\s*(per\s*annum|per\s*month|a\s*month|monthly|p\.a\.|p\.m\.))?',
            # Explicit currency prefix
            r'(?:rs\.?|inr|₹)\s*(\d+(?:,\d+)*(?:\.\d+)?)\s*(lakhs?|lac|lacs?|l|k|thousands?|cr|crores?)?(?:\s*(per\s*annum|per\s*month|a\s*month|monthly|p\.a\.|p\.m\.))?',
            # Number with denomination unit
            r'\b(\d+(?:,\d+)*(?:\.\d+)?)\s*(lakhs?|lac|lacs?|l|k|thousands?|cr|crores?)\b(?:\s*(per\s*annum|per\s*month|a\s*month|monthly|p\.a\.|p\.m\.))?',
            # Number with monthly frequency
            r'\b(\d+(?:,\d+)*(?:\.\d+)?)\s*(per\s*annum|per\s*month|a\s*month|monthly|p\.a\.|p\.m\.)\b',
            # Standalone number if string is short and not an age or class
            r'^\s*(?:rs\.?|inr|₹)?\s*(\d+(?:,\d+)*(?:\.\d+)?)\s*$'
        ]

        for pat in patterns:
            match = re.search(pat, clean)
            if match:
                groups = match.groups()
                num_str = groups[0].replace(',', '').strip()
                unit = None
                freq = None
                for g in groups[1:]:
                    if not g:
                        continue
                    g_low = g.strip().lower()
                    if any(f in g_low for f in ['month', 'monthly', 'p.m.', 'pm', 'annum', 'p.a.', 'pa', 'year', 'yearly', 'annual', 'annually']):
                        freq = g_low
                    elif any(u in g_low for u in ['lakh', 'lac', 'thousand', 'crore', 'cr']) or g_low in ['k', 'l']:
                        unit = g_low

                # If standalone number without currency/unit, verify it doesn't look like age or grade
                if pat == patterns[-1]:
                    try:
                        n_test = int(float(num_str))
                        if n_test <= 100:
                            continue
                    except ValueError:
                        continue

                try:
                    val = float(num_str)
                    if unit:
                        unit = unit.lower()
                        if unit.startswith('l') or 'lac' in unit:
                            val *= 100000
                        elif unit.startswith('k') or 'thousand' in unit:
                            val *= 1000
                        elif unit.startswith('c'):
                            val *= 10000000
                    if freq and any(f in freq for f in ['month', 'monthly', 'p.m.', 'pm']):
                        val *= 12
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
                    val = int(match.group(1))
                    if 1 <= val <= 120:
                        return {"value": str(val), "confidence": 1.0, "method": "regex"}
                except ValueError:
                    pass

        # Standalone numeric token inside comma/semicolon-separated input (e.g. "20, Male, OBC, BTech")
        parts = [p.strip() for p in re.split(r'[,;]+', clean) if p.strip()]
        for p in parts:
            m = re.match(r'^\s*(\d{1,2})\s*$', p)
            if m:
                val = int(m.group(1))
                if 5 <= val <= 100:
                    return {"value": str(val), "confidence": 1.0, "method": "regex"}

        # Space-separated profile tokens starting with age (e.g. "20 Male OBC BTech")
        demographic_hints = ['male', 'female', 'other', 'obc', 'sc', 'st', 'general', 'ews', 'btech', 'mtech', 'graduate', 'student', 'farmer', 'unemployed', 'married', 'single', 'widow', 'delhi', 'bihar', 'andhra', 'telangana']
        m_lead = re.match(r'^\s*(\d{1,2})\s+([a-z].*)', clean)
        if m_lead:
            val = int(m_lead.group(1))
            remainder = m_lead.group(2)
            if 5 <= val <= 100 and any(h in remainder for h in demographic_hints):
                return {"value": str(val), "confidence": 1.0, "method": "regex"}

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
                # Multi-word query chunk must not swallow a single-word target via partial ratio
                elif len(clean_val.split()) > len(match_str.split()) and fuzz.ratio(clean_val, match_str) < 80:
                    pass
                # "looking for" must not match "looking for job" unless job/work/employment is present
                elif "job" in match_str and not re.search(r'\b(job|work|employment)\b', clean_val):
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

        # Token-based and chunk-based checks for other fields.
        # If the user responds with comma-separated profile values like "Male,OBC,BTech",
        # process each segment independently to avoid one long chunk stealing all tokens.
        segments = re.split(r'[;,]', text)

        for segment in segments:
            segment_clean = cls.clean_text(segment)
            words = re.findall(r'\b\w+(?:[\.\-]\w+)*\b', segment_clean)

            chunks = []
            for i in range(len(words)):
                chunks.append(words[i])
                if i < len(words) - 1:
                    chunks.append(f"{words[i]} {words[i+1]}")
                if i < len(words) - 2:
                    chunks.append(f"{words[i]} {words[i+1]} {words[i+2]}")
                if i < len(words) - 3:
                    chunks.append(f"{words[i]} {words[i+1]} {words[i+2]} {words[i+3]}")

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
                        if not re.search(r'\b(studying|student|degree|course|college|university|enrolled|pursuing|technical|training|diploma|btech)\b', segment_clean.lower()):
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
                        if not cls._is_explicit_occupation_context(segment_clean, chunk):
                            continue
                    res = cls.normalize_occupation(chunk)
                    if res:
                        results["occupation"] = res
                        matched_tokens.update(chunk.split())
                        continue
                    
        return results
