import re
from services.normalizer import Normalizer

class ProfileSanitizer:
    PROFILE_FIELDS = {
        "age",
        "gender",
        "education",
        "education_level",
        "income",
        "state",
        "occupation",
        "category"
    }

    @classmethod
    def _extract_raw_value(cls, entity):
        if isinstance(entity, dict):
            return entity.get("value")
        return entity

    @classmethod
    def _normalize_text(cls, value):
        if value is None:
            return ""
        return str(value).strip().lower()

    @classmethod
    def _is_explicit_age(cls, value, query):
        if value is None:
            return False
        query_text = query.lower()
        value_text = str(value).strip()
        if not value_text.isdigit():
            return False
        patterns = [
            rf"\b(age|aged)\s*(?:is\s*)?{re.escape(value_text)}\b",
            rf"\b(i am|i'm|i’m)\s*{re.escape(value_text)}\b",
            rf"\b{re.escape(value_text)}\s*(years? old|yrs? old)\b",
            rf"(?:^|[,;])\s*{re.escape(value_text)}\s*(?:[,;]|$)"
        ]
        if any(re.search(pattern, query_text) for pattern in patterns):
            return True
        if re.match(rf"^\s*{re.escape(value_text)}\s+(?:male|female|other|transgender|sc|st|obc|general|ews|student|farmer|btech|mtech|graduate)\b", query_text):
            return True
        return False

    @classmethod
    def _is_explicit_gender(cls, value, query):
        if not value or not isinstance(value, str):
            return False
        query_text = query.lower()
        gender = cls._normalize_text(value)
        if gender not in ["male", "female", "other"]:
            return False
        context_pattern = rf"\b(i am|i'm|i’m|my gender is|my gender|gender is|as a|as an).*\b{re.escape(gender)}\b"
        if re.search(context_pattern, query_text):
            return True
        return bool(re.search(rf"\b{re.escape(gender)}\b", query_text) and re.search(r"\b(i am|i'm|i’m|my gender|gender is|as a|as an)\b", query_text))

    @classmethod
    def _is_explicit_state(cls, value, query):
        if not value or not isinstance(value, str):
            return False
        query_text = query.lower()
        state = cls._normalize_text(value)
        context_pattern = rf"\b(from|in|live in|living in|state is|reside in|resident of)\b.*\b{re.escape(state)}\b"
        if re.search(context_pattern, query_text):
            return True
        return False

    @classmethod
    def _is_explicit_income(cls, value, query):
        if value is None:
            return False
        query_text = query.lower()

        val_int = None
        try:
            val_int = int(float(str(value).replace(',', '').strip()))
        except (ValueError, TypeError):
            parsed = Normalizer.parse_income(str(value))
            if parsed and parsed.get("value"):
                try:
                    val_int = int(parsed["value"])
                except Exception:
                    pass

        if val_int is None or val_int < 0 or val_int > 1000000000:
            return False

        # 1. Match via Normalizer.parse_income on the query
        extracted = Normalizer.parse_income(query)
        if extracted and extracted.get("value"):
            try:
                if int(extracted["value"]) == val_int:
                    return True
            except Exception:
                pass

        # 2. Match exact numeric representation (with or without commas, currency)
        val_str = str(val_int)
        if re.search(rf"\b{re.escape(val_str)}\b", query_text):
            return True
        if re.search(rf"\b(?:rs\.?|inr|₹)\s*{re.escape(val_str)}\b", query_text):
            return True

        # Check comma-stripped version (matches Indian 2,00,000 or Western 200,000)
        clean_no_commas = query_text.replace(',', '')
        if re.search(rf"\b{re.escape(val_str)}\b", clean_no_commas):
            return True

        # 3. Match natural language lakh representations (e.g. 2 lakh, 2 lakhs, 2 lac, 2.5 lakh)
        if val_int >= 100000:
            lakh_val = val_int / 100000
            lakh_str = f"{lakh_val:.2f}".rstrip('0').rstrip('.')
            if re.search(rf"\b{re.escape(lakh_str)}\s*(?:lakhs?|lac|lacs?|l)\b", query_text):
                return True

        # 4. Match natural language thousand representations (e.g. 20k, 20 thousand)
        if val_int >= 1000:
            k_val = val_int / 1000
            k_str = f"{k_val:.2f}".rstrip('0').rstrip('.')
            if re.search(rf"\b{re.escape(k_str)}\s*(?:k|thousands?)\b", query_text):
                return True

        # 5. Match monthly annualized expressions (e.g. 20k per month for 240000)
        if val_int % 12 == 0:
            m_val = val_int // 12
            m_str = str(m_val)
            if re.search(rf"\b{re.escape(m_str)}\s*(?:per\s*month|a\s*month|monthly|p\.m\.|pm)\b", query_text):
                return True
            if re.search(rf"\b{re.escape(m_str)}\s*(?:per\s*month|a\s*month|monthly|p\.m\.|pm)\b", clean_no_commas):
                return True
            if m_val >= 1000:
                m_k_str = f"{m_val/1000:.2f}".rstrip('0').rstrip('.')
                if re.search(rf"\b{re.escape(m_k_str)}\s*(?:k|thousands?)\s*(?:per\s*month|a\s*month|monthly|p\.m\.|pm)\b", query_text):
                    return True
            if m_val >= 100000:
                m_l_str = f"{m_val/100000:.2f}".rstrip('0').rstrip('.')
                if re.search(rf"\b{re.escape(m_l_str)}\s*(?:lakhs?|lac|lacs?|l)\s*(?:per\s*month|a\s*month|monthly|p\.m\.|pm)\b", query_text):
                    return True

        return False

    @classmethod
    def _is_explicit_occupation(cls, value, query):
        if not value or not isinstance(value, str):
            return False
        query_text = query.lower()
        occupation = cls._normalize_text(value)
        context_pattern = rf"\b(i am|i'm|i’m|my occupation is|my job is|work as|working as|as a|as an|i work as)\b.*\b{re.escape(occupation)}\b"
        if re.search(context_pattern, query_text):
            return True
        # allow phrases like "as a student" or "as a farmer"
        if re.search(rf"\b(as a|as an)\s+{re.escape(occupation)}\b", query_text):
            return True
        if occupation == "unemployed":
            if re.search(r"\b(unemployed|no job|looking for (?:a )?job|job seeker|need (?:a )?job|without (?:a )?job)\b", query_text):
                return True
        if occupation == "farmer":
            if re.search(rf"\b(farming|farmer|agriculture|cultivator)\b.*\b(support|assistance|help|subsidy|loan|program|scheme)\b", query_text):
                return True
            if re.search(rf"\b(support|assistance|help|subsidy|loan|program|scheme)\b.*\b(farming|farmer|agriculture|cultivator)\b", query_text):
                return True
        if occupation == "business":
            if re.search(rf"\b(business|entrepreneur|entrepreneurship|trade|shop|vendor)\b.*\b(support|assistance|help|subsidy|loan|program|scheme)\b", query_text):
                return True
            if re.search(rf"\b(support|assistance|help|subsidy|loan|program|scheme)\b.*\b(business|entrepreneur|entrepreneurship|trade|shop|vendor)\b", query_text):
                return True
        return False

    @classmethod
    def _is_explicit_education(cls, value, query):
        if not value or not isinstance(value, str):
            return False
        query_text = query.lower()
        education = cls._normalize_text(value)

        # Direct explicit education phrases.
        context_pattern = rf"\b(i am|i'm|i’m|i study|i'm studying|i am studying|studying|my education is|my qualification is|i passed|i completed|i got|i have completed)\b.*\b{re.escape(education)}\b"
        if re.search(context_pattern, query_text):
            return True

        # Accept explicit education degrees and programs with student/studying context.
        degree_terms = r"btech|b\.tech|be|b\.e|bsc|ba|bcom|mba|mtech|mca|msc|mbbs|diploma|polytechnic|intermediate|12th|10th|high school|graduate|undergraduate|engineering"
        explicit_edu_context = r"student|studying|pursuing|course|college|university|degree|class|exam|passed|completed"
        if re.search(rf"\b({degree_terms})\b", query_text) and re.search(rf"\b({explicit_edu_context})\b", query_text):
            return True

        # Accept phrases like "BTech student", "engineering student" or "studying engineering".
        if re.search(rf"\b({degree_terms})\s+(student|studying|pursuing|course)\b", query_text):
            return True
        if re.search(rf"\b(student|studying|pursuing)\s+({degree_terms})\b", query_text):
            return True

        return False

    @classmethod
    def _is_explicit_category(cls, value, query):
        if not value or not isinstance(value, str):
            return False
        query_text = query.lower()
        category = cls._normalize_text(value)
        context_pattern = rf"\b(i am|i'm|i’m|my category is|i belong to|belong to)\b.*\b{re.escape(category)}\b"
        if re.search(context_pattern, query_text):
            return True
        return False

    @classmethod
    def _is_short_profile_response(cls, field, query, value):
        if not query or value is None:
            return False

        query_text = query.strip()
        if len(query_text) > 80 or "?" in query_text:
            return False

        if re.search(r"\b(what|when|where|why|how|who|which|can|do|does|am i|is it|are there|help|need|tell|show)\b", query_text.lower()):
            return False

        tokens = [tok.strip() for tok in re.split(r'[\s,;]+' , query_text) if tok.strip()]
        if not tokens:
            return False

        value_text = str(value).strip().lower()
        if value_text in [tok.lower() for tok in tokens]:
            return True

        # If the extracted value is a canonical normalized form, allow matching against token aliases.
        for token in tokens:
            token_lower = token.lower()
            if field in ["education", "education_level"]:
                normalized = Normalizer.normalize_education(token)
            elif field == "category":
                normalized = Normalizer.normalize_category(token)
            elif field == "gender":
                normalized = Normalizer.normalize_gender(token)
            elif field == "occupation":
                normalized = Normalizer.normalize_occupation(token)
            elif field == "state":
                normalized = Normalizer.normalize_state(token)
            else:
                normalized = None

            if normalized and normalized.get("value", "").strip().lower() == value_text:
                return True

        return False

    @classmethod
    def _is_explicit_field(cls, field, value, query):
        if field == "age":
            explicit = cls._is_explicit_age(value, query)
        elif field == "gender":
            explicit = cls._is_explicit_gender(value, query)
        elif field == "state":
            explicit = cls._is_explicit_state(value, query)
        elif field == "income":
            explicit = cls._is_explicit_income(value, query)
        elif field == "occupation":
            explicit = cls._is_explicit_occupation(value, query)
        elif field in ["education", "education_level"]:
            explicit = cls._is_explicit_education(value, query)
        elif field == "category":
            explicit = cls._is_explicit_category(value, query)
        else:
            explicit = False

        if explicit:
            return True

        # Accept short explicit profile answers that contain only profile values
        return cls._is_short_profile_response(field, query, value)

    @classmethod
    def _canonicalize_field(cls, field, value):
        if value is None:
            return value

        if field in ["education", "education_level"]:
            normalized = Normalizer.normalize_education(str(value))
        elif field == "category":
            normalized = Normalizer.normalize_category(str(value))
        elif field == "gender":
            normalized = Normalizer.normalize_gender(str(value))
        elif field == "occupation":
            normalized = Normalizer.normalize_occupation(str(value))
        elif field == "state":
            normalized = Normalizer.normalize_state(str(value))
        elif field == "income":
            try:
                return int(float(str(value).replace(',', '').strip()))
            except (ValueError, TypeError):
                parsed = Normalizer.parse_income(str(value))
                if parsed and parsed.get("value"):
                    try:
                        return int(parsed["value"])
                    except Exception:
                        pass
            return value
        else:
            return value

        return normalized["value"] if normalized else value

    @classmethod
    def sanitize_extracted_entities(cls, entities, query, current_profile=None):
        sanitized = {}
        if not entities:
            return sanitized

        for field, entity in entities.items():
            raw_value = cls._extract_raw_value(entity)
            if field not in cls.PROFILE_FIELDS:
                sanitized[field] = entity
                continue

            if raw_value is None:
                # Do not update profile with missing/empty fields
                continue

            explicit = cls._is_explicit_field(field, raw_value, query)
            if explicit:
                canonical_value = cls._canonicalize_field(field, raw_value)
                if isinstance(entity, dict):
                    sanitized[field] = {**entity, "value": canonical_value}
                else:
                    sanitized[field] = canonical_value
            else:
                # Ignore non-explicit profile fields entirely
                continue

        return sanitized
