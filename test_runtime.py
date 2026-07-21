import sys
import os
import json
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

from controllers.chat_controller import decision_controller

def test_pipeline(message, session_id):
    print(f"\n==============================================")
    print(f"Testing Query: {message}")
    print(f"==============================================")
    
    # Mocking profile
    profile = {}
    
    response = decision_controller.process_query(message, profile)
    
    print("\n--- FINAL PIPELINE RESPONSE ---")
    print(json.dumps(response, indent=2))
    
if __name__ == "__main__":
    test_pipeline("Need money for engineering", "test-session-runtime")
