import os, sys
sys.path.append(os.path.join(os.getcwd(), 'backend'))
import chromadb
from chatbot.gemini_service import GeminiService
from chatbot.retrieval.vector_service import VectorService

service = VectorService(ai_provider=GeminiService())
col = service.collection
print('collection name', col.name)
print('collection count', col.count())
print('collection type', type(col))
print('collection metadata attr exists', hasattr(col, '_metadata'))
if hasattr(col,'_metadata'):
    print('metadata keys', list(col._metadata.keys()))

# attempt to inspect a few ids and metadata
try:
    data = col.get(n_results=5, include=['metadatas', 'documents', 'ids'])
    print('get result keys', data.keys())
    print('ids sample', data['ids'][:5])
    if data.get('metadatas'):
        print('metadata sample', data['metadatas'][:2])
except Exception as e:
    print('col.get error', repr(e))

# Query the index with random 3072-d zero vector if possible
try:
    res = col.query(query_embeddings=[[0.0]*3072], n_results=1, include=['distances'])
    print('query 3072-d success, ids', res.get('ids'))
    print('distances', res.get('distances'))
except Exception as e:
    print('query 3072-d error', repr(e))

# Query with 1536-d vector to confirm failure
try:
    res = col.query(query_embeddings=[[0.0]*1536], n_results=1, include=['distances'])
    print('query 1536-d success, ids', res.get('ids'))
except Exception as e:
    print('query 1536-d error', repr(e))
