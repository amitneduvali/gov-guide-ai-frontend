import json
import hashlib
from google.cloud import firestore
from database.db import get_db
from services.ai_provider import ask_gemini, ask_groq, RecoverableAIError

class TranslationService:
    @staticmethod
    def _get_hash(text: str, lang: str) -> str:
        content = f"{text}_{lang}".encode('utf-8')
        return hashlib.md5(content).hexdigest()

    @staticmethod
    def translate_text(text: str, target_lang: str, category: str = "chat") -> str:
        if not text or not target_lang or target_lang.lower() == 'en':
            return text

        try:
            db = get_db()
            id_lang_hash = TranslationService._get_hash(text, target_lang)
            doc_ref = db.collection('translations').document(category).collection('items').document(id_lang_hash)
            doc = doc_ref.get()

            if doc.exists:
                return doc.to_dict().get("translated_text", text)

            prompt = f"Translate the following text into {target_lang}. Return ONLY the translated text, without any additional explanations, markdown formatting, or quotes.\n\nText: {text}"
            
            translated_text = None
            try:
                translated_text = ask_gemini(prompt)
            except RecoverableAIError as e:
                print(f"[Translation] Recoverable Gemini error: {e}")
            except Exception as e:
                print(f"[Translation] Gemini error, falling back to Groq: {e}")

            if not translated_text:
                try:
                    translated_text = ask_groq(prompt)
                except RecoverableAIError as e:
                    print(f"[Translation] Recoverable Groq error: {e}")
                except Exception as e:
                    print(f"[Translation] Groq fallback error: {e}")

            if not translated_text:
                return text

            translated_text = translated_text.strip()
            if translated_text.startswith("```"):
                translated_text = translated_text.split("\n", 1)[-1].rsplit("\n", 1)[0].strip()

            doc_ref.set({
                "original_text": text,
                "translated_text": translated_text,
                "language": target_lang,
                "timestamp": firestore.SERVER_TIMESTAMP
            })
            
            return translated_text

        except Exception as e:
            print(f"[Translation] Error building translation cache: {e}")
            return text

    @staticmethod
    def get_translated_scheme(scheme_id: str, lang: str, fallback_scheme: dict):
        """
        Translates a scheme's dynamic fields using Firestore Cache + Gemini fallback.
        """
        if not lang or lang.lower() == 'en':
            return fallback_scheme
            
        try:
            db = get_db()
            doc_ref = db.collection('translations').document('schemes').collection('items').document(f"{scheme_id}_{lang}")
            doc = doc_ref.get()
            
            if doc.exists:
                print(f"[Translation] CACHE HIT for scheme {scheme_id} in {lang}")
                return doc.to_dict().get("scheme_data", fallback_scheme)
                
            print(f"[Translation] CACHE MISS for scheme {scheme_id} in {lang}. Calling Gemini...")
            
            # Extract only fields that need translation (don't translate IDs, numbers, config)
            fields_to_translate = {
                "scheme_name": fallback_scheme.get("scheme_name", ""),
                "description": fallback_scheme.get("description", ""),
                "benefits": fallback_scheme.get("benefits", []),
                "eligibility": fallback_scheme.get("eligibility", []),
                "application_process": fallback_scheme.get("application_process", []),
                "documents_required": fallback_scheme.get("documents_required", []),
                "faqs": fallback_scheme.get("faqs", [])
            }
            
            prompt = f"""
            Translate the following JSON object containing government scheme details into {lang}.
            Ensure the translation is accurate, professional, and easy to understand for citizens.
            Return ONLY a valid JSON string with the exact same keys.
            
            JSON to translate:
            {json.dumps(fields_to_translate, ensure_ascii=False, indent=2)}
            """
            
            translated_text = None
            try:
                translated_text = ask_gemini(prompt)
            except RecoverableAIError as e:
                print(f"[Translation] Recoverable Gemini error: {e}")
            except Exception as e:
                print(f"[Translation] Gemini error, falling back to Groq: {e}")

            if not translated_text:
                try:
                    translated_text = ask_groq(prompt)
                except RecoverableAIError as e:
                    print(f"[Translation] Recoverable Groq error: {e}")
                except Exception as e:
                    print(f"[Translation] Groq fallback error: {e}")

            if not translated_text:
                return fallback_scheme

            translated_text = translated_text.strip()
            # Remove markdown formatting if present
            if translated_text.startswith("```json"):
                translated_text = translated_text[7:-3]
            elif translated_text.startswith("```"):
                translated_text = translated_text[3:-3]
                
            translated_fields = json.loads(translated_text)
            
            # Merge back into original scheme
            translated_scheme = fallback_scheme.copy()
            for k, v in translated_fields.items():
                translated_scheme[k] = v
                
            # Save to Firestore
            doc_ref.set({
                "scheme_id": scheme_id,
                "language": lang,
                "scheme_data": translated_scheme,
                "timestamp": firestore.SERVER_TIMESTAMP
            })
            print(f"[Translation] SAVED {scheme_id} in {lang} to Firestore.")
            
            return translated_scheme
            
        except Exception as e:
            print(f"[Translation] Error translating scheme {scheme_id}: {e}")
            return fallback_scheme
