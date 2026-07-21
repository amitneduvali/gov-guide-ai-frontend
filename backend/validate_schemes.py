import json
import os
import glob

def validate_schemes():
    print("Starting scheme validation...")
    schemes_dir = os.path.join(os.path.dirname(__file__), 'data', 'schemes')
    
    if not os.path.exists(schemes_dir):
        print(f"Directory {schemes_dir} does not exist.")
        return

    files = glob.glob(os.path.join(schemes_dir, '*.json'))
    
    total = len(files)
    errors = []
    warnings = []
    ids_seen = set()
    slugs_seen = set()
    
    for filepath in files:
        filename = os.path.basename(filepath)
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                data = json.load(f)
                
                # Check IDs and Slugs
                s_id = data.get("id")
                slug = data.get("slug")
                if not s_id:
                    errors.append(f"{filename}: Missing 'id'")
                elif s_id in ids_seen:
                    errors.append(f"{filename}: Duplicate id '{s_id}'")
                else:
                    ids_seen.add(s_id)
                    
                if not slug:
                    errors.append(f"{filename}: Missing 'slug'")
                elif slug in slugs_seen:
                    errors.append(f"{filename}: Duplicate slug '{slug}'")
                else:
                    slugs_seen.add(slug)
                    
                # Gender
                genders = data.get("gender")
                if not genders or not isinstance(genders, list):
                    errors.append(f"{filename}: Missing or invalid 'gender' (should be list)")
                    
                # Occupation
                occs = data.get("occupation_categories")
                if occs is None or not isinstance(occs, list):
                    errors.append(f"{filename}: Missing or invalid 'occupation_categories' (should be list)")
                    
                # Age
                age_min = data.get("age_min")
                age_max = data.get("age_max")
                if age_min is not None and age_max is not None and age_min > age_max:
                    errors.append(f"{filename}: Invalid age range min {age_min} > max {age_max}")
                    
                # State
                states = data.get("state")
                if not states or not isinstance(states, list):
                    errors.append(f"{filename}: Missing or invalid 'state' (should be list)")
                    
                # Education Levels
                edus = data.get("education_levels")
                if edus is None or not isinstance(edus, list):
                    errors.append(f"{filename}: Missing or invalid 'education_levels' (should be list)")
                    
                # Category naming consistency
                cats = data.get("category", [])
                if "student" in [c.lower() for c in cats] and "Student" not in cats:
                    warnings.append(f"{filename}: Inconsistent category case 'student' (use 'Student')")
                    
                # Documents required
                docs = data.get("documents_required")
                if not docs or not isinstance(docs, list):
                    errors.append(f"{filename}: Missing or invalid 'documents_required' (should be list)")
                    
                # Aliases
                aliases = data.get("aliases")
                if aliases is None or not isinstance(aliases, list):
                    warnings.append(f"{filename}: Missing or invalid 'aliases' (should be list)")
                    
                # URLs
                app_url = data.get("application_url")
                if app_url is not None and not app_url.startswith("http") and app_url != "":
                    warnings.append(f"{filename}: 'application_url' does not look like a valid URL: {app_url}")
                    
        except Exception as e:
            errors.append(f"{filename}: Failed to parse or process - {str(e)}")

    print(f"\n--- Validation Report ---")
    print(f"Total schemes checked: {total}")
    print(f"Schemes with errors: {len([e for e in set(e.split(':')[0] for e in errors)])}")
    print(f"Schemes with warnings: {len([w for w in set(w.split(':')[0] for w in warnings)])}")
    
    if errors:
        print("\nERRORS:")
        for e in errors:
            print(f" - {e}")
            
    if warnings:
        print("\nWARNINGS:")
        for w in warnings:
            print(f" - {w}")
            
    if not errors and not warnings:
        print("\nAll schemes are valid! Great job.")

if __name__ == "__main__":
    validate_schemes()
