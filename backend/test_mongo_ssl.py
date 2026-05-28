import os
from pymongo import MongoClient
from dotenv import load_dotenv
import certifi

load_dotenv()
uri = os.getenv("MONGO_URI")

print("Testing connection with default settings...", flush=True)
try:
    client = MongoClient(uri)
    client.admin.command('ping')
    print("Default connection: SUCCESS", flush=True)
except Exception as e:
    print(f"Default connection: FAILED - {e}", flush=True)

print("\nTesting connection with certifi...", flush=True)
try:
    client = MongoClient(uri, tlsCAFile=certifi.where())
    client.admin.command('ping')
    print("Certifi connection: SUCCESS", flush=True)
except Exception as e:
    print(f"Certifi connection: FAILED - {e}", flush=True)

print("\nTesting connection with tlsAllowInvalidCertificates=True...", flush=True)
try:
    client = MongoClient(uri, tlsAllowInvalidCertificates=True)
    client.admin.command('ping')
    print("Insecure connection: SUCCESS", flush=True)
except Exception as e:
    print(f"Insecure connection: FAILED - {e}", flush=True)
