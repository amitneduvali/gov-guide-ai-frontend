class HallucinationGuard:
    """
    Mandatory verification checkpoint.
    Ensures Gemini does not invent benefits, documents, eligibility criteria, or deadlines.
    """
    
    def __init__(self, ai_provider):
        self.ai = ai_provider
        self.system_prompt = \"\"\"
        You are a strict Hallucination Guard. 
        You will be given a 'Generated Response' and 'Source Ground Truth' (JSON).
        
        Verify that the Generated Response does NOT contain any of the following that contradict 
        or invent facts not present in the Source Ground Truth:
        1. Benefits or monetary amounts
        2. Eligibility criteria
        3. Required documents
        4. Deadlines
        
        If it invents or contradicts facts, return {"verified": false, "reason": "<description of hallucination>"}.
        If it is faithful to the source, return {"verified": true, "reason": ""}.
        Respond ONLY in raw JSON matching that schema.
        \"\"\"

    def verify_response(self, generated_response: str, retrieved_schemes: list) -> dict:
        """
        Cross-checks the generated text against the original deterministic JSON records.
        """
        import json
        
        # Build the source context (strip unnecessary embeddings/vectors, keep core facts)
        source_facts = []
        for s in retrieved_schemes:
            source_facts.append({
                "name": s.get("name"),
                "benefits": s.get("benefits", []),
                "eligibility": s.get("target_audience", []),
                "documents": s.get("required_documents", []),
                "deadline": s.get("deadline", "Not specified")
            })
            
        prompt = f"Source Ground Truth:\n{json.dumps(source_facts)}\n\nGenerated Response:\n{generated_response}"
        
        # Request verification from LLM
        verification_raw = self.ai.generate_text(prompt=prompt, system_instruction=self.system_prompt)
        
        try:
            clean_resp = verification_raw.strip().removeprefix("```json").removesuffix("```").strip()
            payload = json.loads(clean_resp)
            return payload
        except Exception:
            # If the guard fails to parse, we must fail closed to prevent hallucinated data
            return {"verified": False, "reason": "Hallucination guard failed to parse verification response."}
