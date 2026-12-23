import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "finsight-dev-secret-key-change-me")
    DATA_DIR = os.environ.get("DATA_DIR", os.path.join(BASE_DIR, "data"))
    FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5173")
    PORT = int(os.environ.get("PORT", 5000))
    IS_PRODUCTION = os.environ.get("FLASK_ENV") == "production"

    # Secure session cookie configuration
    SESSION_COOKIE_NAME = "finsight_session"
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "None" if IS_PRODUCTION else "Lax"
    SESSION_COOKIE_SECURE = IS_PRODUCTION
    PERMANENT_SESSION_LIFETIME = timedelta(days=30)
