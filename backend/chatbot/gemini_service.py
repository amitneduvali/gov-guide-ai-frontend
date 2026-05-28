import google.generativeai as genai
from config import Config
from models.scheme_model import SchemeModel
from services.eligibility_service import EligibilityService
from services.missing_field_service import MissingFieldService
from services.response_builder import ResponseBuilder

# Initialize Gemini API
if Config.GEMINI_API_KEY:
    genai.configure(api_key=Config.GEMINI_API_KEY)

class GeminiService:
    def __init__(self):
        try:
            self.model = genai.GenerativeModel('gemini-flash-latest')
        except Exception as e:
            print(f"Error initializing Gemini: {e}")
            self.model = None

    def generate_response(self, user_query, user_profile=None):
        """
        Processes query, filters schemes in Python, calculates missing fields in Python,
        and uses Gemini purely as a lightweight conversational formatter (falling back to direct
        Python-built response on quota exhaustion).
        """
        try:
            # 1. Fetch all available schemes from the DB to give context
            all_schemes = SchemeModel.get_all_schemes()
            
            # 2. Filter schemes in Python
            matched_schemes = EligibilityService.filter_schemes(
                all_schemes,
                user_profile or {}
            )

            # 3. Calculate missing fields deterministically in Python
            missing_fields = MissingFieldService.get_missing_fields(user_profile)

            # 4. Generate the factual structured response in Python (now a JSON string)
            python_response_str = ResponseBuilder.build_response(
                user_profile or {},
                matched_schemes,
                missing_fields
            )
            
            import json
            try:
                python_response_json = json.loads(python_response_str)
            except Exception:
                python_response_json = {"message": python_response_str}

            # 5. Use Gemini purely for natural language polish of the conversational message
            if self.model:
                try:
                    prompt = f"""
You are GovGuide AI, a professional government scheme eligibility assistant.

Your task is to take the following factual message prepared by our system and polish it into a warm, natural, and friendly conversational response.

=== SYSTEM MESSAGE ===
{python_response_json.get("message", "")}

=== CONVERSATIONAL FORMATTING RULES ===
1. Keep the exact questions listed if questions are asked.
2. DO NOT add any extra schemes or details that are NOT listed in the raw response.
3. Keep the tone extremely polite, conversational, and helpful.
"""
                    response = self.model.generate_content(prompt)
                    if response and response.text:
                        python_response_json["message"] = response.text
                        return json.dumps(python_response_json)
                except Exception as api_err:
                    print(f"[Warning] Gemini API unavailable or quota reached: {api_err}. Serving deterministic Python response.")
            
            # Fallback directly to the deterministic Python JSON response
            return json.dumps(python_response_json)

        except Exception as e:
            print(f"Error in eligibility system: {e}")
            # Last resort fail-safe
            return "I encountered an error while trying to process your request. Please try again later."
