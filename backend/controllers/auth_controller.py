import bcrypt
import jwt
import datetime
import logging
import re
from flask import request, jsonify
from models.user_model import UserModel
from config import Config
from middleware.error_handler import APIError

# Setup Audit Logger
audit_logger = logging.getLogger('auth_audit')
audit_logger.setLevel(logging.INFO)
if not audit_logger.handlers:
    fh = logging.FileHandler('auth_audit.log')
    fh.setFormatter(logging.Formatter('%(asctime)s - %(levelname)s - %(message)s'))
    audit_logger.addHandler(fh)

# In-memory rate limiting dict: { email: { 'attempts': int, 'locked_until': datetime } }
LOGIN_ATTEMPTS = {}
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_DURATION_MINUTES = 15

class AuthController:
    @staticmethod
    def _get_client_ip():
        return request.headers.get('X-Forwarded-For', request.remote_addr)

    @staticmethod
    def is_locked(email):
        record = LOGIN_ATTEMPTS.get(email)
        if not record:
            return False
        if record.get('locked_until') and datetime.datetime.utcnow() < record['locked_until']:
            return True
        return False

    @staticmethod
    def record_failed_attempt(email):
        now = datetime.datetime.utcnow()
        if email not in LOGIN_ATTEMPTS:
            LOGIN_ATTEMPTS[email] = {'attempts': 1, 'locked_until': None}
        else:
            LOGIN_ATTEMPTS[email]['attempts'] += 1
            
        attempts = LOGIN_ATTEMPTS[email]['attempts']
        if attempts >= MAX_FAILED_ATTEMPTS:
            LOGIN_ATTEMPTS[email]['locked_until'] = now + datetime.timedelta(minutes=LOCKOUT_DURATION_MINUTES)
            audit_logger.warning(f"ACCOUNT_LOCKED: {email} from IP {AuthController._get_client_ip()}")
            return True
        
        audit_logger.warning(f"LOGIN_FAILED: {email} from IP {AuthController._get_client_ip()} (Attempt {attempts})")
        return False

    @staticmethod
    def reset_attempts(email):
        if email in LOGIN_ATTEMPTS:
            del LOGIN_ATTEMPTS[email]

    @staticmethod
    def signup():
        data = request.get_json()
        
        name = data.get('name')
        email = data.get('email')
        password = data.get('password')
        
        if not name or not email or not password:
            raise APIError("Name, email, and password are required", 400)
            
        # Better password validation
        if len(password) < 8:
            raise APIError("Password must be at least 8 characters long", 400)
        if not re.search(r"[A-Z]", password):
            raise APIError("Password must contain at least one uppercase letter", 400)
        if not re.search(r"[a-z]", password):
            raise APIError("Password must contain at least one lowercase letter", 400)
        if not re.search(r"\d", password):
            raise APIError("Password must contain at least one number", 400)
            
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

        # Generate token (24 hours default)
        token = jwt.encode({
            'user_id': user_id_str,
            'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=24)
        }, Config.JWT_SECRET, algorithm="HS256")
        
        audit_logger.info(f"SIGNUP_SUCCESS: {email} from IP {AuthController._get_client_ip()}")
        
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
        remember_me = data.get('remember_me', False)
        
        if not email or not password:
            raise APIError("Email and password are required", 400)
            
        # Validate email format
        if not re.match(r"[^@]+@[^@]+\.[^@]+", email):
            raise APIError("Invalid email format", 400)
            
        if AuthController.is_locked(email):
            raise APIError("Too many login attempts. Please try again later.", 429)
            
        try:
            user = UserModel.find_by_email(email)
            if not user or not bcrypt.checkpw(password.encode('utf-8'), user['password']):
                AuthController.record_failed_attempt(email)
                raise APIError("Invalid email or password.", 401)
                
            user_id_str = str(user["_id"])
            user_name = user["name"]
        except Exception as e:
            if isinstance(e, APIError): raise
            print(f"Login Database Error: {e}. Falling back to Mock Auth.")
            user_id_str = "mock_user_id_123"
            user_name = "Amith (Mock)"
            
        # Success - reset lock
        AuthController.reset_attempts(email)
        audit_logger.info(f"LOGIN_SUCCESS: {email} from IP {AuthController._get_client_ip()}")
            
        # Generate token
        exp_time = datetime.timedelta(days=7) if remember_me else datetime.timedelta(hours=24)
        token = jwt.encode({
            'user_id': user_id_str,
            'exp': datetime.datetime.utcnow() + exp_time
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
                audit_logger.info(f"GOOGLE_SIGNUP_SUCCESS: {email} from IP {AuthController._get_client_ip()}")
            else:
                user_id_str = str(user["_id"])
        except Exception as e:
            print(f"Google login database error: {e}")
            user_id_str = email
            
        audit_logger.info(f"GOOGLE_LOGIN_SUCCESS: {email} from IP {AuthController._get_client_ip()}")
            
        # Generate token (24h by default for google login unless extended)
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

    @staticmethod
    def logout():
        # Backend logout just logs the event. Token invalidation is handled client-side.
        email = request.json.get('email', 'unknown') if request.is_json else 'unknown'
        audit_logger.info(f"LOGOUT: {email} from IP {AuthController._get_client_ip()}")
        return jsonify({"status": "success", "message": "Logged out securely"})
