import os
import time
import chromadb
from chromadb.config import Settings
from models.scheme_model import SchemeModel

class VectorService:
    """
    Handles local semantic retrieval using ChromaDB.
    Replaces brittle if-else keyword matching with contextual embeddings.
    """
    def __init__(self, ai_provider, db_path=None):
        self.ai = ai_provider
        
        if db_path is None:
            # Point to backend/chroma_db correctly regardless of cwd
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
            db_path = os.path.join(base_dir, "chroma_db")
            
        # Initialize ChromaDB persistent client
        self.client = chromadb.PersistentClient(path=db_path)
        
        # We use a collection specifically for government schemes
        self.collection = self.client.get_or_create_collection(
            name="gov_schemes",
            metadata={"hnsw:space": "cosine"} # Enforce cosine similarity
        )

    def search(self, query: str, top_k: int = 10) -> list:
        """
        Takes a user's natural language query, generates its embedding via Gemini,
        and retrieves the top_k semantically similar schemes.
        """
        # Generate embedding for the query using the AI provider (e.g. text-embedding-004)
        query_embedding = self.ai.generate_embeddings(query)
        print("Embedding generated")
        
        if not query_embedding:
            return []

        # Perform cosine similarity search
        start_time = time.time()
        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k,
            include=["metadatas", "distances"]
        )
        latency = round((time.time() - start_time) * 1000)
        print(f"Embedding Time\n{latency} ms\n")
        print("Retrieved\n")
        print(f"DEBUG: results ids = {results.get('ids', [])}")
        
        # Parse ChromaDB output into a list of scheme dicts
        retrieved_schemes = []
        if results and results.get('ids') and len(results['ids']) > 0:
            for rank, (scheme_id, distance) in enumerate(zip(results['ids'][0], results['distances'][0]), start=1):
                # Fetch full scheme object
                scheme = SchemeModel.get_scheme_by_id(scheme_id)
                if not scheme:
                    continue
                
                sim = 1.0 - distance
                scheme['semantic_similarity'] = sim
                scheme['distance'] = distance
                scheme['rank'] = rank
                retrieved_schemes.append(scheme)
                
                print(f"{rank} {scheme.get('scheme_name', 'Unknown')}")
                print(f"Similarity {sim:.2f}\n")
                
        return retrieved_schemes
