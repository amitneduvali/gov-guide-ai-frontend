import requests
import json

try:
    response = requests.post('http://127.0.0.1:5000/api/chat/', json={
        "message": "hi",
        "session_id": "test_123"
    })
    print(f"No Auth Status Code: {response.status_code}")
    print(response.text)

    # Let's hit the server and look at the logs/error.log
    with open('logs/error.log', 'r') as f:
        lines = f.readlines()
        print("Last 10 lines of error.log:")
        for line in lines[-10:]:
            print(line.strip())
except Exception as e:
    print("Request failed:", e)
