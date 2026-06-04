import os
import json

def merge_schemes():
    backend_dir = r"c:\Users\AMITH\Downloads\gov-guide-ai-frontend\backend\data\schemes"
    target_dir = r"c:\Users\AMITH\Downloads\gov-guide-ai-frontend\data"
    os.makedirs(target_dir, exist_ok=True)
    
    merged_schemes = []
    
    # Check if directory exists
    if not os.path.exists(backend_dir):
        print(f"Directory not found: {backend_dir}")
        return
        
    files = [f for f in os.listdir(backend_dir) if f.endswith('.json')]
    print(f"Found {len(files)} JSON files in {backend_dir}")
    
    for filename in files:
        filepath = os.path.join(backend_dir, filename)
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                data = json.load(f)
                
                # Assign an id if missing
                if 'id' not in data:
                    import re
                    data['id'] = re.sub(r'[^a-z0-9]+', '-', filename.replace('.json', '').lower()).strip('-')
                
                # Make sure both 'title' and 'scheme_name' exist for compatibility
                if 'title' in data and 'scheme_name' not in data:
                    data['scheme_name'] = data['title']
                elif 'scheme_name' in data and 'title' not in data:
                    data['title'] = data['scheme_name']
                    
                # Make sure slug is present
                if 'slug' not in data:
                    data['slug'] = data['id']
                else:
                    import re
                    data['slug'] = re.sub(r'[^a-z0-9]+', '-', data['slug'].lower()).strip('-')
                    
                merged_schemes.append(data)
                print(f"Merged: {filename}")
        except Exception as e:
            print(f"Error reading {filename}: {e}")
            
    # Write to target path
    target_path = os.path.join(target_dir, "schemes.json")
    with open(target_path, 'w', encoding='utf-8') as f:
        json.dump(merged_schemes, f, indent=2)
        
    print(f"Successfully wrote {len(merged_schemes)} schemes to {target_path}")

if __name__ == "__main__":
    merge_schemes()
