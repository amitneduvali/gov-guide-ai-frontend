from config import Config


class AIUsageMetrics:
    total_queries = 0
    gemini_calls = 0
    smart_router_hits = 0
    cache_hits = 0
    cache_misses = 0
    vector_searches = 0
    ranking_executions = 0
    guard_executions = 0

    @classmethod
    def print_stats(cls):
        if Config.DEBUG_AI_PIPELINE:
            print('\n=== API USAGE STATISTICS ===')
            print(f'Total Queries: {cls.total_queries}')
            print(f'Gemini Calls: {cls.gemini_calls}')
            print(f'Cache Hits: {cls.cache_hits}')
            print(f'Cache Misses: {cls.cache_misses}')
            print(f'Router Skips: {cls.smart_router_hits}')
            print(f'Vector Searches: {cls.vector_searches}')
            print(f'Ranking Executions: {cls.ranking_executions}')
            print(f'Guard Executions: {cls.guard_executions}')
            print('============================\n')
