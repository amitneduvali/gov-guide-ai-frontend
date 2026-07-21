class ProfileCompletenessService:
    """
    Calculates the exact percentage of profile completeness and determines 
    which missing fields are the highest priority to ask the user next.
    """
    
    # Core fields required for highly accurate government scheme matching
    REQUIRED_FIELDS = ["age", "gender", "income", "occupation", "education", "state", "category", "disability"]
    
    def calculate_completeness(self, user_profile: dict) -> dict:
        """
        Returns a dictionary containing the completeness score (0-100),
        a list of missing fields, and the top recommended field to ask next.
        """
        if not user_profile:
            return {
                "score": 0,
                "missing": self.REQUIRED_FIELDS,
                "next_question_target": "age"
            }
            
        present_count = 0
        missing = []
        
        for field in self.REQUIRED_FIELDS:
            # We consider a field present if it exists and is not strictly None/Empty string
            val = user_profile.get(field)
            if val is not None and val != "":
                present_count += 1
            else:
                missing.append(field)
                
        score = int((present_count / len(self.REQUIRED_FIELDS)) * 100)
        
        # Prioritize which field to ask next. 
        # Typically Income, Category, and State are highly determinative.
        priority_order = ["income", "state", "category", "occupation", "education", "age", "gender", "disability"]
        next_target = None
        
        for p_field in priority_order:
            if p_field in missing:
                next_target = p_field
                break
                
        return {
            "score": score,
            "missing": missing,
            "next_question_target": next_target
        }
