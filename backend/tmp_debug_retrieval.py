import sys, os, json
sys.path.append(os.path.join(os.getcwd(), 'backend'))
from app import create_app
from unittest.mock import patch

app = create_app()
client = app.test_client()

query = "I am a farmer from Andhra Pradesh. I am 45 years old. My annual family income is ₹1,50,000. What schemes am I eligible for?"
profile = {
    "age": 45,
    "occupation": "farmer",
    "state": "Andhra Pradesh",
    "income": 150000,
    "gender": "male",
    "category": "General",
    "education_level": "Graduate",
    "land_required": "Yes"
}

mock_nlu = json.dumps({
    "intent": "eligibility",
    "confidence": 0.95,
    "entities": {
        "age": 45,
        "gender": "male",
        "education": "Graduate",
        "income": 150000,
        "state": "Andhra Pradesh",
        "category": "General",
        "occupation": "farmer",
        "goal": "eligibility",
        "field_of_interest": "eligibility"
    },
    "missing_fields": [],
    "conversation_updates": {"priority": None},
    "requires_vector_search": True,
    "requires_rule_engine": True,
    "requires_ranking": True
})

query_embedding = [0.0] * 3072

with patch('services.ai_provider.ask_gemini', return_value=mock_nlu), patch('services.ai_provider.generate_embeddings', return_value=query_embedding):
    response = client.post('/api/chat/', json={"message": query, "profile": profile, "session_id": "test_eligibility"})
    print('status', response.status_code)
    print(response.get_data(as_text=True))
