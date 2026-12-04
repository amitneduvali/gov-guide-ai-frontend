from database.db import get_db

class SchemeModel:
    FALLBACK_SCHEMES = [
        {
            "scheme_name": "PM YASASVI Scholarship",
            "description": "Pre-matric and Post-matric scholarship for OBC, EBC, and DNT students.",
            "eligibility": "OBC/EBC/DNT; Income <= 2.5L; Class 9/11.",
            "benefits": "₹4,000 to ₹20,000 per year.",
            "category": ["Student", "Education"],
            "gender": ["All"],
            "state": ["All"],
            "income_limit": 250000,
            "social_categories": ["OBC", "EBC", "DNT"],
            "education_levels": ["Secondary", "Intermediate"],
            "keywords": ["yasasvi", "scholarship", "obc", "student", "education"],
            "priority_score": 9
        },
        {
            "scheme_name": "Sukanya Samriddhi Yojana",
            "description": "Savings scheme for girl child education/marriage.",
            "eligibility": "Girl child < 10 years.",
            "benefits": "High interest (8.2%), Tax benefits.",
            "category": ["Finance", "Savings"],
            "gender": ["Female"],
            "state": ["All"],
            "income_limit": 99999999,
            "social_categories": ["All"],
            "education_levels": ["All"],
            "keywords": ["sukanya", "girl", "child", "savings", "marriage"],
            "priority_score": 9
        },
        {
            "scheme_name": "PM Kisan Samman Nidhi",
            "description": "Income support for farmers.",
            "eligibility": "Farmer families with land.",
            "benefits": "₹6,000/year in 3 installments.",
            "category": ["Agriculture", "Farmer"],
            "gender": ["All"],
            "state": ["All"],
            "income_limit": 99999999,
            "social_categories": ["All"],
            "education_levels": ["All"],
            "keywords": ["farmer", "kisan", "land", "agriculture", "income support"],
            "priority_score": 9
        },
        {
            "scheme_name": "Ayushman Bharat (PM-JAY)",
            "description": "Health insurance up to ₹5 lakh.",
            "eligibility": "Low income, SECC list.",
            "benefits": "Cashless treatment in empaneled hospitals.",
            "category": ["Health", "Insurance"],
            "gender": ["All"],
            "state": ["All"],
            "income_limit": 120000,
            "social_categories": ["All"],
            "education_levels": ["All"],
            "keywords": ["health", "insurance", "hospital", "medical", "treatment", "pmjay"],
            "priority_score": 10
        },
        {
            "scheme_name": "Mudra Loan",
            "description": "Loans up to ₹10 lakh for small businesses.",
            "eligibility": "Non-farm small business owners.",
            "benefits": "Collateral-free loans.",
            "category": ["Business", "Loan"],
            "gender": ["All"],
            "state": ["All"],
            "income_limit": 99999999,
            "social_categories": ["All"],
            "education_levels": ["All"],
            "keywords": ["loan", "mudra", "business", "small business", "micro finance"],
            "priority_score": 8
        }
    ]

    @staticmethod
    def get_collection():
        return get_db().collection("schemes")

    _cached_schemes = None
    _schemes_by_id = None

    @staticmethod
    def _build_index(schemes):
        index = {}
        for s in schemes or []:
            for key_name in ("id", "slug", "scheme_id"):
                val = s.get(key_name)
                if val:
                    index[str(val)] = s
        return index

    @staticmethod
    def get_all_schemes():
        if SchemeModel._cached_schemes is not None:
            return SchemeModel._cached_schemes
        
        # Always prioritize comprehensive 72-scheme database from single source of truth
        try:
            from services.scheme_loader import load_all_schemes
            schemes = load_all_schemes()
            if schemes and len(schemes) >= 70:
                SchemeModel._cached_schemes = schemes
                SchemeModel._schemes_by_id = SchemeModel._build_index(schemes)
                return schemes
        except Exception as loader_err:
            print(f"Local scheme loader error: {loader_err}")

        schemes = None
        try:
            docs = SchemeModel.get_collection().stream()
            schemes_list = []
            for doc in docs:
                s = doc.to_dict()
                s["_id"] = doc.id
                schemes_list.append(s)
            
            if not schemes_list:
                schemes = SchemeModel.FALLBACK_SCHEMES
            else:
                schemes = schemes_list
        except Exception as e:
            print(f"Firestore error, using fallback schemes: {e}")
            schemes = SchemeModel.FALLBACK_SCHEMES
        
        SchemeModel._cached_schemes = schemes
        SchemeModel._schemes_by_id = SchemeModel._build_index(schemes)
        return schemes

    @staticmethod
    def get_scheme_by_id(scheme_id):
        # Fast O(1) in-memory lookup before falling back to Firestore
        try:
            if SchemeModel._schemes_by_id is None:
                SchemeModel.get_all_schemes()
            if SchemeModel._schemes_by_id and scheme_id in SchemeModel._schemes_by_id:
                scheme = SchemeModel._schemes_by_id[scheme_id].copy()
                scheme["_id"] = scheme.get("id") or scheme.get("slug") or scheme_id
                return scheme
        except Exception:
            pass

        try:
            doc = SchemeModel.get_collection().document(scheme_id).get()
            if doc.exists:
                scheme = doc.to_dict()
                scheme["_id"] = doc.id
                return scheme
        except Exception:
            pass
        return None

    @staticmethod
    def search_schemes(query):
        # Firestore doesn't support full-text search directly without third-party services like Algolia.
        # We'll implement a simple client-side filter for now or just return all and filter.
        all_schemes = SchemeModel.get_all_schemes()
        query = query.lower()
        return [s for s in all_schemes if query in s.get("scheme_name", "").lower() or query in s.get("description", "").lower()]

    @staticmethod
    def filter_schemes(filters):
        q = SchemeModel.get_collection()
        
        if filters.get("state"):
            # Firestore doesn't support $in like Mongo easily for single fields vs "All India"
            # We'll filter "All India" or specific state
            # For simplicity in this demo, we'll fetch and filter if it's complex
            pass
            
        docs = q.stream()
        result = []
        for doc in docs:
            s = doc.to_dict()
            s["_id"] = doc.id
            
            # Apply filters manually if Firestore querying is too restrictive
            match = True
            if filters.get("state") and s.get("state") not in [filters["state"], "All India"]:
                match = False
            if filters.get("category") and s.get("category") != filters["category"]:
                match = False
                
            if match:
                result.append(s)
        return result
