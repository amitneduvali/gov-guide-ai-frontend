from database.db import client

try:
    client.admin.command("ping")
    print("MongoDB Connection Test: SUCCESS")
except Exception as e:
    print("MongoDB Connection Test: FAILED")
    print("Error:", e)
