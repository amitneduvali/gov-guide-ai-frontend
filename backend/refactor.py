import os
import re

with open('chatbot/gemini_service.py', 'r', encoding='utf-8') as f:
    gem_content = f.read()

# We want to extract find_matching_scheme, detect_scheme_intent, etc.
# These are the orchestration functions
match = re.search(r'(def similarity_ratio.*?)(class GeminiService:)', gem_content, re.DOTALL)
if not match:
    print('Failed to match')
    exit(1)

orchestration_funcs = match.group(1)
gem_class = "class GeminiService:\n" + gem_content.split('class GeminiService:')[1]

# Extract generate_response from gem_class
gen_match = re.search(r'(    def generate_response\(.*?)$', gem_class, re.DOTALL)
if not gen_match:
    print('Failed to find generate_response')
    exit(1)

generate_response_method = gen_match.group(1)
gem_class = gem_class[:gen_match.start()] # remove it from gem_class

engine_orchestrator_code = """
import time
import logging
import json
import hashlib
import uuid
from config import Config
import re
from difflib import SequenceMatcher
from models.scheme_model import SchemeModel
from services.eligibility_service import EligibilityService
from services.missing_field_service import MissingFieldService
from services.response_builder import ResponseBuilder
from services.ai_provider import generate_llm_response, detect_language

# Setup structured logging
logger = logging.getLogger('DecisionIntelligenceEngine')
logger.setLevel(logging.INFO)
ch = logging.StreamHandler()
formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
ch.setFormatter(formatter)
if not logger.handlers:
    logger.addHandler(ch)

class AIUsageMetrics:
    total_queries = 0
    gemini_calls = 0
    smart_router_hits = 0
    cache_hits = 0
    cache_misses = 0

    @classmethod
    def print_stats(cls):
        if Config.DEBUG_AI_PIPELINE:
            print('\\n=== API USAGE STATISTICS ===')
            print(f'Gemini Calls: {cls.gemini_calls}')
            print(f'Cache Hits: {cls.cache_hits}')
            print(f'Cache Misses: {cls.cache_misses}')
            print(f'Router Skips: {cls.smart_router_hits}')
            print('============================\\n')

class EngineOrchestrator:
    def __init__(self):
        # Instantiate or assign dependencies needed by the logic
        self.model = bool(Config.GEMINI_API_KEY or Config.GROQ_API_KEY)
"""

new_engine = engine_orchestrator_code + "\n" + orchestration_funcs + generate_response_method.replace('def generate_response', 'def process_request')

new_engine += """
    def _print_pipeline_viz(self, timeline, router, router_hit, cache, cache_status, nlu, vec, retrieved, eligible, rank_status, guard_status, total=0):
        print('\\n' + '='*40)
        print('PIPELINE STATUS')
        print('='*40)
        print(f"Smart Router    {'✓' if router_hit else 'Skipped'}  ({router:.0f}ms)")
        print(f"Cache           {cache_status}  ({cache:.0f}ms)")
        print(f"Gemini NLU      {'✓' if nlu > 0 else 'Skipped'}  ({nlu:.0f}ms)")
        print(f"Vector Search   {'✓' if vec > 0 else 'Skipped'}")
        if vec > 0: print(f"  └─ Retrieved: {retrieved} Schemes")
        print(f"Rule Engine     {'✓' if eligible != retrieved or retrieved > 0 else 'Skipped'}")
        if eligible != retrieved or retrieved > 0: print(f"  └─ Eligible:  {eligible} Schemes")
        print(f"Ranking         {rank_status}")
        print(f"Guard           {guard_status}")
        if total > 0: print(f"\\nTotal Latency:  {total:.0f}ms")
        
        print('\\n' + '-'*40)
        print('PIPELINE TIMELINE')
        print('-'*40)
        print('0 ms        Request\\n  │')
        for stg in timeline:
            print(f"{stg['cumulative']:.0f} ms      {stg['stage']} ({stg['duration']:.0f}ms)\\n  │")
        if total > 0:
            print(f"{total:.0f} ms      Response")
        else:
            if timeline:
                print(f"{timeline[-1]['cumulative']:.0f} ms      Response")
        print('='*40 + '\\n')
"""

with open('chatbot/engine.py', 'w', encoding='utf-8') as out:
    out.write(new_engine)
    
new_gem_content = """import re
import json
from config import Config
from services.ai_provider import ask_gemini, ask_groq, detect_language, generate_llm_response

""" + gem_class

with open('chatbot/gemini_service.py', 'w', encoding='utf-8') as out:
    out.write(new_gem_content)

print('Successfully refactored gemini_service.py into engine.py')
