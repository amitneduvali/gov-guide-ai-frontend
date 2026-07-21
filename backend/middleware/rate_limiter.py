from functools import wraps
from flask import request, jsonify
import time

# Simple in-memory rate limiter
# Dictionary to store request timestamps per IP
RATE_LIMIT_STORE = {}

def rate_limit(max_requests=20, window_seconds=60):
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            ip_address = request.remote_addr
            current_time = time.time()
            
            # Initialize or clean up old requests for this IP
            if ip_address not in RATE_LIMIT_STORE:
                RATE_LIMIT_STORE[ip_address] = []
            
            # Remove requests outside the time window
            RATE_LIMIT_STORE[ip_address] = [
                req_time for req_time in RATE_LIMIT_STORE[ip_address] 
                if current_time - req_time < window_seconds
            ]
            
            # Check if limit exceeded
            if len(RATE_LIMIT_STORE[ip_address]) >= max_requests:
                return jsonify({
                    "status": "error",
                    "message": "Too many requests. Please try again later."
                }), 429
            
            # Record new request
            RATE_LIMIT_STORE[ip_address].append(current_time)
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator
