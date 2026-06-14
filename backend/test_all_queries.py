import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from app import create_app

app = create_app()
client = app.test_client()

queries = [
    "hi",
    "hello",
    "Farmer schemes",
    "Student schemes",
    "Women schemes",
    "What is PM Kisan",
    "Documents required for PM Kisan",
    "Eligibility for Stand Up India",
    "Benefits of PM Kisan",
    "Scholarship amount under Pragati",
    "Am I eligible for PM Kisan"
]

for q in queries:
    response = client.post('/api/chat/', json={"message": q, "session_id": "test_session_all"})
    print(f"Query: {q:35} | Status: {response.status_code} | Data length: {len(response.get_data(as_text=True))}")
    if response.status_code != 200:
        print("ERROR RESPONSE DATA:", response.get_data(as_text=True))
