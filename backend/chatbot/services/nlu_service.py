import json

class NLUService:
    """
    Production-grade single-call NLU service.
    Wraps the Gemini call and enforces a strict structured JSON output.
    """
    
    def __init__(self, ai_provider):
        self.ai = ai_provider
        
        self.system_prompt = """
        You are GovGuide AI, an intelligent entity extraction and intent routing engine.
        Given a user query and conversation context, you MUST return a valid JSON object matching this schema exactly.
        
        CRITICAL RULE: Extract only information explicitly stated by the user. NEVER infer, guess, or assume age, gender, occupation, income, education, state, caste, disability, or any other profile field. If a value is not explicitly mentioned in the User Query or Current Profile, you MUST return null for that field.

                {
                    "intent": "recommendation" | "eligibility" | "scheme_search" | "documents" | "application" | "benefits" | "compare" | "general" | "clarification",
          "confidence": <float between 0.0 and 1.0>,
          "entities": {
              "age": <int or null>,
              "gender": <string or null>,
              "education": <string or null>,
              "income": <int or null>,
              "state": <string or null>,
              "category": <string or null>,
              "occupation": <string or null>,
              "goal": <string or null>,
              "field_of_interest": <string or null>
          },
          "missing_fields": [<string list of critical missing fields to process intent, e.g. "age", "state", "income", "education", "occupation">],
          "conversation_updates": {
              "priority": <string or null>
          },
                    "requires_vector_search": <bool>,
                    "requires_rule_engine": <bool>,
                    "requires_ranking": <bool>
        }
        
        DO NOT include markdown block markers (```json) in your output. Just return raw JSON.
        """

    def execute_single_call(self, query: str, user_profile: dict) -> dict:
        """
        Executes the LLM request and returns the structured parsed JSON.
        """
        prompt = f"User Query: '{query}'\\nCurrent Profile: {json.dumps(user_profile)}"
        
        # In a real implementation, ai_provider.generate_text would call Gemini API 
        # using Gemini's Structured Output/Function Calling for guaranteed JSON.
        from services.ai_provider import ask_gemini, ask_groq
        gemini_prompt = self.system_prompt + '\n\n' + prompt

        raw_response = None
        try:
            raw_response = ask_gemini(gemini_prompt)
        except Exception as e:
            print(f"[NLUService] Gemini NLU call failed: {e}")
            try:
                raw_response = ask_groq(gemini_prompt)
            except Exception as e2:
                print(f"[NLUService] Groq fallback also failed: {e2}")
                raw_response = None

        if raw_response is None:
            return self._fallback_payload()

        try:
            # Clean possible markdown wrap if LLM ignores instruction
            clean_resp = raw_response.strip().removeprefix("```json").removesuffix("```").strip()
            payload = json.loads(clean_resp)
            return payload
        except json.JSONDecodeError:
            print(f"[NLUService] Failed to parse NLU JSON response: {raw_response}")
            return self._fallback_payload()
            
    def _fallback_payload(self) -> dict:
        return {
            "intent": "clarification",
            "confidence": 0.0,
            "entities": {},
            "missing_fields": [],
            "conversation_updates": {},
            "requires_vector_search": False,
            "requires_rule_engine": False,
            "requires_ranking": False
        }
