class ExplainabilityService:
    """
    Transforms deterministic ranking features and logs into user-friendly explanations.
    Responsible for answering: Why this scheme? What matched? What didn't?
    """
    
    def generate_explanation(self, ranked_scheme: dict, user_profile: dict) -> dict:
        """
        Takes a scheme that has been scored and ranked (with 'explainability_log')
        and generates the final explainability payload for the frontend dashboard.
        """
        raw_log = ranked_scheme.get("explainability_log", {})
        
        # 1. Base Explainability Payload
        explanation = {
            "confidence_score": raw_log.get("Recommendation Score", 0),
            "matched_criteria": raw_log.get("Matched", []),
            "boosted_by": raw_log.get("Boosted", []),
            "penalized_by": raw_log.get("Reduced", []),
            "why_this_scheme": self._generate_why_text(raw_log, ranked_scheme, user_profile)
        }
        
        return explanation

    def _generate_why_text(self, raw_log: dict, scheme: dict, user_profile: dict) -> str:
        """
        Generates a template-based (Zero LLM) explanation of why the scheme was chosen.
        Can be upgraded to LLM-generated for complex comparisons later, but deterministic
        is preferred for API savings.
        """
        matched = raw_log.get("Matched", [])
        if not matched:
            return "This scheme was retrieved based on semantic relevance to your query."
            
        match_str = ", ".join(matched).lower()
        return f"This recommendation strongly matches your {match_str}."
