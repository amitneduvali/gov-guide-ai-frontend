import os
import json
import chromadb
import time

# Assuming AIProvider is implemented elsewhere to wrap Gemini's text-embedding-004
from services.ai_provider import AIProvider

def generate_and_store_embeddings(schemes_dir="./data/schemes", db_path="./chroma_db"):
    """
    Script to run ONCE. Generates vector embeddings for all schemes 
    and stores them in ChromaDB. Never regenerate unnecessarily.
    """
    print("Initializing AI Provider and ChromaDB...")
    ai = AIProvider()
    client = chromadb.PersistentClient(path=db_path)
    
    collection = client.get_or_create_collection(
        name="gov_schemes",
        metadata={"hnsw:space": "cosine"}
    )
    
    print(f"Reading schemes from {schemes_dir}")
    
    for filename in os.listdir(schemes_dir):
        if not filename.endswith(".json"):
            continue
            
        filepath = os.path.join(schemes_dir, filename)
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                scheme_data = json.load(f)
                
            scheme_id = scheme_data.get("id", filename.replace(".json", ""))
            
            # Check if scheme already exists to prevent unnecessary API calls
            existing = collection.get(ids=[scheme_id])
            if existing and existing.get("ids") and len(existing["ids"]) > 0:
                print(f"Skipping {scheme_id}: Already exists in DB.")
                continue
                
            # Create a rich text representation for semantic embedding
            text_to_embed = f"Scheme Name: {scheme_data.get('name', '')}. " \
                            f"Description: {scheme_data.get('description', '')}. " \
                            f"Benefits: {', '.join(scheme_data.get('benefits', []))}. " \
                            f"Target Audience: {', '.join(scheme_data.get('target_audience', []))}."
                            
            print(f"Generating embedding for {scheme_id}...")
            embedding = ai.generate_embeddings(text_to_embed)
            
            if embedding:
                # Store core schema elements in metadata for deterministic rule engine downstream
                # Stringifying arrays/complex objects as ChromaDB metadata only supports str/int/float/bool
                metadata = {
                    "id": scheme_id,
                    "name": scheme_data.get("name", ""),
                    "description": scheme_data.get("description", ""),
                    "state": scheme_data.get("state", "Central"),
                    # We store the raw json string of targets so the rule engine can decode it later
                    "target_occupations": json.dumps(scheme_data.get("target_occupations", [])),
                    "target_education": json.dumps(scheme_data.get("target_education", []))
                }
                
                collection.add(
                    ids=[scheme_id],
                    embeddings=[embedding],
                    metadatas=[metadata],
                    documents=[text_to_embed]
                )
                print(f"Successfully stored {scheme_id}")
                
                # Sleep briefly to avoid hitting Gemini free tier rate limits
                time.sleep(1)
            else:
                print(f"Failed to generate embedding for {scheme_id}")
                
        except Exception as e:
            print(f"Error processing {filename}: {str(e)}")
            
    print("Embedding generation complete!")

if __name__ == "__main__":
    generate_and_store_embeddings()
