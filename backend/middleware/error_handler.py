from flask import jsonify, request
import logging
import os
from datetime import datetime

# Setup error logging
os.makedirs("logs", exist_ok=True)
logging.basicConfig(
    filename='logs/error.log',
    level=logging.ERROR,
    format='%(asctime)s %(levelname)s: %(message)s [in %(pathname)s:%(lineno)d]'
)
class APIError(Exception):
    def __init__(self, message, status_code=400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        
    def to_dict(self):
        return {
            "error": self.message
        }

def register_error_handlers(app):
    @app.errorhandler(APIError)
    def handle_api_error(error):
        logging.error(f"APIError: {error.message} - Path: {request.path} - Method: {request.method}")
        response = jsonify(error.to_dict())
        response.status_code = error.status_code
        return response

    @app.errorhandler(404)
    def handle_not_found(error):
        return jsonify({
            "status": "error",
            "message": "Resource not found"
        }), 404

    @app.errorhandler(Exception)
    def handle_internal_server_error(error):
        import traceback
        trace_str = traceback.format_exc()
        logging.error(f"InternalServerError: {str(error)}\nPath: {request.path}\nMethod: {request.method}\n{trace_str}")
        print(trace_str)
        return jsonify({
            "status": "error",
            "message": "Internal server error. Please try again later."
        }), 500
