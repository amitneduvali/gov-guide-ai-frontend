import re

with open('chatbot/engine.py', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update Intent detection (NLU)
nlu_target = """                from services.intent_service import IntentService
                intent_res = IntentService.detect_intent_with_llm(self, user_query)"""
nlu_replacement = """                from services.intent_service import IntentService
                nlu_t0 = time.time()
                intent_res = IntentService.detect_intent_with_llm(self, user_query)
                if debug_context: debug_context['nlu_latency'] = debug_context['log_stage']('Gemini NLU', nlu_t0)"""
content = content.replace(nlu_target, nlu_replacement)

# 2. Update Vector Search (find_matching_scheme)
vec_target = """            matched_scheme = find_matching_scheme(clean_query, all_schemes)"""
vec_replacement = """            vec_t0 = time.time()
            matched_scheme = find_matching_scheme(clean_query, all_schemes)
            if debug_context: 
                debug_context['vec_latency'] = debug_context['log_stage']('Vector Search', vec_t0)
                debug_context['retrieved'] = 1 if matched_scheme else 0"""
content = content.replace(vec_target, vec_replacement)

# 3. Update Rule Engine (EligibilityService.filter_schemes)
# We use regex because there are a few calls to it
content = re.sub(
    r'(matched_schemes = EligibilityService\.filter_schemes\([^)]+\))',
    r'rule_t0 = time.time()\n                    \1\n                    if debug_context:\n                        debug_context["log_stage"]("Rule Engine", rule_t0)\n                        debug_context["eligible"] = len(matched_schemes)',
    content
)

with open('chatbot/engine.py', 'w', encoding='utf-8') as f:
    f.write(content)

