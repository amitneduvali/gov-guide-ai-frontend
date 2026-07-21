import os

def flatten_tests(file_path):
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Whenever extract_profile is called, we will wrap it in a function that flattens it
    if 'def flatten_profile' not in content:
        helper = """
def flatten_profile(profile):
    res = {}
    for k, v in profile.items():
        if k == "is_other_person":
            res[k] = v.get("value", False) if isinstance(v, dict) else v
        elif isinstance(v, dict):
            res[k] = v.get("value")
        else:
            res[k] = v
    return res

"""
        # Inject right after imports
        content = content.replace("from database.db import init_db", "from database.db import init_db\n" + helper)
        content = content.replace("import time", "import time\n" + helper)
    
    # Replace extract_profile(...) with flatten_profile(extract_profile(...))
    content = content.replace("ProfileExtractor.extract_profile(", "flatten_profile(ProfileExtractor.extract_profile(")
    
    # Undo double flattening if we run script multiple times
    content = content.replace("flatten_profile(flatten_profile(", "flatten_profile(")
    content = content.replace("))", "))") # Not needed, replace won't add extra parens arbitrarily
    
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)

flatten_tests('test_advanced_features.py')
flatten_tests('test_chatbot_regression.py')
