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
            
        # Fallback to AI for complex queries
        return {"requires_ai": True, "action": "INVOKE_NLU"}
