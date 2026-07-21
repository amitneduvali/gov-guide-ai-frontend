import re
import json
from config import Config
from services.ai_provider import ask_gemini, ask_groq, detect_language, generate_llm_response, generate_embeddings

class GeminiService:

    def __init__(self):
        self.model = bool(Config.GEMINI_API_KEY or Config.GROQ_API_KEY)
        self._test_client = None

    def ask_gemini(self, prompt):
        try:
            return ask_gemini(prompt)
        except Exception as e:
            print(f"[Gemini Error] {e}")
            return None

    def generate_response(self, query, profile=None, metadata=None, language=None, is_voice=False, session_id="test_session"):
        """Convenience wrapper for tests and legacy callers.
        Sends the query through the actual chat API endpoint so regression tests exercise the real backend flow.
        """
        try:
            if self._test_client is None:
                from app import create_app
                app = create_app()
                self._test_client = app.test_client()

            payload = {"message": query, "session_id": session_id}
            if profile is not None:
                payload["profile"] = profile
            if metadata is not None:
                payload["metadata"] = metadata
            if language is not None:
                payload["language"] = language
            if is_voice:
                payload["is_voice"] = True

            response = self._test_client.post("/api/chat/", json=payload)
            response_text = response.get_data(as_text=True)
            try:
                response_json = json.loads(response_text)
                if response_json.get("status") == "success":
                    return response_json.get("data", {}).get("response", response_text)
            except json.JSONDecodeError:
                pass
            return response_text
        except Exception as e:
            print(f"[GeminiService.generate_response error] {e}")
            return json.dumps({"message": str(e)})

    def generate_embeddings(self, text):
        return generate_embeddings(text)

    def ask_groq_fallback(self, prompt):
        try:
            return ask_groq(prompt)
        except Exception as e:
            print(f"[Groq Error] {e}")
            return None

    def extract_profile_with_llm(self, user_query):
        """
        Fallback extraction using strict JSON schema.
        Never invents values, returns null if missing.
        """
        schema = {
            "age": None,
            "gender": None,
            "state": None,
            "income": None,
            "occupation": None,
            "education_level": None,
            "category": None,
            "land_required": None
        }
        prompt = f"""
Extract structured profile information from the following user message.

Message: "{user_query}"

Rules:
1. NEVER infer occupation, education, gender, state, disability, minority, land ownership, or income from age or any other field.
2. Any field not explicitly stated by the user must return null.
3. If the user only provides their age (e.g., "I am 19"), set 'age' to 19 and leave all other fields as null.
4. Never invent values. Only extract what is explicitly present.
5. Correct obvious spelling mistakes in states, occupations, etc.
6. Return ONLY a valid JSON object matching the exact schema below, with no markdown formatting or explanation.
7. Use null for any field that is missing.
8. If the user mentions an income, normalize it to an integer (e.g., '1 lakh' -> 100000).

Schema:
{json.dumps(schema, indent=2)}
"""
        response_text = self.ask_gemini(prompt) or self.ask_groq_fallback(prompt)
        if response_text:
            try:
                # Clean markdown JSON block if present
                clean_text = response_text.replace("```json", "").replace("```", "").strip()
                extracted = json.loads(clean_text)
                # Filter out nulls and format as expected by ChatController
                result = {}
                for k, v in extracted.items():
                    if v is not None:
                        key = "education_level" if k == "education" else k
                        result[key] = {"value": v, "confidence": 0.95, "method": "llm"}
                return result
            except Exception as e:
                print(f"[LLM Extraction Error]: {e}")
        return {}


