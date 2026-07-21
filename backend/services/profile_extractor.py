import re
from services.normalizer import Normalizer

class ProfileExtractor:
    @staticmethod
    def extract_profile(message):
        try:
            # 1. Check for other person intent
            text = message.lower()
            other_person_keywords = [
                "friend", "father", "mother", "brother", "sister", 
                "relative", "uncle", "aunt", "son", "daughter"
            ]
            is_other_person = any(word in text for word in other_person_keywords)

            # 2. Extract fields using the robust Normalizer
            extracted_data = Normalizer.extract_all(message)
            
            # Format output as expected by the new architecture
            result = {}
            if is_other_person:
                result["is_other_person"] = {"value": True, "confidence": 1.0, "method": "regex"}
                
            for field, data in extracted_data.items():
                if isinstance(data, dict) and "value" in data:
                    result[field] = data["value"]
                else:
                    result[field] = data

            # Optional fallback check: if "student" matched occupation but no education, 
            # or if education matched but no occupation, handle it if needed.
            if "student" in text and "occupation" not in result:
                result["occupation"] = {"value": "Student", "confidence": 1.0, "method": "regex"}
            if "farmer" in text and "occupation" not in result:
                result["occupation"] = {"value": "Farmer", "confidence": 1.0, "method": "regex"}
            # If the user mentions studying plus an education token (e.g., BTech), mark as Student/Graduate
            if ("studying" in text or "student" in text) and "education_level" not in result and "education_level" in extracted_data:
                # ensure education_level is present from extracted_data
                edu = extracted_data.get("education_level")
                if isinstance(edu, dict) and "value" in edu:
                    result["education_level"] = edu["value"]
                else:
                    result["education_level"] = edu

            if ("studying" in text or "student" in text) and "occupation" not in result:
                result["occupation"] = {"value": "Student", "confidence": 0.95, "method": "regex"}
            if ("hospital" in text or "health" in text) and "occupation" not in result and "state" not in result:
                result["occupation"] = {"value": "Salaried", "confidence": 0.8, "method": "regex"}
            if ("crop" in text or "farming" in text or "agriculture" in text) and "occupation" not in result:
                result["occupation"] = {"value": "Farmer", "confidence": 0.9, "method": "regex"}
            
            # Check for generic boolean land ownership
            if "land" in text and ("yes" in text or "own" in text or "have" in text):
                result["land_required"] = {"value": "Yes", "confidence": 1.0, "method": "regex"}
            elif "land" in text and ("no" in text or "don't" in text or "dont" in text):
                result["land_required"] = {"value": "No", "confidence": 1.0, "method": "regex"}

            return result
        except Exception as e:
            print(f"[ProfileExtractor Error]: {e}")
            return {}
