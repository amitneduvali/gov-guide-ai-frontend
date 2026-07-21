import requests

try:
    response = requests.post('http://127.0.0.1:5000/api/chat/', json={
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
    print(response.text)
except Exception as e:
    print("Request failed:", e)
