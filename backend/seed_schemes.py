import os
import sys
from database.db import get_db, init_db
from models.scheme_model import SchemeModel
from services.scheme_loader import load_all_schemes

def run_seed():
    print("Connecting to database...")
    init_db()
    db = get_db()
    
    from database.db import MockDB
    is_mock = isinstance(db, MockDB)
    
    collection = SchemeModel.get_collection()
    
    print("Clearing old schemes...")
    if is_mock:
        print("Running in Mock Mode. Skipping physical DB deletion.")
    else:
        try:
            docs = collection.stream()
            deleted_count = 0
            for doc in docs:
                doc.reference.delete()
                deleted_count += 1
            print(f"Deleted {deleted_count} old schemes.")
        except Exception as e:
            print(f"Error deleting Firestore schemes: {e}")
    
    # Load all schemes dynamically from local files
    schemes_data = load_all_schemes()
    print(f"Loaded {len(schemes_data)} schemes from local files.")
    
    # Clean/standardize fields
    for s in schemes_data:
        s["active"] = True
        if s.get("income_limit") is None:
            s["income_limit"] = 99999999
            
    print(f"Inserting {len(schemes_data)} schemes...")
    if is_mock:
        print("Running in Mock Mode. Skipping physical DB insertion.")
    else:
        inserted_ids = []
        try:
            for scheme in schemes_data:
                # Use ID/slug as Firestore document ID to prevent duplicate items
                doc_id = scheme.get("id") or scheme.get("slug")
                if doc_id:
                    collection.document(doc_id).set(scheme)
                    inserted_ids.append(doc_id)
                else:
                    ref = collection.document()
                    ref.set(scheme)
                    inserted_ids.append(ref.id)
            print(f"Successfully inserted {len(inserted_ids)} schemes into Firestore!")
        except Exception as e:
            print(f"Error inserting Firestore schemes: {e}")

if __name__ == "__main__":
    run_seed()
