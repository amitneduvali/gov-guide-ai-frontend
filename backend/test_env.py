from dotenv import load_dotenv
import os

load_dotenv()

for key in sorted(os.environ):
    if "GROQ" in key or "GEMINI" in key:
        print(key, "=", os.environ.get(key))