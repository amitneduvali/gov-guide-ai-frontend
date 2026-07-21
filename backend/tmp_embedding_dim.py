import os, sys
sys.path.append(os.path.join(os.getcwd(), 'backend'))
from services.ai_provider import generate_embeddings

emb = generate_embeddings('test embedding')
print('len', len(emb) if emb else None)
print('sample', emb[:5] if emb else None)
print('type', type(emb).__name__)
