# AI Architecture — GovGuide

Overview
- Centralized AI provider: `backend/services/ai_provider.py` is the single integration point for Gemini (GenAI) and Groq.
- Purpose: isolate SDK usage, handle retries/fallbacks, and expose safe primitives for embeddings and LLM responses.

Why `ai_provider.py` exists
- Avoids scattered direct imports of `google.generativeai` or `genai` across the codebase.
- Provides consistent error handling and logging for quota, transient, and fatal errors.
- Makes provider-level failover (Gemini → Groq) and model selection explicit and testable.

Why not to import Gemini directly
- Direct imports lead to inconsistent error handling and make it hard to reason about recoverability.
- Centralization prevents accidental import-time API calls and enforces CI checks.
- Use the provider functions (`ask_gemini`, `ask_groq`, `generate_embeddings`, `generate_llm_response`).

`RecoverableAIError` flow
- The provider raises `RecoverableAIError` (or returns `None` for non-fatal cases) for quota/transient errors.
- Call sites should catch `RecoverableAIError` and return a friendly 503 or fall back to safe defaults (e.g., return original text for failed translation).

Gemini → Groq fallback
- `generate_llm_response` first tries Gemini (`ask_gemini`) and falls back to Groq (`ask_groq`) when recoverable errors occur.
- Embeddings are produced by `generate_embeddings` which can be switched to alternate providers if needed.

Vector search pipeline
- Text → `ai_provider.generate_embeddings` → ChromaDB/Vector store → retrieval pipeline → ranking & response builder.
- Embedding calls go through the provider to allow provider-level instrumentation and quota handling.

Rule engine, ranking, response builder
- Rule engine: deterministic filters that narrow candidate schemes based on profile and eligibility rules.
- Ranking: semantic similarity + heuristic scoring to order candidate schemes.
- Response builder: merges templates, metadata, and ranked results into the final user response.

Operational notes
- `backend/test_ai_provider_enforcement.py` prevents direct GenAI usage in production files; dev helpers should live under `backend/dev/` or `backend/scripts/` and are ignored by the check.
- Avoid import-time calls to the provider; always call provider functions at runtime.

Contact
- For future changes to AI wiring, update `backend/services/ai_provider.py` and the docs here.
