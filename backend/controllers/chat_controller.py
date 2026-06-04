from flask import request, jsonify
from models.chat_model import ChatModel
from chatbot.gemini_service import GeminiService
from middleware.error_handler import APIError
from services.profile_extractor import ProfileExtractor
from services.session_service import SessionService

gemini_service = GeminiService()

class ChatController:
    @staticmethod
    def handle_chat(current_user):
        """
        Takes user input, sends to Gemini, saves history.
        current_user is optional depending on route setup.
        """
        data = request.get_json()
        user_query = data.get("message", "").strip()
        
        if not user_query:
            raise APIError("Message is required", 400)

        # STEP 1 — FIX SESSION KEY CONSISTENCY
        session_key = (
            data.get("session_id")
            or data.get("user_id")
            or "anonymous_default"
        )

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

        # Merge database/initial profile into main_profile (explicit frontend updates take precedence)
        session_state["main_profile"] = {**session_state.get("main_profile", {}), **db_profile}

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
            session_state["temporary_profile"] = session_state.get("temporary_profile", {})
            session_state["temporary_profile"].update(clean_extracted)
            merged_profile = session_state["temporary_profile"]
        else:
            session_state["main_profile"] = session_state.get("main_profile", {})
            session_state["main_profile"].update(clean_extracted)
            merged_profile = session_state["main_profile"]

        # Save updated session to Firestore
        SessionService.save_session(session_key, session_state)

        # Generate response from AI using active profile context
        ai_response = gemini_service.generate_response(user_query, merged_profile)

        # Save to Chat History
        ChatModel.save_message(user_id, user_query, ai_response)

        return jsonify({
            "status": "success",
            "data": {
                "response": ai_response
            }
        }), 200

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
