import logging
import re
import time

import google.generativeai as genai
from groq import Groq

from config import Config

logger = logging.getLogger(__name__)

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

_gemini_configured = False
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


def _configure_gemini():
    global _gemini_configured
    if _gemini_configured:
        return
    if not Config.GEMINI_API_KEY:
        raise RuntimeError("Gemini API key is not configured")
    genai.configure(api_key=Config.GEMINI_API_KEY)
    _gemini_configured = True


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


def _log_ai_call(provider, model, start_time, usage=None, failover=False):
    latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
    logger.info(
        "AI provider=%s model=%s latency_ms=%s usage=%s failover=%s",
        provider,
        model,
        latency_ms,
        usage,
        failover,
    )


def ask_gemini(prompt):
    start_time = time.perf_counter()
    _configure_gemini()
    model = genai.GenerativeModel(Config.GEMINI_MODEL)
    response = model.generate_content(prompt)
    text = getattr(response, "text", None)
    if not text:
        raise RuntimeError("Gemini returned an empty response")
    _log_ai_call("gemini", Config.GEMINI_MODEL, start_time, _usage_from_gemini(response))
    return text


def ask_groq(prompt):
    start_time = time.perf_counter()
    client = _get_groq_client()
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
        max_tokens=1024,
    )
    text = response.choices[0].message.content if response.choices else None
    if not text:
        raise RuntimeError("Groq returned an empty response")
    _log_ai_call("groq", Config.GROQ_MODEL, start_time, _usage_from_groq(response))
    return text


def _provider_for_task(task_type):
    configured_default = (Config.DEFAULT_PROVIDER or "gemini").lower()
    return TASK_PROVIDER_ROUTE.get(task_type, configured_default)


def _call_provider(provider, prompt):
    if provider == "groq":
        return ask_groq(prompt)
    return ask_gemini(prompt)


def generate_llm_response(prompt, task_type, language=None):
    language_code = language or detect_language(prompt)
    routed_provider = _provider_for_task(task_type)
    fallback_provider = "groq" if routed_provider == "gemini" else "gemini"
    localized_prompt = f"{language_instruction(language_code)}\n\n{prompt}"

    try:
        return _call_provider(routed_provider, localized_prompt)
    except Exception as primary_error:
        logger.warning(
            "AI provider failover from %s to %s for task=%s: %s",
            routed_provider,
            fallback_provider,
            task_type,
            primary_error,
        )

    start_time = time.perf_counter()
    try:
        result = _call_provider(fallback_provider, localized_prompt)
        model = Config.GROQ_MODEL if fallback_provider == "groq" else Config.GEMINI_MODEL
        _log_ai_call(fallback_provider, model, start_time, usage=None, failover=True)
        return result
    except Exception as fallback_error:
        logger.error(
            "AI provider fallback failed for task=%s provider=%s: %s",
            task_type,
            fallback_provider,
            fallback_error,
        )
        return None
