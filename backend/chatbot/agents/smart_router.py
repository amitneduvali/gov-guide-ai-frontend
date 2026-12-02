class SmartRouter:
    """
    Fast, local intent rules to bypass LLM calls for common/simple queries.
    Replaces RegEx with strict logical checks.
    """
    
    GREETINGS = {"hi", "hello", "hey", "good morning", "good evening"}
    GRATITUDE = {"thanks", "thank you", "appreciate it", "thx"}
    FAREWELLS = {"bye", "goodbye", "see ya", "cya"}
    COMMANDS = {"help", "help me", "menu", "saved schemes", "my profile"}
    
    # Ideally loaded dynamically from the DB or a cached list
    KNOWN_SCHEMES = {"pm kisan", "post matric scholarship", "stand up india"}
    
    @classmethod
    def get_route(cls, query: str) -> dict:
        """
        Determines the routing path for a query.
        Returns a dict: {"requires_ai": bool, "action": str, "template_key": str}
        """
        q_clean = query.strip().lower()
        
        # 1. Exact Commands
        if q_clean in cls.COMMANDS:
            return {"requires_ai": False, "action": "SHOW_MENU", "template_key": q_clean}
            
        # 2. Greetings
        if q_clean in cls.GREETINGS:
            return {"requires_ai": False, "action": "SEND_TEMPLATE", "template_key": "GREETING"}
            
        # 3. Gratitude
        if q_clean in cls.GRATITUDE:
            return {"requires_ai": False, "action": "SEND_TEMPLATE", "template_key": "GRATITUDE"}
            
        # 4. Farewells
        if q_clean in cls.FAREWELLS:
            return {"requires_ai": False, "action": "SEND_TEMPLATE", "template_key": "FAREWELL"}
            
        # 5. Exact Scheme Match
        if q_clean in cls.KNOWN_SCHEMES:
            return {"requires_ai": False, "action": "DB_LOOKUP", "target_scheme": q_clean}

        # 6. Category-Based Discovery Bypass (Fast, deterministic category matching)
        personal_triggers = [
            "am i", "can i", "for me", "do i qualify", "will i get", "my eligibility",
            "check my", "am i eligible", "qualify for me", "eligible for me"
        ]
        if not any(pt in q_clean for pt in personal_triggers):
            from services.category_service import CategoryService
            from services.scheme_matcher import find_matching_scheme
            from models.scheme_model import SchemeModel

            cat = CategoryService.normalize_category(q_clean)
            if cat:
                subtarget = CategoryService.get_query_subtarget(q_clean)
                all_s = SchemeModel.get_all_schemes()
                matched = find_matching_scheme(query, all_s)
                # Only route to CATEGORY_DISCOVERY if it's NOT a specific named scheme lookup
                if not matched:
                    return {
                        "requires_ai": False,
                        "action": "CATEGORY_DISCOVERY",
                        "category": cat,
                        "subtarget": subtarget
                    }
            
        # Fallback to AI for complex queries
        return {"requires_ai": True, "action": "INVOKE_NLU"}
