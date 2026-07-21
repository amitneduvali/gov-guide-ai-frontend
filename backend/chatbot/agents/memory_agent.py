import json

class MemoryAgent:
    """
    Manages lazy summarization of conversation history.
    Reduces API calls by only summarizing every 15 messages instead of every turn.
    """
    def __init__(self, ai_provider, db_service):
        self.ai = ai_provider
        self.db = db_service
        self.SUMMARY_THRESHOLD = 15
        
        self.system_prompt = \"\"\"
        You are a memory summarization agent. Read the previous conversation summary
        and the recent unsummarized messages. Update the JSON summary with any new details.
        
        Return ONLY valid JSON matching:
        {
            "goals": [list of strings],
            "profile_notes": [list of extracted facts],
            "preferred_schemes": [list of scheme names],
            "recent_recommendations": [list of scheme names],
            "missing_fields": [list of fields user promised to provide or asked about]
        }
        \"\"\"

    def process_memory(self, user_id: str, new_message: dict) -> dict:
        """
        Appends the message to raw logs. If the threshold is crossed, 
        triggers Gemini to summarize and compress the log.
        """
        # 1. Store raw message in DB
        self.db.append_chat_log(user_id, new_message)
        
        # 2. Check if we need to summarize
        unsummarized_count = self.db.get_unsummarized_count(user_id)
        
        if unsummarized_count >= self.SUMMARY_THRESHOLD:
            # 3. Trigger lazy summarization
            current_summary = self.db.get_memory_summary(user_id)
            recent_logs = self.db.get_recent_logs(user_id, limit=self.SUMMARY_THRESHOLD)
            
            prompt = f"Current Summary: {json.dumps(current_summary)}\nRecent Messages: {json.dumps(recent_logs)}"
            
            raw_summary = self.ai.generate_text(prompt=prompt, system_instruction=self.system_prompt)
            
            try:
                clean_summary = raw_summary.strip().removeprefix("```json").removesuffix("```").strip()
                new_summary = json.loads(clean_summary)
                
                # 4. Save new compressed summary and clear old raw logs
                self.db.update_memory_summary(user_id, new_summary)
                self.db.clear_summarized_logs(user_id)
                return new_summary
            except Exception as e:
                print(f"Failed to parse memory summary: {e}")
                return current_summary
        
        return self.db.get_memory_summary(user_id)
