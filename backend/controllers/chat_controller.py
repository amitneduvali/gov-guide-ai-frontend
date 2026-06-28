from flask import request, jsonify
import re
import json
from models.chat_model import ChatModel
from chatbot.gemini_service import GeminiService
from middleware.error_handler import APIError
from services.profile_extractor import ProfileExtractor
from services.session_service import SessionService
from services.voice_service import VoiceService

gemini_service = GeminiService()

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
        data = request.get_json() or {}
        user_query = VoiceService.extract_text(data)
        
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
            ChatModel.save_message(user_id, user_query, ai_response)
            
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

        # Extract current profile details from message
        current_profile = ProfileExtractor.extract_profile(user_query)

        # Context Switching logic
        is_other_person = current_profile.get("is_other_person", False)
        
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
        clean_extracted = {k: v for k, v in current_profile.items() if k != "is_other_person"}

        if active_scope == "temporary":
            session_state["temporary_profile"] = merge_profiles(session_state.get("temporary_profile", {}), clean_extracted)
            merged_profile = session_state["temporary_profile"]
        else:
            session_state["main_profile"] = merge_profiles(session_state.get("main_profile", {}), clean_extracted)
            merged_profile = session_state["main_profile"]

        # Save updated session to Firestore
        SessionService.save_session(session_key, session_state)

        # Generate response from AI using active profile context
        profile_updated = any(is_valid_profile_value(v) for k, v in clean_extracted.items() if k != "is_other_person")
        ai_response = gemini_service.generate_response(
            user_query,
            merged_profile,
            profile_updated=profile_updated,
            extracted_fields=clean_extracted
        )

        # Save to Chat History
        ChatModel.save_message(user_id, user_query, ai_response)

        response_payload = {
            "status": "success",
            "data": {
                "response": ai_response,
                "profile": session_state.get("main_profile", {})
            }
        }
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
