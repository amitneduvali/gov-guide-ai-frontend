import json
from app import create_app

app = create_app()
client = app.test_client()

response = client.post('/api/chat/', json={
    "message": "Need money for engineering",
    "session_id": "test_123",
    "profile": {
        "age": 20,
        "state": "Maharashtra",
        "education_level": "Undergraduate",
        "income": 100000,
        "gender": "male"
    }
})

print(f"Status Code: {response.status_code}")
if response.status_code == 500:
    print("500 ERROR DETECTED!")
    print(response.data)
else:
    print("Success")
