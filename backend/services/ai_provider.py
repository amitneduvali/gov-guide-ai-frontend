import logging
import re
import time

from google import genai
from google.genai import errors as genai_errors
from groq import Groq

try:
    from google.api_core import exceptions as api_exceptions
except Exception:
    api_exceptions = None

try:
    import grpc
except Exception:
    grpc = None

from config import Config
from services.analytics_logger import AnalyticsLogger

logger = logging.getLogger(__name__)

class RecoverableAIError(Exception):
    """Raised when an AI provider failure is recoverable and the caller should fallback."""
    pass

SUPPORTED_LANGUAGES = {
    "en": "English",
    "hi": "Hindi",
    "te": "Telugu",
    "ta": "Tamil",
    "kn": "Kannada",
    "ml": "Malayalam",
    "bn": "Bengali",
    "mr": "Marathi",
}

TASK_PROVIDER_ROUTE = {
    "generic_conversation": "gemini",
    "short_factual": "gemini",
    "response_polishing": "groq",
    "long_explanation": "groq",
    "reasoning": "groq",
}

_gemini_client = None
_groq_client = None


def detect_language(text):
    """Best-effort local language detection for supported Indian languages."""
    if not text:
        return "en"

    script_patterns = [
        ("te", r"[\u0C00-\u0C7F]"),
        ("ta", r"[\u0B80-\u0BFF]"),
        ("kn", r"[\u0C80-\u0CFF]"),
        ("ml", r"[\u0D00-\u0D7F]"),
        ("bn", r"[\u0980-\u09FF]"),
        ("hi", r"[\u0900-\u097F]"),
    ]
    for language, pattern in script_patterns:
        if re.search(pattern, text):
            return language

    normalized = text.lower()
    roman_hints = {
        "hi": ["namaste", "yojana kya", "kya hai", "mujhe", "kaise"],
        "te": ["namaskaram", "emi", "ela", "telugu"],
        "ta": ["vanakkam", "enna", "eppadi", "tamil"],
        "kn": ["namaskara", "enu", "hege", "kannada"],
        "ml": ["namaskaram", "entha", "engane", "malayalam"],
        "bn": ["nomoskar", "ki", "kibhabe", "bangla"],
        "mr": ["namaskar", "kay", "kase", "marathi"],
    }
    for language, hints in roman_hints.items():
        if any(hint in normalized for hint in hints):
            return language

    return "en"


def language_instruction(language_code):
    language_name = SUPPORTED_LANGUAGES.get(language_code, SUPPORTED_LANGUAGES["en"])
    return (
        f"Respond in {language_name}. Preserve official government scheme names, "
        "abbreviations, eligibility facts, amounts, and document names accurately. "
        "Do not translate official scheme names unless the official translated name is widely used."
    )


def _get_gemini_client():
    global _gemini_client
    if _gemini_client is None:
        if not Config.GEMINI_API_KEY:
            raise RuntimeError("Gemini API key is not configured")
        _gemini_client = genai.Client(api_key=Config.GEMINI_API_KEY)
    return _gemini_client


def _configure_gemini():
    """Backward compatibility helper for initializing Gemini client."""
    return _get_gemini_client()


def _get_groq_client():
    global _groq_client
    if _groq_client is None:
        if not Config.GROQ_API_KEY:
            raise RuntimeError("Groq API key is not configured")
        _groq_client = Groq(api_key=Config.GROQ_API_KEY)
    return _groq_client


def _usage_from_gemini(response):
    usage = getattr(response, "usage_metadata", None)
    if not usage:
        return None
    return {
        "prompt_tokens": getattr(usage, "prompt_token_count", None),
        "completion_tokens": getattr(usage, "candidates_token_count", None),
        "total_tokens": getattr(usage, "total_token_count", None),
    }


def _usage_from_groq(response):
    usage = getattr(response, "usage", None)
    if not usage:
        return None
    return {
        "prompt_tokens": getattr(usage, "prompt_tokens", None),
        "completion_tokens": getattr(usage, "completion_tokens", None),
        "total_tokens": getattr(usage, "total_tokens", None),
    }


def _is_recoverable_ai_error(error):
    status_code = getattr(error, "status_code", None) or getattr(error, "code", None)
    if status_code in {429, 500, 502, 503, 504}:
        return True

    if isinstance(error, genai_errors.APIError):
        code = getattr(error, "code", None)
        if code in {429, 500, 502, 503, 504}:
            return True
        status = str(getattr(error, "status", "") or "").upper()
        if status in {"RESOURCE_EXHAUSTED", "UNAVAILABLE", "INTERNAL", "DEADLINE_EXCEEDED"}:
            return True

    if api_exceptions is not None and isinstance(error, (
        getattr(api_exceptions, "ResourceExhausted", ()),
        getattr(api_exceptions, "ServiceUnavailable", ()),
        getattr(api_exceptions, "InternalServerError", ()),
        getattr(api_exceptions, "DeadlineExceeded", ())
    )):
        return True

    if grpc is not None and isinstance(error, grpc.RpcError):
        try:
            return error.code() in {
                grpc.StatusCode.RESOURCE_EXHAUSTED,
                grpc.StatusCode.UNAVAILABLE,
                grpc.StatusCode.INTERNAL,
                grpc.StatusCode.DEADLINE_EXCEEDED,
            }
        except Exception:
            pass

    message = str(error).lower()
    if "quota" in message or "resource exhausted" in message or "rate limit" in message or "temporarily unavailable" in message:
        return True

    return False


def _log_ai_call(provider, model, start_time, usage=None, failover=False, success=True, error=None, retry_count=0, session_id=None, conversation_id=None):
    latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
    logger.info(
        "AI provider=%s model=%s latency_ms=%s usage=%s failover=%s error=%s",
        provider,
        model,
        latency_ms,
        usage,
        failover,
        error
    )
    
    prompt_tokens = usage.get("prompt_tokens") or 0 if usage else 0
    completion_tokens = usage.get("completion_tokens") or 0 if usage else 0
    
    AnalyticsLogger.log_ai_call(
        provider=provider,
        model=model,
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        response_time=latency_ms,
        success=success,
        failure=not success,
        error=error,
        retry_count=retry_count,
        session_id=session_id,
        conversation_id=conversation_id
    )


def ask_gemini(prompt, session_id=None, conversation_id=None, retry_count=0):
    start_time = time.perf_counter()
    client = _get_gemini_client()
    if Config.DEBUG_AI_PIPELINE:
        logger.info("========== GEMINI API CALL ==========")
        logger.info(f"Query: {prompt}")
    try:
        response = client.models.generate_content(
            model=Config.GEMINI_MODEL,
            contents=prompt,
        )
        text = getattr(response, "text", None)
        if not text:
            raise RuntimeError("Gemini returned an empty response")
        
        usage = _usage_from_gemini(response)
        if Config.DEBUG_AI_PIPELINE:
            logger.info("Gemini Response Received")
            logger.info(f"Latency: {round((time.perf_counter() - start_time) * 1000, 2)}ms")
            if usage:
                logger.info(f"Tokens - Prompt: {usage.get('prompt_tokens', 0)}, Completion: {usage.get('completion_tokens', 0)}, Total: {usage.get('total_tokens', 0)}")
                
        _log_ai_call("gemini", Config.GEMINI_MODEL, start_time, usage, success=True, session_id=session_id, conversation_id=conversation_id, retry_count=retry_count)
        return text
    except Exception as e:
        _log_ai_call("gemini", Config.GEMINI_MODEL, start_time, success=False, error=str(e), session_id=session_id, conversation_id=conversation_id, retry_count=retry_count)
        if _is_recoverable_ai_error(e):
            logger.warning("Recoverable Gemini error detected: %s", e)
            raise RecoverableAIError(str(e)) from e
        raise


def generate_embeddings(text, model="gemini-embedding-2"):
    try:
        client = _get_gemini_client()
        response = client.models.embed_content(
            model=model,
            contents=text
        )
        return response.embeddings[0].values
    except Exception as e:
        logger.error(f"Error generating embeddings: {e}")
        return None


def ask_groq(prompt, session_id=None, conversation_id=None, retry_count=0):
    start_time = time.perf_counter()
    client = _get_groq_client()
    try:
        response = client.chat.completions.create(
            model=Config.GROQ_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": "You are GovGuide AI, an assistant specializing in Indian government schemes.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.4,
            max_tokens=800,
        )
        text = response.choices[0].message.content if response.choices else None
        if not text:
            raise RuntimeError("Groq returned an empty response")
        _log_ai_call("groq", Config.GROQ_MODEL, start_time, _usage_from_groq(response), success=True, session_id=session_id, conversation_id=conversation_id, retry_count=retry_count)
        return text
    except Exception as e:
        _log_ai_call("groq", Config.GROQ_MODEL, start_time, success=False, error=str(e), session_id=session_id, conversation_id=conversation_id, retry_count=retry_count)
        if _is_recoverable_ai_error(e):
            logger.warning("Recoverable Groq error detected: %s", e)
            raise RecoverableAIError(str(e)) from e
        raise


def _provider_for_task(task_type):
    configured_default = (Config.DEFAULT_PROVIDER or "gemini").lower()
    return TASK_PROVIDER_ROUTE.get(task_type, configured_default)


def _call_provider(provider, prompt, session_id=None, conversation_id=None, retry_count=0):
    if provider == "groq":
        return ask_groq(prompt, session_id=session_id, conversation_id=conversation_id, retry_count=retry_count)
    return ask_gemini(prompt, session_id=session_id, conversation_id=conversation_id, retry_count=retry_count)


def generate_llm_response(prompt, task_type, language=None, session_id=None, conversation_id=None):
    language_code = language if language else "en"
    routed_provider = _provider_for_task(task_type)
    fallback_provider = "groq" if routed_provider == "gemini" else "gemini"
    localized_prompt = f"{language_instruction(language_code)}\n\n{prompt}"

    try:
        return _call_provider(routed_provider, localized_prompt, session_id=session_id, conversation_id=conversation_id, retry_count=0)
    except Exception as primary_error:
        logger.warning(
            "AI provider failover from %s to %s for task=%s: %s",
            routed_provider,
            fallback_provider,
            task_type,
            primary_error,
        )

    try:
        result = _call_provider(fallback_provider, localized_prompt, session_id=session_id, conversation_id=conversation_id, retry_count=1)
        return result
    except Exception as fallback_error:
        logger.error(
            "AI provider fallback failed for task=%s provider=%s: %s",
            task_type,
            fallback_provider,
            fallback_error,
        )
        return None


def list_models():
    """Return a list of model names that support generation. Uses configured Gemini client."""
    client = _get_gemini_client()
    try:
        models = client.models.list()
        result = []
        for m in models:
            actions = getattr(m, "supported_actions", None) or getattr(m, "supported_generation_methods", None)
            if actions and any(a in actions for a in ("generateContent", "generate_content")):
                result.append(getattr(m, "name", None))
        return result
    except Exception as e:
        if _is_recoverable_ai_error(e):
            logger.warning("Recoverable error listing Gemini models: %s", e)
            raise RecoverableAIError(str(e)) from e
        raise
