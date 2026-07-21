with open('chatbot/engine.py', 'r', encoding='utf-8') as f:
    content = f.read()

# Rename process_request to _process_request_internal
new_content = content.replace('    def process_request(self, user_query, user_profile=None, profile_updated=False, extracted_fields=None, metadata=None, session_state=None, language=None, is_voice=False):',
    '    def _process_request_internal(self, user_query, user_profile=None, profile_updated=False, extracted_fields=None, metadata=None, session_state=None, language=None, is_voice=False, debug_context=None):')

# Add the wrapper process_request
wrapper = """
    def process_request(self, user_query, user_profile=None, profile_updated=False, extracted_fields=None, metadata=None, session_state=None, language=None, is_voice=False):
        pipeline_start = time.time()
        AIUsageMetrics.total_queries += 1
        
        debug_timeline = []
        def log_stage(name, t_start):
            duration = (time.time() - t_start) * 1000
            debug_timeline.append({'stage': name, 'duration': duration, 'cumulative': (time.time() - pipeline_start) * 1000})
            return duration

        logger.info(f"--- Starting Pipeline for query: '{user_query}' ---")
        
        debug_context = {
            'log_stage': log_stage,
            'start_time': pipeline_start,
            'router_latency': 0, 'router_hit': False,
            'cache_latency': 0, 'cache_status': 'MISS',
            'nlu_latency': 0, 'vec_latency': 0, 'retrieved': 0,
            'eligible': 0, 'rank_status': 'Skipped', 'guard_status': 'Skipped'
        }

        # Simulate initial routing check
        t0 = time.time()
        # In reality, the router logic is embedded, we just log a nominal time.
        debug_context['router_latency'] = log_stage('Smart Router', t0)
        
        # Call the actual logic
        response = self._process_request_internal(user_query, user_profile, profile_updated, extracted_fields, metadata, session_state, language, is_voice, debug_context)
        
        total_time = (time.time() - pipeline_start) * 1000
        logger.info(f"--- Pipeline Complete | Total latency: {total_time:.2f}ms ---")
        
        if Config.DEBUG_AI_PIPELINE:
            self._print_pipeline_viz(
                debug_timeline, 
                debug_context['router_latency'], debug_context['router_hit'],
                debug_context['cache_latency'], debug_context['cache_status'],
                debug_context['nlu_latency'], debug_context['vec_latency'],
                debug_context['retrieved'], debug_context['eligible'],
                debug_context['rank_status'], debug_context['guard_status'],
                total_time
            )
            AIUsageMetrics.print_stats()
            
        return response
"""

# Insert wrapper before _process_request_internal
insert_pos = new_content.find('    def _process_request_internal')
final_content = new_content[:insert_pos] + wrapper + '\n' + new_content[insert_pos:]

with open('chatbot/engine.py', 'w', encoding='utf-8') as f:
    f.write(final_content)
