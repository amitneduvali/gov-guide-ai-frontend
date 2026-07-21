from datetime import datetime, timezone
from database.db import get_db

class AnalyticsLogger:
    @staticmethod
    def log_ai_call(provider, model, prompt_tokens, completion_tokens, response_time, success, 
                    temperature=None, failure=False, error=None, retry_count=0, endpoint="", 
                    session_id=None, conversation_id=None):
        try:
            db = get_db()
            if not db:
                return
                
            data = {
                "provider": provider,
                "model": model,
                "prompt_tokens": prompt_tokens,
                "completion_tokens": completion_tokens,
                "total_tokens": prompt_tokens + completion_tokens,
                "response_time": response_time,
                "success": success,
                "temperature": temperature,
                "failure": failure,
                "error": str(error) if error else None,
                "retry_count": retry_count,
                "endpoint": endpoint,
                "session_id": session_id,
                "conversation_id": conversation_id,
                "timestamp": datetime.now(timezone.utc)
            }
            
            db.collection("api_usage_logs").add(data)
        except Exception as e:
            print(f"Error logging AI call: {e}")

    @staticmethod
    def log_eligibility_check(user_id, session_id, profile, recommended_schemes, rejected_schemes, missing_fields):
        try:
            db = get_db()
            if not db:
                return
                
            data = {
                "user_id": user_id,
                "session_id": session_id,
                "profile": profile,
                "recommended_count": len(recommended_schemes) if recommended_schemes else 0,
                "rejected_count": len(rejected_schemes) if rejected_schemes else 0,
                "missing_fields": missing_fields,
                "timestamp": datetime.now(timezone.utc)
            }
            
            db.collection("eligibility_logs").add(data)
        except Exception as e:
            print(f"Error logging eligibility check: {e}")

    @staticmethod
    def log_search(query, category, user_id, session_id, provider, recommendation_types=None, latency=0):
        try:
            db = get_db()
            if not db:
                return
                
            data = {
                "query": query,
                "category": category,
                "user_id": user_id,
                "session_id": session_id,
                "provider": provider,
                "recommendation_types": recommendation_types or [],
                "latency": latency,
                "timestamp": datetime.now(timezone.utc)
            }
            
            db.collection("search_logs").add(data)
        except Exception as e:
            print(f"Error logging search: {e}")
