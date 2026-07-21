import sys
import os
import json
sys.path.append('backend')
from chatbot.agents.decision_controller import DecisionController
from chatbot.services.nlu_service import NLUService
from services.eligibility_service import EligibilityService
from chatbot.retrieval.vector_service import VectorService
from controllers.chat_controller import SimpleCache
from chatbot.gemini_service import GeminiService

decision_controller = DecisionController(
    cache_service=SimpleCache(),
    nlu_service=NLUService(ai_provider=GeminiService()),
    rule_engine=EligibilityService(),
    vector_search=VectorService(ai_provider=GeminiService())
)

print(decision_controller.process_query('Need money for engineering', {}))
