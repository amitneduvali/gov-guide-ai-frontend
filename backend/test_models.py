from services.ai_provider import list_models

for name in list_models():
    if name:
        print(name)
