import os
import json
import re

def clean_slug(name):
    # Lowercase, replace non-alphanumeric with hyphens
    s = name.lower()
    s = re.sub(r'[^a-z0-9]+', '-', s)
    return s.strip('-')

def ensure_list_of_strings(val):
    if not val:
        return []
    if isinstance(val, str):
        return [item.strip() for item in val.split(',') if item.strip()]
    if isinstance(val, list):
        return [str(item).strip() for item in val if item is not None]
    return [str(val)]

def audit_and_fix_schemes():
    schemes_dir = r"c:\Users\AMITH\Downloads\gov-guide-ai-frontend\backend\data\schemes"
    if not os.path.exists(schemes_dir):
        print(f"Directory not found: {schemes_dir}")
        return

    files = [f for f in os.listdir(schemes_dir) if f.endswith('.json')]
    print(f"Found {len(files)} scheme files in backend data. Starting audit...")

    for filename in files:
        filepath = os.path.join(schemes_dir, filename)
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                data = json.load(f)
        except Exception as e:
            print(f"Failed to read/parse {filename}: {e}")
            continue

        changed = False

        # Ensure scheme_name / title consistency
        if 'scheme_name' not in data and 'title' in data:
            data['scheme_name'] = data['title']
            changed = True
        elif 'title' not in data and 'scheme_name' in data:
            data['title'] = data['scheme_name']
            changed = True
        elif 'scheme_name' not in data and 'title' not in data:
            # Fallback to filename
            name_guess = filename.replace('.json', '')
            data['scheme_name'] = name_guess
            data['title'] = name_guess
            changed = True

        name = data.get('scheme_name')

        # Ensure slug consistency
        if 'slug' not in data or not data['slug'] or ' ' in data['slug'] or data['slug'] != data['slug'].lower():
            # If slug exists, clean it; otherwise use name
            base = data.get('slug') or filename.replace('.json', '')
            data['slug'] = clean_slug(base)
            changed = True

        # Ensure id matches slug
        if 'id' not in data or data['id'] != data['slug']:
            data['id'] = data['slug']
            changed = True

        # Ensure aliases, tags, keywords, target_beneficiaries
        for field in ['aliases', 'tags', 'keywords', 'target_beneficiaries']:
            old_val = data.get(field)
            new_val = ensure_list_of_strings(old_val)
            if old_val != new_val:
                data[field] = new_val
                changed = True

        # Ensure documents_required or required_documents is list of strings
        docs_field = 'documents_required'
        if 'required_documents' in data and 'documents_required' not in data:
            data['documents_required'] = data['required_documents']
            del data['required_documents']
            changed = True
        elif 'documents' in data and 'documents_required' not in data:
            data['documents_required'] = data['documents']
            changed = True
        elif 'documents_required' not in data:
            data['documents_required'] = []
            changed = True

        old_docs = data.get('documents_required')
        new_docs = ensure_list_of_strings(old_docs)
        if old_docs != new_docs:
            data['documents_required'] = new_docs
            changed = True

        # Check benefits
        if 'benefits' not in data or data['benefits'] is None:
            data['benefits'] = ["Available as per scheme rules."]
            changed = True
        elif isinstance(data['benefits'], list):
            # Verify elements
            new_benefits = []
            for b in data['benefits']:
                if isinstance(b, str):
                    new_benefits.append(b.strip())
                elif isinstance(b, dict):
                    new_benefits.append(b)  # Keep valid objects
                else:
                    new_benefits.append(str(b).strip())
            if data['benefits'] != new_benefits:
                data['benefits'] = new_benefits
                changed = True

        if changed:
            try:
                with open(filepath, 'w', encoding='utf-8') as f:
                    json.dump(data, f, indent=4, ensure_ascii=False)
                print(f"Fixed and saved: {filename} -> ID/Slug: {data['slug']}")
            except Exception as e:
                print(f"Failed to save {filename}: {e}")
        else:
            print(f"Audited (No Changes): {filename} -> ID/Slug: {data['slug']}")

    # Finally, run the merge schemes logic
    print("Running merge_schemes.py...")
    import sys
    sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    from merge_schemes import merge_schemes
    merge_schemes()

if __name__ == "__main__":
    audit_and_fix_schemes()
