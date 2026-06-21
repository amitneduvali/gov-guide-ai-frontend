import bcrypt
import jwt
import datetime
from flask import request, jsonify
from models.user_model import UserModel
from config import Config
from middleware.error_handler import APIError

class AuthController:
    @staticmethod
    def signup():
        data = request.get_json()
        
        name = data.get('name')
        email = data.get('email')
        password = data.get('password')
        
        if not name or not email or not password:
            raise APIError("Name, email, and password are required", 400)
            
        if UserModel.find_by_email(email):
            raise APIError("User already exists", 400)
            
        # Hash password
        hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
        
        user_data = {
            "name": name,
            "email": email,
            "password": hashed_password,
            "saved_schemes": [],
            "created_at": datetime.datetime.utcnow()
        }
        
        try:
            user_id = UserModel.create_user(user_data).inserted_id
            user_id_str = str(user_id)
        except Exception as e:
            print(f"Signup Database Error: {e}. Falling back to Mock Auth.")
            user_id_str = "mock_user_id_123"

        # Generate token
        token = jwt.encode({
            'user_id': user_id_str,
            'exp': datetime.datetime.utcnow() + datetime.timedelta(days=7)
        }, Config.JWT_SECRET, algorithm="HS256")
        
        return jsonify({
            "status": "success",
            "message": "User created successfully (Mock Mode)" if user_id_str == "mock_user_id_123" else "User created successfully",
            "token": token,
            "user": {
                "id": user_id_str,
                "name": name,
                "email": email
            }
        }), 201

    @staticmethod
    def login():
        data = request.get_json()
        
        email = data.get('email')
        password = data.get('password')
        
        if not email or not password:
            raise APIError("Email and password are required", 400)
            
        # Validate email format
        import re
        if not re.match(r"[^@]+@[^@]+\.[^@]+", email):
            raise APIError("Invalid email format", 400)
            
        try:
            user = UserModel.find_by_email(email)
            if not user:
                raise APIError("Unknown email", 404)
            if not bcrypt.checkpw(password.encode('utf-8'), user['password']):
                raise APIError("Wrong password", 401)
            user_id_str = str(user["_id"])
            user_name = user["name"]
        except Exception as e:
            if isinstance(e, APIError): raise
            print(f"Login Database Error: {e}. Falling back to Mock Auth.")
            # Allow login with any credentials if DB is down
            user_id_str = "mock_user_id_123"
            user_name = "Amith (Mock)"
            
        # Generate token
        token = jwt.encode({
            'user_id': user_id_str,
            'exp': datetime.datetime.utcnow() + datetime.timedelta(days=7)
        }, Config.JWT_SECRET, algorithm="HS256")
        
        return jsonify({
            "status": "success",
            "message": "Login successful (Mock Mode)" if user_id_str == "mock_user_id_123" else "Login successful",
            "token": token,
            "user": {
                "id": user_id_str,
                "name": user_name,
                "email": email
            }
        }), 200

    @staticmethod
    def google_login():
        data = request.get_json()
        email = data.get('email')
        name = data.get('name')
        
        if not email or not name:
            raise APIError("Email and name are required", 400)
            
        try:
            user = UserModel.find_by_email(email)
            if not user:
                # Create a new user doc in Firestore
                user_data = {
                    "name": name,
                    "email": email,
                    "password": b"",  # Empty password for Google users
                    "saved_schemes": [],
                    "created_at": datetime.datetime.utcnow()
                }
                UserModel.create_user(user_data)
                user_id_str = email
            else:
                user_id_str = str(user["_id"])
        except Exception as e:
            print(f"Google login database error: {e}")
            user_id_str = email
            
        # Generate token
        token = jwt.encode({
            'user_id': user_id_str,
            'exp': datetime.datetime.utcnow() + datetime.timedelta(days=7)
        }, Config.JWT_SECRET, algorithm="HS256")
        
        return jsonify({
            "status": "success",
            "token": token,
            "user": {
                "id": user_id_str,
                "name": name,
                "email": email
            }
        }), 200
