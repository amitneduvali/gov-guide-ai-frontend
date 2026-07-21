import os
import sys
import time
import json
import chromadb

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from models.scheme_model import SchemeModel
from chatbot.gemini_service import GeminiService

def build_rich_text(scheme):
    parts = []
    
    parts.append(f"Scheme Name:\n{scheme.get('scheme_name', 'Unknown')}\n")
    
    cat = scheme.get('category', [])
    if isinstance(cat, list):
        cat = ", ".join(cat)
    parts.append(f"Category:\n{cat}\n")
    
    desc = scheme.get('description', '')
    if desc:
        parts.append(f"Description:\n{desc}\n")
        
    benefits = scheme.get('benefits', '')
    if benefits:
        parts.append(f"Benefits:\n{benefits}\n")
        
    eligibility = scheme.get('eligibility', '')
    if eligibility:
        parts.append(f"Eligibility:\n{eligibility}\n")
        
    keywords = scheme.get('keywords', [])
    if isinstance(keywords, list):
        keywords = ", ".join(keywords)
    if keywords:
        parts.append(f"Keywords:\n{keywords}\n")
        
    return "\n".join(parts)

def main():
    print("Starting embedding generation process...")
    
    chroma_client = chromadb.PersistentClient(path="./chroma_db")
    collection = chroma_client.get_or_create_collection(name="gov_schemes")
    
    schemes = SchemeModel.get_all_schemes()
    if not schemes:
        print("No schemes found. Exiting.")
        return
        
    current_count = collection.count()
    if current_count == len(schemes):
        print(f"ChromaDB already contains {current_count} embeddings. Skipping regeneration as count matches schemes length.")
        return
        
    print(f"Found {len(schemes)} schemes. Current ChromaDB count: {current_count}. Regenerating...")
    
    # We clear the existing if any to avoid duplicates
    if current_count > 0:
        print("Clearing existing collection to start fresh...")
        chroma_client.delete_collection("gov_schemes")
        collection = chroma_client.create_collection(name="gov_schemes")
        
    gemini = GeminiService()
    
    total_schemes = len(schemes)
    start_time = time.time()
    api_calls = 0
    
    for i, scheme in enumerate(schemes):
        scheme_id = str(scheme.get('_id') or scheme.get('id') or f"scheme_{i}")
        scheme_name = scheme.get('scheme_name', 'Unknown')
        
        print(f"Embedding {i+1}/{total_schemes}")
        print(f"{scheme_name}")
        
        rich_text = build_rich_text(scheme)
        
        embedding = gemini.generate_embeddings(rich_text)
        api_calls += 1
        
        if embedding:
            # We must serialize non-string metadata values
            category = scheme.get('category', [])
            if isinstance(category, list):
                category = ", ".join(category)
                
            metadata = {
                "scheme_name": scheme_name,
                "category": category,
                "embedding_model": "gemini-embedding-2",
                "embedding_version": 1,
                "last_generated": time.strftime("%Y-%m-%d")
            }
            
            collection.add(
                ids=[scheme_id],
                embeddings=[embedding],
                metadatas=[metadata],
                documents=[rich_text]
            )
        else:
            print(f"Failed to generate embedding for {scheme_name}")
            
        # Optional: Add small sleep to avoid rate limits on free tier
        time.sleep(0.5)

    end_time = time.time()
    total_time = end_time - start_time
    avg_time = total_time / total_schemes if total_schemes > 0 else 0
    
    print("\nEmbedding generation completed.")
    print(f"{total_schemes} schemes processed.")
    print(f"Average time per scheme: {avg_time:.2f} seconds")
    print(f"Total time: {total_time:.2f} seconds")
    print(f"Total API calls: {api_calls}")
    print(f"Total cost (estimated): $0.00 (Gemini free tier)")

if __name__ == "__main__":
    main()
