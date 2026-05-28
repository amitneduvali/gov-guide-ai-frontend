import jwt
from functools import wraps
from flask import request, jsonify
from config import Config
from models.user_model import UserModel

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        
        # Check if token is passed in header
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(" ")[1]
            else:
                token = auth_header
                
        if not token:
            return jsonify({
                "status": "error",
                "message": "Token is missing"
            }), 401
            
        try:
            # Decode token
            data = jwt.decode(token, Config.JWT_SECRET, algorithms=["HS256"])
            current_user = UserModel.find_by_id(data['user_id'])
            
            if not current_user:
                return jsonify({
                    "status": "error",
                    "message": "Invalid token. User not found."
                }), 401
                
        except jwt.ExpiredSignatureError:
            return jsonify({
                "status": "error",
                "message": "Token has expired"
            }), 401
        except jwt.InvalidTokenError:
            return jsonify({
                "status": "error",
                "message": "Invalid token"
            }), 401
            
        return f(current_user, *args, **kwargs)
        
    return decorated

# Optional auth middleware for endpoints that can work with or without login
def optional_token(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        current_user = None
        
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(" ")[1]
            else:
                token = auth_header
                
        if token:
            try:
                data = jwt.decode(token, Config.JWT_SECRET, algorithms=["HS256"])
                current_user = UserModel.find_by_id(data['user_id'])
            except:
                pass
                
        return f(current_user, *args, **kwargs)
        
    return decorated
