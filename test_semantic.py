import sys
import os
sys.path.append('backend')
from chatbot.gemini_service import GeminiService
from chatbot.retrieval.vector_service import VectorService

gemini = GeminiService()
vector_service = VectorService(ai_provider=gemini)

queries = [
    "Need money for engineering",
    "Can't afford college fees",
    "Need financial help for farming",
    "Want to start business"
]

print("\n--- Semantic Retrieval Regression Tests ---")
for q in queries:
    print(f"\n=============================")
    print(f"Query: {q}")
    results = vector_service.search(q, top_k=5)
    for i, res in enumerate(results):
        print(f"[{i+1}] {res.get('scheme_name')} (Score: {res.get('semantic_similarity'):.4f})")
