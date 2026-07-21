import re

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
            rf"\b{re.escape(value_text)}\s*(years? old|yrs? old)\b"
        ]
        return any(re.search(pattern, query_text) for pattern in patterns)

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
        value_text = str(value).strip()
        if not re.search(r"\b(income|salary|earning|earn|annual income|family income|per annum|per month)\b", query_text):
            return False
        if re.search(re.escape(value_text), query_text):
            return True
        if re.search(rf"\b(?:rs|inr|₹)\s*{re.escape(value_text)}\b", query_text):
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
        # Allow occupation inference from support context for specific occupations.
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
    def _is_explicit_field(cls, field, value, query):
        if field == "age":
            return cls._is_explicit_age(value, query)
        if field == "gender":
            return cls._is_explicit_gender(value, query)
        if field == "state":
            return cls._is_explicit_state(value, query)
        if field == "income":
            return cls._is_explicit_income(value, query)
        if field == "occupation":
            return cls._is_explicit_occupation(value, query)
        if field in ["education", "education_level"]:
            return cls._is_explicit_education(value, query)
        if field == "category":
            return cls._is_explicit_category(value, query)
        return False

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
                # Preserve structured entity objects for chat controller merge
                if isinstance(entity, dict):
                    sanitized[field] = {**entity, "value": raw_value}
                else:
                    sanitized[field] = raw_value
            else:
                # Ignore non-explicit profile fields entirely
                continue

        return sanitized
