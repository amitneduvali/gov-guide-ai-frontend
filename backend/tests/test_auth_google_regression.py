import pytest
from unittest.mock import MagicMock, patch
import json
import jwt
from config import Config
from controllers.auth_controller import AuthController
from models.user_model import UserModel

class TestAuthGoogleRegression:
    """
    Regression test suite for Authentication, Google Sign-In with Firebase UID,
    Account Linking, and Profile Persistence.
    """

    def test_jwt_generation_and_decoding(self):
        """Verify JWT generation and user_id encoding."""
        import datetime
        user_id = "test_firebase_uid_123"
        token = jwt.encode({
            'user_id': user_id,
            'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=24)
        }, Config.JWT_SECRET, algorithm="HS256")

        decoded = jwt.decode(token, Config.JWT_SECRET, algorithms=["HS256"])
        assert decoded['user_id'] == user_id

    @patch("models.user_model.UserModel.find_by_uid")
    @patch("models.user_model.UserModel.find_by_email")
    @patch("models.user_model.UserModel.create_user")
    def test_google_login_new_user(self, mock_create, mock_find_email, mock_find_uid):
        """New user signing in with Google provider passes UID and creates profile."""
        from flask import Flask
        app = Flask(__name__)

        mock_find_uid.return_value = None
        mock_find_email.return_value = None

        with app.test_request_context(
            "/api/auth/google",
            method="POST",
            json={
                "email": "citizen@gmail.com",
                "name": "Citizen One",
                "uid": "firebase_uid_abc123"
            }
        ):
            resp, status_code = AuthController.google_login()
            assert status_code == 200
            data = resp.get_json()
            assert data["status"] == "success"
            assert "token" in data
            assert data["user"]["email"] == "citizen@gmail.com"
            assert data["user"]["uid"] == "firebase_uid_abc123"
            assert mock_create.called

    @patch("models.user_model.UserModel.find_by_uid")
    @patch("models.user_model.UserModel.find_by_email")
    @patch("models.user_model.UserModel.link_google_account")
    def test_google_login_existing_user_account_linking(self, mock_link, mock_find_email, mock_find_uid):
        """
        Existing user with same email logs in with Google.
        Must link Firebase UID without overwriting existing profile data.
        """
        from flask import Flask
        app = Flask(__name__)

        mock_find_uid.return_value = None
        mock_find_email.return_value = {
            "_id": "existing_user_id_456",
            "email": "existing@gmail.com",
            "name": "Existing Citizen",
            "profile": {"state": "Andhra Pradesh", "age": 25}
        }

        with app.test_request_context(
            "/api/auth/google",
            method="POST",
            json={
                "email": "existing@gmail.com",
                "name": "Existing Citizen",
                "uid": "new_firebase_uid_789"
            }
        ):
            resp, status_code = AuthController.google_login()
            assert status_code == 200
            data = resp.get_json()
            assert data["status"] == "success"
            assert data["user"]["email"] == "existing@gmail.com"
            # Link Google account called
            mock_link.assert_called_once_with("existing_user_id_456", "new_firebase_uid_789")

    def test_google_login_missing_parameters(self):
        """Ensure missing email or name raises error."""
        from flask import Flask
        from middleware.error_handler import APIError
        app = Flask(__name__)

        with app.test_request_context(
            "/api/auth/google",
            method="POST",
            json={"email": "onlyemail@gmail.com"}
        ):
            with pytest.raises(APIError) as exc_info:
                AuthController.google_login()
            assert "Email and name are required" in (str(exc_info.value) or exc_info.value.message)

    def test_logout(self):
        """Test logout endpoint returns success."""
        from flask import Flask
        app = Flask(__name__)

        with app.test_request_context("/api/auth/logout", method="POST", json={"email": "user@gmail.com"}):
            resp = AuthController.logout()
            # resp is either jsonify tuple or Response
            if isinstance(resp, tuple):
                resp = resp[0]
            data = resp.get_json()
            assert data["status"] == "success"
