from flask import request, jsonify
import re
import json
from models.chat_model import ChatModel
from chatbot.gemini_service import GeminiService
from middleware.error_handler import APIError
from services.profile_extractor import ProfileExtractor
from services.profile_sanitizer import ProfileSanitizer
from services.session_service import SessionService
from services.voice_service import VoiceService

gemini_service = GeminiService()
from chatbot.agents.decision_controller import DecisionController
from chatbot.services.nlu_service import NLUService
from chatbot.intelligence.ranking_engine import RankingEngine
from chatbot.retrieval.vector_service import VectorService
from services.eligibility_service import EligibilityService

class SimpleCache:
    def __init__(self):
        self.cache = {}
    def get(self, key):
        return self.cache.get(key)
    def set(self, key, val):
        self.cache[key] = val

decision_controller = DecisionController(
    cache_service=SimpleCache(),
    nlu_service=NLUService(ai_provider=None),
    rule_engine=EligibilityService(),
    vector_search=VectorService(ai_provider=gemini_service)
)


def is_valid_profile_value(val):
    if val is None:
        return False
    val_str = str(val).strip()
    if val_str == "" or val_str.upper() in ["N/A", "NONE", "NULL", "UNDEFINED"]:
        return False
    return True

def merge_profiles(existing, incoming):
    if not existing:
        existing = {}
    if not incoming:
        incoming = {}
    
    result = existing.copy()
    for k, v in incoming.items():
        if is_valid_profile_value(v):
            result[k] = v
    return result

class ChatController:
    @staticmethod
    def handle_chat(current_user):
        """
        Takes user input, sends to Gemini, saves history.
        current_user is optional depending on route setup.
        """
        print('ENTER chat_controller.handle_chat')
        data = request.get_json() or {}
        user_query = VoiceService.extract_text(data)
        metadata = data.get("metadata", {})
        language = data.get("language")
        is_voice = data.get("is_voice", False)
        
        if current_user and current_user.get("_id"):
            try:
                from models.user_model import UserModel
                from datetime import datetime, timezone
                UserModel.get_collection().document(str(current_user["_id"])).update({
                    "last_active_at": datetime.now(timezone.utc)
                })
            except Exception as e:
                print(f"Error updating last_active_at: {e}")
        
        if not user_query:
            raise APIError("Message is required", 400)

        # STEP 1 — FIX SESSION KEY CONSISTENCY
        if current_user:
            session_key = (
                data.get("session_id")
                or data.get("user_id")
                or str(current_user.get("_id"))
            )
        else:
            session_key = data.get("session_id") or "anonymous_default"
            if not session_key.startswith("anonymous"):
                session_key = f"anonymous_{session_key}"

        # STEP 2 & 3 — FIX RESET EXECUTION ORDER & DEBUG LOGS
        reset_keywords = [
            "reset",
            "clear memory",
            "new chat",
            "start over",
            "forget everything"
        ]

        if user_query.lower() in reset_keywords:
            print("RESET SESSION KEY:", session_key)
            SessionService.save_session(
                session_key,
                {
                    "main_profile": {},
                    "temporary_profile": {},
                    "active_scope": "main"
                }
            )
            # Clear user profile in Firestore if logged in
            if current_user and current_user.get("_id"):
                try:
                    from models.user_model import UserModel
                    UserModel.get_collection().document(str(current_user["_id"])).update({
                        "profile": {}
                    })
                    current_user["profile"] = {}
                except Exception as e:
                    print(f"Error clearing user profile in Firestore: {e}")
            print("RESET COMPLETED")
            return jsonify({
                "status": "success",
                "data": {
                    "response": "✅ Your session memory has been cleared successfully. You can now start a fresh eligibility check."
                }
            }), 200

        # Check greeting intent first (highest priority)
        # Do NOT update profile memory, profile scopes, eligibility state, recommendation state, or conversation state when greeting.
        # Only save the chat message itself.
        clean_query = re.sub(r'[^\w\s]', '', user_query.lower()).strip()
        greetings = {"hi", "hello", "hey", "hi there", "hello there", "hey there", "good morning", "good afternoon", "good evening"}
        if clean_query in greetings:
            greeting_text = (
                "Hello! I'm GovGuide AI.\n\n"
                "Ask me about government schemes, scholarships, loans, subsidies or eligibility."
            )
            ai_response = json.dumps({"message": greeting_text})
            
            user_id = str(current_user["_id"]) if current_user else None
            ChatModel.save_message(user_id, session_key, user_query, ai_response)
            
            return jsonify({
                "status": "success",
                "data": {
                    "response": ai_response
                }
            }), 200

        # Basic profile mapping from user data (if logged in)
        db_profile = {}
        user_id = None
        if current_user:
            user_id = str(current_user["_id"])
            db_profile = (current_user.get("profile", {}) or {}).copy()
        else:
            # Maybe the frontend passed an anonymous profile context
            db_profile = (data.get("profile", {}) or {}).copy()

        # Load session from Firestore
        print("LOAD SESSION KEY:", session_key)
        session_state = SessionService.get_session(session_key)

        # Merge database/initial profile into main_profile only when session is empty
        if not session_state.get("main_profile") and db_profile:
            session_state["main_profile"] = merge_profiles({}, db_profile)

        active_scope = session_state.get("active_scope", "main")
        current_profile_state = session_state.get("main_profile", {}) if active_scope == "main" else session_state.get("temporary_profile", {})
        
        from services.missing_field_service import MissingFieldService
        missing_fields = MissingFieldService.get_missing_fields(current_profile_state)
        is_collecting_profile = len(missing_fields) > 0

        # Extract current profile details from message
        raw_extracted = ProfileExtractor.extract_profile(user_query)
        raw_extracted = ProfileSanitizer.sanitize_extracted_entities(raw_extracted, user_query, current_profile_state)
        
        valid_fields = {k: v for k, v in raw_extracted.items() if k != "is_other_person" and isinstance(v, dict)}
        
        clean_q = user_query.lower().strip()
        is_generic = any(clean_q.startswith(p) for p in ["what", "tell", "explain", "how", "who", "why", "can", "list"]) or "?" in clean_q
        
        if is_collecting_profile and not is_generic:
            needs_fallback = False
            if len(valid_fields) == 0:
                needs_fallback = True
            else:
                avg_confidence = sum(f.get("confidence", 0) for f in valid_fields.values()) / len(valid_fields)
                if avg_confidence < 0.85:
                    needs_fallback = True
            
            if needs_fallback:
                llm_extracted = gemini_service.extract_profile_with_llm(user_query)
                llm_extracted = ProfileSanitizer.sanitize_extracted_entities(llm_extracted, user_query, current_profile_state)
                if llm_extracted:
                    for k, v in llm_extracted.items():
                        raw_extracted[k] = v

        current_profile = {}
        is_other_person_val = False
        for k, v in raw_extracted.items():
            if k == "is_other_person":
                is_other_person_val = v.get("value", False) if isinstance(v, dict) else v
                continue
                
            key = "education_level" if k == "education" else k
            if isinstance(v, dict) and "value" in v:
                if v.get("confidence", 1.0) >= 0.85 or v.get("method") == "llm":
                    current_profile[key] = v["value"]
            else:
                current_profile[key] = v

        # Context Switching logic
        is_other_person = is_other_person_val
        
        # Explicit triggers to switch back to the main user profile
        is_self = any(w in f" {user_query.lower()} " for w in [
            " for me ", " myself ", " my profile ", " check me ", " i am ", " my details "
        ])

        if is_other_person:
            session_state["active_scope"] = "temporary"
            session_state["temporary_profile"] = {}  # Start fresh for a new other person
        elif is_self:
            session_state["active_scope"] = "main"

        # Route updates to the active profile scope
        active_scope = session_state.get("active_scope", "main")
        
        # Clean current profile by removing tracking flag before merging
        clean_extracted = current_profile

        if active_scope == "temporary":
            session_state["temporary_profile"] = merge_profiles(session_state.get("temporary_profile", {}), clean_extracted)
            merged_profile = session_state["temporary_profile"]
        else:
            session_state["main_profile"] = merge_profiles(session_state.get("main_profile", {}), clean_extracted)
            merged_profile = session_state["main_profile"]

        # Generate response from AI using active profile context
        profile_updated = any(is_valid_profile_value(v) for k, v in clean_extracted.items() if k != "is_other_person")

        # Synchronize profile state to database user document if logged in and profile was updated
        if profile_updated and active_scope == "main" and current_user and current_user.get("_id"):
            try:
                from models.user_model import UserModel
                UserModel.get_collection().document(str(current_user["_id"])).update({
                    "profile": session_state["main_profile"]
                })
            except Exception as e:
                print(f"Error synchronizing user profile to Firestore: {e}")

        print('ENTER decision_controller.process_query')
        try:
            decision_resp = decision_controller.process_query(user_query, merged_profile)
        except Exception as e:
            print(f"[ChatController] decision_controller failed: {e}")
            return jsonify({
                "status": "error",
                "message": "AI service temporarily unavailable. Please try again later."
            }), 503
        print('EXIT decision_controller.process_query')
        print(f"Returning metadata from controller: {decision_resp.get('debug_info', {})}")
        # Convert the decision dictionary response back to the JSON string format expected by chat_controller.py
        ai_response_json_str = json.dumps({
            'message': decision_resp.get('data', '') or decision_resp.get('content', ''),
            'intent': decision_resp.get('intent', 'general'),
            'type': decision_resp.get('type', 'ai_response'),
            'metadata': decision_resp
        })
        
        # Translation pipeline
        from services.translation_service import TranslationService
        
        resp_data = {}
        try:
            resp_data = json.loads(ai_response_json_str)
            original_message = resp_data.get("message", "")
            
            if language and language != "en":
                translated = TranslationService.translate_text(original_message, language, category="chat")
                resp_data["message"] = translated
            
            # If voice, ensure no markdown
            if is_voice:
                clean_msg = resp_data.get("message", "")
                clean_msg = clean_msg.replace("*", "").replace("#", "").replace("`", "")
                resp_data["message"] = clean_msg
                
            ai_response = json.dumps(resp_data)
        except Exception as e:
            print(f"Error in translation/voice pipeline: {e}")
            ai_response = ai_response_json_str

        # Save updated session to Firestore
        SessionService.save_session(session_key, session_state)

        # Save to Chat History
        ChatModel.save_message(user_id, session_key, user_query, ai_response)

        response_payload = {
            "status": "success",
            "data": {
                "response": ai_response,
                "profile": session_state.get("main_profile", {}),
                "metadata": resp_data.get("metadata")
            }
        }
        print(f"EXIT chat_controller.handle_chat with metadata: {response_payload['data']['metadata'].get('debug_info', {}) if response_payload['data'].get('metadata') else None}")
        response_payload["data"].update(VoiceService.build_voice_metadata(data, ai_response))
        return jsonify(response_payload), 200

    @staticmethod
    def get_chat_history(current_user):
        """Fetches chat history for the logged-in user"""
        if not current_user:
            raise APIError("Authentication required", 401)
            
        history = ChatModel.get_history_by_user(str(current_user["_id"]))
        
        return jsonify({
            "status": "success",
            "data": history
        }), 200

    @staticmethod
    def generate_title(current_user):
        """Generates a short title for a conversation based on the first message."""
        data = request.get_json() or {}
        query = data.get("query", "")
        if not query:
            return jsonify({"status": "success", "data": {"title": "New Chat"}}), 200
            
        prompt = f"Generate a very concise, 3-4 word title for this user query. Do not use quotes or punctuation. Query: {query}"
        
        try:
            from services.ai_provider import generate_llm_response
            response_text = generate_llm_response(prompt, task_type="generic_conversation")
            title = response_text.strip().replace('"', '').replace("'", "")
            return jsonify({"status": "success", "data": {"title": title}}), 200
        except Exception as e:
            print(f"Error generating title: {e}")
            return jsonify({"status": "success", "data": {"title": query[:30]}}), 200
