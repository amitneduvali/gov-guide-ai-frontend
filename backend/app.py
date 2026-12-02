from dotenv import load_dotenv
import os

load_dotenv()
import os

if os.getenv("DEBUG_AI_PIPELINE", "false").lower() == "true":
    print("=" * 40)
    print("GovGuide AI pipeline debug mode active")
    print("=" * 40)


from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from database.db import init_db
from middleware.error_handler import register_error_handlers

# Import Blueprints
from routes.auth_routes import auth_bp
from routes.scheme_routes import scheme_bp
from routes.chat_routes import chat_bp
from routes.user_routes import user_bp
from routes.stats_routes import stats_bp
from routes.admin_routes import admin_bp
from routes.feedback_routes import feedback_bp

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Enable CORS with Authorization header support for API routes
    CORS(app, resources={
        r"/api/*": {
            "origins": "*",
            "allow_headers": ["Content-Type", "Authorization"],
            "expose_headers": ["Content-Type", "Authorization"],
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
        }
    }, supports_credentials=True)

    # Initialize Database
    init_db(app)

    # Startup Validation Log: Load schemes and print successfully loaded count
    try:
        from services.scheme_loader import load_all_schemes
        schemes = load_all_schemes()
        print(f"Loaded {len(schemes)} schemes successfully")
    except Exception as e:
        print(f"Error loading schemes validation log: {e}")

    # Register Error Handlers
    register_error_handlers(app)

    # Register Blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(scheme_bp, url_prefix='/api/schemes')
    app.register_blueprint(chat_bp, url_prefix='/api/chat')
    app.register_blueprint(user_bp, url_prefix='/api/user')
    app.register_blueprint(stats_bp, url_prefix='/api/stats')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(feedback_bp, url_prefix='/api/feedback')

    @app.route('/', methods=['GET'])
    def health_check():
        return jsonify({
            "status": "success",
            "message": "GovGuide AI Backend is running!"
        }), 200

    return app

if __name__ == '__main__':
    app = create_app()
    app.run(host='0.0.0.0', port=Config.PORT, debug=Config.DEBUG)
